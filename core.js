"use strict";
/* 学生网站和老师网站共用的部分：日期、进度、分享格式、海洋伙伴、图形。
   学生自己的内容不写在这里：代号、考试日期在 config.js，单词和漂流瓶在 data.js。 */
const DEEP = ["#A9C3FF", "#86A6FF", "#6388FB", "#4D6BFE", "#3A50D9", "#2A3BA8", "#16204D"];
let ROUNDS, GAP, teacher, student, EXAM, TOTAL, NAME, PETNAMES, TODAY, DEMO = null, st;
function useSite(site, names) { // 换成某个学生的设置；老师网站会在多个学生之间切换
  ({ teacher, student, exam: EXAM, total: TOTAL } = site);
  NAME = `${teacher}-${student}`; // 显示用，如 L.L-mingchui
  ROUNDS = site.rounds || [1, 2, 4, 7, 15, 30, 60];
  GAP = ROUNDS.map(n => n === 60 ? "隔两个月" : `隔 ${n} 天`);
  PETNAMES = names || PETS.map(([, list]) => list.map(p => p.name));
}
const IN_WX = /MicroMessenger/i.test(navigator.userAgent); // 微信里打开的网页不能存文件、也不能发文件，只能复制文字
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); // 在电脑上试的时候，各网站是同一级的文件夹
const siteUrl = code => LOCAL ? new URL(`../LL-${code}/`, location.href).href : `https://ll-${code}.github.io/`;

/* ---------- 工具 ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const star = s => esc(s).replace(/\*(.+?)\*/, "<b>$1</b>");
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const addDay = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const gapDay = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const cn = d => `${+d.slice(5, 7)}月${+d.slice(8)}日`;
const week = d => "周" + "日一二三四五六"[new Date(d + "T00:00:00Z").getUTCDay()];
const mk = h => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };

// 按上海日期算；凌晨 3 点前仍算前一天，熬夜也不会断卡
const REAL = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - 3 * 36e5));

/* ---------- 分享和存档 ----------
   链接：进度压在 # 后面，这一段不会发给服务器。组、词、漂流瓶按 data.js 里的顺序记，伙伴按 pets.js 每层里的顺序记，所以都只能往后加。
   链接装不下全部旧明细时，先放当天的，再放发得最少的，几次打卡就能轮完；老师网站只增不减，自动拼齐，学生什么都不用管。
   文件：老师网站下载的完整存档。 */
const B = n => n.toString(36), N = s => parseInt(s, 36), EPOCH = "2026-12-01", LIMIT = 2000;
const off = d => gapDay(EPOCH, d), dayAt = n => addDay(EPOCH, n), step = k => ROUNDS[k] - (k ? ROUNDS[k - 1] : 0);
const two = d => d ? B(off(d)).padStart(2, "0") : "zz", unTwo = s => s === "zz" ? null : dayAt(N(s));
const big = s => [...s].reduce((a, c) => a * 36n + BigInt(N(c)), 0n);
const check = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1679616; return B(h).padStart(4, "0"); };
const allWords = () => DAYS.flatMap(d => d.words.map(w => w.w));
const mask = (d, o) => { let m = 0n; d.words.forEach((w, i) => { if (o[w.w]) m |= 1n << BigInt(i); }); return m ? m.toString(36) : ""; };
const unmask = (d, s) => { const m = big(s), o = {}; d.words.forEach((w, i) => { if (m >> BigInt(i) & 1n) o[w.w] = 1; }); return o; };
let SENT = { d: {}, w: {} }; // 每天的明细发过几次；每个错词发过几次、发的时候错几次
const sentW = (w, k) => SENT.w[w]?.[0] === k ? SENT.w[w][1] : 0; // 又错了就算没发过
function markSent(p) { p.d.forEach(d => SENT.d[d] = (SENT.d[d] || 0) + 1); p.w.forEach(w => SENT.w[w] = [st.wrong[w], sentW(w, st.wrong[w]) + 1]); }
function pack(from, restore) { // 返回 {code, full, d, w}：d、w 是装进去的明细；full 为 false 表示没装完。传入 from（已经装过的 d、w），就只装剩下的；restore 是给学生恢复用，多留位置给错词
  const all = allWords(), idx = new Map(all.map((w, i) => [w, i]));
  const groups = from ? "" : DAYS.map(d => {
    const g = G(d); if (!g.learned) { const m = mask(d, g.known); return m && "K" + m; }
    let s = two(g.learned), prev = g.learned;
    g.rounds.forEach((r, k) => { let late = Math.max(0, gapDay(prev, r) - step(k)); while (late >= 35) { s += "z"; late -= 35; } s += B(late); prev = r; }); // 每轮只记晚了几天
    const c = mask(d, g.cur); return c ? s + "C" + c : s;
  }).join(".").replace(/\.+$/, "");
  const done = Object.keys(st.days).filter(d => st.days[d].done).sort();
  const cards = !from && done.length ? B(off(done[0])) + "-" + done.reduce((m, d) => m | 1n << BigInt(gapDay(done[0], d)), 0n).toString(36) : "";
  const pets = (from ? [] : st.pets).map(n => { for (let l = 0; l < PETNAMES.length; l++) { const i = PETNAMES[l].indexOf(n); if (i >= 0) return l + B(i).padStart(2, "0") + two(st.met[n]); } return ""; }).join("");
  const jars = (from ? [] : st.bottles).map(i => B(i).padStart(2, "0") + two(st.at[i])).join("");
  const drill = from ? "" : packDrill();
  const days = Object.keys(st.days).filter(d => st.days[d].tot).sort().reverse().filter(d => !from?.d.includes(d)).map((d, i) => [d, i || from ? SENT.d[d] || 0 : -1]).sort((a, b) => a[1] - b[1]).map(([d]) => { const t = st.days[d]; return [d, [off(d), t.n, t.r, t.ok, t.tot, ...t.hard.map(w => idx.get(w)).filter(i => i >= 0)].map(B).join("-")]; });
  const wrong = Object.entries(st.wrong).filter(([w]) => idx.has(w) && !from?.w.includes(w)).sort((a, b) => sentW(...a) - sentW(...b) || b[1] - a[1]).map(([w, k]) => [w, B(idx.get(w)) + "-" + B(k)]);
  let room = LIMIT - groups.length - cards.length - pets.length - jars.length - drill.length - 40;
  const take = (list, max, must) => { const out = []; for (const x of list) { const n = x[1].length + 1; if (n > max && !(must && !out.length)) continue; max -= n; room -= n; out.push(x); } return out; }; // 至少装一天，哪怕略超长
  const need = wrong.reduce((a, x) => a + x[1].length + 1, 0), d = take(days, restore ? Math.max(room - need, room * .6) : room, true), w = take(wrong, room), full = d.length === days.length && w.length === wrong.length;
  const body = ["1" + (DEMO ? "d" : ""), B(off(TODAY)), groups, cards, d.map(x => x[1]).join("."), w.map(x => x[1]).join("."), pets, jars, [st.dry, st.days[TODAY]?.b || 0].map(B).join("-"), ...(drill ? [drill] : [])].join("_");
  return { code: body + "_" + check(body), full, d: d.map(x => x[0]), w: w.map(x => x[0]) };
}
function packAll() { // 全部记录，一个链接装不下就接着装下一个（老师在微信里备份时用）
  let p = pack(), from = p; const out = [p.code]; while (!p.full && out.length < 99) { p = pack(from); from = { d: [...from.d, ...p.d], w: [...from.w, ...p.w] }; out.push(p.code); }
  return out;
}
const linkOk = code => { const p = code.split("_"); return (p.length === 10 || p.length === 11) && p[0][0] === "1" && check(p.slice(0, -1).join("_")) === p.at(-1); }; // 有例句记录的链接多一段
function unpack(code) { // 还原成 {data, date, demo}；链接不完整或被改过就返回 null
  try {
    if (!linkOk(code)) return null; const p = code.split("_");
    const all = allWords(), list = s => s ? s.split(".") : [], date = dayAt(N(p[1])), x = blank(); if (list(p[2]).length > DAYS.length) return null; // 单词表比记录旧，不能硬解
    list(p[2]).forEach((s, i) => {
      const d = DAYS[i]; if (!s || !d) return;
      const g = x.g[d.date] = { known: {}, learned: null, rounds: [], cur: {} };
      if (s[0] === "K") { g.known = unmask(d, s.slice(1)); return; }
      const [a, c] = s.split("C"); if (c) g.cur = unmask(d, c);
      d.words.forEach(w => g.known[w.w] = 1); g.learned = unTwo(a.slice(0, 2));
      let prev = g.learned, late = 0; for (const k of a.slice(2)) { late += N(k); if (k === "z") continue; prev = addDay(prev, step(g.rounds.length) + late); g.rounds.push(prev); late = 0; }
    });
    if (p[3]) { const [a, m] = p[3].split("-"); [...big(m).toString(2)].reverse().forEach((b, i) => { if (b === "1") x.days[dayAt(N(a) + i)] = { n: 0, r: 0, tot: 0, ok: 0, hard: [], done: true }; }); }
    list(p[4]).forEach(s => { const [d, n, r, ok, tot, ...h] = s.split("-").map(N), k = dayAt(d); if (h.some(i => !all[i])) throw 0; x.days[k] = { n, r, tot, ok, hard: h.map(i => all[i]), ...(x.days[k] ? { done: true } : {}) }; });
    list(p[5]).forEach(s => { const [i, k] = s.split("-").map(N); if (!all[i]) throw 0; x.wrong[all[i]] = k; }); // 单词表比记录旧，也不能硬解
    (p[6].match(/.{5}/g) || []).forEach(s => { const q = PETNAMES[+s[0]]?.[N(s.slice(1, 3))]; if (q) { x.pets.push(q); const d = unTwo(s.slice(3)); if (d) x.met[q] = d; } });
    (p[7].match(/.{4}/g) || []).forEach(s => { const i = N(s.slice(0, 2)), d = unTwo(s.slice(2)); if (BOTTLES[i]) { x.bottles.push(i); if (d) x.at[i] = d; } });
    const [dry, b] = p[8].split("-").map(N); x.dry = dry; if (b) (x.days[date] ||= { n: 0, r: 0, tot: 0, ok: 0, hard: [] }).b = b;
    if (p.length === 11) unpackDrill(p[9], x, date);
    return { data: x, date, demo: p[0] === "1d" };
  } catch { return null; }
}
const fileText = (data, date, demo) => JSON.stringify({ site: NAME, saved: date, demo: !!demo, data }, null, 1);
const findLinks = text => [...text.matchAll(/#([a-z0-9-]+)\/(1d?_[\w.-]+)/g)]; // 分享链接：#学生代号/进度码
function readAny(text) { // 认得三种：存档文件的内容、带链接的消息、旧的备份文字
  const links = findLinks(text);
  if (links.length) { // 分成几段的存档可以一起粘贴；有一段坏了就不收，免得以为收全了
    const list = links.map(m => m[1] === student ? unpack(m[2]) : null); if (list.some(x => !x || x.demo !== list[0].demo)) return null;
    return list.reduce((a, b) => ({ data: merge(a.data, b.data), date: a.date > b.date ? a.date : b.date, demo: a.demo }));
  }
  try {
    let x = JSON.parse(text); if (x.v === 1) x = { site: NAME, data: x };
    const y = x.data; for (const d of Object.values(y?.days || {})) { for (const k of ["n", "r", "tot", "ok"]) d[k] = +d[k] || 0; d.hard = Array.isArray(d.hard) ? d.hard : []; }
    if (x.site !== NAME || y?.v !== 1 || typeof y.g !== "object" || typeof y.days !== "object") return null;
    const date = x.saved || Object.keys(y.days).sort().pop() || REAL;
    return { data: tidy(Object.assign(blank(), y)), date, demo: !!x.demo };
  } catch { return null; }
}
function merge(a, b) { // 两份合成一份，只增不减：学生的设备丢了数据，也不会冲掉存下来的记录
  const out = Object.assign(blank(), a), far = g => (g.learned ? 1e3 : 0) + g.rounds.length * 100 + Object.keys(g.known).length;
  out.g = { ...a.g }; for (const [k, y] of Object.entries(b.g)) { const x = a.g[k]; out.g[k] = !x || far(y) > far(x) ? y : far(y) === far(x) ? { ...x, cur: { ...x.cur, ...y.cur } } : x; }
  out.days = { ...a.days }; for (const [k, y] of Object.entries(b.days)) { const x = a.days[k], best = !x || (y.tot || 0) > (x.tot || 0) ? y : x; out.days[k] = { ...best }; if (x?.done || y.done) out.days[k].done = true; if (x?.b || y.b) out.days[k].b = Math.max(x?.b || 0, y.b || 0); }
  out.wrong = { ...a.wrong }; for (const [w, k] of Object.entries(b.wrong)) out.wrong[w] = Math.max(k, out.wrong[w] || 0);
  const again = {}; for (const d of Object.values(out.days)) for (const w of d.hard) again[w] = (again[w] || 0) + 1; for (const w in again) out.wrong[w] = Math.max(again[w], out.wrong[w] || 0); // 错词次数能从每天的明细数出来
  const first = (x, y) => { const o = { ...x }; for (const k in y) if (!o[k] || y[k] < o[k]) o[k] = y[k]; return o; };
  out.pets = [...new Set([...a.pets, ...b.pets])]; out.met = first(a.met, b.met); out.bottles = [...new Set([...a.bottles, ...b.bottles])]; out.at = first(a.at, b.at);
  return Object.assign(out, mergeDrill(a, b));
}

const tidy = x => (x.pets = [...new Set(x.pets)].filter(n => typeof n === "string"), tidyDrill(x)); // 早期版本的伙伴用数字记，换成图鉴后按学会的词数重新来
const blank = () => ({ v: 1, g: {}, days: {}, bottles: [], at: {}, pets: [], met: {}, wrong: {}, sound: true, dry: 0, ms: 0, dr: {}, sl: {} });
const count = x => Object.values(x.g).reduce((a, g) => a + Object.keys(g.known).length, 0);

/* ---------- 进度 ---------- */
const G = d => st.g[d.date] ||= { known: {}, learned: null, rounds: [], cur: {} };
const D = () => st.days[TODAY] ||= { n: 0, r: 0, tot: 0, ok: 0, hard: [] };
const byDate = x => DAYS.find(d => d.date === x);

function dueDate(d) { // 下一轮的日期：错过了就顺延，两轮之间的间隔不缩短
  const g = G(d), k = g.rounds.length;
  if (!g.learned || k >= ROUNDS.length) return null;
  const plan = addDay(g.learned, ROUNDS[k]);
  if (!k) return plan;
  const min = addDay(g.rounds[k - 1], ROUNDS[k] - ROUNDS[k - 1]);
  return min > plan ? min : plan;
}
const dueGroups = () => DAYS.filter(d => { const x = dueDate(d); return x && x <= TODAY; });
function newGroup() { // 每天最多一组新词，漏掉的顺延
  if (DAYS.some(d => G(d).learned === TODAY)) return null;
  return DAYS.find(d => d.date <= TODAY && !G(d).learned) || null;
}
function hadTask(day) { // 那天有没有该做的事：没有安排的日子不算漏打卡
  if (!DAYS.some(d => G(d).learned === day) && DAYS.some(d => d.date <= day && !(G(d).learned <= day && G(d).learned))) return true;
  return DAYS.some(d => {
    const g = G(d); if (!g.learned || g.learned > day) return false;
    const k = g.rounds.filter(r => r <= day).length; if (k >= ROUNDS.length) return false;
    const plan = addDay(g.learned, ROUNDS[k]), min = k ? addDay(g.rounds[k - 1], ROUNDS[k] - ROUNDS[k - 1]) : plan;
    return (min > plan ? min : plan) <= day;
  });
}
function streak() {
  const done = Object.keys(st.days).filter(d => st.days[d].done).sort();
  let n = 0, pass = 0;
  if (done.length) for (let d = done[0]; d <= TODAY; d = addDay(d, 1)) {
    if (st.days[d]?.done) { n++; if (n % 7 === 0) pass = Math.min(2, pass + 1); }
    else if (d < TODAY && hadTask(d)) { if (pass) pass--; else n = 0; }
  }
  return { n, pass, total: done.length };
}

/* ---------- 例句练习 ----------
   每天的 drill 里挑几句：[单词, 第几个义项, 关键搭配, [第 3 轮要写的几段]]。只能往后加，不能调换顺序，否则以前的链接会对错句子。
   st.dr 记每一句：l 完成了几轮（5 = 整句记住），m 连着几次没想起来，f 没想起来过、还没找回，d 下次哪天练，n 一共几次没想起来。
   st.sl 记每一天：[练了几句, 没想起来, 找回, 第一次整句默写, 记住, 新加]。 */
const STEPS = ["挖一个词", "挖搭配", "留骨架", "整句默写", "隔月复查"], WAIT = [1, 3, 7, 14, 30], DAILY = 10, FRESH = 2;
const drills = () => DAYS.flatMap(d => (d.drill || []).map(([w, i, chunk, hide], j) => ({ k: `${d.date}:${j}`, d, w, s: d.words.find(x => x.w === w).s[i], chunk, hide })));
const dayLog = d => st.sl[d] || [0, 0, 0, 0, 0, 0];
function drillToday() { // 先练到期的，还有空位才加新的，所以漏几天也不会一下子堆很多
  const l = dayLog(TODAY), room = Math.max(0, DAILY - l[0]), all = drills(), at = x => st.dr[x.k];
  const due = all.filter(x => at(x) && at(x).l < 5 && at(x).d <= TODAY).sort((a, b) => at(a).d < at(b).d ? -1 : at(a).d > at(b).d ? 1 : 0).slice(0, room);
  const seen = x => { const t = G(x.d).learned; return t && t < TODAY; };
  return [...due, ...all.filter(x => !at(x) && seen(x)).slice(0, Math.max(0, Math.min(FRESH - l[5], room - due.length)))];
}
function drillMark(k, right) { // 记下一次结果，返回这次发生了什么
  const isNew = !st.dr[k], s = st.dr[k] ||= { l: 0, m: 0, f: 0, d: TODAY, n: 0 }, t = st.sl[TODAY] ||= [0, 0, 0, 0, 0, 0], out = { at: s.l, again: s.n > 0 && !s.f, back: false, down: false };
  t[0]++; if (isNew) t[5]++;
  if (right) {
    if (s.f) { out.back = true; s.f = 0; t[2]++; }
    s.m = 0; s.l++; if (s.l === 4) t[3]++; if (s.l === 5) t[4]++; s.d = s.l < 5 ? addDay(TODAY, WAIT[s.l]) : null;
  } else { t[1]++; s.n++; s.m++; s.f = 1; if (s.m > 1) { s.m = 0; if (s.l) { s.l--; out.down = true; } } s.d = addDay(TODAY, 1); }
  return out;
}
const wholeCount = () => Object.values(st.dr).filter(s => s.l > 3).length;
const drillLine = (l, whole) => `练了 ${+l[0]} 句${whole ? `，能整句默写 ${+whole} 句` : ""}`;
function drillStages() { const at = [0, 0, 0, 0, 0, 0]; drills().forEach(x => { const s = st.dr[x.k]; if (s) at[s.l]++; }); return at; }
function forecast() { // 按这个学生最近 14 次练习的结果，往后推算到考试；练满 14 天才算得出
  const on = Object.keys(st.sl).filter(d => st.sl[d][0]).sort().slice(-14); if (!EXAM || on.length < 14 || TODAY >= EXAM || gapDay(on[13], TODAY) > 7) return null;
  const [n, miss] = on.reduce((a, d) => [a[0] + st.sl[d][0], a[1] + st.sl[d][1]], [0, 0]), p = miss / n, end = gapDay(TODAY, EXAM); let seed = 7, sum = 0;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let r = 0; r < 12; r++) {
    const q = drills().filter(x => st.dr[x.k]).map(x => { const s = st.dr[x.k]; return { l: s.l, m: s.m, d: s.l < 5 ? gapDay(TODAY, s.d) : 1e9 }; });
    for (let t = 1; t < end; t++) {
      const due = q.filter(x => x.d <= t).sort((a, b) => a.d - b.d).slice(0, DAILY);
      for (const x of due) if (rnd() < p) { if (++x.m > 1) { x.m = 0; if (x.l) x.l--; } x.d = t + 1; } else { x.m = 0; x.l++; x.d = x.l < 5 ? t + WAIT[x.l] : 1e9; }
      for (let i = due.length; i < Math.min(DAILY, due.length + FRESH); i++) q.push({ l: 0, m: 0, d: t + 1 });
    }
    sum += q.filter(x => x.l > 4).length;
  }
  return { rate: Math.round((1 - p) * 100), n: Math.round(sum / 12 / 10) * 10 };
}
function drillPanel(why) { // 例句走到哪里了；why 为真时，每一轮可以点开看道理
  const at = drillStages(), all = at.reduce((a, b) => a + b), top = Math.max(1, ...at), f = forecast();
  if (!all) return `<p class="hint">学完单词的第二天开始练，每天最多新加 ${FRESH} 句。</p>`;
  return `<p class="hint">开始练了 ${all} 句，记住 ${at[5]} 句。每一句走完 5 轮，就能整句默写出来。</p><ol class="walk">${at.map((n, i) => `<li class="${i > 4 ? "end" : ""}"><span>${i > 4 ? "整句记住" : `第 ${i + 1} 轮 ${STEPS[i]}`}</span><i style="width:${n / top * 100}%"></i><span>${n} 句</span>${why && i < 5 ? `<button data-why="${i}" aria-label="第 ${i + 1} 轮为什么这样练">为什么</button>` : "<span></span>"}</li>`).join("")}</ol>
  ${f ? `<p class="fore">照现在的速度，到考试前大约能记住 ${f.n} 句。</p><p class="hint">按最近 14 天写对 ${f.rate}%、每天都练、最多 ${DAILY} 句推算。记录变了，这个数也会变。</p>` : EXAM && TODAY < EXAM ? '<p class="hint">练满 14 天，这里会按自己的记录推算到考试前能记住多少句。</p>' : ""}`;
}
// 放进链接：开始了几句.哪些已经记住.没走完的每句三个字符.最近七天的记录
function packDrill() {
  const all = drills(), n = all.reduce((a, x, i) => st.dr[x.k] ? i + 1 : a, 0); if (!n) return "";
  let done = 0n, s = ""; all.slice(0, n).forEach((x, i) => {
    const r = st.dr[x.k]; if (r?.l > 4) { done |= 1n << BigInt(i); return; }
    s += B(r ? (((r.l * 2 + (r.m ? 1 : 0)) * 2 + (r.f ? 1 : 0)) * 31 + Math.max(0, Math.min(30, gapDay(TODAY, r.d)))) * 75 + Math.min(74, r.n) : 46655).padStart(3, "0");
  });
  return [B(n), done.toString(36), s, ...Object.keys(st.sl).filter(d => st.sl[d][0]).sort().slice(-7).map(d => [off(d), ...st.sl[d]].map(B).join("-"))].join(".");
}
function unpackDrill(text, x, date) {
  const [n, done, s, ...logs] = text.split("."), all = drills(), m = big(done); if (!(N(n) <= all.length)) throw 0; let p = 0;
  all.slice(0, N(n)).forEach((y, i) => {
    if (m >> BigInt(i) & 1n) { x.dr[y.k] = { l: 5, m: 0, f: 0, d: null, n: 0 }; return; }
    let v = N(s.slice(p, p += 3)); if (!(v >= 0)) throw 0; if (v === 46655) return;
    const miss = v % 75; v = Math.floor(v / 75); const wait = v % 31; v = Math.floor(v / 31); x.dr[y.k] = { l: v >> 2, m: v >> 1 & 1, f: v & 1, d: addDay(date, wait), n: miss };
  });
  logs.forEach(t => { const [d, ...l] = t.split("-").map(N); if (l.length !== 6 || [d, ...l].some(Number.isNaN)) throw 0; x.sl[dayAt(d)] = l; });
}
function mergeDrill(a, b) { // 看哪一份练得更晚；退过一轮的以新的为准，设备丢过数据的以多的为准
  const last = x => { const d = Object.keys(x.sl || {}).sort().pop(); return d ? d + String(x.sl[d][0]).padStart(3, "0") : ""; }, [old, now] = last(b) >= last(a) ? [a.dr || {}, b.dr || {}] : [b.dr || {}, a.dr || {}], dr = { ...old }, sl = { ...a.sl };
  for (const [k, y] of Object.entries(now)) { const x = old[k], use = !x || y.l >= x.l || (x.l < 5 && y.n > x.n) ? y : x; dr[k] = x ? { ...use, n: Math.max(x.n, y.n) } : y; }
  for (const [d, l] of Object.entries(b.sl || {})) if (!sl[d] || l[0] > sl[d][0]) sl[d] = l;
  return { dr, sl };
}
function tidyDrill(x) { // 存档文件里只收认得的格式
  const day = d => /^\d{4}-\d\d-\d\d$/.test(d), num = v => Math.max(0, Math.floor(+v) || 0), dr = {}, sl = {};
  for (const [k, s] of Object.entries(x.dr || {})) if (/^\d{4}-\d\d-\d\d:\d+$/.test(k) && s) { const l = Math.min(5, num(s.l)); dr[k] = { l, m: num(s.m) ? 1 : 0, f: num(s.f) ? 1 : 0, d: l > 4 ? null : day(s.d) ? s.d : REAL, n: num(s.n) }; }
  for (const [d, l] of Object.entries(x.sl || {})) if (day(d) && Array.isArray(l)) sl[d] = [0, 1, 2, 3, 4, 5].map(i => num(l[i]));
  x.dr = dr; x.sl = sl; return x;
}

/* ---------- 海洋伙伴 ----------
   写了 sea 的书：一章一只（名字在 data.js 的 BOOKS）。每天的词分几段，每段是这一章的一小节，学完一段，这只伙伴升一级，解锁一句说出这一节的话。
   级数由“这一段的词都学会了没有”算出来，不另外记，链接也不用带。没写 sea 的，还是每学会 30 个词随机来一位（记在 st.pets）。 */
const PER = 30;
const PET = Object.fromEntries(PETS.flatMap(([layer, list]) => list.map(p => [p.name, { ...p, layer }])));
const learned = () => DAYS.reduce((a, d) => a + Object.keys(G(d).known).length, 0);
const parts = book => DAYS.filter(d => d.sea && (!book || d.book === book)).flatMap(d => Object.entries(d.sea).map(([c, [ch, en, zh]]) => {
  const words = d.words.filter(w => w.c === c); return { d, c, ch, en, zh, words, own: words.every(w => G(d).known[w.w]) };
}));
function chapters(book) { // 这本书的各章和伙伴；第 0 个（书外的内容）排最后，没有动物
  const all = parts(book), info = window.BOOKS?.[book]?.ch || [];
  return [...new Set(all.map(x => x.ch))].sort((a, b) => (a || 99) - (b || 99)).map(n => { const list = all.filter(x => x.ch === n), [en = "", zh = "", a, why = ""] = info[n] || []; return { id: `${book}|${n}`, book, n, en, zh, why, p: PET[a], list, got: list.filter(x => x.own).length }; });
}
const chapterOf = x => chapters(x.d.book).find(c => c.n === x.ch);
const pals = book => chapters(book).filter(c => c.p);
const stars = c => `<span class="stars" aria-label="品质 ${c.got} 级，一共 ${c.list.length} 级">${"★".repeat(c.got)}<i>${"★".repeat(c.list.length - c.got)}</i></span>`;
const medal = c => `<span class="medal q${c.got ? Math.ceil(c.got / c.list.length * 4) : 0}" style="--k:${c.got / c.list.length * 100}%"><span>${c.p ? c.p.svg : whale()}</span></span>`; // 外圈走到哪里、是什么颜色，就是品质
const palCell = c => c.got ? `<button class="pet" data-s="${c.id}">${medal(c)}<span>${c.p.name}</span>${stars(c)}</button>` : `<div class="pet no">${medal(c)}<i>?</i></div>`;
const partText = x => `<p class="en">${esc(x.en)}</p><p class="zh">${esc(x.zh)}</p>`;
const chName = c => c.n ? `第 ${c.n} 章　${c.zh}` : c.zh;
const bookMap = book => chapters(book).map((c, i) => `<section class="tier chap" style="--c:${DEEP[Math.min(i, 6)]}"><h2><span class="cht">${chName(c)}<small>${esc(c.en)}</small></span></h2><div class="chrow">${c.got && c.p ? `<button class="pal" data-s="${c.id}">${medal(c)}<b>${c.p.name}</b>${stars(c)}</button>` : `<div class="pal${c.p ? " no" : ""}">${medal(c)}${c.p ? "<b>？</b>" : ""}${stars(c)}</div>`}<ol class="points">${c.list.map(x => x.own ? `<li><small>${x.c}</small>${partText(x)}</li>` : `<li class="no"><small>${x.c}</small></li>`).join("")}</ol></div></section>`).join("");
function partClicks() {
  document.querySelectorAll("[data-s]").forEach(b => b.onclick = () => {
    const d = $("#dlg"), [book, n] = b.dataset.s.split("|"), c = chapters(book).find(c => c.n === +n);
    d.innerHTML = `<div class="big">${medal(c)}</div><h2>${c.p.name}</h2><small class="when">${stars(c)}<br>${book}${chName(c)}</small><div class="partcard">${c.list.filter(x => x.own).map(x => `<section>${partText(x)}</section>`).join("")}<p class="whyit">${esc(c.why)}</p></div>${typeof hoard === "function" ? `<button class="tohoard" data-h><i class="pearl"></i>它守着你的宝藏</button>` : ""}<div class="acts"><button class="btn small" data-x>关上</button></div>`;
    if (d.querySelector("[data-h]")) d.querySelector("[data-h]").onclick = () => { d.close(); hoard(book, +n); };
    d.querySelector("[data-x]").onclick = () => d.close(); d.onclose = null; d.showModal(); d.scrollTop = 0;
  });
}
const petPlan = () => { const last = DAYS.filter(d => d.sea && Object.keys(G(d).known).length).pop() || DAYS.find(d => d.sea); return last && last.book; }; // 正在读的书；没有 sea 就是 undefined
function album() { // 这个学生的图鉴：每层按比例取，已经遇到的一定在里面
  const all = Object.keys(PET).length, size = TOTAL ? Math.min(all, Math.ceil(TOTAL / PER)) : all;
  let sum = 0, cut = 0;
  return PETS.map(([layer, list]) => {
    sum += list.length; const n = Math.round(sum * size / all) - cut; cut += n;
    const own = list.filter(p => st.pets.includes(p.name)), rest = list.filter(p => !own.includes(p)).slice(0, Math.max(0, n - own.length));
    return { layer, list: list.filter(p => own.includes(p) || rest.includes(p)) };
  });
}
const albumSize = () => album().reduce((a, l) => a + l.list.length, 0);
function meet() { // 从浅到深一层一层来，同一层里来的是谁不固定
  const n = DAYS.reduce((a, d) => a + (d.sea ? 0 : Object.keys(G(d).known).length), 0), size = albumSize(), due = Math.min(size, TOTAL && n >= TOTAL ? size : Math.floor(n / PER));
  while (st.pets.length < due) {
    const l = album().map(l => l.list.filter(p => !st.pets.includes(p.name))).find(l => l.length); if (!l) break;
    const p = l[Math.random() * l.length | 0]; st.pets.push(p.name); st.met[p.name] = TODAY;
  }
}
const petCell = p => st.pets.includes(p.name) ? `<button class="pet" data-p="${p.name}">${p.svg}<span>${p.name}</span></button>` : `<div class="pet no">${p.svg}<i>?</i></div>`;
function petNext() {
  const book = petPlan(); if (book) { const x = parts(book).find(x => !x.own); if (!x) return `${book}的七章都梳理完了。`.replace("七", "一二三四五六七八九十"[pals(book).length - 1] || "各"); const c = chapterOf(x); return `学完“${x.c}”这 ${x.words.length} 个词，${!c.p ? "梳理就完整了" : c.got ? `${c.p.name}升一级` : "来一位新伙伴"}。`; }
  if (st.pets.length >= albumSize()) return "全部到齐了。";
  const n = learned(), k = Math.min(PER - n % PER, TOTAL > n ? TOTAL - n : PER);
  return `再学会 ${k} 个新词，来下一位。`;
}
function petShelf(n) { // 侧栏：最近遇到的几位，后面是还没遇到的剪影
  const book = petPlan(); if (book) { const all = pals(book); return `<div class="shelf pals">${[...all.filter(c => c.got), ...all.filter(c => !c.got)].map(palCell).join("")}</div>`; }
  const own = st.pets.slice(-n).map(x => PET[x]).filter(Boolean), rest = album().flatMap(l => l.list).filter(p => !st.pets.includes(p.name));
  return `<div class="shelf">${[...own, ...rest.slice(0, n - own.length)].map(petCell).join("")}</div>`;
}
function petClicks() {
  partClicks();
  document.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
    const d = $("#dlg"), p = PET[b.dataset.p]; d.innerHTML = `<div class="newpet">${p.svg}</div><h2>${p.name}</h2><small>住在${p.layer}${st.met[p.name] ? `，${cn(st.met[p.name])}遇到` : ""}</small><div class="acts"><button class="btn small" data-x>关上</button></div>`;
    d.querySelector("[data-x]").onclick = () => d.close(); d.onclose = null; d.showModal();
  });
}
/* ---------- 图形 ---------- */
const whale = (body = "#4D6BFE", fin = "#3350DB", spout = false) => `<svg class="whale" viewBox="0 0 150 104" aria-hidden="true">${spout ? '<path fill="none" stroke="#6F9BFF" stroke-width="3.2" stroke-linecap="round" d="M97 22C97 12 92 6 84 6C79 6 76 10 78 14M97 22C97 12 102 6 110 6C115 6 118 10 116 14"/>' : ""}<path fill="${body}" d="M141 63C141 40 121 27 93 27C67 27 53 40 41 51C36 54 31 52 29 46C38 42 42 33 39 23C31 22 25 26 22 33C17 27 10 25 3 28C4 39 11 46 20 48C22 66 33 82 52 89C70 96 100 96 118 90C133 85 141 76 141 63Z"/><path fill="#fff" d="M140 66C139 77 132 84 118 89C100 95 70 95 53 88C46 85 40 82 35 77C52 80 70 78 86 74C106 69 124 68 140 66Z"/><path fill="none" stroke="#C3D0FF" stroke-width="1.8" stroke-linecap="round" d="M70 85C84 84 98 81 112 77M78 91C92 90 106 87 119 82"/><path fill="${fin}" d="M82 66C80 77 71 85 59 86C58 76 63 67 72 62C77 60 82 62 82 66Z"/><circle cx="115" cy="54" r="4.2" fill="#121B4D"/><circle cx="116.6" cy="52.4" r="1.4" fill="#fff"/><ellipse cx="108" cy="64" rx="5" ry="3" fill="#FF9D92"/></svg>`;
const lineWhale = `<svg class="whale" viewBox="-2 0 150 100" fill="none" stroke="#2F4BD8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M97 22C97 12 92 6 84 6C79 6 76 10 78 14M97 22C97 12 102 6 110 6C115 6 118 10 116 14"/><path fill="#fff" d="M141 63C141 40 121 27 93 27C67 27 53 40 41 51C36 54 31 52 29 46C38 42 42 33 39 23C31 22 25 26 22 33C17 27 10 25 3 28C4 39 11 46 20 48C22 66 33 82 52 89C70 96 100 96 118 90C133 85 141 76 141 63Z"/><path d="M34 77C52 80 70 78 86 74C106 69 124 68 141 63M70 86C84 85 98 82 112 78"/><path fill="#DCE6FF" d="M82 60C80 71 71 79 59 80C58 70 63 61 72 56C77 54 82 56 82 60Z"/><circle cx="115" cy="51" r="2.6" fill="#2F4BD8"/></svg>`;
const waves = `<svg class="wave" viewBox="0 0 210 9" preserveAspectRatio="none" fill="none" stroke="#2F4BD8" stroke-width=".55" aria-hidden="true"><path d="M0 4Q8.75 0 17.5 4T35 4T52.5 4T70 4T87.5 4T105 4T122.5 4T140 4T157.5 4T175 4T192.5 4T210 4"/><path stroke="#A9BBFF" d="M0 7Q8.75 3 17.5 7T35 7T52.5 7T70 7T87.5 7T105 7T122.5 7T140 7T157.5 7T175 7T192.5 7T210 7"/></svg>`;
const KIND = { book: ["书里书外", "#2F4BD8", "#DCE6FF"], word: ["单词的来历", "#0E8F7E", "#D6F2EC"], lapse: ["记忆的学问", "#C4532F", "#FBE0D6"], round: ["每一轮的道理", "#6B4BC4", "#E9E2FA"] };
const bottle = (kind = "book") => `<svg viewBox="0 0 96 80" fill="${KIND[kind][2]}" stroke="${KIND[kind][1]}" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-18 48 40)"><path d="M12 28H56C62 28 64 34 70 34H80V48H70C64 48 62 54 56 54H12C6 54 6 28 12 28Z"/><path fill="#FFD9A0" d="M80 33H89V49H80Z"/><path fill="#fff" d="M20 34H48V48H20Z"/></g></svg>`;

/* ---------- 共用的小零件 ---------- */
function flash(t) { $("#fx em")?.remove(); const e = document.createElement("em"); e.textContent = t; $("#fx").append(e); setTimeout(() => e.remove(), 1200); }
const ipa = w => w.ipa.split("  ").map(x => `<span>${esc(x)}</span>`).join(" ");
const gist = w => { let last = ""; return w.s.map(s => { const m = s.p.match(/^(adj|adv|n|v)\.\s*(.*)$/), t = m ? m[1] : "", x = m ? m[2] : s.p, r = (t && t !== last ? t + ". " : "") + x; last = t || last; return r; }).join("；"); };
async function copy(text, btn, ok) {
  const old = () => { const a = document.createElement("textarea"); a.value = text; a.readOnly = true; a.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; document.body.append(a); a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, text.length); let r = false; try { r = document.execCommand("copy"); } catch { } a.remove(); return r; };
  let done = IN_WX && old(); if (!done) try { await navigator.clipboard.writeText(text); done = true; } catch { done = old(); } // 微信里旧办法更可靠，先用它
  $("#byhand")?.remove(); btn.textContent = done ? ok : "没能自动复制，请长按下面的文字，全选后复制";
  if (!done) { const a = mk('<textarea id="byhand" readonly aria-label="要复制的文字"></textarea>'); a.value = text; btn.closest(".acts").after(a); a.focus({ preventScroll: true }); a.select(); }
}

function layers() {
  const at = [...Array(8)].map(() => []); DAYS.forEach(d => { const g = G(d); if (g.learned) at[g.rounds.length].push(cn(d.date)); });
  const row = (t, s, l, bg, fg) => `<div class="layer" style="background:${bg};color:${fg}"><div><b>${t}</b><small>${s}</small></div><div>${l.map(x => `<span class="chip">${x}</span>`).join("")}</div></div>`;
  return `${row("刚学完", "还没复习", at[0], "#DCE6FF", "#16204D")}${ROUNDS.map((_, i) => row(`第 ${i + 1} 轮`, GAP[i], at[i + 1], DEEP[i], i < 2 ? "#16204D" : "#fff")).join("")}`;
}
const restoreBox = `<div class="acts left"><label class="btn small line">选存档文件<input type="file" id="pick" accept=".json,.txt,application/json,text/plain" class="sr"></label></div><textarea id="bk" aria-label="粘贴老师发来的消息" placeholder="或者把老师发来的整条消息粘贴到这里"></textarea><div class="acts left"><button class="btn small line" id="in">读取粘贴的内容</button></div><p id="told" class="hint" role="status"></p>`;
function restoreWire(use) {
  const read = text => { const x = readAny(text), bad = x ? use(x) : "没找到这个网站的完整记录，请重新发送一次"; if (bad) $("#told").textContent = bad; };
  $("#in").onclick = () => read($("#bk").value);
  $("#pick").onchange = async e => { const f = e.target.files[0]; if (f) read(await f.text()); e.target.value = ""; };
}
