// sim.js — "Build a circuit" board.
// Place parts on gaps (wire, battery, bulb, switch); a tiny solver lights the bulbs,
// dots show the electrons moving, and tasks (ch 4–6) are checked with the Check button.
const WIDE = innerWidth > innerHeight;                  // laptop: wide board, phone: tall board
const COLS = WIDE ? 6 : 4, ROWS = WIDE ? 4 : 6, GAP = 60, PAD = 30;
const W = PAD * 2 + GAP * (COLS - 1), H = PAD * 2 + GAP * (ROWS - 1);
const N = ROWS * COLS;
const idx = (r, c) => r * COLS + c;
const xy = n => [PAD + (n % COLS) * GAP, PAD + Math.floor(n / COLS) * GAP];
const key = (a, b) => Math.min(a, b) + "-" + Math.max(a, b);

const EDGES = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  if (c + 1 < COLS) EDGES.push([idx(r, c), idx(r, c + 1)]);
  if (r + 1 < ROWS) EDGES.push([idx(r, c), idx(r + 1, c)]);
}

// parts: { "a-b": { t: "wire"|"battery"|"bulb"|"switch", flip?: bool, on?: bool } }
const SAVE = `hcw-sim-${COLS}x${ROWS}`;   // one saved board per shape
let parts = JSON.parse(localStorage.getItem(SAVE) || "{}");
let tool = "wire";
const save = () => localStorage.setItem(SAVE, JSON.stringify(parts));

// ---- solver: battery = 1 V with a little inside resistance, bulb = 1 Ω, wire / closed switch ≈ 0 Ω ----
const R = { wire: 0.001, switch: 0.001, bulb: 1, battery: 0.05 };
const FULL = 1 / (R.bulb + R.battery);   // current of one bulb on one battery = 100 % bright
const ends = k => k.split("-").map(Number);
const conducts = p => !(p.t === "switch" && !p.on);

// returns { I: size of current per part, S: signed current from its first dot to its second }
function solve(ps = parts) {
  const G = Array.from({ length: N }, () => new Float64Array(N + 1)); // last column = current pushed in
  for (let n = 0; n < N; n++) G[n][n] += 1e-9;                         // tiny leak so it always solves
  for (const [k, p] of Object.entries(ps)) {
    if (!conducts(p)) continue;
    const [a, b] = ends(k), g = 1 / R[p.t];
    G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g;
    if (p.t === "battery") {           // the battery pushes current out of its + dot
      const [plus, minus] = p.flip ? [a, b] : [b, a];
      G[plus][N] += g; G[minus][N] -= g;
    }
  }
  for (let i = 0; i < N; i++) {        // Gaussian elimination
    let m = i;
    for (let j = i + 1; j < N; j++) if (Math.abs(G[j][i]) > Math.abs(G[m][i])) m = j;
    [G[i], G[m]] = [G[m], G[i]];
    for (let j = i + 1; j < N; j++) {
      const f = G[j][i] / G[i][i];
      if (f) for (let c = i; c <= N; c++) G[j][c] -= f * G[i][c];
    }
  }
  const V = new Float64Array(N);
  for (let i = N - 1; i >= 0; i--) {
    let s = G[i][N];
    for (let c = i + 1; c < N; c++) s -= G[i][c] * V[c];
    V[i] = s / G[i][i];
  }
  const I = {}, S = {};
  for (const [k, p] of Object.entries(ps)) {
    const [a, b] = ends(k), g = 1 / R[p.t];
    if (!conducts(p)) S[k] = 0;
    else if (p.t === "battery") S[k] = g * (V[a] - V[b]) + (p.flip ? -g : g);
    else S[k] = g * (V[a] - V[b]);
    I[k] = Math.abs(S[k]);
  }
  return { I, S };
}

// ---- drawing (colours from DESIGN.md) ----
const C = { ink: "#161616", current: "#a87400", glow: "#ffd400", electron: "#1a5fd0", danger: "#a8402f", ok: "#1e6e2b", paper: "#f4f4f1" };
function partSvg(k, p, cur) {
  const [a, b] = ends(k);
  const [x1, y1] = xy(a), [x2, y2] = xy(b);
  const rot = b - a === 1 ? 0 : 90;
  const live = cur > 0.01, wc = live ? C.current : C.ink;
  const up = (x, y) => `transform="rotate(${-rot} ${x} ${y})"`;   // keep text upright on vertical parts
  const lead = len =>  // wire stubs from the two dots to the part body
    `<line x1="-30" y1="0" x2="${-len}" y2="0" stroke="${wc}" stroke-width="3"/><line x1="${len}" y1="0" x2="30" y2="0" stroke="${wc}" stroke-width="3"/>`;
  let body = "";
  if (p.t === "wire") {
    body = `<line x1="-30" y1="0" x2="30" y2="0" stroke="${wc}" stroke-width="${live ? 4 : 3}" stroke-linecap="round"/>`;
  } else if (p.t === "battery") {      // a real cell: body + a nub on the + end, + and − written on it
    const s = p.flip ? -1 : 1;
    body = lead(19) +
      `<rect x="-17" y="-10" width="34" height="20" fill="${C.paper}" stroke="${C.ink}" stroke-width="2"/>` +
      `<rect x="${s > 0 ? 17 : -21}" y="-5" width="4" height="10" fill="${C.ink}"/>` +
      `<rect x="${s > 0 ? -17 : 3}" y="-10" width="14" height="20" fill="${C.ink}"/>` +
      `<text x="${9 * s}" y="5" font-size="16" font-weight="bold" fill="${C.danger}" text-anchor="middle" ${up(9 * s, 0)}>+</text>` +
      `<text x="${-10 * s}" y="5" font-size="16" font-weight="bold" fill="${C.paper}" text-anchor="middle" ${up(-10 * s, 0)}>−</text>`;
  } else if (p.t === "bulb") {
    const glow = Math.min(1, cur / FULL);
    body = lead(14) +
      (glow > 0.01 ? `<circle r="${15 + 5 * glow}" fill="${C.glow}" opacity="${0.2 + 0.4 * glow}"/>` : "") +
      `<circle r="14" fill="${glow > 0.01 ? `rgba(255,212,0,${0.25 + 0.75 * glow})` : "#fff"}" stroke="${C.ink}" stroke-width="2"/>` +
      `<path d="M-9 -9 L9 9 M-9 9 L9 -9" stroke="${C.ink}" stroke-width="1.5"/>`;
  } else if (p.t === "switch") {
    body = lead(15) + `<circle cx="-15" r="4" fill="${C.ink}"/><circle cx="15" r="4" fill="${C.ink}"/>` +
      (p.on ? `<line x1="-15" y1="0" x2="15" y2="0" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`
            : `<line x1="-15" y1="0" x2="10" y2="-18" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`) +
      `<text ${rot ? `x="-8" y="3" text-anchor="end"` : `y="${p.on ? -9 : 15}" text-anchor="middle"`} font-size="9" font-weight="bold" fill="${p.on ? C.ok : C.danger}" transform="rotate(${-rot})">${p.on ? "ON" : "OFF"}</text>`;
  }
  return `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${rot})">${body}</g>`;
}

let flow = [];   // moving electron dots: one entry per part that carries current

function render() {
  const { I, S } = solve();
  let html = "";
  for (const [a, b] of EDGES) {
    if (parts[key(a, b)]) continue;
    const [x1, y1] = xy(a), [x2, y2] = xy(b);
    html += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#d6d6d0" stroke-width="0.6" stroke-dasharray="1 7"/>`;
  }
  for (const [k, p] of Object.entries(parts)) html += partSvg(k, p, I[k]);
  const used = new Set(Object.keys(parts).flatMap(ends));
  for (let n = 0; n < N; n++) {
    const [x, y] = xy(n);
    html += used.has(n) ? `<circle cx="${x}" cy="${y}" r="3.5" fill="#2b2b28"/>`   // joined dot: dark
                        : `<circle cx="${x}" cy="${y}" r="2" fill="#c4c4be"/>`;      // free dot: faint
  }
  for (const [a, b] of EDGES) {   // invisible fat tap targets, on top
    const [x1, y1] = xy(a), [x2, y2] = xy(b);
    html += `<line data-k="${key(a, b)}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="24"/>`;
  }
  $("board").innerHTML = html;
  // electrons move opposite to the "current" arrow: from − round to +. Speed grows with current.
  flow = Object.keys(parts).filter(k => I[k] > 0.01 && parts[k].t === "wire").map(k => {   // dots on bare wires only: keep the parts readable
    const [a, b] = ends(k);
    return { a: xy(a), b: xy(b), v: -Math.sign(S[k]) * 35 * Math.min(5, I[k] / FULL) };
  });
  $("status").innerHTML = explain(I);
}

const SPACE = 12;  // gap between electron dots, px
function animate(t) {
  let html = "";
  for (const f of flow) {
    const off = (((t / 1000) * f.v) % SPACE + SPACE) % SPACE;
    for (let d = off; d < GAP; d += SPACE) {
      const u = d / GAP;
      html += `<circle cx="${f.a[0] + (f.b[0] - f.a[0]) * u}" cy="${f.a[1] + (f.b[1] - f.a[1]) * u}" r="2.3" fill="${C.electron}"/>`;
    }
  }
  $("flow").innerHTML = html;
  requestAnimationFrame(animate);
}

function explain(I) {
  const list = Object.entries(parts);
  const bats = list.filter(([, p]) => p.t === "battery"), bulbs = list.filter(([, p]) => p.t === "bulb");
  const lit = bulbs.filter(([k]) => I[k] > 0.01);
  if (!list.length) return "Pick a part below, then tap a gap between two dots.";
  if (bats.some(([k]) => I[k] > 3)) return "⚠️ <b>Short circuit!</b> + and − are joined by bare wire. The current skips the bulb and drains the battery.";
  if (!bats.length) return "No battery yet: nothing pushes the electrons.";
  if (!bulbs.length) return "Add a bulb so you can see the current.";
  const skipped = bulbs.filter(([k]) => I[k] <= 0.01 && bypassed(k)).length;
  const why = skipped ? `<br>${skipped} dark bulb${skipped > 1 ? "s are" : " is"} skipped: a bare wire gives the current an easier way around.` : "";
  if (!lit.length) return (skipped ? "Bulb dark." : "Bulb dark: no closed loop from + back to − through it. Find the break.") + why;
  return `💡 ${lit.length}/${bulbs.length} bulb${bulbs.length > 1 ? "s" : ""} lit · brightness ` +
    lit.map(([k]) => Math.round(Math.min(1, I[k] / FULL) * 100) + "%").join(", ") + why;
}

// is there another path (not through this part) joining its two ends? then a wire is skipping it
function bypassed(skip) {
  const up = [...Array(N).keys()], find = n => up[n] === n ? n : (up[n] = find(up[n]));
  for (const [k, p] of Object.entries(parts)) {
    if (k === skip || !conducts(p) || p.t === "battery") continue;
    const [a, b] = ends(k); up[find(a)] = find(b);
  }
  const [a, b] = ends(skip);
  return find(a) === find(b);
}

// ---- tasks: each check returns null when done, or a hint saying what is missing ----
const of = t => Object.keys(parts).filter(k => parts[k].t === t);
function run(switchStates) {   // brightness of each bulb (0..1) with the switches set as given
  const ps = JSON.parse(JSON.stringify(parts));
  of("switch").forEach((k, i) => { if (switchStates) ps[k].on = switchStates[i]; });
  const { I } = solve(ps);
  return { b: of("bulb").map(k => Math.min(1, I[k] / FULL)), short: of("battery").some(k => I[k] > 3) };
}
const anyLit = r => r.b.some(x => x > 0.3);
function twoSwitches(want, name) {   // truth table check for 2 switches → "is a bulb lit?"
  const sw = of("switch");
  if (!of("battery").length || !of("bulb").length) return "You need a battery and a bulb.";
  if (sw.length !== 2) return `Use exactly 2 switches (you have ${sw.length}).`;
  let table = `<table class="tt"><tr><th>switch 1</th><th>switch 2</th><th>bulb</th><th></th></tr>`, ok = true;
  for (const [s1, s2] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const r = run([!!s1, !!s2]), lit = !r.short && anyLit(r), good = lit === want(s1, s2);
    ok = ok && good;
    table += `<tr><td>${s1 ? "ON" : "off"}</td><td>${s2 ? "ON" : "off"}</td><td>${lit ? "💡 lit" : "dark"}</td><td>${good ? "✅" : "❌"}</td></tr>`;
  }
  return ok ? null : `Not yet: the ❌ rows are wrong (${name}).` + table + "</table>";
}
const TASKS = [
  { name: "Light the bulb",
    goal: "Make one loop: battery → bulb → back to the other end of the battery.",
    check: () => anyLit(run()) ? null : "The bulb isn't lit. Electrons need a full loop from − round to +." },
  { name: "A switch",
    goal: "Add a switch so you can turn the bulb on and off.",
    check: () => {
      if (!of("switch").length) return "Add a switch into the loop.";
      const on = run(of("switch").map(() => true)), off = run(of("switch").map(() => false));
      if (!anyLit(on)) return "With the switch ON the bulb should light. Is the loop closed?";
      if (anyLit(off)) return "With the switch OFF the bulb still lights: the current goes around the switch. Put it IN the loop.";
      return null;
    } },
  { name: "Two dim bulbs",
    goal: "Two bulbs in the same loop, one after the other. Both light, but dimmer.",
    check: () => {
      const r = run(of("switch").map(() => true)), lit = r.b.filter(x => x > 0.3 && x < 0.7);
      if (of("bulb").length < 2) return "You need 2 bulbs.";
      return lit.length >= 2 ? null : "Put both bulbs in ONE loop, one after the other. They share the push, so each gets half.";
    } },
  { name: "Two bright bulbs",
    goal: "Two bulbs, both fully bright. Hint: give each bulb its own path from + to −.",
    check: () => {
      const r = run(of("switch").map(() => true));
      if (of("bulb").length < 2) return "You need 2 bulbs.";
      return r.b.filter(x => x > 0.9).length >= 2 ? null : "Each bulb needs its own path between + and −, side by side (that's called parallel).";
    } },
  { name: "AND: both switches",
    goal: "Two switches. The bulb lights only when switch 1 AND switch 2 are ON.",
    check: () => twoSwitches((a, b) => !!(a && b), "both must be ON") },
  { name: "OR: either switch",
    goal: "Two switches. The bulb lights when switch 1 OR switch 2 is ON (or both).",
    check: () => twoSwitches((a, b) => !!(a || b), "any one ON is enough") },
];
const TSAVE = "hcw-sim-tasks";
const tp = JSON.parse(localStorage.getItem(TSAVE) || '{"cur":0,"done":{}}');
const tsave = () => localStorage.setItem(TSAVE, JSON.stringify(tp));

const pad = n => String(n).padStart(2, "0");
function showTask() {
  const t = TASKS[tp.cur];
  $("tnum").textContent = `Task ${pad(tp.cur + 1)} / ${pad(TASKS.length)}`;
  $("tname").textContent = t.name;
  $("tgoal").textContent = t.goal;
  $("prev").disabled = tp.cur === 0;
  $("next").disabled = tp.cur === TASKS.length - 1;
  $("prog").innerHTML = TASKS.map((x, i) =>
    `<i class="${tp.done[i] ? "done" : ""} ${i === tp.cur ? "cur" : ""}" title="${x.name}"></i>`).join("");
  $("hint").hidden = !!tp.done[0];          // the how-to line goes away once you've built your first circuit
  win(false);
}
function win(on) {
  $("check").classList.toggle("win", on);
  $("check").textContent = on ? "Done ✓" : "Check";
  $("stage").classList.remove("flash");
  if (on) { void $("stage").offsetWidth; $("stage").classList.add("flash"); }   // restart the flash animation
}
function check() {
  const r = run(), miss = r.short ? "Fix the short circuit first." : TASKS[tp.cur].check();
  if (miss) { win(false); $("status").innerHTML = "❌ " + miss; return; }
  tp.done[tp.cur] = 1; tsave(); showTask(); win(true);
  $("status").innerHTML = tp.cur < TASKS.length - 1
    ? `<b>Done!</b> Tap ▶ for the next task (clear the board first if you like).`
    : `<b>All ${TASKS.length} tasks done!</b> AND and OR are exactly the gates of ch 6 and 8, built from switches.`;
}

// ---- input ----
function setTool(t) {
  tool = t;
  for (const b of document.querySelectorAll("#tools button")) b.classList.toggle("on", b.dataset.t === tool);
}

$("svg").setAttribute("viewBox", `0 0 ${W} ${H}`);
$("svg").addEventListener("click", e => {
  const k = e.target.dataset && e.target.dataset.k;
  if (!k) return;
  const p = parts[k];
  if (tool === "erase") delete parts[k];
  else if (p && p.t === "switch") p.on = !p.on;                      // tapping a switch always flips it (erase to remove)
  else if (p && p.t === tool && tool === "battery") p.flip = !p.flip; // tap a battery again = turn it around
  else if (p && p.t === tool) delete parts[k];                        // tap a wire/bulb again = remove
  else parts[k] = tool === "switch" ? { t: "switch", on: false } : { t: tool };
  save();
  render();
  win(false);
});
$("tools").addEventListener("click", e => {
  const t = e.target.closest("button")?.dataset.t;
  if (t === "clear") { if (confirm("Clear the board?")) { parts = {}; save(); render(); } }
  else if (t) setTool(t);
});
$("prev").onclick = () => { tp.cur--; tsave(); showTask(); render(); };
$("next").onclick = () => { tp.cur++; tsave(); showTask(); render(); };
$("check").onclick = check;
setTool("wire");
showTask();
render();
requestAnimationFrame(animate);
