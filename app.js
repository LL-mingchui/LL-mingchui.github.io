"use strict";
/* ---------- 设置 ---------- */
const ROUNDS = [1, 2, 4, 7, 15, 30, 60];
const GAP = ["隔 1 天", "隔 2 天", "隔 4 天", "隔 7 天", "隔 15 天", "隔 30 天", "隔两个月"];
const DEEP = ["#A9C3FF", "#86A6FF", "#6388FB", "#4D6BFE", "#3A50D9", "#2A3BA8", "#16204D"];
// 学生自己的内容不写在这里：代号和考试日期在 config.js，单词和漂流瓶在 data.js
const { teacher, student, exam: EXAM, total: TOTAL } = SITE;
const NAME = `${teacher}-${student}`; // 显示用，如 L.L-mingchui
const PETS = ["小鱼", "水母", "海星", "章鱼", "扇贝", "海龟"];
const TINTS = [["蓝色", "#4D6BFE", "#DCE6FF"], ["珊瑚色", "#D9604F", "#FFE3DC"], ["海藻绿", "#0E8F7E", "#D6F2EC"], ["金色", "#B07A00", "#FFEFC4"]];
const PRAISE = ["答对了", "记得很牢", "就是它", "漂亮", "稳稳的"];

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

const DEMO = (new URLSearchParams(location.search).get("today") || "").match(/^\d{4}-\d\d-\d\d$/)?.[0];
// 按上海日期算；凌晨 3 点前仍算前一天，熬夜也不会断卡
const TODAY = DEMO || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - 3 * 36e5));

/* ---------- 进度 ---------- */
const KEY = `${NAME}-${DEMO ? "demo" : "v1"}`;
const blank = () => ({ v: 1, g: {}, days: {}, bottles: [], at: {}, pets: [], wrong: {}, sound: true, dry: 0 });
let st = blank();
try { st = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { }
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { $("#say").textContent = "这个浏览器没能保存进度"; } }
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

/* ---------- 图形 ---------- */
const whale = (body = "#4D6BFE", fin = "#3350DB", spout = false) => `<svg class="whale" viewBox="0 0 150 104" aria-hidden="true">${spout ? '<path fill="none" stroke="#6F9BFF" stroke-width="3.2" stroke-linecap="round" d="M97 22C97 12 92 6 84 6C79 6 76 10 78 14M97 22C97 12 102 6 110 6C115 6 118 10 116 14"/>' : ""}<path fill="${body}" d="M141 63C141 40 121 27 93 27C67 27 53 40 41 51C36 54 31 52 29 46C38 42 42 33 39 23C31 22 25 26 22 33C17 27 10 25 3 28C4 39 11 46 20 48C22 66 33 82 52 89C70 96 100 96 118 90C133 85 141 76 141 63Z"/><path fill="#fff" d="M140 66C139 77 132 84 118 89C100 95 70 95 53 88C46 85 40 82 35 77C52 80 70 78 86 74C106 69 124 68 140 66Z"/><path fill="none" stroke="#C3D0FF" stroke-width="1.8" stroke-linecap="round" d="M70 85C84 84 98 81 112 77M78 91C92 90 106 87 119 82"/><path fill="${fin}" d="M82 66C80 77 71 85 59 86C58 76 63 67 72 62C77 60 82 62 82 66Z"/><circle cx="115" cy="54" r="4.2" fill="#121B4D"/><circle cx="116.6" cy="52.4" r="1.4" fill="#fff"/><ellipse cx="108" cy="64" rx="5" ry="3" fill="#FF9D92"/></svg>`;
const lineWhale = `<svg class="whale" viewBox="-2 0 150 100" fill="none" stroke="#2F4BD8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M97 22C97 12 92 6 84 6C79 6 76 10 78 14M97 22C97 12 102 6 110 6C115 6 118 10 116 14"/><path fill="#fff" d="M141 63C141 40 121 27 93 27C67 27 53 40 41 51C36 54 31 52 29 46C38 42 42 33 39 23C31 22 25 26 22 33C17 27 10 25 3 28C4 39 11 46 20 48C22 66 33 82 52 89C70 96 100 96 118 90C133 85 141 76 141 63Z"/><path d="M34 77C52 80 70 78 86 74C106 69 124 68 141 63M70 86C84 85 98 82 112 78"/><path fill="#DCE6FF" d="M82 60C80 71 71 79 59 80C58 70 63 61 72 56C77 54 82 56 82 60Z"/><circle cx="115" cy="51" r="2.6" fill="#2F4BD8"/></svg>`;
const waves = `<svg class="wave" viewBox="0 0 210 9" preserveAspectRatio="none" fill="none" stroke="#2F4BD8" stroke-width=".55" aria-hidden="true"><path d="M0 4Q8.75 0 17.5 4T35 4T52.5 4T70 4T87.5 4T105 4T122.5 4T140 4T157.5 4T175 4T192.5 4T210 4"/><path stroke="#A9BBFF" d="M0 7Q8.75 3 17.5 7T35 7T52.5 7T70 7T87.5 7T105 7T122.5 7T140 7T157.5 7T175 7T192.5 7T210 7"/></svg>`;
function pet(id) {
  const [, c, f] = TINTS[id / 6 | 0], e = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" stroke="none"/>`;
  const shape = [
    `<path d="M14 40C26 20 54 20 66 40C54 60 26 60 14 40Z"/><path d="M64 40L78 28V52Z"/><path d="M42 27C38 35 38 45 42 53"/>${e(27, 36)}`,
    `<path d="M16 42C16 8 64 8 64 42C58 48 52 38 46 44C42 48 38 48 34 44C28 38 22 48 16 42Z"/><path d="M26 50C22 58 30 62 26 72M40 50C36 60 44 64 40 74M54 50C50 58 58 62 54 72"/>${e(33, 30)}${e(47, 30)}`,
    `<path d="M40 8L49 30L73 32L55 48L61 72L40 59L19 72L25 48L7 32L31 30Z"/>${e(34, 40)}${e(46, 40)}<path d="M36 47Q40 51 44 47"/>`,
    `<path d="M20 40C16 6 64 6 60 40C60 48 74 50 72 62C64 66 56 58 52 54C54 64 50 72 44 72C40 68 41 62 40 56C39 62 40 68 36 72C30 72 26 64 28 54C24 58 16 66 8 62C6 50 20 48 20 40Z"/>${e(33, 32)}${e(47, 32)}`,
    `<path d="M40 68C20 60 6 44 10 28C16 14 30 10 40 10C50 10 64 14 70 28C74 44 60 60 40 68Z"/><path d="M40 68V12M40 68L22 17M40 68L58 17M40 68L11 32M40 68L69 32"/>`,
    `<path d="M16 46C16 18 60 18 60 46Z"/><path d="M60 40C70 32 78 40 72 48C68 50 62 48 60 46M22 46L16 58H28L30 46M46 46L48 58H60L54 46M30 30L38 40L48 28M38 40V46"/>${e(70, 41)}`,
  ][id % 6];
  return `<svg viewBox="0 0 80 80" fill="${f}" stroke="${c}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shape}</svg>`;
}
const petName = id => TINTS[id / 6 | 0][0] + PETS[id % 6];
const KIND = { book: ["书里书外", "#2F4BD8", "#DCE6FF"], word: ["单词的来历", "#0E8F7E", "#D6F2EC"] };
const bottle = (kind = "book") => `<svg viewBox="0 0 96 80" fill="${KIND[kind][2]}" stroke="${KIND[kind][1]}" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-18 48 40)"><path d="M12 28H56C62 28 64 34 70 34H80V48H70C64 48 62 54 56 54H12C6 54 6 28 12 28Z"/><path fill="#FFD9A0" d="M80 33H89V49H80Z"/><path fill="#fff" d="M20 34H48V48H20Z"/></g></svg>`;

/* ---------- 奖赏：声音、气泡、漂流瓶 ---------- */
let ac, combo = 0;
function tone(list) {
  if (!st.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    list.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .4); });
  } catch { }
}
function bubbles(n) {
  for (let i = 0; i < n; i++) {
    const b = document.createElement("i"), s = 10 + Math.random() * 30;
    b.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * 100}%;--dx:${Math.random() * 80 - 40}px;--t:${1.4 + Math.random() * 1.4}s;animation-delay:${Math.random() * .3}s`;
    b.onanimationend = () => b.remove(); $("#fx").append(b);
  }
}
function flash(t) { $("#fx em")?.remove(); const e = document.createElement("em"); e.textContent = t; $("#fx").append(e); setTimeout(() => e.remove(), 1200); }
function reward() {
  combo++;
  tone([[523, 587, 659, 784, 880, 1047][Math.min(combo, 6) - 1]]);
  navigator.vibrate?.(12);
  const w = $(".swim .whale"); if (w) { w.classList.remove("hop"); void w.getBoundingClientRect(); w.classList.add("hop"); }
  if (combo % 5 === 0) { bubbles(16); flash(`连对 ${combo} 个`); tone([659, 784, 1047]); }
  // 漂流瓶：什么时候来不固定，但每天最多两个，收齐为止
  st.dry++;
  const left = BOTTLES.map((_, i) => i).filter(i => !st.bottles.includes(i));
  if (left.length && (D().b || 0) < 2 && st.dry > 4 && (Math.random() < .1 || st.dry >= 18)) { st.dry = 0; D().b = (D().b || 0) + 1; const i = left[Math.random() * left.length | 0]; st.bottles.push(i); st.at[i] = TODAY; return i; }
  return null;
}
function openBottle(i, fresh, then) { // 刚捞到时只有“收好”；在观览室里可以前后翻
  const d = $("#dlg"), [t, x, kind] = BOTTLES[i], own = shelfOrder(), n = own.indexOf(i);
  d.innerHTML = `${bottle(kind)}<h2>${esc(t)}</h2><p>${esc(x)}</p><small>${fresh ? "已放进观览室" : `${KIND[kind][0]}${st.at[i] ? `，${cn(st.at[i])}捞到` : ""}`}</small><div class="acts">${fresh || own.length < 2 ? "" : '<button class="btn small line" data-go="-1">上一个</button><button class="btn small line" data-go="1">下一个</button>'}<button class="btn small" data-x>收好</button></div>`;
  d.querySelector("[data-x]").onclick = () => d.close();
  d.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { openBottle(own[(n + +b.dataset.go + own.length) % own.length]); d.querySelector(`[data-go="${b.dataset.go}"]`).focus(); });
  d.onclose = then || null; if (!d.open) d.showModal(); if (fresh) { d.querySelector("[data-x]").focus(); tone([784, 988, 1175]); }
}
const shelfOrder = () => Object.keys(KIND).flatMap(k => BOTTLES.map((_, i) => i).filter(i => BOTTLES[i][2] === k && st.bottles.includes(i)));

/* ---------- 漂流瓶观览室 ---------- */
function room() {
  const shelf = k => { const all = BOTTLES.map((_, i) => i).filter(i => BOTTLES[i][2] === k), own = all.filter(i => st.bottles.includes(i));
    return `<section class="rack"><h2>${KIND[k][0]} <span>${own.length} / ${all.length}</span></h2><div class="racks">${own.map(i => `<button class="jar" data-b="${i}">${bottle(k)}<b>${esc(BOTTLES[i][0])}</b></button>`).join("")}${all.slice(own.length).map(() => `<div class="jar no">${bottle(k)}<span>还在海上</span></div>`).join("")}</div></section>`; };
  show(`<div class="desk"><article class="page room"><div class="cover"><div><h1>漂流瓶观览室</h1><p>${st.bottles.length ? `收到 ${st.bottles.length} 个，还有 ${BOTTLES.length - st.bottles.length} 个在海上。点开瓶子就能看。` : "还没有收到瓶子。答对单词时，会不定时漂来一个。"}</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}${Object.keys(KIND).filter(k => BOTTLES.some(b => b[2] === k)).map(shelf).join("")}</article></div>`);
  document.querySelectorAll("[data-b]").forEach(b => b.onclick = () => openBottle(+b.dataset.b));
}

/* ---------- 页面框架 ---------- */
let view = "today", paperDay = null;
function bar() {
  const tabs = [["today", "今日"], ["paper", "单词纸"], ["room", "漂流瓶"], ["sea", "进度"]];
  $("#bar").innerHTML = `<span class="name">${NAME} 单词海</span><nav aria-label="页面">${tabs.map(([k, t]) => `<button data-v="${k}" ${k === view ? 'aria-current="page"' : ""}>${t}</button>`).join("")}</nav><button class="tool" id="snd" aria-pressed="${st.sound}">声音：${st.sound ? "开" : "关"}</button>`;
  $("#bar").querySelectorAll("[data-v]").forEach(b => b.onclick = () => go(b.dataset.v));
  $("#snd").onclick = () => { st.sound = !st.sound; save(); bar(); tone([659]); };
}
function show(html, busy = false) {
  document.body.classList.toggle("busy", busy); $("#paper").hidden = true;
  $("#app").innerHTML = html; bar(); scrollTo(0, 0); $("#app").focus({ preventScroll: true });
}
function go(v) { view = v; S = null; combo = 0; ({ today: home, paper, room, sea })[v](); }

/* ---------- 今日 ---------- */
function groupsHtml(d, tag) {
  const g = G(d); let i = 0;
  return [...new Set(d.words.map(w => w.c))].map(c => `<section class="grp"><h3>${c}</h3><p>${d.gist[c] || ""}</p><ol>${d.words.filter(w => w.c === c).map(w => { i++; const b = `<span class="bub ${tag === "button" && g.known[w.w] ? "full" : ""}">${i}</span><span class="en">${w.w}</span>`; return `<li>${tag === "button" ? `<button data-w="${w.w}" ${g.known[w.w] ? 'aria-label="' + w.w + '，已学会"' : ""}>${b}</button>` : b}</li>`; }).join("")}</ol></section>`).join("");
}
const empty = () => show(`<div class="desk"><article class="page"><div class="cover"><div><h1>还没开始</h1><p>第一组单词放上来后，就从这里开始。</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}</article></div>`);
function home() {
  if (!DAYS.length) return empty();
  const due = dueGroups(), nw = newGroup(), t = D(), s = streak(), shown = nw || DAYS.filter(d => G(d).learned).pop() || DAYS[0];
  const before = TODAY < DAYS[0].date;
  const left = due.reduce((a, d) => a + d.words.length - Object.keys(G(d).cur).length, 0) + (nw ? nw.words.length - Object.keys(G(nw).known).length : 0);
  const did = t.n + t.r, pct = did + left ? did / (did + left) : 0;
  let tasks = due.map((d, i) => `<div class="task"><div><b>复习 ${cn(d.date)}的 ${d.words.length} 个词</b><small>第 ${G(d).rounds.length + 1} 轮，共 7 轮${Object.keys(G(d).cur).length ? `，已完成 ${Object.keys(G(d).cur).length} 个` : ""}</small></div><button class="btn small ${i ? "line" : ""}" data-r="${d.date}">开始复习</button></div>`).join("");
  if (nw) { const k = Object.keys(G(nw).known).length; tasks += `<div class="task"><div><b>学 ${nw.words.length} 个新词</b><small>${k ? `已学会 ${k} 个` : "分四小段，每段学完马上测"}</small></div><button class="btn small ${due.length ? "line" : ""}" id="learn">${k ? "接着学" : "开始学"}</button></div>`; }
  if (before) tasks = `<div class="task"><div><b>${cn(DAYS[0].date)}开始第一天</b><small>可以先体验一遍，不计入正式进度</small></div><button class="btn small" id="try">先体验</button></div>`;
  else if (!due.length && !nw) tasks = `<div class="task"><div><b class="fin">${t.done ? "今天的任务都完成了" : "今天没有安排"}</b><small>${nextUp()}</small></div>${t.done ? '<button class="btn small line" id="again">看打卡消息</button>' : ""}</div>`;
  const n = s.total + (t.done ? 0 : 1);
  show(`<div class="desk home"><article class="page"><div class="cover"><div><h1>第 ${n} 天</h1><p>${cn(TODAY)} ${week(TODAY)}${EXAM ? `<br>距考试约 ${gapDay(TODAY, EXAM)} 天` : ""}<br>本周在读${shown.book}</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}
  ${tasks}<div class="groups">${groupsHtml(shown, "button")}</div></article>
  <aside class="rail"><section class="sea"><span>今天潜到</span><b>${did * 10} 米</b><span>${left ? `还差 ${left} 个词到底` : did ? "到底了" : ""}</span><i class="rope"></i><div class="whalepos">${whale("#A9BDFF", "#7F9BFF")}</div></section>
  <section class="plain"><h3>连续打卡 <span>${s.n} 天</span></h3><p>${s.pass ? `有 ${s.pass} 张休息券，漏一天不会断。` : "每连续 7 天得一张休息券，漏一天也不会断。"}</p></section>
  <section class="plain"><h3>海洋伙伴 <span>${new Set(st.pets).size} / 24</span></h3><p>每天打卡后来一位。</p>${petShelf(6)}</section>
  <section class="plain"><h3>漂流瓶 <span>${st.bottles.length} / ${BOTTLES.length}</span></h3><p>答题时会不定时漂来，里面是书和单词的小故事。</p><button class="btn small line" id="toroom">去观览室</button></section></aside></div>`);
  const w = $(".sea .whale"); w.style.top = "14px"; requestAnimationFrame(() => requestAnimationFrame(() => w.style.top = 14 + pct * 160 + "px"));
  document.querySelectorAll("[data-r]").forEach(b => b.onclick = () => startReview(byDate(b.dataset.r)));
  document.querySelectorAll("[data-w]").forEach(b => b.onclick = () => peek(shown, b.dataset.w));
  $("#toroom").onclick = () => go("room");
  if ($("#learn")) $("#learn").onclick = () => startLearn(nw);
  if ($("#again")) $("#again").onclick = finish;
  if ($("#try")) $("#try").onclick = () => location.search = "?today=" + DAYS[0].date;
}
function nextUp() {
  const f = DAYS.map(d => [dueDate(d), d]).filter(x => x[0] > TODAY).sort((a, b) => a[0] < b[0] ? -1 : 1);
  const next = DAYS.find(d => d.date > TODAY && !G(d).learned), at = f[0]?.[0];
  if (!at && !next) return "";
  if (!at || (next && next.date < at)) return `下一次：${cn(next.date)}，学 ${next.words.length} 个新词`;
  const n = f.filter(x => x[0] === at).reduce((a, x) => a + x[1].words.length, 0);
  return `下一次：${cn(at)}，复习 ${n} 个词${next && next.date === at ? `，学 ${next.words.length} 个新词` : ""}`;
}
const petShelf = n => { const own = [...new Set(st.pets)], list = own.slice(-n); for (let i = 0; list.length < n; i++) if (!own.includes(i)) list.push(i); return `<div class="shelf">${list.map(i => `<div class="pet ${own.includes(i) ? "" : "no"}" title="${own.includes(i) ? petName(i) : "还没遇到"}">${pet(i)}</div>`).join("")}</div>`; };

/* ---------- 学习和复习 ---------- */
let S = null;
const swim = (a, i, n) => `<div class="swim"><div class="row"><span>${a}</span><span>${i} / ${n}</span></div><div class="track"><div class="fill" style="width:${i / n * 100}%"></div><div style="position:absolute;left:clamp(30px,${i / n * 100}%,calc(100% - 20px))">${whale()}</div></div></div>`;
function speak(w) { const u = new SpeechSynthesisUtterance(w); u.lang = "en-GB"; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
const canSpeak = "speechSynthesis" in window;
const ipa = w => w.ipa.split("  ").map(x => `<span>${esc(x)}</span>`).join(" ");
function wordCard(w) {
  const wide = innerWidth >= 900;
  return `<div class="wordline"><h1 class="en">${w.w}</h1><span class="ipa">${ipa(w)}</span>${canSpeak ? '<button class="btn small line" data-say>朗读</button>' : ""}</div><div class="der">${esc(w.der)}</div><div class="senses">${w.s.map((s, i) => `<details ${wide || !i ? "open" : ""}><summary>${w.s.length > 1 ? i + 1 + ". " : ""}${esc(s.p)}</summary><div class="x en">${star(s.e)}</div><div class="z">${esc(s.z)}</div>${s.n || s.src ? `<div class="s">${s.n ? "知识点：" + esc(s.n) + "　" : ""}${s.src}</div>` : ""}</details>`).join("")}</div>`;
}
const bindSay = w => { const b = $("[data-say]"); if (b) b.onclick = () => speak(w.w); };
function peek(d, name) {
  const w = d.words.find(x => x.w === name);
  show(`<div class="study"><article class="card">${wordCard(w)}</article></div><div class="dock"><button class="btn" id="ok">回到今日</button></div>`, true);
  bindSay(w); $("#ok").onclick = () => go("today");
}
function startLearn(d) {
  const g = G(d); S = { kind: "learn", d, blocks: [...new Set(d.words.map(w => w.c))].map(c => d.words.filter(w => w.c === c && !g.known[w.w])).filter(b => b.length) };
  nextBlock();
}
function nextBlock() {
  S.words = S.blocks.shift();
  if (!S.words) { G(S.d).learned = TODAY; save(); return afterTask(); }
  S.i = 0; learnCard();
}
function learnCard() {
  const w = S.words[S.i], last = S.i === S.words.length - 1;
  show(`<div class="study">${swim(w.c, S.i + 1, S.words.length)}<article class="card">${wordCard(w)}</article><button class="quit">先停一下，进度会保留</button></div><div class="dock"><button class="btn" id="ok">${last ? `测一测这 ${S.words.length} 个` : "下一个词"}</button></div>`, true);
  bindSay(w); $(".quit").onclick = () => go("today");
  $("#ok").onclick = () => { if (last) quiz(S.words); else { S.i++; learnCard(); } };
}
function startReview(d) { S = { kind: "review", d }; quiz(d.words.filter(w => !G(d).cur[w.w])); }
function quiz(words) { S.q = shuffle(words); S.n = words.length; S.ok = 0; S.tried = {}; combo = 0; question(); }

const gist = w => { let last = ""; return w.s.map(s => { const m = s.p.match(/^(adj|adv|n|v)\.\s*(.*)$/), t = m ? m[1] : "", x = m ? m[2] : s.p, r = (t && t !== last ? t + ". " : "") + x; last = t || last; return r; }).join("；"); };
const hint = w => gist(w).replace(/（[^）]*[a-z~][^）]*）/g, ""); // 选项里去掉英文，免得泄题
const bigrams = s => { const h = s.replace(/[^\u4e00-\u9fff]/g, " "), r = new Set(); for (let i = 0; i < h.length - 1; i++) if (!/\s/.test(h.slice(i, i + 2))) r.add(h.slice(i, i + 2)); return r; };
function options(w) { // 干扰项不选意思有重叠的词，避免出现两个都对
  const mine = bigrams(gist(w)), ok = [], rest = [];
  for (const x of shuffle(S.d.words)) if (x !== w) ([...bigrams(gist(x))].some(b => mine.has(b)) ? rest : ok).push(x);
  return shuffle([w, ...[...ok, ...rest].slice(0, 3)]);
}
function question() {
  const w = S.q[0], opts = options(w), title = S.kind === "learn" ? w.c + "，小测" : `${cn(S.d.date)}的词，第 ${G(S.d).rounds.length + 1} 轮`;
  show(`<div class="study">${swim(title, S.ok, S.n)}<article class="card"><div class="ask"><h1 class="en">${w.w}</h1><span class="ipa">${ipa(w)}</span></div><div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(hint(o))}</button>`).join("")}<button class="opt" data-i="-1">想不起来</button></div><div id="fb"></div></article><button class="quit">先停一下，进度会保留</button></div>`, true);
  $(".quit").onclick = () => go("today");
  document.querySelectorAll(".opt").forEach(b => b.onclick = () => answer(w, opts, +b.dataset.i));
}
function answer(w, opts, i) {
  const right = opts[i] === w, first = !S.tried[w.w], t = D(); let got = null;
  S.tried[w.w] = 1; S.q.shift();
  document.querySelectorAll(".opt").forEach(b => { b.disabled = true; const k = +b.dataset.i; if (opts[k] === w) b.classList.add("right"); else if (k === i) b.classList.add("miss"); });
  if (first) { t.tot++; if (right) t.ok++; else { st.wrong[w.w] = (st.wrong[w.w] || 0) + 1; if (!t.hard.includes(w.w)) t.hard.push(w.w); } }
  if (right) {
    S.ok++; if (S.kind === "learn") { G(S.d).known[w.w] = 1; t.n++; } else { G(S.d).cur[w.w] = 1; t.r++; }
    $(".swim .fill").style.width = S.ok / S.n * 100 + "%"; $(".swim .row span:last-child").textContent = `${S.ok} / ${S.n}`; $(".swim .track > div:last-child").style.left = `clamp(30px,${S.ok / S.n * 100}%,calc(100% - 20px))`;
    got = reward();
  } else { combo = 0; S.q.splice(Math.min(3, S.q.length), 0, w); }
  save();
  const s = w.s[Math.random() * w.s.length | 0], word = right ? PRAISE[Math.random() * PRAISE.length | 0] : "没关系，过一会儿再见它一次";
  $("#fb").innerHTML = `<div class="fb"><strong class="${right ? "g" : "b"}">${word}</strong><div class="x en">${star(s.e)}</div><div class="z">${esc(s.z)}</div></div>`; $("#say").textContent = word;
  $("#app").append(mk(`<div class="dock"><button class="btn" id="ok">${got === null ? "继续" : "漂来一个瓶子，打开看看"}</button></div>`));
  const on = () => S.q.length ? question() : endQuiz(); $("#ok").onclick = () => got === null ? on() : openBottle(got, true, on); $("#ok").focus({ preventScroll: true });
  const r = $("#fb").getBoundingClientRect(); if (r.bottom > innerHeight - 90) scrollBy({ top: r.bottom - innerHeight + 100, behavior: "smooth" });
}
function endQuiz() {
  tone([523, 659, 784, 1047]); bubbles(22);
  if (S.kind === "learn") {
    const c = S.words[0].c, k = Object.keys(G(S.d).known).length;
    if (!S.blocks.length) return nextBlock();
    return stage(`“${c}”学完了`, `潜到 ${D().n * 10 + D().r * 10} 米。这一天的新词学会了 ${k} / ${S.d.words.length} 个。`, `接着学“${S.blocks[0][0].c}”`, nextBlock);
  }
  const g = G(S.d); g.rounds.push(TODAY); g.cur = {}; save(); const k = g.rounds.length;
  stage(k === 7 ? "这组词沉到海底了" : `这组词沉到第 ${k} 层`, k === 7 ? `${cn(S.d.date)}的 ${S.d.words.length} 个词，七轮复习全部完成。` : `下一轮在 ${cn(dueDate(S.d))}。`, "继续", afterTask);
}
function stage(h, p, btn, f) { show(`<div class="study"><article class="card stage">${whale("#4D6BFE", "#3350DB", true)}<h1>${h}</h1><p>${p}</p></article><button class="quit">回到今日，先休息一下</button></div><div class="dock"><button class="btn" id="ok">${btn}</button></div>`, true); $("#ok").onclick = f; $(".quit").onclick = () => go("today"); }
function afterTask() { S = null; if (dueGroups().length || newGroup()) return go("today"); finish(); }

/* ---------- 打卡 ---------- */
function finish() {
  const t = D(), fresh = !t.done;
  if (fresh) { t.done = true; const own = new Set(st.pets), left = [...Array(24).keys()].filter(i => !own.has(i)), pool = left.length ? left : [...Array(24).keys()]; t.pet = pool[Math.random() * pool.length | 0]; st.pets.push(t.pet); save(); }
  const s = streak(), pct = t.tot ? Math.round(t.ok / t.tot * 100) : 100;
  const msg = `${NAME} ${cn(TODAY)}打卡\n新词 ${t.n} 个，复习 ${t.r} 个\n一次答对 ${t.ok} / ${t.tot}\n连续打卡 ${s.n} 天${t.hard.length ? "\n没记牢：" + t.hard.join(", ") : ""}`;
  show(`<div class="study"><article class="card stage"><h1>今天到底了</h1><p>连续打卡 ${s.n} 天${s.n && s.n % 7 === 0 ? "，得到一张休息券" : ""}</p><div class="newpet">${pet(t.pet)}</div><p><b>${petName(t.pet)}</b>来和你做伴</p>
  <div class="stats"><div><b>${t.n}</b><span>学会新词</span></div><div><b>${t.r}</b><span>复习旧词</span></div><div><b>${pct}%</b><span>一次答对</span></div></div>
  <p>${nextUp()}</p><div class="msg" id="msg">${esc(msg)}</div><div class="acts"><button class="btn" id="copy">复制打卡消息</button><button class="btn line" id="back">回到今日</button></div></article></div>`);
  if (fresh) { bubbles(34); tone([523, 659, 784, 1047, 1319]); navigator.vibrate?.([20, 40, 20]); }
  $("#copy").onclick = e => copy(msg, e.target, "已复制，去微信发给老师"); $("#back").onclick = () => go("today");
}
async function copy(text, btn, ok) {
  let done = false; try { await navigator.clipboard.writeText(text); done = true; } catch { const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select(); done = document.execCommand("copy"); a.remove(); }
  btn.textContent = done ? ok : "没能复制，请长按文字复制";
}

/* ---------- 进度 ---------- */
function sea() {
  const at = [...Array(8)].map(() => []); DAYS.forEach(d => { const g = G(d); if (g.learned) at[g.rounds.length].push(cn(d.date)); });
  const n = DAYS.reduce((a, d) => a + Object.keys(G(d).known).length, 0), bad = Object.entries(st.wrong).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const row = (t, s, l, bg, fg) => `<div class="layer" style="background:${bg};color:${fg}"><div><b>${t}</b><small>${s}</small></div><div>${l.map(x => `<span class="chip">${x}</span>`).join("")}</div></div>`;
  show(`<div class="desk"><article class="page"><h1 style="font-size:28px">每组词沉到了哪一层</h1><p style="color:var(--mid);margin-bottom:16px">学会 ${n}${TOTAL ? ` / ${TOTAL}` : ""} 词。每天的词是一组，复习一轮沉一层，第 7 轮后到海底。</p>
  ${row("刚学完", "还没复习", at[0], "#DCE6FF", "#16204D")}${ROUNDS.map((_, i) => row(`第 ${i + 1} 轮`, GAP[i], at[i + 1], DEEP[i], i < 2 ? "#16204D" : "#fff")).join("")}
  <section><h2>容易错的词</h2>${bad.length ? `<ul class="list">${bad.map(([w, k]) => `<li><span class="en">${w}</span><span>错 ${k} 次</span></li>`).join("")}</ul>` : '<p style="color:var(--mid)">还没有。</p>'}</section>
  <h2>海洋伙伴</h2>${petShelf(24)}
  <h2>备份</h2><p style="color:var(--mid);font-size:15px">进度只存在这台设备的浏览器里。换设备或清理浏览器前，先复制备份。</p><textarea id="bk" aria-label="备份内容" placeholder="把备份内容粘贴到这里"></textarea><div class="acts" style="justify-content:flex-start"><button class="btn small" id="out">复制备份</button><button class="btn small line" id="in">用上面的内容恢复</button></div></article></div>`);
  $("#out").onclick = e => copy(JSON.stringify(st), e.target, "已复制");
  $("#in").onclick = e => { try { const x = JSON.parse($("#bk").value); if (x.v !== 1 || !x.g || !x.days) throw 0; if (e.target.dataset.sure) { st = Object.assign(blank(), x); save(); sea(); } else { e.target.dataset.sure = 1; e.target.textContent = "会覆盖现在的进度，再点一次确认"; } } catch { e.target.textContent = "内容不对，请重新粘贴"; } };
}

/* ---------- A4 单词纸 ---------- */
function buildPaper(d) {
  const P = $("#paper"), date = `${d.date.slice(0, 4)}年${cn(d.date)} ${week(d.date)}`, no = DAYS.indexOf(d) + 1, on = k => addDay(d.date, ROUNDS[k]);
  P.hidden = false; P.className = "measure"; P.style.zoom = 1;
  P.innerHTML = `<div class="sheet"><div class="cover"><div><h1>第 ${no} 天</h1><p>${date}<br>${d.words.length} 个词 · 本周在读${d.book}<br>学会一个词，就把它前面的气泡涂满</p></div>${lineWhale}</div>${waves}<div class="groups">${groupsHtml(d)}</div>
  <h2>七轮复习</h2><div class="rounds">${ROUNDS.map((_, k) => `<div style="border-top-color:${DEEP[k]}"><b>第 ${k + 1} 轮</b><span>${GAP[k]}</span><em>${cn(on(k))}</em><i class="box"></i></div>`).join("")}</div>
  <h2>今天打卡</h2><div class="sign"><div><i class="box"></i>新词学完</div><div><i class="box"></i>该复习的复习完</div><div class="wide">还没记牢的词<u></u></div><div>学生签名<u></u></div><div>老师签名<u></u></div><div class="stamp">老师盖章</div></div></div>
  <div class="sheet" id="rev"><div class="head"><b>复习页</b><span>${cn(d.date)}的 ${d.words.length} 个词 · 七轮都用这一页</span></div><div class="tip">沿虚线把右边折到背面，看单词说出全部意思，记得就打勾，记不得留空，再翻开核对。</div>
  <table><colgroup><col style="width:7mm"><col style="width:33mm">${'<col style="width:8.4mm">'.repeat(7)}<col></colgroup><tr><th></th><th>单词</th>${ROUNDS.map((_, k) => `<th class="tk" style="border-top:1.4mm solid ${DEEP[k]}">${k + 1}<small>${+on(k).slice(5, 7)}/${+on(k).slice(8)}</small></th>`).join("")}<th class="mean">意思</th></tr>
  ${d.words.map((w, i) => `<tr class="${!i || w.c !== d.words[i - 1].c ? "top" : ""}"><td class="no">${i + 1}</td><td class="en">${w.w}</td>${'<td class="tk"><i class="box"></i></td>'.repeat(7)}<td class="mean">${esc(gist(w)).replace(/\b(adj|adv|n|v)\. /g, "<i>$1.</i> ")}</td></tr>`).join("")}</table></div>`;
  const rev = P.querySelector("#rev"); let cols, ci = 2, col, c0 = "";
  const next = () => { if (++ci > 1) { const s = mk(`<div class="sheet"><div class="head"><b>单词与例句</b><span>没有注明出处的例句为自编</span></div><div class="cols"><div class="colm"></div><div class="colm"></div></div></div>`); rev.before(s); cols = s.querySelectorAll(".colm"); ci = 0; } col = cols[ci]; };
  next();
  d.words.forEach((w, i) => w.s.forEach((s, k) => {
    const nc = !k && w.c !== c0, build = cont => mk(`<div class="unit ${k === w.s.length - 1 ? "end" : ""}">${nc ? `<div class="concept">${w.c}</div>` : ""}${!k || cont ? `<div class="wh"><span class="en">${w.w}</span><span class="ipa">${cont ? "接上栏" : ipa(w)}</span><span class="no">${i + 1}</span></div>${cont ? "" : `<div class="der">${esc(w.der)}</div>`}` : ""}<div class="p">${w.s.length > 1 ? k + 1 + ". " : ""}${esc(s.p)}</div><div class="x en">${star(s.e)}</div><div class="z">${esc(s.z)}</div>${s.n || s.src ? `<div class="s">${s.n ? "知识点：" + esc(s.n) + "　" : ""}${s.src}</div>` : ""}</div>`);
    let u = build(false); col.append(u); if (col.scrollHeight > col.clientHeight + 1) { u.remove(); next(); u = build(k > 0); col.append(u); } if (nc) c0 = w.c;
  }));
  if (!ci) cols[1].append(mk(`<div class="note">笔记${"<i></i>".repeat(26)}</div>`));
  const all = P.querySelectorAll(".sheet"); all.forEach((s, i) => s.append(mk(`<div class="foot"><span>${NAME} · 第 ${no} 天</span><span>${i + 1} / ${all.length}</span></div>`)));
  P.className = ""; P.hidden = true; paperDay = d; return all.length;
}
const fit = () => { const w = document.documentElement.clientWidth; $("#paper").style.zoom = Math.min(1, (w - 32) / 794); $("#paper").hidden = view !== "paper" || w < 700; const r = $("#reader"); if (r) r.hidden = w >= 700; };
function paper() {
  if (!DAYS.length) return empty();
  const open = DAYS.filter((d, i) => d.date <= TODAY || !i), d = open.includes(paperDay) ? paperDay : open[open.length - 1], n = buildPaper(d);
  show(`<div class="papertools"><label>哪一天 <select>${open.map(x => `<option value="${x.date}" ${x === d ? "selected" : ""}>${cn(x.date)}</option>`).join("")}</select></label><span>A4 共 ${n} 页</span><button class="btn small" id="pr">打印</button></div><div class="study" id="reader" style="padding-bottom:16px">${d.words.map(w => `<article class="card">${wordCard(w)}</article>`).join("")}</div>`);
  $("#pr").onclick = () => print(); $(".papertools select").onchange = e => { paperDay = byDate(e.target.value); paper(); };
  document.querySelectorAll("#reader [data-say]").forEach((b, i) => b.onclick = () => speak(d.words[i].w)); fit();
}
addEventListener("resize", () => { if (view === "paper") fit(); });

/* ---------- 键盘 ---------- */
addEventListener("keydown", e => { if ($("#dlg").open || e.ctrlKey || e.metaKey || e.altKey || !/^[0-4]$/.test(e.key) || e.target.matches("textarea,select")) return; const b = document.querySelectorAll(".opt:enabled"); if (b.length) b[e.key === "0" ? 4 : e.key - 1]?.click(); });

/* ---------- 启动 ---------- */
if (DEMO) {
  $("#demo").hidden = false; $("#demo").innerHTML = `<span>体验模式：假装今天是 ${cn(TODAY)}，不计入正式进度</span><button id="d1">跳到下一天</button><button id="d2">清空体验</button><button id="d3">退出体验</button>`;
  $("#d1").onclick = () => location.search = "?today=" + addDay(TODAY, 1);
  $("#d2").onclick = () => { localStorage.removeItem(KEY); location.search = DAYS.length ? "?today=" + DAYS[0].date : ""; };
  $("#d3").onclick = () => location.href = location.pathname;
}
document.title = `${NAME} 单词海`;
if (DAYS.length) buildPaper(DAYS.filter(d => d.date <= TODAY).pop() || DAYS[0]);
go("today");
