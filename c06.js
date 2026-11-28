// Chapter 6 (Code, Petzold): Boole's classes, series = AND, parallel = OR, the pet-shop switch circuit.
const P = makeProgress(6);
const { st, save, done } = P;
const ON = "#ffd43b", OFF = "#777";

/* ---------- cats ---------- */
const COL = { T: ["tan", "#d2a15e"], B: ["black", "#1c1c1c"], W: ["white", "#f2f2f2"], O: ["gray", "#8a8a8a"] };
// [sex M/F, colour T/B/W/O, neutered N/U]
const CATS1 = [["M","T","N"],["F","T","U"],["M","B","U"],["F","B","N"],["M","W","N"],["F","W","U"],["M","O","U"],["F","O","N"],["F","T","N"],["M","B","N"],["F","W","N"],["M","T","U"]];
function catCard(c, extra = "") {
  const [sx, co, ne] = c, [cname, fill] = COL[co];
  const face = `<svg viewBox="0 0 40 36" width="40" height="36"><path d="M6 14 L8 2 L16 9 L24 9 L32 2 L34 14 Q36 32 20 33 Q4 32 6 14Z" fill="${fill}" stroke="#999" stroke-width="1.5"/>
    <circle cx="14" cy="18" r="2.2" fill="${co === "B" ? "#ffd43b" : "#222"}"/><circle cx="26" cy="18" r="2.2" fill="${co === "B" ? "#ffd43b" : "#222"}"/></svg>`;
  return `<div class="cat ${extra}">${face}<div class="small">${sx === "M" ? "♂ male" : "♀ female"}</div><div class="tiny2">${cname}${ne ? ", " + (ne === "N" ? "neutered" : "not neutered") : ""}</div></div>`;
}
const has = (c, k) => c.includes(k) || (k === "W̄" && c[1] !== "W");

/* 1. build A op B, highlight matching cats */
const PROPS = [["M", "male"], ["F", "female"], ["T", "tan"], ["B", "black"], ["W", "white"]];
let a1 = "B", op1 = "+", b1 = "W";
const ch1 = new Set(st.ch1 || []);
const CH1 = [["Show all cats that are black OR white", s => s === "B+W" || s === "W+B"], ["Show cats that are female AND tan", s => s === "F×T" || s === "T×F"],
  ["Try male AND female", s => s === "M×F" || s === "F×M"], ["Try male OR female", s => s === "M+F" || s === "F+M"]];
const notes1 = [": Boole writes B + W (+ means OR, “either”).", ": Boole writes F × T (× means AND, “both”).", ": nobody! Boole writes this empty group as 0.", ": everybody! Boole writes “all the cats” as 1."];
function draw1() {
  const chip = (grp, v, cur) => `<button data-g="${grp}" data-v="${v}" class="tab ${v === cur ? "sel" : ""}">${v === "+" ? "OR" : v === "×" ? "AND" : PROPS.find(p => p[0] === v)[1]}</button>`;
  $("pick1").innerHTML = `<div class="tabs">${PROPS.map(p => chip("a", p[0], a1)).join("")}</div>
    <div class="tabs">${chip("o", "×", op1)}${chip("o", "+", op1)}</div>
    <div class="tabs">${PROPS.map(p => chip("b", p[0], b1)).join("")}</div>`;
  const s = a1 + op1 + b1;
  const match = c => op1 === "×" ? has(c, a1) && has(c, b1) : has(c, a1) || has(c, b1);
  const n = CATS1.filter(match).length;
  $("expr1").textContent = `${a1} ${op1} ${b1}`;
  $("grid1").innerHTML = CATS1.map(c => catCard(c, match(c) ? "hit" : "dim")).join("");
  $("res1").innerHTML = n === 0 ? "<b>0</b> cats: the empty group" : n === CATS1.length ? "<b>all 12</b> cats: the whole universe (1)" : `<b>${n}</b> cats match`;
  CH1.forEach(([, f], i) => { if (f(s)) ch1.add(i); });
  st.ch1 = [...ch1]; save();
  $("chal1").innerHTML = CH1.map(([t], i) => `<li class="${ch1.has(i) ? "ok" : ""}">${t}${ch1.has(i) ? notes1[i] : ""}</li>`).join("");
  if (ch1.size === CH1.length) done("cats");
}
$("pick1").onclick = e => {
  const b = e.target.closest("[data-g]"); if (!b) return;
  const g = b.dataset.g, v = b.dataset.v;
  if (g === "a") a1 = v; else if (g === "b") b1 = v; else op1 = v;
  draw1();
};
draw1();

/* ---------- switch-circuit renderer ----------
   node: {s:"A"} switch | {and:[...]} in a row | {or:[...]} side by side
   layout gives w, h, p (y of the wire inside the box) */
const SW = 50, SH = 44, RAIL = 14;
function lay(n) {
  if (n.s) return Object.assign(n, { w: SW, h: SH, p: SH / 2 });
  if (n.and) {
    n.and.forEach(lay);
    const p = Math.max(...n.and.map(c => c.p)), below = Math.max(...n.and.map(c => c.h - c.p));
    return Object.assign(n, { w: n.and.reduce((t, c) => t + c.w, 0), h: p + below, p });
  }
  n.or.forEach(lay);
  return Object.assign(n, { w: Math.max(...n.or.map(c => c.w)) + 2 * RAIL, h: n.or.reduce((t, c) => t + c.h, 0), p: n.or[0].p });
}
const conducts = (n, closed) => n.s ? !!closed[n.id] : n.and ? n.and.every(c => conducts(c, closed)) : n.or.some(c => conducts(c, closed));
const ln = (x1, y1, x2, y2, live) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${live ? ON : OFF}" stroke-width="4" stroke-linecap="round"/>`;
// draw node with box top-left (x, top) stretched to width W; live = current flows through it
function drawNode(n, x, top, W, closed, live) {
  const y = top + n.p;
  if (n.s) {
    const c = !!closed[n.id], x1 = x + 10, x2 = x + 40;
    return ln(x, y, x1, y, live) + ln(x2, y, x + W, y, live) +
      `<g class="swt" data-id="${n.id}" style="cursor:pointer"><rect x="${x}" y="${top}" width="${SW}" height="${SH}" fill="transparent"/>
       <circle cx="${x1}" cy="${y}" r="3.5" fill="#fff"/><circle cx="${x2}" cy="${y}" r="3.5" fill="#fff"/>
       <line x1="${x1}" y1="${y}" x2="${c ? x2 : x2 - 4}" y2="${c ? y : y - 15}" stroke="${c ? "#8fd17a" : "#fff"}" stroke-width="5" stroke-linecap="round"/>
       <text x="${x + 25}" y="${y + 17}" text-anchor="middle" font-size="12" font-weight="700" fill="${c ? "#8fd17a" : "#bbb"}">${n.s}</text></g>`;
  }
  if (n.and) {
    let s = "", cx = x;
    n.and.forEach((c, i) => {
      const w = i === n.and.length - 1 ? x + W - cx : c.w;   // last child stretches to fill
      s += drawNode(c, cx, top + n.p - c.p, w, closed, live); cx += c.w;
    });
    return s;
  }
  let s = "", ty = top;
  const ys = [], xl = x + RAIL, xr = x + W - RAIL;
  n.or.forEach(c => {
    const bl = live && conducts(c, closed);
    s += drawNode(c, xl, ty, xr - xl, closed, bl); ys.push([ty + c.p, bl]); ty += c.h;
  });
  s += ln(x, y, xl, y, live) + ln(xr, y, x + W, y, live);
  // rails: a segment is live if any live branch is at or below it
  for (let i = 0; i < ys.length - 1; i++) {
    const segLive = ys.slice(i + 1).some(b => b[1]);
    s += ln(xl, ys[i][0], xl, ys[i + 1][0], segLive) + ln(xr, ys[i][0], xr, ys[i + 1][0], segLive);
  }
  return s;
}
// whole loop: battery left, bulb right, return wire along the bottom
function loop(svg, node, closed, onTap) {
  lay(node);
  const lit = conducts(node, closed);
  const vb = svg.viewBox.baseVal, x0 = 62, x1 = 290, top = 20, y = top + node.p, bot = Math.max(top + node.h + 10, y + 50);
  let s = drawNode(node, x0, top, x1 - x0, closed, lit);
  s += ln(40, y, x0, y, lit) + ln(40, y, 40, y + 8, lit) + ln(40, y + 44, 40, bot, lit) + ln(40, bot, 315, bot, lit) + ln(315, bot, 315, y + 13, lit) + ln(x1, y, 302, y, lit);
  s += `<rect x="29" y="${y + 8}" width="22" height="36" rx="3" fill="#2b3b2b" stroke="#bbb" stroke-width="1.5"/>
    <text x="40" y="${y + 22}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">+</text><text x="40" y="${y + 39}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">−</text>`;
  s += `${lit ? `<circle cx="315" cy="${y}" r="21" fill="rgba(255,212,59,.35)"/>` : ""}<circle cx="315" cy="${y}" r="13" fill="${lit ? "#ffec8c" : "#222"}" stroke="${lit ? ON : "#aaa"}" stroke-width="2.5"/>`;
  svg.setAttribute("viewBox", `0 0 340 ${bot + 8}`);
  svg.innerHTML = s;
  if (onTap) svg.querySelectorAll(".swt").forEach(g => g.onclick = () => onTap(g.dataset.id));
  return lit;
}

/* 2 & 3: tap switches, the table fills itself */
function gate(key, svgId, ttId, fbId, node, word, msg) {
  const closed = {}, found = new Set(st[key] || []);
  const draw = () => {
    const lit = loop($(svgId), node, closed, id => { closed[id] = !closed[id]; draw(); });
    const combo = (closed.a ? 1 : 0) + "" + (closed.b ? 1 : 0);
    found.add(combo); st[key] = [...found]; save();
    const rows = ["00", "01", "10", "11"].map(c => {
      const res = word === "AND" ? c === "11" : c !== "00";
      const f = found.has(c);
      return `<tr class="${c === combo ? "cur" : ""}"><td>${c[0]}</td><td>${c[1]}</td><td>${f ? (res ? "💡 1" : "· 0") : "?"}</td></tr>`;
    }).join("");
    $(ttId).innerHTML = `<tr><th>A</th><th>B</th><th>bulb</th></tr>${rows}`;
    if (found.size === 4) { fb($(fbId), true, msg); done(word.toLowerCase()); }
    else $(fbId).innerHTML = `<span class="muted">${found.size} / 4 found · 0 = open, 1 = closed</span>`;
  };
  draw();
}
gate("t2", "sv2", "tt2", "fb2", { and: [{ s: "A", id: "a" }, { s: "B", id: "b" }] }, "AND",
  "The bulb answers: “are A <b>AND</b> B both closed?” It's Boole's ×: 1 × 1 = 1, anything with a 0 gives 0.");
gate("t3", "sv3", "tt3", "fb3", { or: [{ s: "A", id: "a" }, { s: "B", id: "b" }] }, "OR",
  "The bulb answers: “is A <b>OR</b> B closed?” It's Boole's +, except 1 + 1 = 1 (tan or tan is still just tan).");

/* 4. the pet shop: (M × N × (W + T)) + (F × N × W̄) + B */
const SHOP = { or: [
  { and: [{ s: "M", id: "M" }, { s: "N", id: "N1" }, { or: [{ s: "W", id: "W" }, { s: "T", id: "T" }] }] },
  { and: [{ s: "F", id: "F" }, { s: "N", id: "N2" }, { s: "not W", id: "nW" }] },
  { s: "B", id: "B" }] };
const CATS4 = [["M","T","U"],["F","W","N"],["F","O","N"],["F","B","U"],["M","W","N"],["F","T","N"]];
const tested = new Set(st.t4 || []), liked = new Set(st.l4 || []);
let cur4 = null;
function draw4() {
  const c = cur4 === null ? null : CATS4[cur4];
  const v = k => c ? (k === "nW" ? +(c[1] !== "W") : k.startsWith("N") ? +(c[2] === "N") : k === "M" || k === "F" ? +(c[0] === k) : +(c[1] === k)) : 0;
  const closed = {}; ["M", "N1", "W", "T", "F", "N2", "nW", "B"].forEach(k => closed[k] = !!v(k));
  const lit = loop($("sv4"), SHOP, closed);
  $("expr4").innerHTML = c ? `(${v("M")}×${v("N1")}×(${v("W")}+${v("T")})) + (${v("F")}×${v("N2")}×${v("nW")}) + ${v("B")} = <b style="color:${lit ? ON : "#fc6255"}">${+lit}</b>`
    : "(M × N × (W + T)) + (F × N × not W) + B";
  $("grid4").innerHTML = CATS4.map((k, i) => `<button class="catb" data-i="${i}">${catCard(k, i === cur4 ? "hit" : tested.has(i) ? (liked.has(i) ? "yes" : "no") : "")}</button>`).join("");
  if (c) fb($("fb4"), lit, lit ? "💡 Yes! This kitten is coming home." : "Dark: no complete path, this one doesn't match what you asked for.");
  $("cnt4").textContent = `tested ${tested.size} / 6 cats · ${liked.size} light the bulb`;
  if (tested.size === 6) done("shop");
}
$("grid4").onclick = e => {
  const b = e.target.closest("[data-i]"); if (!b) return;
  cur4 = +b.dataset.i; tested.add(cur4);
  const c = CATS4[cur4], ok = (c[0] === "M" && c[2] === "N" && (c[1] === "W" || c[1] === "T")) || (c[0] === "F" && c[2] === "N" && c[1] !== "W") || c[1] === "B";
  if (ok) liked.add(cur4);
  st.t4 = [...tested]; st.l4 = [...liked]; save();
  draw4();
};
draw4();

/* 5. quiz */
const QZ = [
  ["Two switches in a row (one after the other). The bulb lights when…", ["both are closed", "either one is closed"], 0, "In a row = AND."],
  ["Two switches side by side. The bulb lights when…", ["both are closed", "at least one is closed"], 1, "Side by side = OR: the current takes whichever path is open."],
  ["Cats that are male AND female. How many?", ["0, nobody", "1, everybody", "half of them"], 0, "The empty group: Boole's 0."],
];
const qok = new Set(st.q || []);
$("quiz5").innerHTML = QZ.map(([q, opts], i) => `<div class="q"><p>${String.fromCharCode(97 + i)}) ${q}</p>
  <div class="guess wide left">${opts.map((o, j) => `<button data-q="${i}" data-a="${j}">${o}</button>`).join("")}</div>
  <div id="qf${i}" class="fb"></div></div>`).join("");
$("quiz5").onclick = e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  const i = +b.dataset.q, ok = +b.dataset.a === QZ[i][2];
  $("qf" + i).textContent = ok ? "✓ " + QZ[i][3] : "✗ Not quite. Try it on the circuits above.";
  $("qf" + i).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(i);
  st.q = [...qok]; save();
  if (qok.size === QZ.length) done("quiz");
};

P.render();
