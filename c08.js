// Chapter 8 (Code, Petzold): double-throw relays → buffer, inverter, AND, OR, NAND, NOR; Dream Kitty with gates; NAND universality.
const P = makeProgress(8);
const { st, save, done } = P;
const ON = "#ffd43b", OFF = "#777";
const ln = (x1, y1, x2, y2, live, w = 4) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${live ? ON : OFF}" stroke-width="${w}" stroke-linecap="round"/>`;
const tog = (id, on) => $(id).classList.toggle("sel", on);

/* ---------- relay circuits (same layout engine as ch 6, but each "switch" is a relay) ----------
   relay node {r:"A"}: wire enters at the pivot, leaves from the chosen contact.
   rest = bar up (touches upper contact); triggered = bar down (touches lower contact). */
const RW = 66, RH = 64, RP = 22, RAIL = 12;
function lay(n) {
  if (n.r) return Object.assign(n, { w: RW, h: RH, p: RP });
  const kids = n.and || n.or;
  kids.forEach(lay);
  if (n.and) {
    const p = Math.max(...kids.map(c => c.p)), below = Math.max(...kids.map(c => c.h - c.p));
    return Object.assign(n, { w: kids.reduce((t, c) => t + c.w, 0), h: p + below, p });
  }
  return Object.assign(n, { w: Math.max(...kids.map(c => c.w)) + 2 * RAIL, h: kids.reduce((t, c) => t + c.h, 0), p: kids[0].p });
}
// ctx: {inp: {A:bool}, nc: bool}
const closedR = (n, ctx) => ctx.nc ? !ctx.inp[n.r] : !!ctx.inp[n.r];
const conducts = (n, ctx) => n.r ? closedR(n, ctx) : n.and ? n.and.every(c => conducts(c, ctx)) : n.or.some(c => conducts(c, ctx));
function drawNode(n, x, top, W, ctx, live) {
  const y = top + n.p;
  if (n.r) {
    const pulled = !!ctx.inp[n.r], px = x + 8, cx = x + 46, up = y - 10, lo = y + 10, used = ctx.nc ? up : lo;
    const tipY = pulled ? lo : up;
    let s = ln(x, y, px, y, live);
    // contacts: the used one is wired out, the other is a grey stub
    s += `<rect x="${cx}" y="${up - 3}" width="8" height="5" fill="${ctx.nc ? "#d9a066" : "#555"}"/><rect x="${cx}" y="${lo - 2}" width="8" height="5" fill="${ctx.nc ? "#555" : "#d9a066"}"/>`;
    s += ln(cx + 8, used, x + 58, used, live) + ln(x + 58, used, x + 58, y, live) + ln(x + 58, y, x + W, y, live);
    s += `<circle cx="${px}" cy="${y}" r="3.5" fill="#fff"/>`;
    s += `<line x1="${px}" y1="${y}" x2="${cx + 4}" y2="${tipY + (pulled ? -2 : 2)}" stroke="${live ? ON : "#c9d1d9"}" stroke-width="4" stroke-linecap="round"/>`;
    // magnet under the bar
    s += `<rect x="${x + 16}" y="${y + 18}" width="26" height="18" rx="3" fill="${pulled ? "#e8a33d" : "#6b5232"}"/>
      <text x="${x + 29}" y="${y + 31}" text-anchor="middle" font-size="11" font-weight="700" fill="${pulled ? "#000" : "#ddd"}">${n.r}</text>`;
    return s;
  }
  if (n.and) {
    let s = "", cx = x;
    n.and.forEach((c, i) => { const w = i === n.and.length - 1 ? x + W - cx : c.w; s += drawNode(c, cx, top + n.p - c.p, w, ctx, live); cx += c.w; });
    return s;
  }
  let s = "", ty = top;
  const ys = [], xl = x + RAIL, xr = x + W - RAIL;
  n.or.forEach(c => { const bl = live && conducts(c, ctx); s += drawNode(c, xl, ty, xr - xl, ctx, bl); ys.push([ty + c.p, bl]); ty += c.h; });
  s += ln(x, y, xl, y, live) + ln(xr, y, x + W, y, live);
  for (let i = 0; i < ys.length - 1; i++) {
    const seg = ys.slice(i + 1).some(b => b[1]);
    s += ln(xl, ys[i][0], xl, ys[i + 1][0], seg) + ln(xr, ys[i][0], xr, ys[i + 1][0], seg);
  }
  return s;
}
// V on the left, bulb then ground on the right (the book's shorthand for the battery)
function circuit(svg, node, ctx) {
  lay(node);
  const lit = conducts(node, ctx), x0 = 46, x1 = 46 + Math.max(node.w, 150), top = 16, y = top + node.p;
  let s = `<text x="16" y="${y + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="${ON}">V</text>` + ln(26, y, x0, y, lit);
  s += drawNode(node, x0, top, x1 - x0, ctx, lit);
  const bx = Math.min(x1 + 34, 300);
  s += ln(x1, y, bx - 12, y, lit) + `${lit ? `<circle cx="${bx}" cy="${y}" r="21" fill="rgba(255,212,59,.35)"/>` : ""}<circle cx="${bx}" cy="${y}" r="12" fill="${lit ? "#ffec8c" : "#222"}" stroke="${lit ? ON : "#aaa"}" stroke-width="2.5"/>`;
  s += ln(bx, y + 12, bx, y + 30, lit) + `<path d="M${bx - 12} ${y + 30} H${bx + 12} M${bx - 7} ${y + 35} H${bx + 7} M${bx - 3} ${y + 40} H${bx + 3}" stroke="#888" stroke-width="2"/>`;
  svg.setAttribute("viewBox", `0 0 340 ${Math.max(top + node.h + 8, y + 48)}`);
  svg.innerHTML = s;
  return lit;
}

/* ---------- gate symbols ---------- */
function gate(type, x, y, v) {
  const c = v ? ON : "#ccc", f = v ? "rgba(255,212,59,.12)" : "#1e1e1e";
  const bub = bx => `<circle cx="${bx}" cy="${y}" r="3.5" fill="#111" stroke="${c}" stroke-width="2"/>`;
  if (type === "AND" || type === "NAND") return `<path d="M${x} ${y - 13} H${x + 17} A13 13 0 0 1 ${x + 17} ${y + 13} H${x} Z" fill="${f}" stroke="${c}" stroke-width="2"/>${type === "NAND" ? bub(x + 33.5) : ""}`;
  if (type === "OR" || type === "NOR") return `<path d="M${x} ${y - 13} Q${x + 22} ${y - 13} ${x + 34} ${y} Q${x + 22} ${y + 13} ${x} ${y + 13} Q${x + 8} ${y} ${x} ${y - 13} Z" fill="${f}" stroke="${c}" stroke-width="2"/>${type === "NOR" ? bub(x + 37.5) : ""}`;
  return `<path d="M${x} ${y - 11} L${x + 24} ${y} L${x} ${y + 11} Z" fill="${f}" stroke="${c}" stroke-width="2"/>${type === "NOT" ? bub(x + 27.5) : ""}`;
}
const outX = (type, x) => x + ({ AND: 30, NAND: 37, OR: 34, NOR: 41, NOT: 31, BUF: 24 })[type];
const inX = (type, x) => x + (type === "OR" || type === "NOR" ? 4 : 0);
const wire = (x1, y1, x2, y2, v, xm) => `<polyline points="${x1},${y1} ${xm},${y1} ${xm},${y2} ${x2},${y2}" fill="none" stroke="${v ? ON : "#555"}" stroke-width="2.5" stroke-linejoin="round"/>`;
function mini(type) {
  const two = type !== "NOT" && type !== "BUF";
  return `<svg viewBox="0 0 70 34" width="70" height="34">${two ? `<line x1="2" y1="10" x2="18" y2="10" stroke="#ccc" stroke-width="2"/><line x1="2" y1="24" x2="18" y2="24" stroke="#ccc" stroke-width="2"/>` : `<line x1="2" y1="17" x2="18" y2="17" stroke="#ccc" stroke-width="2"/>`}
    ${gate(type, 16, 17, false)}<line x1="${outX(type, 16)}" y1="17" x2="68" y2="17" stroke="#ccc" stroke-width="2"/></svg>`;
}

/* 1. one relay: buffer (lower contact) or inverter (upper contact) */
let a1 = false, nc1 = false;
const seen1 = { BUF: new Set(st.s1b || []), NOT: new Set(st.s1n || []) };
function draw1() {
  const lit = circuit($("sv1"), { r: "A" }, { inp: { A: a1 }, nc: nc1 });
  const k = nc1 ? "NOT" : "BUF";
  seen1[k].add(+a1); st.s1b = [...seen1.BUF]; st.s1n = [...seen1.NOT]; save();
  tog("no1", !nc1); tog("nc1", nc1);
  $("a1").textContent = `switch A: ${a1 ? "ON (1)" : "off (0)"}`;
  const row = (v) => { const got = seen1[k].has(v); return `<tr class="${v === +a1 ? "cur" : ""}"><td>${v}</td><td>${got ? (nc1 ? 1 - v : v) : "?"}</td></tr>`; };
  $("tt1").innerHTML = `<tr><th>A</th><th>bulb</th></tr>${row(0)}${row(1)}`;
  const nm = k => k === "BUF" ? "<b>buffer</b>: out = in (a plain relay, like the telegraph)" : "<b>inverter</b> (NOT): out is the opposite of in";
  const msgs = [];
  if (seen1.BUF.size === 2) msgs.push(mini("BUF") + " " + nm("BUF"));
  if (seen1.NOT.size === 2) msgs.push(mini("NOT") + " " + nm("NOT") + `<br><span class="small muted">Light with no input? The relay has its own V. The input only moves the bar.</span>`);
  $("fb1").innerHTML = msgs.join("<br>") || `<span class="muted">try A off and on, with both contacts</span>`;
  $("fb1").className = "fb center " + (msgs.length ? "ok" : "");
  if (seen1.BUF.size === 2 && seen1.NOT.size === 2) done("one");
  return lit;
}
$("a1").onclick = () => { a1 = !a1; draw1(); };
$("no1").onclick = () => { nc1 = false; draw1(); };
$("nc1").onclick = () => { nc1 = true; draw1(); };
draw1();

/* 2. two relays: row/side-by-side × lower/upper contacts = AND, OR, NOR, NAND */
let ser = true, nc2 = false, a2 = false, b2 = false;
const NAME = { "s0": "AND", "p0": "OR", "s1": "NOR", "p1": "NAND" };
const DESC = { AND: "on only if A <b>and</b> B", OR: "on if A <b>or</b> B", NOR: "NOT OR: the exact opposite of OR", NAND: "NOT AND: the exact opposite of AND" };
const combos2 = {}; for (const k in NAME) combos2[k] = new Set((st.c2 || {})[k] || []);
function draw2() {
  const key = (ser ? "s" : "p") + (nc2 ? 1 : 0), node = ser ? { and: [{ r: "A" }, { r: "B" }] } : { or: [{ r: "A" }, { r: "B" }] };
  const ctx = { inp: { A: a2, B: b2 }, nc: nc2 };
  circuit($("sv2"), node, ctx);
  const cur = `${+a2}${+b2}`;
  combos2[key].add(cur);
  st.c2 = Object.fromEntries(Object.entries(combos2).map(([k, v]) => [k, [...v]])); save();
  tog("ser2", ser); tog("par2", !ser); tog("no2", !nc2); tog("nc2", nc2);
  $("a2").textContent = `A: ${a2 ? "ON" : "off"}`; $("b2").textContent = `B: ${b2 ? "ON" : "off"}`;
  const out = c => +conducts(node, { inp: { A: c[0] === "1", B: c[1] === "1" }, nc: nc2 });
  $("tt2").innerHTML = `<tr><th>A</th><th>B</th><th>bulb</th></tr>` + ["00", "01", "10", "11"].map(c =>
    `<tr class="${c === cur ? "cur" : ""}"><td>${c[0]}</td><td>${c[1]}</td><td>${combos2[key].has(c) ? out(c) : "?"}</td></tr>`).join("");
  const nm = NAME[key];
  if (combos2[key].size === 4) fb($("fb2"), true, `${mini(nm)}<br>This is ${nm === "AND" || nm === "OR" ? "an" : "a"} <b>${nm}</b> gate: ${DESC[nm]}.`);
  else $("fb2").innerHTML = `<span class="muted">${combos2[key].size} / 4 settings tried for this wiring</span>`, $("fb2").className = "fb center";
  const found = Object.keys(NAME).filter(k => combos2[k].size === 4).map(k => NAME[k]);
  $("found2").innerHTML = `<div class="small muted center">gates found: ${found.length} / 4</div>` + found.map(g => `<div class="gatechip">${mini(g)}<b>${g}</b></div>`).join("");
  if (found.length === 4) done("two");
}
$("a2").onclick = () => { a2 = !a2; draw2(); };
$("b2").onclick = () => { b2 = !b2; draw2(); };
$("ser2").onclick = () => { ser = true; draw2(); };
$("par2").onclick = () => { ser = false; draw2(); };
$("no2").onclick = () => { nc2 = false; draw2(); };
$("nc2").onclick = () => { nc2 = true; draw2(); };
draw2();

/* 3. Dream Kitty control panel + gate circuit: (N × ((M × (W + T)) + (F × NOT W))) + B */
const k3 = { F: 1, N: 0, B: 1, W: 0, T: 0 };   // the book's panel: female, unneutered, black → lit
const ch3 = new Set(st.ch3 || []);
const CH3 = [["Find a <b>male</b> cat that lights the bulb", "male"], ["Find a <b>female</b> cat (not black) that lights it", "fem"],
  ["Make a neutered white female: dark?", "wf"], ["Find the only colour that works even unneutered", "blk"]];
const N3 = { male: ": neutered, white or tan.", fem: ": neutered, any colour but white.", wf: ": the NOT W inverter blocks her.", blk: ": black. B goes straight into the last OR gate." };
function draw3() {
  const { F, N, B, W, T } = k3, M = 1 - F;
  const or1 = W | T, and1 = M & or1, not1 = 1 - W, and2 = F & not1, or2 = and1 | and2, and3 = N & or2, out = and3 | B;
  const btn = (k, a, b) => `<button data-k="${k}" class="${k3[k] ? "sel" : ""}">${k3[k] ? a : b}</button>`;
  $("panel3").innerHTML = btn("F", "♀ F female", "♂ M male") + btn("N", "N neutered", "U not neutered") +
    `<div class="row3">colour: ${["B", "W", "T"].map(c => `<button data-k="${c}" class="${k3[c] ? "sel" : ""}">${({ B: "black", W: "white", T: "tan" })[c]}</button>`).join("")}${!B && !W && !T ? ` <span class="muted small">(other)</span>` : ""}</div>`;
  const L = (t, y, v) => `<text x="4" y="${y + 4}" font-size="13" font-weight="700" fill="${v ? ON : "#999"}">${t}</text><text x="16" y="${y - 3}" font-size="10" fill="#888">${v}</text>`;
  let s = "";
  s += L("N", 40, N) + L("M", 70, M) + L("W", 96, W) + L("T", 112, T) + L("F", 150, F) + L("W", 176, W) + L("B", 230, B);
  s += wire(26, 96, inX("OR", 60), 97, W, 50) + wire(26, 112, inX("OR", 60), 111, T, 50);
  s += wire(26, 70, 120, 73, M, 110) + wire(outX("OR", 60), 104, 120, 87, or1, 106);
  s += wire(26, 176, 66, 176, W, 46) + wire(outX("NOT", 66), 176, 120, 167, not1, 108) + wire(26, 150, 120, 153, F, 112);
  s += wire(outX("AND", 120), 80, inX("OR", 180), 113, and1, 165) + wire(outX("AND", 120), 160, inX("OR", 180), 127, and2, 169);
  s += wire(26, 40, 235, 53, N, 226) + wire(outX("OR", 180), 120, 235, 67, or2, 221);
  s += wire(outX("AND", 235), 60, inX("OR", 280), 133, and3, 278) + wire(26, 230, inX("OR", 280), 147, B, 262);
  s += gate("OR", 60, 104, or1) + gate("AND", 120, 80, and1) + gate("NOT", 66, 176, not1) + gate("AND", 120, 160, and2) + gate("OR", 180, 120, or2) + gate("AND", 235, 60, and3) + gate("OR", 280, 140, out);
  s += `<line x1="${outX("OR", 280)}" y1="140" x2="318" y2="140" stroke="${out ? ON : "#555"}" stroke-width="2.5"/>`;
  s += `${out ? `<circle cx="324" cy="164" r="13" fill="rgba(255,212,59,.35)"/>` : ""}<line x1="318" y1="140" x2="324" y2="155" stroke="${out ? ON : "#555"}" stroke-width="2.5"/><circle cx="324" cy="164" r="9" fill="${out ? "#ffec8c" : "#222"}" stroke="${out ? ON : "#aaa"}" stroke-width="2"/>`;
  s += `<text x="68" y="132" font-size="9" fill="#888">W+T</text><text x="72" y="198" font-size="9" fill="#888">NOT W</text>`;
  $("sv3").innerHTML = s;
  if (out && M) ch3.add("male");
  if (out && F && !B) ch3.add("fem");
  if (!out && F && N && W) ch3.add("wf");
  if (out && !N) ch3.add("blk");
  st.ch3 = [...ch3]; save();
  $("chal3").innerHTML = CH3.map(([t, k]) => `<li class="${ch3.has(k) ? "ok" : ""}">${t}${ch3.has(k) ? N3[k] : ""}</li>`).join("");
  if (ch3.size === CH3.length) done("kitty");
}
$("panel3").onclick = e => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  const k = b.dataset.k;
  if ("BWT".includes(k)) { const was = k3[k]; k3.B = k3.W = k3.T = 0; k3[k] = was ? 0 : 1; }  // one colour at a time
  else k3[k] ^= 1;
  draw3();
};
draw3();

/* 4. NAND universality */
const nand = (a, b) => 1 - (a & b);
const pz = { a1: st.pa1 || "A", a2: st.pa2 || "0", b1: st.pb1 || "A", b2: st.pb2 || "B" };
const solved = new Set(st.solved || []);
function pick(id, key, opts) {
  $(id).innerHTML = opts.map(o => `<button class="tab ${pz[key] === o ? "sel" : ""}" data-o="${o}">${o === "G" ? "1st NAND" : o}</button>`).join("");
  $(id).onclick = e => { const b = e.target.closest("[data-o]"); if (!b) return; pz[key] = b.dataset.o; st["p" + key] = pz[key]; save(); draw4(); };
}
function draw4() {
  pick("p4a1", "a1", ["A", "0", "1"]); pick("p4a2", "a2", ["A", "0", "1"]);
  pick("p4b1", "b1", ["A", "B", "G", "1"]); pick("p4b2", "b2", ["A", "B", "G", "1"]);
  // puzzle 1
  const v1 = (src, A) => src === "A" ? A : +src;
  const rowsA = [0, 1].map(A => { const o = nand(v1(pz.a1, A), v1(pz.a2, A)); return [A, o, o === 1 - A]; });
  const okA = rowsA.every(r => r[2]);
  $("tt4a").innerHTML = `<tr><th>A</th><th>out</th><th>NOT A</th></tr>` + rowsA.map(([A, o, ok]) => `<tr><td>${A}</td><td>${o}</td><td class="${ok ? "okc" : "noc"}">${1 - A} ${ok ? "✓" : "✗"}</td></tr>`).join("");
  let s = `<text x="20" y="34" font-size="12" fill="#ccc">${pz.a1}</text><text x="20" y="58" font-size="12" fill="#ccc">${pz.a2}</text>`;
  s += wire(34, 30, 150, 33, 0, 100) + wire(34, 54, 150, 47, 0, 100) + gate("NAND", 150, 40, 0) + `<line x1="187" y1="40" x2="260" y2="40" stroke="#555" stroke-width="2.5"/><text x="266" y="44" font-size="12" fill="${okA ? "#8fd17a" : "#ccc"}">${okA ? "= NOT A ✓" : "out"}</text>`;
  $("sv4a").innerHTML = s;
  // puzzle 2: 1st NAND fixed on A, B
  const v2 = (src, A, B) => src === "A" ? A : src === "B" ? B : src === "G" ? nand(A, B) : 1;
  const rowsB = ["00", "01", "10", "11"].map(c => { const A = +c[0], B = +c[1], o = nand(v2(pz.b1, A, B), v2(pz.b2, A, B)); return [c, o, o === (A & B)]; });
  const okB = rowsB.every(r => r[2]);
  $("tt4b").innerHTML = `<tr><th>A</th><th>B</th><th>out</th><th>A AND B</th></tr>` + rowsB.map(([c, o, ok]) => `<tr><td>${c[0]}</td><td>${c[1]}</td><td>${o}</td><td class="${ok ? "okc" : "noc"}">${+c[0] & +c[1]} ${ok ? "✓" : "✗"}</td></tr>`).join("");
  const lbl = o => o === "G" ? "" : o;
  s = `<text x="8" y="29" font-size="12" fill="#ccc">A</text><text x="8" y="53" font-size="12" fill="#ccc">B</text>`;
  s += wire(22, 25, 50, 33, 0, 36) + wire(22, 49, 50, 47, 0, 36) + gate("NAND", 50, 40, 0) + `<text x="52" y="72" font-size="10" fill="#888">1st NAND</text>`;
  const src = (o, y) => o === "G" ? wire(87, 40, 190, y, 0, 140) : `<text x="${150}" y="${y + 4}" font-size="12" text-anchor="end" fill="#ccc">${lbl(o)}</text>` + wire(156, y, 190, y, 0, 170);
  s += src(pz.b1, 33) + src(pz.b2, 47) + gate("NAND", 190, 40, 0) + `<line x1="227" y1="40" x2="262" y2="40" stroke="#555" stroke-width="2.5"/><text x="266" y="44" font-size="12" fill="${okB ? "#8fd17a" : "#ccc"}">${okB ? "= AND ✓" : "out"}</text>`;
  $("sv4b").innerHTML = s;
  if (okA) solved.add("a"); if (okB) solved.add("b");
  st.solved = [...solved]; save();
  const msg = [];
  if (okA) msg.push("Puzzle 1 ✓ Tie both inputs to A (or one to 1): NAND becomes NOT.");
  if (okB) msg.push("Puzzle 2 ✓ NAND, then NOT-from-NAND = AND. With more NANDs you can make OR and NOR too.");
  $("fb4").innerHTML = msg.join("<br>"); $("fb4").className = "fb center " + (msg.length ? "ok" : "");
  if (solved.size === 2) done("nand");
}
draw4();

/* 5. quiz */
const QZ = [
  ["Two relays in a row, using the lower contacts, make…", ["an AND gate", "an OR gate", "an inverter"], 0, "Both must be triggered for current to get through."],
  ["An inverter's input is 0. Its output is…", ["0", "1"], 1, "The bar rests on the upper contact, and the relay has its own V."],
  ["What does the little circle on a gate symbol mean?", ["more power", "invert (NOT)", "a ground"], 1, "NAND = AND + circle, NOR = OR + circle."],
];
const qok = new Set(st.q || []);
$("quiz5").innerHTML = QZ.map(([q, opts], i) => `<div class="q"><p>${String.fromCharCode(97 + i)}) ${q}</p>
  <div class="guess wide left">${opts.map((o, j) => `<button data-q="${i}" data-a="${j}">${o}</button>`).join("")}</div>
  <div id="qf${i}" class="fb"></div></div>`).join("");
$("quiz5").onclick = e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  const i = +b.dataset.q, ok = +b.dataset.a === QZ[i][2];
  $("qf" + i).textContent = ok ? "✓ " + QZ[i][3] : "✗ Not quite. Try it in the steps above.";
  $("qf" + i).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(i);
  st.q = [...qok]; save();
  if (qok.size === QZ.length) done("quiz");
};

P.render();
