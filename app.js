"use strict";
/* ---------- 学生网站 ---------- */
useSite(SITE);
const PRAISE = ["答对了", "记得很牢", "就是它", "漂亮", "稳稳的"];
const Q = new URLSearchParams(location.search), aDay = k => (Q.get(k) || "").match(/^\d{4}-\d\d-\d\d$/)?.[0];
DEMO = aDay("today") || null; TODAY = DEMO || REAL;
const ONLY = aDay("paper"); // ?paper=日期：只看那天的 A4 单词纸，后面加 &lines 就看那天“书里的句子”，不读也不写进度。老师网站用它显示原来的版式
const KEY = `${NAME}-${DEMO ? "demo" : "v1"}`;
st = blank();
if (!ONLY) try { st = tidy(Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}"))); } catch { }
function save() { if (ONLY) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { $("#say").textContent = "这个浏览器没能保存进度"; } }

function zoo() {
  const book = petPlan();
  if (book) {
    const all = parts(book), info = window.BOOKS?.[book], before = [...new Set(DAYS.filter(d => d.sea).map(d => d.book))].filter(b => b !== book && parts(b).some(x => x.own)), old = st.pets.map(n => PET[n]).filter(Boolean);
    show(`<div class="desk"><article class="page zoo"><div class="cover"><div><h1>${book}</h1><p>一章一位伙伴。每学完一小节，它升一级，留下一句话。<br>已经收到 ${all.filter(x => x.own).length} 句，一共 ${all.length} 句。</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}${bookMap(book)}${info?.note ? `<p class="hint">${info.note}</p>` : ""}${before.map(b => `<h2 class="bookname">${b}</h2>${bookMap(b)}`).join("")}${old.length ? `<section class="tier" style="--c:${DEEP[0]}"><h2>先来的伙伴</h2><div class="tank">${old.map(petCell).join("")}</div></section>` : ""}</article></div>`);
    return petClicks();
  }
  const size = albumSize();
  show(`<div class="desk"><article class="page zoo"><div class="cover"><div><h1>海洋伙伴图鉴</h1><p>遇到 ${st.pets.length} 位，一共 ${size} 位。每学会 ${PER} 个新词来一位。<br>${petNext()}</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}${album().map(({ layer, list }, i) => `<section class="tier" style="--c:${DEEP[[0, 2, 4, 6][i]]}"><h2>${layer} <span>${list.filter(p => st.pets.includes(p.name)).length} / ${list.length}</span></h2><div class="tank">${list.map(petCell).join("")}</div></section>`).join("")}</article></div>`);
  petClicks();
}

function hoard(book, n) { // 一只伙伴的宝藏：让它长大的词，一个词一颗珍珠
  const c = chapters(book).find(c => c.n === n), own = c.list.filter(x => x.own), k = own.reduce((a, x) => a + x.words.length, 0);
  show(`<div class="desk"><article class="page hoard"><div class="big">${medal(c)}</div><h1>${c.p.name}的宝藏</h1><p class="lead">它是你学会的 ${k} 个词养大的。</p>${own.map(x => `<section><p class="en">${esc(x.en)}</p><div class="pearls">${x.words.map(w => `<button data-d="${x.d.date}" data-t="${w.w}"><i class="pearl"></i><span class="en">${w.w}</span></button>`).join("")}</div></section>`).join("")}<div class="acts"><button class="btn small line" id="back">回到${book}</button></div></article></div>`);
  document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => peek(byDate(b.dataset.d), b.dataset.t, () => hoard(book, n), "回到宝藏"));
  $("#back").onclick = () => go("zoo"); scrollTo(0, 0);
}
const petCount = () => { const b = petPlan(), all = b && pals(b); return b ? `${all.filter(c => c.got).length} / ${all.length}` : `${st.pets.length} / ${albumSize()}`; };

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
function reward() {
  combo++;
  tone([[523, 587, 659, 784, 880, 1047][Math.min(combo, 6) - 1]]);
  navigator.vibrate?.(12);
  const w = $(".swim .whale"); if (w) { w.classList.remove("hop"); void w.getBoundingClientRect(); w.classList.add("hop"); }
  if (combo % 5 === 0) { bubbles(16); flash(`连对 ${combo} 个`); tone([659, 784, 1047]); }
  // 漂流瓶：什么时候来不固定，但每天最多两个，收齐为止
  st.dry++;
  const left = BOTTLES.map((_, i) => i).filter(i => !st.bottles.includes(i) && !/^(lapse|round)$/.test(BOTTLES[i][2])); // 忘记和每一轮的瓶子另有来的时候
  if (left.length && (D().b || 0) < 2 && st.dry > 4 && (Math.random() < .1 || st.dry >= 18)) { st.dry = 0; D().b = (D().b || 0) + 1; const i = left[Math.random() * left.length | 0]; st.bottles.push(i); st.at[i] = TODAY; return i; }
  return null;
}
function mine(i) { // 信里写这个学生自己的进展，只用真实记录，不提忘过什么：[英文, 中文]
  if (BOTTLES[i][2] !== "lapse") return null; const on = st.at[i] || TODAY, k = on === TODAY && toGo[i], n = DAYS.reduce((a, d) => a + (G(d).learned && G(d).learned <= on ? d.words.length : 0), 0), s = on === TODAY ? wholeCount() : 0; if (!n) return null;
  return [`${on === TODAY ? "So far you have" : "By the day this bottle came, you had"} learned <b>${n} words</b>${s ? ` and can write <b>${s} whole sentence${s > 1 ? "s" : ""}</b> on your own` : ""}.${k ? ` The one you just practised: <b>${k} review${k > 1 ? "s" : ""} to go</b>.` : ""}`, `${on === TODAY ? "到今天，你" : "这个瓶子漂来时，你"}已经学了 <b>${n} 个词</b>${s ? `，能自己写出 <b>${s} 句</b>完整的英文` : ""}。${k ? `刚练的这个，<b>还差 ${k} 次复习</b>。` : ""}`];
}
function letter(i, zh) { // 瓶子里的信：英文为主，点“中文”在原处换成中文
  const [t, x, kind, en = {}] = BOTTLES[i], m = mine(i), year = en.by?.match(/\d{4}$/)?.[0], hero = zh ? en.z || t : en.y || en.t || t, head = zh ? t : en.t || t, body = zh ? x : en.x || x, c = zh || !en.t ? "" : " en";
  return `<div class="shore s${i % 4}" aria-hidden="true">${bottle(kind)}<svg class="surf" viewBox="0 0 400 40" preserveAspectRatio="none"><path d="M0 16C34 4 66 4 100 16S166 28 200 16 266 4 300 16 366 28 400 16V40H0Z"/><path d="M0 26C34 16 66 16 100 26S166 36 200 26 266 16 300 26 366 36 400 26V40H0Z"/></svg></div>
  <div class="page2">${year ? `<span class="stamp" aria-hidden="true">${year}</span>` : ""}<h2 class="hero${c}">${esc(hero)}</h2>${m ? `<p class="mine${c}">${m[zh ? 1 : 0]}</p>` : ""}<p class="tale${c}">${hero === head ? "" : `<b>${esc(head)}${zh ? "。" : ". "}</b>`}${esc(body)}</p>${en.by ? `<small>${esc(en.by)}</small>` : ""}</div>`;
}
const toGo = {}; let adrift = [], tip = ""; // 漂来了还没收好的瓶子；tip：say 冒出一句话，open 打开了信
function drift(i, left) { // left：这个词或这一句还差几次复习
  if (left) toGo[i] = left; // 小瓶子停在顶栏，旁边冒出一句话；到下一题自己收起。已经放进观览室，不点开也不会丢
  adrift.unshift(i); tip = "say"; tone([784, 988]); floatTip(true); $("#say").textContent = "漂来一个瓶子";
}
function floatTip(fresh, zh) {
  $("#drift")?.remove(); if (!adrift.length) return; const i = adrift[0], [t, , kind, en = {}] = BOTTLES[i];
  const box = mk(`<aside id="drift" class="${tip}${fresh ? " fresh" : ""}"><button class="bob" aria-expanded="${tip === "open"}" aria-label="漂来的瓶子，${tip === "open" ? "收起" : "打开看看"}">${bottle(kind)}</button>${tip === "say" ? `<button class="puff"><span class="en">${esc(en.y || en.t || t)}</span><small>${esc(en.z || t)}</small></button>` : ""}${tip === "open" ? `<div class="note" role="region" aria-label="瓶子里的信">${letter(i, zh)}<div class="acts"><button class="btn small line" data-zh>${zh ? "English" : "中文"}</button><button class="btn small" data-x>收好</button></div></div>` : ""}</aside>`);
  const set = v => { tip = v; floatTip(); }; $("#bar .name").after(box);
  box.querySelector(".bob").onclick = () => set(tip === "open" ? "" : "open"); if (tip === "say") box.querySelector(".puff").onclick = () => set("open");
  if (tip !== "open") return; box.querySelector("[data-zh]").onclick = () => { floatTip(false, !zh); $("#drift [data-zh]").focus(); };
  box.querySelector("[data-x]").onclick = () => { adrift.shift(); set(""); }; box.onkeydown = e => { if (e.key === "Escape") set(""); };
}
function openBottle(i, solo, zh) { // 观览室里看瓶子，可以前后翻；solo 只看这一个
  const d = $("#dlg"), own = shelfOrder(), n = own.indexOf(i), kind = BOTTLES[i][2]; adrift = adrift.filter(x => x !== i); floatTip();
  d.innerHTML = `${letter(i, zh)}<small class="when">${KIND[kind][0]}${st.at[i] ? `，${cn(st.at[i])}捞到` : ""}</small><div class="acts">${solo || own.length < 2 ? "" : '<button class="btn small line" data-go="-1">上一个</button><button class="btn small line" data-go="1">下一个</button>'}<button class="btn small line" data-zh>${zh ? "English" : "中文"}</button><button class="btn small" data-x>关上</button></div>`;
  d.querySelector("[data-x]").onclick = () => d.close(); d.querySelector("[data-zh]").onclick = () => { openBottle(i, solo, !zh); d.querySelector("[data-zh]").focus(); };
  d.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { openBottle(own[(n + +b.dataset.go + own.length) % own.length]); d.querySelector(`[data-go="${b.dataset.go}"]`).focus(); });
  if (!d.open) d.showModal(); d.scrollTop = 0;
}
const shelfOrder = () => Object.keys(KIND).flatMap(k => BOTTLES.map((_, i) => i).filter(i => BOTTLES[i][2] === k && st.bottles.includes(i)));

/* ---------- 漂流瓶观览室 ---------- */
const COME = { lapse: "练习时会随机漂来", round: "例句第一次写对新的一轮时漂来" };
function room() {
  const shelf = k => { const all = BOTTLES.map((_, i) => i).filter(i => BOTTLES[i][2] === k), own = all.filter(i => st.bottles.includes(i));
    return `<section class="rack"><h2>${KIND[k][0]} <span>${own.length} / ${all.length}</span></h2><div class="racks">${own.map(i => `<button class="jar" data-b="${i}">${bottle(k)}<b class="${BOTTLES[i][3] ? "en" : ""}">${esc(BOTTLES[i][3]?.t || BOTTLES[i][0])}</b></button>`).join("")}${COME[k] ? own.length < all.length ? `<div class="jar no">${bottle(k)}<span>${COME[k]}</span></div>` : "" : all.slice(own.length).map(() => `<div class="jar no">${bottle(k)}<span>还在海上</span></div>`).join("")}</div></section>`; };
  show(`<div class="desk"><article class="page room"><div class="cover"><div><h1>漂流瓶观览室</h1><p>${st.bottles.length ? `收到 ${st.bottles.length} 个，还有 ${BOTTLES.length - st.bottles.length} 个在海上。点开瓶子就能看。` : "还没有收到瓶子。背单词、练例句时，都可能漂来一个。"}</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}${Object.keys(KIND).filter(k => BOTTLES.some(b => b[2] === k)).map(shelf).join("")}</article></div>`);
  document.querySelectorAll("[data-b]").forEach(b => b.onclick = () => openBottle(+b.dataset.b));
}

/* ---------- 页面框架 ---------- */
let view = "today", paperDay = null;
function bar() {
  const tabs = [["today", "今日"], ["paper", "单词纸"], ["room", "漂流瓶"], ["sea", "进度"]];
  $("#bar").innerHTML = `<span class="name">${NAME} 单词海</span><nav aria-label="页面">${tabs.map(([k, t]) => `<button data-v="${k}" ${k === (view === "zoo" ? "sea" : view) ? 'aria-current="page"' : ""}>${t}</button>`).join("")}</nav><button class="tool" id="snd" aria-pressed="${st.sound}">声音：${st.sound ? "开" : "关"}</button>`;
  $("#bar").querySelectorAll("[data-v]").forEach(b => b.onclick = () => go(b.dataset.v));
  $("#snd").onclick = () => { st.sound = !st.sound; save(); bar(); tone([659]); }; floatTip();
}
function show(html, busy = false) {
  voice = null; hush(); cool(); document.body.classList.toggle("busy", busy); $("#paper").hidden = true;
  tip = ""; $("#app").innerHTML = html; bar(); scrollTo(0, 0); $("#app").focus({ preventScroll: true });
}
function go(v) { view = v; S = null; combo = 0; ({ today: home, paper, room, sea, zoo })[v](); }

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
  let tasks = due.map((d, i) => `<div class="task"><div><b>复习 ${cn(d.date)}的 ${d.words.length} 个词</b><small>${more(ROUNDS.length - G(d).rounds.length)}${Object.keys(G(d).cur).length ? `，已完成 ${Object.keys(G(d).cur).length} 个` : ""}</small></div><button class="btn small ${i ? "line" : ""}" data-r="${d.date}">开始复习</button></div>`).join("");
  if (nw) { const k = Object.keys(G(nw).known).length; tasks += `<div class="task"><div><b>学 ${nw.words.length} 个新词</b><small>${k ? `已学会 ${k} 个` : "分四小段，每段学完马上测"}</small></div><button class="btn small ${due.length ? "line" : ""}" id="learn">${k ? "接着学" : "开始学"}</button></div>`; }
  if (before) tasks = `<div class="task"><div><b>${cn(DAYS[0].date)}开始第一天</b><small>可以先体验一遍，不计入正式进度</small></div><button class="btn small" id="try">先体验</button></div>`;
  else if (!due.length && !nw) tasks = `<div class="task"><div><b class="fin">${t.done ? "今天的任务都完成了" : "今天没有安排"}</b><small>${nextUp()}</small></div>${t.done ? `<button class="btn small line" id="again">${SEND}</button>` : ""}</div>`;
  const dr = before ? [] : drillToday(), dl = dayLog(TODAY);
  if (!before && !due.length && !nw && !t.done && t.n + t.r) tasks = `<div class="task"><div><b class="fin">今天的单词都练完了</b><small>可以打卡了</small></div><button class="btn small ${dr.length ? "line" : ""}" id="done">打卡</button></div>`;
  if (dr.length || dl[0]) tasks += `<div class="task"><div><b class="${dr.length ? "" : "fin"}">${dr.length ? `练 ${dr.length} 句例句` : `例句${drillLine(dl)}`}</b><small>${dr.length ? `${dl[0] ? `今天已练 ${dl[0]} 句。` : "看中文写英文。"}没练完也能打卡` : "明天接着练"}</small></div>${dr.length ? `<button class="btn small ${due.length || nw ? "line" : ""}" id="drill">${dl[0] ? "接着练" : "开始练"}</button>` : ""}</div>`;
  const at = drillStages(), begun = at.reduce((a, b) => a + b);
  const n = s.total + (t.done ? 0 : 1);
  show(`<div class="desk home"><article class="page"><div class="cover"><div><h1>第 ${n} 天</h1><p>${cn(TODAY)} ${week(TODAY)}${EXAM ? `<br>距考试约 ${gapDay(TODAY, EXAM)} 天` : ""}<br>本周在读${shown.book}</p></div>${whale("#4D6BFE", "#3350DB", true)}</div>${waves}
  ${tasks}<div class="groups">${groupsHtml(shown, "button")}</div></article>
  <aside class="rail"><section class="sea"><span>今天潜到</span><b>${did * 10} 米</b><span>${left ? `还差 ${left} 个词到底` : did ? "到底了" : ""}</span><i class="rope"></i><div class="whalepos">${whale("#A9BDFF", "#7F9BFF")}</div></section>
  <section class="plain"><h3>连续打卡 <span>${s.n} 天</span></h3><p>${s.pass ? `有 ${s.pass} 张休息券，漏一天不会断。` : "每连续 7 天得一张休息券，漏一天也不会断。"}</p></section>
  ${begun ? `<section class="plain"><h3>例句 <span>记住 ${at[5]} 句</span></h3><p>开始练了 ${begun} 句，能整句默写 ${wholeCount()} 句。</p><button class="btn small line" id="tosea">看走到哪里</button></section>` : ""}
  <section class="plain"><h3>海洋伙伴 <span>${petCount()}</span></h3><p>${petNext()}</p>${petShelf(6)}<button class="btn small line" id="tozoo">${petPlan() ? "看这本书的梳理" : "看图鉴"}</button></section>
  <section class="plain"><h3>漂流瓶 <span>${st.bottles.length} / ${BOTTLES.length}</span></h3><p>背单词、练例句时会不定时漂来。</p><button class="btn small line" id="toroom">去观览室</button></section></aside></div>`);
  const w = $(".sea .whale"); w.style.top = "14px"; requestAnimationFrame(() => requestAnimationFrame(() => w.style.top = 14 + pct * 160 + "px"));
  document.querySelectorAll("[data-r]").forEach(b => b.onclick = () => startReview(byDate(b.dataset.r)));
  document.querySelectorAll("[data-w]").forEach(b => b.onclick = () => peek(shown, b.dataset.w));
  $("#toroom").onclick = () => go("room"); $("#tozoo").onclick = () => go("zoo"); petClicks();
  if ($("#learn")) $("#learn").onclick = () => startLearn(nw);
  if ($("#drill")) $("#drill").onclick = startDrill; if ($("#done")) $("#done").onclick = finish; if ($("#tosea")) $("#tosea").onclick = () => go("sea");
  if ($("#again")) $("#again").onclick = e => share(e.target);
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

/* ---------- 学习和复习 ---------- */
let S = null;
const swim = (a, i, n) => `<div class="swim"><div class="row"><span>${a}</span><span>${i} / ${n}</span></div><div class="track"><div class="fill" style="width:${i / n * 100}%"></div><div style="position:absolute;left:clamp(30px,${i / n * 100}%,calc(100% - 20px))">${whale()}</div></div></div>`;
const canSpeak = "speechSynthesis" in window, canSay = SITE.voice || canSpeak; let voice, clip = new Audio(), ready = new Map();
/* 录音放在 audio 文件夹，文件名由文字算出来：句子一改，旧录音就对不上，不会读错。备词\录音.py 也用下面这一行 */
const clipName = t => [2166136261, 5381].map(h => { for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, "0"); }).join("");
const clipUrl = t => `audio/${clipName(t)}.mp3`;
function warm() { // 先把这一页要用的录音取来，点了马上出声
  if (SITE.voice) document.querySelectorAll("#app [data-say], #app [data-sx]").forEach(b => { const t = lineOf(b), m = ready; if (!m.has(t)) { m.set(t, ""); fetch(clipUrl(t)).then(r => r.ok ? r.blob() : null).then(x => { if (x && m === ready) m.set(t, URL.createObjectURL(x)); }).catch(() => { }); } });
}
function cool() { ready.forEach(u => u && URL.revokeObjectURL(u)); ready = new Map(); }
const lineOf = b => b.dataset.say || b.closest(".ex").querySelector(".x").textContent;
function speak(text, b) { // 先放录好的；没有录音或放不出来，再用设备的朗读
  hush(); if (!SITE.voice) return synth(text, b);
  const me = voice = {}; let done = false; const fail = () => { if (done || voice !== me) return; done = true; clip.pause(); synth(text, b); };
  clip.src = ready.get(text) || clipUrl(text); clip.onplaying = () => done = true; clip.onerror = fail; clip.play().catch(fail); setTimeout(fail, 5000);
}
function hush() { clip.pause(); if (canSpeak && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); }
function synth(text, b) { // 浏览器自带的朗读。先用好听的声音，读不出来就换成设备里自带的，再不行才在按钮上说明
  const all = !canSpeak ? [] : speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)), best = l => ["en-GB", "en-US", "en"].map(k => l.find(v => v.lang.replace("_", "-").startsWith(k))).find(Boolean);
  const own = best(all.filter(v => v.localService)), tries = [best(all), own].filter((v, i, a) => v && a.indexOf(v) === i); if (!tries.length) tries.push(null);
  const old = b.textContent, me = voice = {}, no = () => { b.textContent = "没有声音，稍后再试"; b.disabled = true; setTimeout(() => { b.textContent = old; b.disabled = false; }, 3000); };
  if (!canSpeak) return no();
  const go1 = () => {
    if (voice !== me) return; if (!tries.length) return no();
    const v = tries.shift(), u = me.u = new SpeechSynthesisUtterance(text); let on = false, over = false; u.lang = v ? v.lang : "en-GB"; if (v) u.voice = v; u.rate = .9;
    const next = () => { if (over || voice !== me) return; over = true; hush(); setTimeout(go1, 150); };
    u.onstart = () => on = true; u.onend = () => over = true; u.onerror = next;
    speechSynthesis.speak(u); setTimeout(() => { if (!on) next(); }, 3000);
  };
  const busy = speechSynthesis.speaking || speechSynthesis.pending; hush(); busy ? setTimeout(go1, 150) : go1();
}
/* 例句的三种看法：都显示、看中文想英文、看英文想中文。选了就一直用，刷新后回到都显示 */
const LOOKS = [["all", "都显示"], ["zh", "看中文想英文"], ["en", "看英文想中文"]]; let look = "all";
const lookBar = (now = look) => `<div class="looks" role="group" aria-label="例句怎么看">${LOOKS.map(([k, t]) => `<button data-lk="${k}" aria-pressed="${k === now}">${t}</button>`).join("")}</div>`;
const sentence = s => `<button class="veil ve" data-open>先想英文，再点开</button><div class="x en" tabindex="-1">${star(s.e)}</div><button class="veil vz" data-open>先想中文，再点开</button><div class="z" tabindex="-1">${esc(s.z)}</div>`;
const sayIt = canSay ? '<button class="say" data-sx>朗读例句</button>' : "";
const mean = p => `<span class="mean">${esc(p).replace(/（[^）]*[A-Za-z~][^）]*）/g, m => `<span class="enp">${m}</span>`)}</span><span class="hid">这个意思先遮住</span>`; // 看中文想英文时，括号里的英文也遮住
function wordCard(w, bar = true, now = look) {
  const wide = innerWidth >= 900 || now !== "all";
  return `<div class="wc" data-look="${now}"><div class="wordline"><h1 class="en">${w.w}</h1><span class="ipa">${ipa(w)}</span>${canSay ? `<button class="btn small line" data-say="${w.w}">朗读</button>` : ""}<button class="veil vw" data-word>单词也先遮住，点开看</button></div><div class="der">${esc(w.der)}</div>${bar ? lookBar(now) : ""}<div class="senses">${w.s.map((s, i) => `<details class="ex" ${wide || !i ? "open" : ""}><summary>${w.s.length > 1 ? `<span class="nth">${i + 1}.</span>` : ""}${mean(s.p)}</summary>${sentence(s)}${s.n || s.src ? `<div class="s">${s.n ? "知识点：" + esc(s.n) + "　" : ""}${s.src}</div>` : ""}${sayIt}</details>`).join("")}</div></div>`;
}
function setLook(k) { // 再点一次同一种，就重新遮住
  look = k; document.querySelectorAll("[data-lk]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lk === k));
  document.querySelectorAll("[data-look]").forEach(c => { c.dataset.look = k; c.classList.remove("seen"); c.querySelectorAll(".ex").forEach(x => { x.classList.remove("open"); if (k !== "all") x.open = true; }); if (c.matches(".ex")) c.classList.remove("open"); });
  if (view === "paper") fit();
}
addEventListener("click", e => {
  const b = e.target.closest?.("[data-lk],[data-say],[data-sx],[data-open],[data-word]"); if (!b) return; const d = b.dataset;
  if ("lk" in d) { hush(); setLook(d.lk); }
  else if ("say" in d || "sx" in d) speak(lineOf(b), b);
  else { const x = b.closest(".ex"); b.closest(".wc")?.classList.add("seen"); if (x) { x.classList.add("open"); x.querySelector(b.matches(".ve") ? ".x" : ".z").focus({ preventScroll: true }); } }
});
function peek(d, name, back = () => go("today"), label = "回到今日") {
  const w = d.words.find(x => x.w === name);
  show(`<div class="study"><article class="card">${wordCard(w)}</article></div><div class="dock"><button class="btn" id="ok">${label}</button></div>`, true);
  $("#ok").onclick = back; warm();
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
  show(`<div class="study">${swim(w.c, S.i + 1, S.words.length)}<article class="card">${wordCard(w, true, "all")}</article><button class="quit">先停一下，进度会保留</button></div><div class="dock"><button class="btn" id="ok">${last ? `测一测这 ${S.words.length} 个` : "下一个词"}</button></div>`, true);
  $(".quit").onclick = () => go("today");
  $("#ok").onclick = () => { if (last) quiz(S.words); else { S.i++; learnCard(); } }; warm();
}
function startReview(d) { S = { kind: "review", d }; quiz(d.words.filter(w => !G(d).cur[w.w])); }
function quiz(words) { S.q = shuffle(words); S.n = words.length; S.ok = 0; S.tried = {}; combo = 0; question(); }

const hint = w => gist(w).replace(/（[^）]*[a-z~][^）]*）/g, ""); // 选项里去掉英文，免得泄题
const bigrams = s => { const h = s.replace(/[^\u4e00-\u9fff]/g, " "), r = new Set(); for (let i = 0; i < h.length - 1; i++) if (!/\s/.test(h.slice(i, i + 2))) r.add(h.slice(i, i + 2)); return r; };
function options(w) { // 干扰项不选意思有重叠的词，避免出现两个都对
  const mine = bigrams(gist(w)), ok = [], rest = [];
  for (const x of shuffle(S.d.words)) if (x !== w) ([...bigrams(gist(x))].some(b => mine.has(b)) ? rest : ok).push(x);
  return shuffle([w, ...[...ok, ...rest].slice(0, 3)]);
}
function question() {
  const w = S.q[0], opts = options(w), title = S.kind === "learn" ? w.c + "，小测" : `${cn(S.d.date)}的词，${more(ROUNDS.length - G(S.d).rounds.length)}`;
  show(`<div class="study">${swim(title, S.ok, S.n)}<article class="card"><div class="ask"><h1 class="en">${w.w}</h1><span class="ipa">${ipa(w)}</span></div><div class="opts">${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(hint(o))}</button>`).join("")}<button class="opt" data-i="-1">想不起来</button></div><div id="fb"></div></article><button class="quit">先停一下，进度会保留</button></div>`, true);
  $(".quit").onclick = () => go("today");
  document.querySelectorAll(".opt").forEach(b => b.onclick = () => answer(w, opts, +b.dataset.i));
}
function answer(w, opts, i) {
  const right = opts[i] === w, first = !S.tried[w.w], t = D(); let got = null;
  S.tried[w.w] = 1; S.q.shift();
  document.querySelectorAll(".opt").forEach(b => { b.disabled = true; const k = +b.dataset.i; if (opts[k] === w) b.classList.add("right"); else if (k === i) b.classList.add("miss"); });
  if (first) { t.tot++; if (right) t.ok++; else { st.wrong[w.w] = (st.wrong[w.w] || 0) + 1; if (!t.hard.includes(w.w)) t.hard.push(w.w); got = lapse(); } }
  if (right) {
    S.ok++; if (S.kind === "learn") { G(S.d).known[w.w] = 1; t.n++; meet(); } else { G(S.d).cur[w.w] = 1; t.r++; }
    $(".swim .fill").style.width = S.ok / S.n * 100 + "%"; $(".swim .row span:last-child").textContent = `${S.ok} / ${S.n}`; $(".swim .track > div:last-child").style.left = `clamp(30px,${S.ok / S.n * 100}%,calc(100% - 20px))`;
    got = reward();
  } else { combo = 0; S.q.splice(Math.min(3, S.q.length), 0, w); }
  save();
  const s = w.s[Math.random() * w.s.length | 0], word = right ? PRAISE[Math.random() * PRAISE.length | 0] : "没关系，过一会儿再见它一次";
  $("#fb").innerHTML = `<div class="fb"><strong class="${right ? "g" : "b"}">${word}</strong><div class="ex" data-look="${right ? look : "all"}">${sentence(s)}${sayIt}</div>${lookBar(right ? look : "all")}</div>`; $("#say").textContent = word; warm();
  $("#app").append(mk(`<div class="dock"><button class="btn" id="ok">继续</button></div>`));
  const on = () => S.q.length ? question() : endQuiz(); $("#ok").onclick = on; $("#ok").focus({ preventScroll: true }); if (got !== null) drift(got, ROUNDS.length - (S.kind === "learn" ? 0 : G(S.d).rounds.length + 1));
  const r = $("#fb").getBoundingClientRect(); if (r.bottom > innerHeight - 90) scrollBy({ top: r.bottom - innerHeight + 100, behavior: "smooth" });
}
function endQuiz() {
  tone([523, 659, 784, 1047]); bubbles(22);
  if (S.kind === "learn") {
    const c = S.words[0].c, k = Object.keys(G(S.d).known).length;
    const x = parts().find(x => x.d === S.d && x.c === c && x.own), end = !S.blocks.length;
    if (end && !x) return nextBlock();
    if (end) { G(S.d).learned = TODAY; save(); }
    if (x) { const t = chapterOf(x); return stage(!t.p ? `“${c}”学完了` : t.got > 1 ? `${t.p.name}升到 ${t.got} 级` : `${t.p.name}来了`, "", end ? "继续" : `接着学“${S.blocks[0][0].c}”`, nextBlock, `<div class="big">${medal(t)}</div>`, `${stars(t)}<div class="partcard">${partText(x)}</div><p class="whyit">${x.d.book}${chName(t)}</p>`); }
    return stage(`“${c}”学完了`, `潜到 ${D().n * 10 + D().r * 10} 米。这一天的新词学会了 ${k} / ${S.d.words.length} 个。`, `接着学“${S.blocks[0][0].c}”`, nextBlock);
  }
  const g = G(S.d); g.rounds.push(TODAY); g.cur = {}; save(); const k = g.rounds.length;
  stage(k === 7 ? "这组词沉到海底了" : `这组词沉到第 ${k} 层`, k === 7 ? `${cn(S.d.date)}的 ${S.d.words.length} 个词，七轮复习全部完成。` : `${more(ROUNDS.length - k)}，下次在 ${cn(dueDate(S.d))}。`, "继续", afterTask);
}
function stage(h, p, btn, f, pic, more = "") { show(`<div class="study"><article class="card stage">${pic || whale("#4D6BFE", "#3350DB", true)}<h1>${h}</h1>${p ? `<p>${p}</p>` : ""}${more}</article><button class="quit">回到今日，先休息一下</button></div><div class="dock"><button class="btn" id="ok">${btn}</button></div>`, true); $("#ok").onclick = f; $(".quit").onclick = () => go("today"); }
function afterTask() {
  S = null; if (dueGroups().length || newGroup()) return go("today"); const n = D().done ? 0 : drillToday().length; if (!n) return finish();
  stage("单词都练完了", `还有 ${n} 句例句，看中文写英文。今天不练也能打卡。`, "练例句", startDrill); $(".quit").textContent = "先打卡，例句以后再练"; $(".quit").onclick = finish;
}

/* ---------- 例句练习：看中文写英文，提示一轮比一轮少 ---------- */
const plain = s => s.replace(/\*/g, ""), wordsOf = s => s.replace(/[‘’]/g, "'").replace(/[-–—]/g, " ").split(/\s+/).map(w => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "")).filter(Boolean);
const same = w => w.toLowerCase().replace(/our/g, "or").replace(/is(e|ed|es|ing|ation|ations)$/, "iz$1").replace(/(.{3}[aeiou]l)l(ed|ing|er|ment|ments|s)?$/, "$1$2").replace(/([^aeiou])re$/, "$1er").replace(/([^aeiou])red$/, "$1ered").replace(/^grey/, "gray").replace(/programme/, "program"); // 英式、美式拼写都算对
function near(a, b) { // 只差一个字母，或者两个相邻字母写反
  a = a.toLowerCase(); b = b.toLowerCase(); if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++; let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j); return x.length < 2 && y.length < 2 || x.length === 2 && x === y[1] + y[0];
}
function compare(mine, want) { // 把学生写的和原句逐词对齐；ok 对，near 拼写差一点，miss 错或漏，more 多写
  const a = wordsOf(mine), b = wordsOf(want), cost = (x, y) => same(x) === same(y) ? 0 : near(x, y) ? .4 : 1, T = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i ? j ? 0 : i : j));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) T[i][j] = Math.min(T[i - 1][j - 1] + cost(a[i - 1], b[j - 1]), T[i - 1][j] + 1, T[i][j - 1] + 1);
  const A = a.map(w => [w, "more"]), W = b.map(w => [w, "miss"]); let i = a.length, j = b.length, bad = 0;
  while (i || j) {
    if (i && j && Math.abs(T[i][j] - T[i - 1][j - 1] - cost(a[i - 1], b[j - 1])) < 1e-9) { const c = cost(a[i - 1], b[j - 1]), k = !c ? "ok" : c < 1 ? "near" : "miss"; A[i - 1][1] = W[j - 1][1] = k; if (k === "miss") bad++; i--; j--; }
    else { bad++; if (i && Math.abs(T[i][j] - T[i - 1][j] - 1) < 1e-9) i--; else j--; }
  }
  return { A, W, bad };
}
function blanks(x, l) { // 这一轮要写的几段；整句默写时返回 null
  const e = plain(x.s.e); if (l > 2) return null;
  if (!l) { const [a, w] = x.s.e.split("*"); return [[a.length, w]]; }
  return (l === 1 ? [x.chunk] : x.hide).map(t => [e.indexOf(t), t]).sort((a, b) => a[0] - b[0]);
}
function judge(x, l, got) {
  const want = blanks(x, l)?.map(b => b[1]) || [plain(x.s.e)], cmp = want.map((t, i) => compare(got[i] || "", t)), typed = wordsOf(got.join(" ")).join("").length > 1;
  let right = cmp.every(c => !c.bad && c.W.every(w => w[1] === "ok"));
  if (l > 2) { // 整句：关键搭配要对，其余最多错两个词，短句最多一个
    const W = cmp[0].W, c = wordsOf(x.chunk), at = W.findIndex((_, i) => c.every((w, k) => W[i + k]?.[0] === w));
    right = cmp[0].bad <= (W.length > 10 ? 2 : 1) && W.slice(at, at + c.length).every(w => w[1] !== "miss");
  }
  const all = cmp.flatMap(c => c.W); return { right, typed, cmp, half: all.filter(w => w[1] !== "miss").length / all.length };
}
const marks = list => list.map(([w, k]) => k === "ok" ? esc(w) : `<${k === "near" ? "u" : "mark"}>${esc(w)}</${k === "near" ? "u" : "mark"}>`).join(" ");
/* 没想起来时说的话：[题目, 说明, 出处]。只写有研究支持的 */
const CHEER = [["离记住又近了一步", "你先想了一遍，再看答案。比起直接看答案，这样记得更牢。", "科内尔、海斯和比约克，2009"], ["不是从零开始", "学过的内容，再学一遍比第一次省工夫。", "艾宾浩斯，1885"], ["错得有用", "先答错，再得到纠正，对学习有好处。", "梅特卡夫，2017"], ["想得吃力，正是练它的好时候", "快想不起来的时候再想起，会存得更牢。", "比约克夫妇，1992，记忆的两种强度理论"]];
function cheer(r, out, l) {
  if (!r.typed) return ["先看看答案", "下次试着写一点。写错也没关系，先试再看答案，比直接看答案记得牢。", "科内尔、海斯和比约克，2009"];
  if (out.down) return ["下次多给你一点提示", "提示先多后少，直到自己写出来。研究里也这样帮人记住很难的词。", "费克特和本杰明，2018"];
  if (l === 4) return ["只差最后一次复习", "前面四轮没有白练。学过的内容，再学一遍比全新的快。", "纳尔逊，1978"];
  if (r.half >= .5) return ["就差一点", "你已经想起了一大半。差一点想起来的时候，人往往还记得它的一部分。", "布朗和麦克尼尔，1966"];
  return CHEER[S.cheer++ % CHEER.length];
}
const more = n => `还差 ${n} 次复习`;
const jarsOf = kind => BOTTLES.map((_, i) => i).filter(i => BOTTLES[i][2] === kind);
function takeJar(i) { if (i === undefined || st.bottles.includes(i)) return null; st.bottles.push(i); st.at[i] = TODAY; return i; }
function lapse() { // 单词和例句没想起来的次数攒够了，随机漂来一个：头两个攒 5 到 10 次，以后攒 15 到 40 次；每天最多一个
  const all = jarsOf("lapse"), own = all.filter(i => st.bottles.includes(i)), [min, max] = own.length < 2 ? [5, 10] : [15, 40];
  st.ms = (st.ms || 0) + 1; if (st.ms < min || st.ms < max && Math.random() > 1.5 / min || own.some(i => st.at[i] === TODAY)) return null;
  st.ms = 0; return takeJar(all.find(i => !own.includes(i)));
}
function startDrill() { S = { kind: "drill", q: shuffle(drillToday()), i: 0, cheer: Math.random() * 4 | 0, was: [...dayLog(TODAY)] }; if (!S.q.length) return go("today"); drillCard(); }
function drillCard(again = false) {
  const x = S.q[S.i], l = again ? S.l : st.dr[x.k]?.l || 0, e = plain(x.s.e), bl = blanks(x, l), box = i => `<input class="gap en" aria-label="第 ${i + 1} 处空" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">`;
  S.l = l; let body = "", p = 0; bl?.forEach(([at, t], i) => { body += esc(e.slice(p, at)) + box(i); p = at + t.length; }); if (bl) body += esc(e.slice(p));
  show(`<div class="study">${swim(again ? "再写一遍" : `例句，${more(5 - l)}`, S.i + 1, S.q.length)}<article class="card"><form id="dr"><p class="zh">${esc(x.s.z)}</p>${bl ? `<div class="cloze en">${body}</div>` : '<textarea class="whole en" aria-label="写出整句英文" placeholder="写出整句英文" lang="en" rows="3" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>'}<div class="acts" style="margin-top:22px"><button class="btn">写好了</button></div></form>${again ? "" : '<div class="acts"><button class="quit" id="no">想不起来，看答案</button></div>'}</article><button class="quit" id="stop">先停一下，进度会保留</button></div>`, true);
  const send = () => again ? drillAgain(x) : drillAnswer(x, l), f = $("#dr"), one = f.querySelector("input,textarea");
  f.onsubmit = ev => { ev.preventDefault(); send(); }; if ($("#no")) $("#no").onclick = send; $("#stop").onclick = () => go("today");
  f.onkeydown = ev => { if (ev.key !== "Enter" || ev.isComposing || ev.target.matches("button")) return; ev.preventDefault(); const all = [...f.querySelectorAll("input")], n = all[all.indexOf(ev.target) + 1]; n && !n.value ? n.focus() : send(); };
  if (matchMedia("(pointer:fine)").matches || again) one.focus({ preventScroll: true });
}
const typedNow = () => [...document.querySelectorAll("#dr input,#dr textarea")].map(b => b.value);
const steps = (l, ok) => `<ol class="steps" aria-label="这一句的 5 轮">${STEPS.map((t, i) => `<li data-n="${i + 1}" class="${i < l || ok && i === l ? "done" : i === l + (ok ? 1 : 0) ? "now" : ""}">${t}</li>`).join("")}</ol>`;
function answerBox(x, r) {
  const mine = r.cmp.map(c => marks(c.A)).join(" … ");
  return `<p class="zh">${esc(x.s.z)}</p><div class="both"><div class="${r.right ? "r" : ""}"><small>你写的</small><span class="en">${r.typed ? mine : "没有写"}</span></div><div class="r"><small>原句</small><span class="en">${star(x.s.e)}</span></div></div>${canSay ? `<button class="say" data-say="${esc(plain(x.s.e))}">朗读例句</button>` : ""}`;
}
function drillAnswer(x, l) {
  const r = judge(x, l, typedNow()), out = drillMark(x.k, r.right), left = 4 - l; let jar;
  if (r.right) { tone(l > 2 ? [659, 784, 1047] : [784]); if (out.back || l > 2) bubbles(16); jar = takeJar(jarsOf("round")[l]); } else jar = lapse();
  save();
  const [h, p, by] = r.right ? [l > 3 ? "这一句记住了" : l > 2 ? "整句写出来了" : PRAISE[Math.random() * PRAISE.length | 0], r.cmp.some(c => c.W.some(w => w[1] === "near")) ? "画线的词拼写差一点，看一眼原句。" : "", ""] : cheer(r, out, l);
  const go2 = r.right ? l > 3 ? "5 次复习全部完成，以后不用再练。" : `第 ${l + 1} 轮完成，${more(left)}。下次在 ${cn(st.dr[x.k].d)}。` : out.down ? "明天接着练这一句，会多给一点提示。" : left ? `明天写对，就只差 ${left} 次复习。` : "明天写对，这一句就复习完了。";
  show(`<div class="study">${swim(`例句，第 ${l + 1} 轮`, S.i + 1, S.q.length)}<article class="card">${answerBox(x, r)}<div class="near ${r.right ? "ok" : ""}"><h2>${h}</h2>${p ? `<p>${p}</p>` : ""}${by ? `<small>${by}</small>` : ""}</div>${steps(out.down ? l - 1 : l, r.right)}<p class="nextup">${go2}</p></article></div><div class="dock"><button class="btn" id="ok">${r.right ? S.i + 1 < S.q.length ? "下一句" : "看看今天练得怎样" : "盖住答案再写"}</button></div>`, true);
  $("#say").textContent = h; warm(); $("#ok").onclick = () => r.right ? drillNext() : drillCard(true);
  $("#ok").focus({ preventScroll: true }); if (jar !== null) drift(jar, 5 - st.dr[x.k].l);
}
function drillAgain(x) { // 当场重写一遍，不计分
  const r = judge(x, S.l, typedNow());
  show(`<div class="study">${swim("再写一遍", S.i + 1, S.q.length)}<article class="card">${answerBox(x, r)}<div class="near ${r.right ? "ok" : ""}"><h2>${r.right ? "写出来了" : "再看一眼原句"}</h2><p>明天再见它一次。</p></div></article></div><div class="dock"><button class="btn" id="ok">${S.i + 1 < S.q.length ? "下一句" : "看看今天练得怎样"}</button></div>`, true);
  if (r.right) tone([784]); warm(); $("#ok").onclick = drillNext; $("#ok").focus({ preventScroll: true });
}
function drillNext() { if (++S.i < S.q.length) return drillCard(); drillEnd(); }
function drillEnd() {
  const l = dayLog(TODAY), rows = [[l[4], "句记住了，不用再练"], [l[3], "句第一次整句默写出来"], [l[0] - l[1], "句写对，走完了一轮"], [l[1], "句明天接着练"]].filter(x => x[0]);
  tone([523, 659, 784, 1047]); bubbles(22);
  show(`<div class="study"><article class="card"><h1 class="rt">今天练了 ${l[0]} 句</h1><ul class="gain">${rows.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join("")}</ul><h2>你的例句走到哪里了</h2>${drillPanel(true)}</article></div><div class="dock"><button class="btn" id="ok">${dueGroups().length || newGroup() ? "回到今日" : "去打卡"}</button></div>`, true);
  whyWire(); $("#ok").onclick = () => { S = null; dueGroups().length || newGroup() ? go("today") : finish(); };
}
const whyWire = () => document.querySelectorAll("[data-why]").forEach(b => b.onclick = () => { const i = jarsOf("round")[+b.dataset.why]; if (i !== undefined) openBottle(i, true); });

/* ---------- 打卡 ---------- */
function report() { // 发给老师的整条消息：今天的情况，加一个带进度的链接。同一次打开里反复点，消息不变
  const t = D(), s = streak(), key = JSON.stringify([st.g, st.days, st.pets, st.bottles, st.dr, st.sl]), l = dayLog(TODAY);
  if (report.key !== key) { const p = pack(); markSent(p); try { localStorage.setItem(KEY + "-sent", JSON.stringify(SENT)); } catch { } report.key = key; report.code = p.code; }
  const text = t.done ? `${NAME} ${cn(TODAY)}打卡\n新词 ${t.n} 个，复习 ${t.r} 个\n一次答对 ${t.ok} / ${t.tot}\n连续打卡 ${s.n} 天${t.hard.length ? "\n没记牢：" + t.hard.join(", ") : ""}` : `${NAME} ${cn(TODAY)}的进度\n学会 ${learned()} 个词，今天还没打卡`;
  return `${text}${l[0] ? `\n例句：${drillLine(l, wholeCount())}` : ""}\n进度：${siteUrl("teacher")}#${student}/${report.code}`;
}
const SEND = IN_WX ? "复制打卡，发给老师" : "分享给老师";
async function share(btn) { // 先复制好，再弹出系统的分享菜单；没有分享菜单的浏览器直接去微信粘贴
  const text = report(); await copy(text, btn, IN_WX ? "已复制，回到聊天里粘贴给老师" : "已复制，去微信粘贴给老师");
  if (navigator.share && matchMedia("(pointer:coarse)").matches) try { await navigator.share({ text }); btn.textContent = "已分享，再分享一次"; } catch { }
}
function finish() {
  const t = D(), fresh = !t.done;
  if (fresh) { t.done = true; meet(); save(); }
  const got = parts().filter(x => x.own && G(x.d).learned === TODAY), came = got.length ? [] : st.pets.filter(x => st.met[x] === TODAY && !petPlan()).map(x => PET[x]).filter(Boolean);
  navigator.storage?.persist?.().catch(() => { }); // 请浏览器不要自动清掉进度
  const s = streak(), pct = t.tot ? Math.round(t.ok / t.tot * 100) : 100;
  show(`<div class="study"><article class="card stage"><h1>今天到底了</h1><p>连续打卡 ${s.n} 天${s.n && s.n % 7 === 0 ? "，得到一张休息券" : ""}</p>${came.length ? `<div class="come">${came.map(p => `<div class="newpet">${p.svg}</div>`).join("")}</div><p><b>${came.map(p => p.name).join("、")}</b>来和你做伴，这是第 ${st.pets.length} 位</p>` : got.length ? `<div class="come pals">${[...new Set(got.map(x => x.ch))].map(n => chapters(got[0].d.book).find(c => c.n === n)).filter(c => c.p).map(palCell).join("")}</div><p>今天梳理了${got[0].d.book}的 ${got.length} 个小节</p>` : whale("#4D6BFE", "#3350DB", true)}<p>${petNext()}</p>
  <div class="stats"><div><b>${t.n}</b><span>学会新词</span></div><div><b>${t.r}</b><span>复习旧词</span></div><div><b>${pct}%</b><span>一次答对</span></div></div>
  ${dayLog(TODAY)[0] ? `<p>例句${drillLine(dayLog(TODAY), wholeCount())}</p>` : ""}<p>${nextUp()}</p>${t.hard.length ? `<div class="msg">没记牢：${t.hard.map(esc).join(", ")}</div>` : ""}<div class="acts"><button class="btn" id="share">${SEND}</button><button class="btn line" id="back">回到今日</button></div></article></div>`);
  if (fresh) { bubbles(34); tone([523, 659, 784, 1047, 1319]); navigator.vibrate?.([20, 40, 20]); }
  petClicks(); $("#share").onclick = e => share(e.target); $("#back").onclick = () => go("today");
}
/* ---------- 进度 ---------- */
function sea() {
  const n = learned(), bad = Object.entries(st.wrong).sort((a, b) => b[1] - a[1]).slice(0, 10);
  show(`<div class="desk"><article class="page"><h1 style="font-size:28px">每组词沉到了哪一层</h1><p style="color:var(--mid);margin-bottom:16px">学会 ${n}${TOTAL ? ` / ${TOTAL}` : ""} 词。每天的词是一组，复习一轮沉一层，第 7 轮后到海底。</p>
  ${layers()}
  <h2>例句走到哪里了</h2>${drillPanel(true)}
  <section><h2>容易错的词</h2>${bad.length ? `<ul class="list">${bad.map(([w, k]) => `<li><span class="en">${w}</span><span>错 ${k} 次</span></li>`).join("")}</ul>` : '<p style="color:var(--mid)">还没有。</p>'}</section>
  <h2>海洋伙伴</h2><p style="color:var(--mid)">${petCount()}。${petNext()}</p><button class="btn small line" id="tozoo" style="margin-top:12px">${petPlan() ? "看这本书的梳理" : "看图鉴"}</button>
  <h2>换设备</h2><p class="hint">进度存在这台设备里，每次打卡都会给老师留一份。换设备前，先点这里发一次。</p><div class="acts left"><button class="btn small" id="out">${IN_WX ? "复制进度，发给老师" : "把进度发给老师"}</button></div>
  <p class="hint" style="margin-top:20px">到了新设备，或者进度不见了，告诉老师。老师会发来一个链接，点开就恢复。</p><details><summary class="hint">老师发来的是文件，或者链接点不开</summary>${restoreBox}</details></article></div>`);
  whyWire(); $("#tozoo").onclick = () => go("zoo");
  $("#out").onclick = e => share(e.target);
  restoreWire(restore);
}
function restore(x) { // 只补上缺的，不会删掉现有的进度
  if (x.demo !== !!DEMO) return x.demo ? "这是体验模式的存档，不能用在正式进度里" : "请先退出体验模式，再恢复正式进度";
  st = merge(st, x.data); meet(); save(); go("sea"); note(`已恢复，现在学会 ${learned()} 个词。`);
}
const note = text => $("#app h1").after(mk(`<p class="msg" role="status">${esc(text)}</p>`));
function fromLink() { // 老师发来的恢复链接：#学生代号/进度码，点开就恢复
  const m = findLinks(location.hash)[0]; if (!m) return; history.replaceState(null, "", location.pathname + location.search);
  const x = m[1] === student ? unpack(m[2]) : null, bad = x ? restore(x) : "这个恢复链接不完整，请让老师重新发一次。"; if (bad) { go("sea"); note(bad); }
}

/* ---------- A4 单词纸 ----------
   一天一本小册子，给学生自己收藏：封面、目录、单词和例句、复习页、书里的一句原文。书里的句子（From the Book）是另外一份，单独打印。
   纸上不出现老师：不写老师代号、签名、盖章、讲课的口气，打印出来的文件名也不带。已学会的词和走完的复习按学生自己的进度填色。 */
const SEAS = ["#DCEAFF", "#A9C8FF", "#7DA5FA", "#597FF0", "#3E60D8", "#2C46B0", "#1E2F80", "#121B49"]; // 七天一组，上一天的底色接着下一天的顶色，七张封面从上往下排是一次下潜
const inSvg = (svg, x, y, w, h, flip) => `<g transform="translate(${flip ? x + w : x} ${y})${flip ? " scale(-1 1)" : ""}">${svg.replace("<svg ", `<svg width="${w}" height="${h}" `)}</g>`;
function plate(d) { // 封面图：当天的伙伴在这一天的深度。画布 182×152，和纸上的毫米一致
  const at = DAYS.indexOf(d), k = at % 7, id = "p" + at, deep = k > 2, pals = [...new Set(Object.values(d.sea || {}).map(x => x[0]))].map(n => window.BOOKS?.[d.book]?.ch[n]?.[2]).filter(n => PET[n]).slice(0, 3);
  let r = 97 + at * 131; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  const top = k ? 0 : 26, spots = [[120, 96, 46], [24, 102, 38], [78, 114, 28]], who = pals.length ? spots.map((s, i) => [pals[i % pals.length], s, i >= pals.length]) : [];
  const dots = Array.from({ length: 32 }, () => { const s = .5 + rnd() * 1.7; return `<circle cx="${(rnd() * 176 + 3).toFixed(1)}" cy="${(top + 6 + rnd() * (138 - top)).toFixed(1)}" r="${s.toFixed(1)}" fill="none" stroke="#fff" stroke-width=".3" opacity="${(.35 + rnd() * .5).toFixed(2)}"/>`; }).join("");
  const wave = (y, a) => `M0 ${y}` + Array.from({ length: 8 }, (_, i) => `q${22.75 / 4} ${-a} ${22.75 / 2} 0t${22.75 / 2} 0`).join("");
  const words = DAYS.slice(0, at + 1).reduce((a, x) => a + x.words.length, 0), before = words - d.words.length;
  return `<svg class="plate" viewBox="0 0 182 152" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SEAS[k]}"/><stop offset="1" stop-color="${SEAS[k + 1]}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="#fff" stop-opacity="${deep ? .62 : .5}"/><stop offset=".55" stop-color="#fff" stop-opacity="${deep ? .26 : .2}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${[.5, .4, .3, .2, .13, .08, .05][k]}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><rect width="182" height="152" rx="3"/></clipPath></defs><g clip-path="url(#${id}c)"><rect width="182" height="152" fill="url(#${id}s)"/>
  ${[[18, 14, -26], [62, 20, -8], [112, 16, 10], [150, 22, 30]].map(([x, w, s]) => `<path fill="url(#${id}r)" d="M${x} 0h${w}l${s + 12} 126h${-w - 20}z"/>`).join("")}
  ${k ? "" : `<path fill="#fff" d="${wave(24, 5)}V0H0z"/><circle cx="150" cy="12" r="6" fill="#F3D9A4"/><path fill="none" stroke="#2F4BD8" stroke-width=".55" d="${wave(24, 5)}"/><path fill="none" stroke="#7FA0F5" stroke-width=".4" d="${wave(27.5, 4)}"/>`}
  ${k === 6 ? `<path fill="#E9D9B8" opacity=".9" d="M0 141q30-8 62-3t66-2 54 0v18H0z"/><path fill="none" stroke="#C9B488" stroke-width=".4" d="M10 146q14-3 28 0m40 1q16-3 30 0m34 0q10-2 20 0"/>` : ""}
  ${dots}<path stroke="#fff" stroke-width=".35" stroke-dasharray="1.4 1.4" opacity=".85" d="M10 ${k ? 0 : 24}V152"/>${[[k ? 9 : 33, before], [146, words]].filter(x => x[1]).map(([y, n]) => `<circle cx="10" cy="${y}" r="1" fill="#fff"/><text x="13" y="${y + 1.1}" font-size="3.1" font-family="Georgia,serif" fill="${k < 2 ? "#24397F" : "#fff"}">${n} words</text>`).join("")}
  ${inSvg(whale(deep ? "#F1F5FF" : "#4D6BFE", deep ? "#C3D2FB" : "#3350DB", !k), k ? 50 : 52, k ? 20 : 27, 92, 63.8, at % 2)}
  ${who.map(([n, [x, y, s], again], i) => { const z = again ? s * .8 : s; return `<ellipse cx="${x + z / 2}" cy="${y + z / 2 - 6}" rx="${z * .74}" ry="${z * .68}" fill="url(#${id}g)"/>${inSvg(PET[n].svg, x, y - 6, z, z, (i + at) % 2)}`; }).join("")}</g></svg>`;
}
const shoal = at => { // 最后一页底下的海面，颜色接着当天的封面
  const k = at % 7, w = (y, a) => `M0 ${y}` + Array.from({ length: 6 }, () => `q8.75 ${-a} 17.5 0t17.5 0`).join(""), c = SEAS[k + 1];
  return `<svg class="shoal" viewBox="0 0 210 62" aria-hidden="true">${inSvg(whale(k > 2 ? "#4D6BFE" : "#7FA0F5", k > 2 ? "#3350DB" : "#597FF0", true), at % 2 ? 34 : 132, 5, 44, 30.5, at % 2)}<path fill="${c}" opacity=".35" d="${w(27, 5)}V62H0z"/><path fill="${c}" opacity=".6" d="${w(35, 4)}V62H0z"/><path fill="${c}" d="${w(44, 5)}V62H0z"/></svg>`;
};
/* 书里的句子：一本会长大的书。学会一个词，它的原句就收进来，插在自己的章和节里：章 → 节 → 句，按原书的先后排。例句的 at 如 "5b.6120" 是第 5 章 b 节；5n 是第 5 章的注释，0 是序言，T6 是《论梦》第 6 章 */
function bookLines(d) {
  const rank = at => { const [k, n] = at.split("."); return (k[0] === "T" ? 1e8 + k.slice(1) * 1e6 : k[0] * 1e6 + (k[1] === "n" ? 5e5 : 0)) + +n; };
  const got = new Map(); // 同一句原文教过两个词，只收一次，两个词都标出来
  DAYS.filter(o => o.book === d.book && (!ONLY || o.date <= ONLY)).forEach(o => o.words.filter(w => ONLY || G(o).known[w.w]).forEach(w => w.s.filter(s => s.at).forEach(s => {
    const id = s.e.replace(/\*/g, ""), hit = s.e.match(/\*(.+?)\*/)?.[1], old = got.get(id);
    if (old) { if (hit) old.s = { ...old.s, e: old.s.e.replace(hit, `*${hit}*`), top: old.s.top || s.top }; } else got.set(id, { s, no: DAYS.indexOf(o) + 1, at: s.at, key: s.at.split(".")[0] });
  })));
  return [...got.values()].sort((a, b) => rank(a.at) - rank(b.at));
}
function placeOf(book, key) { // 这一句在哪一章、哪一节
  const b = window.BOOKS?.[book] || {}, side = key[0] === "T", n = side ? key.slice(1) : key[0], c = side ? null : b.ch?.[n], tail = side ? "" : key[1] || "";
  return { root: side ? "T" : n, mark: side ? "" : +n ? n : "", zh: side ? b.side?.[1] || "" : +n ? c?.[1] : "作者序言", en: side ? b.side?.[0] || "" : +n ? c?.[0] : "Preface", pal: PET[c?.[2]],
    sub: side ? { mark: +n || "", zh: +n ? `第 ${n} 章` : "英译本导言", en: "" } : tail === "n" ? { mark: "*", zh: "这一章的注释", en: "Notes" } : tail ? { mark: tail, zh: b.sec?.[key]?.[1] || "", en: b.sec?.[key]?.[0] || "" } : null };
}
const EN_MONTH = "January February March April May June July August September October November December".split(" ");
function buildPaper(d) {
  const P = $("#paper"), g = G(d), no = DAYS.indexOf(d) + 1, done = g.rounds.length, on = k => g.rounds[k] || (done ? addDay(g.rounds[done - 1], ROUNDS[k] - ROUNDS[done - 1]) : addDay(g.learned || d.date, ROUNDS[k])), md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`, date = `${d.date.slice(0, 4)}年${cn(d.date)} ${week(d.date)}`, enDate = `${+d.date.slice(8)} ${EN_MONTH[d.date.slice(5, 7) - 1]} ${d.date.slice(0, 4)}`;
  const names = [...new Set(d.words.map(w => w.c))], say = c => d.sea?.[c], first = say(names[0]), pal = c => PET[window.BOOKS?.[d.book]?.ch[say(c)?.[0]]?.[2]], face = c => pal(c) ? pal(c).svg : whale(), num = Object.fromEntries(d.words.map((w, i) => [w.w, i + 1]));
  P.hidden = false; P.className = "measure"; P.style.zoom = 1;
  P.innerHTML = `<div class="sheet front"><div class="fr-top"><h1 class="en">Day ${no}</h1><p><span class="en">${enDate}</span><br>${date}</p></div>${plate(d)}
  <div class="fr-say">${first ? `<p class="en">${esc(first[1])}</p><p class="kai">${esc(first[2])}</p>` : `<p class="kai">${names[0]}</p>`}</div>
  <div class="fr-own"><div><span class="en">This book belongs to</span><u></u></div><p>${d.book}　${d.words.length} 个词</p></div></div>
  <div class="sheet"><div class="list-top"><h2 class="en">Today’s Treasure</h2><p class="kai">这一天，我收下了这 ${d.words.length} 个词</p></div>
  <div class="caves">${names.map(c => `<section><div class="cave-top"><i class="face">${face(c)}</i><div><h3 class="kai">${c}</h3>${say(c) ? `<p class="en">${esc(say(c)[1])}</p>` : `<p>${d.gist[c] || ""}</p>`}</div></div><ol>${d.words.filter(w => w.c === c).map(w => `<li><i class="gem ${g.known[w.w] ? "on" : ""}"></i><span class="en">${w.w}</span><small>${num[w.w]}</small></li>`).join("")}</ol></section>`).join("")}</div>
  <div class="dive"><h3 class="kai">七次重逢</h3><div class="dive-row">${ROUNDS.map((_, k) => `<div style="padding-top:${k * 3.2}mm"><i class="gem orb ${g.rounds[k] ? "on" : ""}" style="border-color:${DEEP[k]}"></i><b class="en">${k + 1}</b><span>${cn(on(k))}</span></div>`).join("")}</div></div>
  <p class="origin">写着出处的句子来自书里，其余的句子是为这一天写的。</p></div>
  <div class="sheet" id="rev"><div class="list-top small"><h2 class="en">Meet Again</h2></div>
  <table><colgroup><col style="width:8mm"><col style="width:33mm">${'<col style="width:8.2mm">'.repeat(7)}<col></colgroup><tr><th></th><th></th>${ROUNDS.map((_, k) => `<th class="tk"><b class="en" style="color:${DEEP[Math.max(k, 2)]}">${k + 1}</b><small>${md(on(k))}</small></th>`).join("")}<th class="mean"></th></tr>
  ${d.words.map((w, i) => `<tr class="${!i || w.c !== d.words[i - 1].c ? "top" : ""}"><td class="no">${i + 1}</td><td class="en">${w.w}</td>${ROUNDS.map((_, k) => `<td class="tk"><i class="gem ${g.rounds[k] ? "on" : ""}"></i></td>`).join("")}<td class="mean">${esc(gist(w)).replace(/\b(adj|adv|n|v)\. /g, "<i>$1.</i> ")}</td></tr>`).join("")}</table></div>${d.line ? `<div class="sheet quote"><div class="q"><p class="en">${esc(d.line[0]).replace(/\*(.+?)\*/g, "<b>$1</b>")}</p><p class="kai">${esc(d.line[1])}</p><p class="by en">${esc(window.BOOKS?.[d.book]?.cite || d.book)}<br>Chapter ${d.line[2]}</p></div>${shoal(DAYS.indexOf(d))}</div>` : ""}`;
  const rev = P.querySelector("#rev"); let cols, ci = 2, col, c0 = "";
  const next = () => { if (++ci > 1) { const s = mk(`<div class="sheet"><div class="cols"><div class="colm"></div><div class="colm"></div></div></div>`); rev.before(s); cols = s.querySelectorAll(".colm"); ci = 0; } col = cols[ci]; };
  next();
  d.words.forEach((w, i) => w.s.forEach((s, k) => {
    const nc = !k && w.c !== c0, build = cont => mk(`<div class="unit ${k === w.s.length - 1 ? "end" : ""}">${nc ? `<div class="concept"><i class="face">${face(w.c)}</i><div><b class="kai">${w.c}</b>${say(w.c) ? `<span class="kai">${esc(say(w.c)[2])}</span>` : ""}</div></div>` : ""}${!k || cont ? `<div class="wh"><span class="en">${w.w}</span><span class="ipa">${cont ? "" : ipa(w)}</span><span class="no en">${i + 1}</span></div>${cont ? "" : `<div class="der">${esc(w.der)}</div>`}` : ""}<div class="p">${w.s.length > 1 ? `<i class="en">${k + 1}</i>` : ""}${esc(s.p)}</div><div class="x en">${star(s.e)}</div><div class="z">${esc(s.z)}</div>${s.n || s.src ? `<div class="s">${[s.n && esc(s.n), s.src].filter(Boolean).join("　")}</div>` : ""}</div>`);
    let u = build(false); col.append(u); if (col.scrollHeight > col.clientHeight + 1) { u.remove(); next(); u = build(k > 0); col.append(u); } if (nc) c0 = w.c;
  }));
  for (const c of ci ? [col] : [col, cols[1]]) { const box = mk('<div class="lines thin"></div>'); c.append(box); do box.append(mk("<i></i>")); while (c.scrollHeight <= c.clientHeight + 1); box.lastChild.remove(); if (box.children.length < 4) box.remove(); } // 剩下的地方留给手写
  const all = P.querySelectorAll(".sheet"); all.forEach((s, i) => i && !s.matches(".quote") && s.append(mk(`<div class="foot en"><span>Day ${no}</span><span>${i + 1}</span></div>`)));
  P.className = ""; P.hidden = true; paperDay = d; return all.length;
}
const stars2 = s => esc(s).replace(/\*(.+?)\*/g, "<b>$1</b>"); // 一句里可以标两个词
function buildLines(d) { // 书里的句子：和单词纸分开的另一份，单独打印，跟着进度越来越厚
  const P = $("#paper"); P.hidden = false; P.className = "measure"; P.style.zoom = 1; P.innerHTML = "";
  const lines = bookLines(d), tops = lines.filter(x => x.s.top).length; let page, root, key, tight = "", leaves = [];
  const leaf = first => { page = mk(`<div class="sheet"><div class="tree ${tight}"></div></div>`); if (first) page.prepend(mk(`<div class="list-top"><h2 class="en">From the Book</h2><p class="en day">${esc(window.BOOKS?.[d.book]?.cite || d.book)}</p><p class="kai">书里的 ${lines.length} 句，留给我一次次回来</p>${tops ? `<p class="kai tops"><i class="gold"></i>这 ${tops} 句，我想背下来</p>` : ""}</div>`)); P.append(page); leaves.push(page); page = page.firstElementChild.matches(".tree") ? page.firstElementChild : page.lastElementChild; };
  const grow = () => { leaves.forEach(p => p.remove()); leaves = []; root = key = undefined; if (lines.length) leaf(true); lines.forEach((x, i) => {
    const p = placeOf(d.book, x.key), y = lines[i + 1];
    const build = again => { const newCh = again || p.root !== root, newSec = p.sub && (newCh || x.key !== key);
      return mk(`<div class="limb">${newCh ? `<div class="bough ${again && p.root === root ? "again" : ""}"><i class="face">${p.pal ? p.pal.svg : whale()}</i><div><h3><span class="kai">${p.mark ? `第 ${p.mark} 章　` : ""}${p.zh}</span></h3><p class="en">${esc(p.en)}</p></div></div>` : ""}${newSec ? `<div class="twig"><b class="en">${p.sub.mark || "·"}</b><span class="kai">${p.sub.zh}</span><span class="en">${esc(p.sub.en)}</span></div>` : ""}<div class="leaf ${p.sub ? "" : "bare"} ${!y || y.key !== x.key ? "tip" : ""} ${!y || placeOf(d.book, y.key).root !== p.root ? "end" : ""} ${x.s.top ? "top" : ""}"><i class="${x.s.top ? "gold" : "dot"}"></i><div><p class="en">${stars2(x.s.e)}</p><p class="kai">${esc(x.s.z)}</p></div><small class="en">Day ${x.no}</small></div></div>`); };
    let u = build(false); page.append(u); if (page.getBoundingClientRect().bottom > page.parentNode.getBoundingClientRect().bottom - 60) { u.remove(); leaf(false); u = build(true); page.append(u); }
    root = p.root; key = x.key;
  }); };
  grow(); if (leaves.length > 1 && page.children.length < 5) { const n = leaves.length; tight = "tight"; grow(); if (leaves.length === n) { tight = ""; grow(); } } // 最后一页只剩几句时，收紧行距并回前面
  const all = P.querySelectorAll(".sheet"); all.forEach((s, i) => s.append(mk(`<div class="foot en"><span>From the Book</span><span>${i + 1}</span></div>`)));
  P.className = ""; P.hidden = true; paperDay = d; return all.length;
}
let part = ONLY && /[?&]lines\b/.test(location.search) ? "s" : "w"; // 正在看哪一份：w 单词纸，s 书里的句子
const build = d => part === "s" ? buildLines(d) : buildPaper(d);
const paperName = d => (part === "s" ? "From the Book " : `Day ${DAYS.indexOf(d) + 1} `) + d.book.replace(/[《》]/g, ""); let titled;
addEventListener("beforeprint", () => { if (paperDay) { titled = document.title; document.title = paperName(paperDay); } }); addEventListener("afterprint", () => { if (titled) document.title = titled; titled = null; }); // 存成 PDF 时的文件名
const fit = () => { const w = document.documentElement.clientWidth; $("#paper").style.zoom = Math.min(1, (w - 32) / 794); const cards = !ONLY && (w < 700 || look !== "all" || !$("#paper").children.length); $("#paper").hidden = view !== "paper" || cards; const r = $("#reader"); if (r) r.hidden = !cards; }; // 手机上，或者要遮住一边时，用卡片代替 A4 纸
function lineRows(d) { // 手机上的例句部分：章 → 节 → 句
  let root, key, out = ""; bookLines(d).forEach(x => { const p = placeOf(d.book, x.key);
    if (p.root !== root) out += `${root === undefined ? "" : "</article>"}<article class="card lines2"><div class="bough"><i class="face">${p.pal ? p.pal.svg : whale()}</i><div><h2>${p.mark ? `第 ${p.mark} 章　` : ""}${p.zh}</h2><p class="en">${esc(p.en)}</p></div></div>`;
    if (p.sub && (p.root !== root || x.key !== key)) out += `<h3><b class="en">${p.sub.mark || "·"}</b>${p.sub.zh}</h3>`;
    out += `<div class="ex ${x.s.top ? "top" : ""}" data-look="${look}">${sentence(x.s).replace(star(x.s.e), stars2(x.s.e))}${sayIt}</div>`; root = p.root; key = x.key; });
  return out ? out + "</article>" : '<article class="card"><p>学会新词以后，书里的原句会收到这里，放进它的章节。</p></article>';
}
function paper() {
  if (!DAYS.length) return empty();
  const open = DAYS.filter((d, i) => d.date <= TODAY || !i), d = open.includes(paperDay) ? paperDay : open[open.length - 1], n = build(d);
  const whole = part === "s", books = [...new Set(open.map(x => x.book))], pick = whole ? books.map(b => [open.filter(x => x.book === b).pop().date, b]) : open.map(x => [x.date, cn(x.date)]), cur = whole ? open.filter(x => x.book === d.book).pop() : d; // 句子整本书一份，单词纸一天一份
  show(`<div class="papertools">${whole && books.length < 2 ? `<b>${d.book}</b>` : `<label>${whole ? "哪本书" : "哪一天"} <select>${pick.map(([v, t]) => `<option value="${v}" ${v === cur.date ? "selected" : ""}>${t}</option>`).join("")}</select></label>`}<span>${whole ? `收进 ${bookLines(d).length} 句，` : ""}A4 共 ${n} 页</span><button class="btn small" id="pr">打印这一份</button><div class="looks parts" role="group" aria-label="看哪一份">${[["w", "单词纸"], ["s", "书里的句子"]].map(([k, t]) => `<button data-part="${k}" aria-pressed="${k === part}">${t}</button>`).join("")}</div>${lookBar()}</div><div class="study" id="reader" style="padding-bottom:16px">${part === "s" ? lineRows(d) : d.words.map(w => `<article class="card">${wordCard(w, false)}</article>`).join("")}</div>`);
  document.querySelectorAll(".parts [data-part]").forEach(b => b.onclick = () => { part = b.dataset.part; paper(); });
  $("#pr").onclick = () => print(); if (!n) $("#pr").hidden = true; if ($(".papertools select")) $(".papertools select").onchange = e => { paperDay = byDate(e.target.value); paper(); };
  fit();
}
addEventListener("resize", () => { if (view === "paper") fit(); });

/* ---------- 键盘 ---------- */
addEventListener("keydown", e => { if ($("#dlg").open || e.ctrlKey || e.metaKey || e.altKey || !/^[0-4]$/.test(e.key) || e.target.matches("textarea,select")) return; const b = document.querySelectorAll(".opt:enabled"); if (b.length) b[e.key === "0" ? 4 : e.key - 1]?.click(); });

/* ---------- 启动 ---------- */
if (DEMO) {
  $("#demo").hidden = false; $("#demo").innerHTML = `<span>体验模式：假装今天是 ${cn(TODAY)}，不计入正式进度</span><button id="d1">跳到下一天</button><button id="d2">清空体验</button><button id="d3">退出体验</button>`;
  $("#d1").onclick = () => location.search = "?today=" + addDay(TODAY, 1);
  $("#d2").onclick = () => { localStorage.removeItem(KEY); localStorage.removeItem(KEY + "-sent"); location.search = DAYS.length ? "?today=" + DAYS[0].date : ""; };
  $("#d3").onclick = () => location.href = location.pathname;
}
// 早先的分享链接指向学生网站，转到老师网站去
const OLD = location.hash.match(/^#(?:t=(1d?_[\w.-]+)|teacher)$/); if (OLD) location.replace(siteUrl("teacher") + (OLD[1] ? `#${student}/${OLD[1]}` : ""));
document.title = `${NAME} 单词海`;
if (ONLY) {
  const d = byDate(ONLY); document.body.classList.add("only"); view = "paper";
  if (d) { const n = build(d); $("#app").innerHTML = `<div class="papertools"><b>${paperName(d)}</b><span>A4 共 ${n} 页</span><button class="btn small" id="pr">打印</button></div>`; $("#pr").onclick = () => print(); document.title = paperName(d); fit(); }
  else $("#app").innerHTML = '<p class="papertools">没有这一天的单词纸。</p>';
} else {
  if (DAYS.length) buildPaper(DAYS.filter(d => d.date <= TODAY).pop() || DAYS[0]);
  try { SENT = Object.assign(SENT, JSON.parse(localStorage.getItem(KEY + "-sent") || "{}")); } catch { }
  go("today"); fromLink(); addEventListener("hashchange", fromLink);
}
