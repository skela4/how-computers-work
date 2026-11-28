// Chapter 8 (Code, Petzold), simplified: one gate per step, doors analogy, then pick-the-gate jobs.
const P = makeProgress(8);
const { st, save, done } = P;
const ON = "#ffd43b", OFF = "#555";
const G = { NOT: a => 1 - a, AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b) };
const tog = (id, on) => $(id).classList.toggle("sel", on);
const ln = (x1, y1, x2, y2, live, w = 4) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${live ? ON : OFF}" stroke-width="${w}" stroke-linecap="round"/>`;
const flow = d => `<path d="${d}" fill="none" stroke="#fff3a0" stroke-width="2.5" stroke-dasharray="2 14" stroke-linecap="round" class="elec" style="animation-duration:1.4s"/>`;
const lamp = (x, y, on, r = 15) => `${on ? `<circle cx="${x}" cy="${y}" r="${r + 12}" fill="rgba(255,212,59,.35)"/>` : ""}<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? "#ffec8c" : "#222"}" stroke="${on ? ON : "#aaa"}" stroke-width="2.5"/>`;

/* gate symbol in local coords: inputs at x=0 (y = ±7 for two inputs), output on the right */
function sym(type, v) {
  const c = v ? ON : "#ccc", f = v ? "rgba(255,212,59,.15)" : "#1e1e1e";
  const bub = bx => `<circle cx="${bx}" cy="0" r="3.5" fill="#111" stroke="${c}" stroke-width="2"/>`;
  if (type === "AND" || type === "NAND") return `<path d="M0 -13 H17 A13 13 0 0 1 17 13 H0 Z" fill="${f}" stroke="${c}" stroke-width="2"/>${type === "NAND" ? bub(33.5) : ""}`;
  if (type === "OR" || type === "NOR") return `<path d="M0 -13 Q22 -13 34 0 Q22 13 0 13 Q8 0 0 -13 Z" fill="${f}" stroke="${c}" stroke-width="2"/>${type === "NOR" ? bub(37.5) : ""}`;
  return `<path d="M0 -11 L24 0 L0 11 Z" fill="${f}" stroke="${c}" stroke-width="2"/>${bub(27.5)}`;
}
const OUTX = { AND: 30, NAND: 37, OR: 34, NOR: 41, NOT: 31 };
// whole box: inputs with values on the left, big gate, lamp on the right
function box(type, a, b) {
  const two = type !== "NOT", out = two ? G[type](a, b) : G.NOT(a), S = 2, gx = 140, gy = 55;
  const inx = gx + (type === "OR" || type === "NOR" ? 6 : 0);
  const pin = (t, v, y) => `<circle cx="30" cy="${y}" r="13" fill="${v ? ON : "#222"}" stroke="${v ? ON : "#888"}" stroke-width="2"/>
    <text x="30" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${v ? "#000" : "#ddd"}">${v}</text>
    <text x="8" y="${y + 5}" text-anchor="middle" font-size="12" fill="#aaa">${t}</text>` + ln(43, y, inx, y, v);
  let s = two ? pin("A", a, gy - 14) + pin("B", b, gy + 14) : pin("A", a, gy);
  s += `<g transform="translate(${gx} ${gy}) scale(${S})">${sym(type, out)}</g>`;
  s += ln(gx + OUTX[type] * S, gy, 278, gy, out) + lamp(296, gy, out);
  s += `<text x="${gx + 30}" y="${gy + 46}" text-anchor="middle" font-size="13" font-weight="700" fill="${out ? ON : "#aaa"}">${type}</text>`;
  return [s, out];
}
// truth table that fills itself as you try each row
function table(id, two, type, seen, cur) {
  const rows = two ? ["00", "01", "10", "11"] : ["0", "1"];
  const f = r => two ? G[type](+r[0], +r[1]) : G.NOT(+r);
  $(id).innerHTML = `<tr>${two ? "<th>A</th><th>B</th>" : "<th>A</th>"}<th>lamp</th></tr>` + rows.map(r =>
    `<tr class="${r === cur ? "cur" : ""}">${[...r].map(d => `<td>${d}</td>`).join("")}<td>${seen.has(r) ? (f(r) ? "💡 1" : "· 0") : "?"}</td></tr>`).join("");
  return rows.every(r => seen.has(r));
}
function bit(id, name, v) { $(id).textContent = `${name} = ${v}`; $(id).classList.toggle("sel", !!v); }

/* 1. NOT (+ look inside) */
let a1 = 0;
const s1 = new Set(st.s1 || []);
function draw1() {
  $("sv1").innerHTML = box("NOT", a1)[0]; bit("a1", "A", a1);
  s1.add(String(a1)); st.s1 = [...s1]; save();
  if (table("tt1", false, "NOT", s1, String(a1))) { fb($("fb1"), true, "NOT flips it: 0 → 1, 1 → 0. Yes, the lamp is on with <b>no</b> input: the gate has its own power, the input just controls it."); done("not"); }
  else $("fb1").innerHTML = `<span class="muted">try A = 0 and A = 1</span>`;
  // inside: V → pivot → bar → contact → lamp; magnet under bar
  const pulled = a1 === 1, lit = !pulled;
  let t = `<text x="14" y="45" font-size="14" font-weight="700" fill="${ON}">V</text>` + ln(28, 40, 70, 40, true) + `<circle cx="70" cy="40" r="4" fill="#fff"/>`;
  t += `<line x1="70" y1="40" x2="190" y2="${pulled ? 62 : 40}" stroke="${lit ? ON : "#c9d1d9"}" stroke-width="5" stroke-linecap="round"/>`;
  t += `<rect x="190" y="35" width="10" height="10" fill="#d9a066"/>` + ln(200, 40, 278, 40, lit) + lamp(296, 40, lit, 12);
  t += `<rect x="110" y="72" width="44" height="26" rx="4" fill="${pulled ? "#e8a33d" : "#6b5232"}"/><text x="132" y="90" text-anchor="middle" font-size="13" font-weight="700" fill="${pulled ? "#000" : "#ddd"}">A = ${a1}</text>`;
  if (pulled) t += `<path d="M132 70 V58" stroke="${ON}" stroke-width="2" stroke-dasharray="3 3"/><path d="M127 62 L132 56 L137 62" fill="none" stroke="${ON}" stroke-width="2"/><text x="142" y="64" font-size="10" fill="${ON}">pull</text>`;
  t += `<text x="205" y="28" font-size="10" fill="#888">contact</text><text x="132" y="114" text-anchor="middle" font-size="10" fill="#888">magnet</text>`;
  $("sv1i").innerHTML = t;
}
$("a1").onclick = () => { a1 ^= 1; draw1(); };
$("peek1").onclick = () => { $("in1").hidden = !$("in1").hidden; };
draw1();

/* doors: open door = 1. Yellow shows how far the current gets. */
function door(x, y, open) {
  return ln(x, y - 34, x, y - 15, false, 6) + ln(x, y + 15, x, y + 34, false, 6) +
    (open ? `<line x1="${x}" y1="${y - 15}" x2="${x + 18}" y2="${y - 27}" stroke="#b88a4a" stroke-width="6" stroke-linecap="round"/>`
          : `<line x1="${x}" y1="${y - 15}" x2="${x}" y2="${y + 15}" stroke="#b88a4a" stroke-width="6" stroke-linecap="round"/>`);
}
const dlab = (x, y, name, open, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" font-weight="700" fill="${open ? ON : "#aaa"}">${name} ${open ? "open" : "shut"}</text>`;
function doorsAND(a, b) {
  const y = 45;
  let s = `<text x="10" y="${y + 5}" font-size="14" font-weight="700" fill="${ON}">V</text>`;
  s += ln(28, y, 120, y, true) + ln(120, y, 210, y, a) + ln(210, y, 278, y, a && b);
  s += door(120, y, a) + door(210, y, b) + dlab(120, y + 50, "A", a) + dlab(210, y + 50, "B", b) + lamp(296, y, a && b);
  if (a && b) s += flow(`M28 ${y} H278`);
  return s;
}
function doorsOR(a, b) {
  const y1 = 34, y2 = 96, ym = 65;
  let s = `<text x="6" y="${ym + 5}" font-size="14" font-weight="700" fill="${ON}">V</text>`;
  s += ln(22, ym, 60, ym, true) + ln(60, y1, 60, y2, true);
  s += ln(60, y1, 160, y1, true) + ln(160, y1, 250, y1, a) + ln(60, y2, 160, y2, true) + ln(160, y2, 250, y2, b);
  s += ln(250, y1, 250, ym, a) + ln(250, y2, 250, ym, b) + ln(250, ym, 278, ym, a || b);
  s += door(160, y1, a) + door(160, y2, b);
  s += dlab(190, 16, "A", a, "start") + dlab(190, 124, "B", b, "start") + lamp(296, ym, a || b);
  if (a) s += flow(`M22 ${ym} H60 V${y1} H250 V${ym} H278`);
  if (b) s += flow(`M22 ${ym} H60 V${y2} H250 V${ym} H278`);
  return s;
}

/* 2-4: two-input gate steps */
function twoStep(n, getType, doors, step, msg) {
  let a = 0, b = 0;
  const seen = {}, key = "s" + n;
  const load = t => seen[t] = seen[t] || new Set((st[key] || {})[t] || []);
  const draw = () => {
    const type = getType(), S = load(type);
    if (doors) $(`sv${n}d`).innerHTML = doors(a, b);
    $(`sv${n}`).innerHTML = box(type, a, b)[0];
    bit(`a${n}`, "A", a); bit(`b${n}`, "B", b);
    S.add(`${a}${b}`);
    st[key] = Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]])); save();
    const full = table(`tt${n}`, true, type, S, `${a}${b}`);
    const m = msg(type, full, seen);
    if (full) { fb($(`fb${n}`), true, m.html); if (m.ok) done(step); }
    else { $(`fb${n}`).innerHTML = `<span class="muted">${S.size} / 4 cases tried</span>`; $(`fb${n}`).className = "fb center"; }
  };
  $(`a${n}`).onclick = () => { a ^= 1; draw(); };
  $(`b${n}`).onclick = () => { b ^= 1; draw(); };
  draw();
  return draw;
}
twoStep(2, () => "AND", doorsAND, "and", (t, full) => ({ ok: full, html: "Only <b>1 and 1</b> lights the lamp. Inside: two relays in a row, like the switches in chapter 6." }));
twoStep(3, () => "OR", doorsOR, "or", (t, full) => ({ ok: full, html: "Anything with a <b>1</b> lights the lamp. Only 0 and 0 stays dark. Inside: two relays side by side." }));
let t4 = "NAND";
const draw4 = twoStep(4, () => t4, null, "flip", (t, full, seen) => {
  const both = ["NAND", "NOR"].every(k => seen[k] && seen[k].size === 4);
  const html = t === "NAND" ? "NAND is AND flipped: dark <b>only</b> for 1 and 1." : "NOR is OR flipped: lit <b>only</b> for 0 and 0.";
  return { ok: both, html: html + (both ? "" : ` <span class="muted">Now try ${t === "NAND" ? "NOR" : "NAND"}.</span>`) };
});
$("t4n").onclick = () => { t4 = "NAND"; tog("t4n", true); tog("t4o", false); draw4(); };
$("t4o").onclick = () => { t4 = "NOR"; tog("t4n", false); tog("t4o", true); draw4(); };

/* 5. pick the gate for each machine: the page tests all 4 cases */
const JOBS = [
  ["🚀 Rocket launch", "Two keys, A and B. The rocket fires only when <b>both</b> keys are turned.", "AND"],
  ["🔔 Doorbell", "Button A at the front door, button B at the back. <b>Either</b> button rings the bell.", "OR"],
  ["⚠️ Seatbelt light", "A and B are two seatbelts (1 = clicked). The light stays on until <b>both</b> are clicked.", "NAND"],
  ["🌙 Quiet lamp", "A and B are two buttons. The lamp is on only when <b>nobody</b> presses anything.", "NOR"],
];
const want = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0], NOR: [1, 0, 0, 0] };
const picks = st.picks || {};
function draw5() {
  $("jobs5").innerHTML = JOBS.map(([title, txt, ans], i) => {
    const p = picks[i], ok = p === ans;
    let res = "";
    if (p) {
      const got = ["00", "01", "10", "11"].map(c => G[p](+c[0], +c[1])), w = want[ans];
      res = `<table class="tt small"><tr><th>A</th><th>B</th><th>needed</th><th>${p} gives</th></tr>` + ["00", "01", "10", "11"].map((c, j) =>
        `<tr><td>${c[0]}</td><td>${c[1]}</td><td>${w[j]}</td><td class="${got[j] === w[j] ? "okc" : "noc"}">${got[j]} ${got[j] === w[j] ? "✓" : "✗"}</td></tr>`).join("") + `</table>
        <div class="fb center ${ok ? "ok" : "no"}">${ok ? "✓ Works in every case." : "✗ Some cases are wrong (red). Try another gate."}</div>`;
    }
    return `<div class="job ${ok ? "ok" : ""}"><b>${title}</b><p class="small">${txt}</p>
      <div class="tabs center2">${["AND", "OR", "NAND", "NOR"].map(g => `<button class="tab ${p === g ? "sel" : ""}" data-j="${i}" data-g="${g}">${g}</button>`).join("")}</div>${res}</div>`;
  }).join("");
  if (JOBS.every(([, , ans], i) => picks[i] === ans)) done("build");
}
$("jobs5").onclick = e => {
  const b = e.target.closest("[data-j]"); if (!b) return;
  picks[b.dataset.j] = b.dataset.g; st.picks = picks; save(); draw5();
};
draw5();

/* 6. quiz */
const QZ = [
  ["AND is like two doors…", ["in a row", "side by side"], 0, "The current has to get through both."],
  ["A NOT gate gets 0. It gives…", ["0", "1"], 1, "NOT always gives the opposite."],
  ["The little circle on a gate symbol means…", ["more power", "the answer is flipped", "a ground"], 1, "NAND = AND + circle, NOR = OR + circle."],
];
const qok = new Set(st.q || []);
$("quiz6").innerHTML = QZ.map(([q, opts], i) => `<div class="q"><p>${String.fromCharCode(97 + i)}) ${q}</p>
  <div class="guess wide left">${opts.map((o, j) => `<button data-q="${i}" data-a="${j}">${o}</button>`).join("")}</div>
  <div id="qf${i}" class="fb"></div></div>`).join("");
$("quiz6").onclick = e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  const i = +b.dataset.q, ok = +b.dataset.a === QZ[i][2];
  $("qf" + i).textContent = ok ? "✓ " + QZ[i][3] : "✗ Not quite. Try it in the steps above.";
  $("qf" + i).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(i);
  st.q = [...qok]; save();
  if (qok.size === QZ.length) done("check");
};

P.render();
