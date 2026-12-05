// sim.js — "Build a circuit" board.
// Step 2: place parts on gaps (wire, battery, bulb, switch); a tiny solver lights the bulbs.
const WIDE = innerWidth > innerHeight;                  // laptop: wide board, phone: tall board
const COLS = WIDE ? 7 : 5, ROWS = WIDE ? 5 : 7, GAP = 60, PAD = 30;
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

function solve() {
  const G = Array.from({ length: N }, () => new Float64Array(N + 1)); // last column = current pushed in
  for (let n = 0; n < N; n++) G[n][n] += 1e-9;                         // tiny leak so it always solves
  for (const [k, p] of Object.entries(parts)) {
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
  const I = {};                        // current through each part
  for (const [k, p] of Object.entries(parts)) {
    const [a, b] = ends(k);
    if (!conducts(p)) I[k] = 0;
    else if (p.t === "battery") I[k] = Math.abs(1 - (p.flip ? V[a] - V[b] : V[b] - V[a])) / R.battery;
    else I[k] = Math.abs(V[a] - V[b]) / R[p.t];
  }
  return I;
}

// ---- drawing ----
function partSvg(k, p, cur) {
  const [a, b] = ends(k);
  const [x1, y1] = xy(a), [x2, y2] = xy(b);
  const rot = b - a === 1 ? 0 : 90;
  const live = cur > 0.01, wc = live ? "#e0a800" : "#2b2b28";
  const lead = len =>  // wire stubs from the two dots to the part body
    `<line x1="-30" y1="0" x2="${-len}" y2="0" stroke="${wc}" stroke-width="3"/><line x1="${len}" y1="0" x2="30" y2="0" stroke="${wc}" stroke-width="3"/>`;
  let body = "";
  if (p.t === "wire") {
    body = `<line x1="-30" y1="0" x2="30" y2="0" stroke="${wc}" stroke-width="${live ? 4 : 3}" stroke-linecap="round"/>`;
  } else if (p.t === "battery") {
    const s = p.flip ? -1 : 1;           // long plate = + side
    body = lead(6) +
      `<line x1="${6 * s}" y1="-13" x2="${6 * s}" y2="13" stroke="#2b2b28" stroke-width="3"/>` +
      `<line x1="${-6 * s}" y1="-7" x2="${-6 * s}" y2="7" stroke="#2b2b28" stroke-width="5"/>` +
      `<text x="${16 * s}" y="-8" font-size="17" font-weight="bold" fill="#c0392b" text-anchor="middle" transform="rotate(${-rot} ${16 * s} -8)">+</text>`;
  } else if (p.t === "bulb") {
    const glow = Math.min(1, cur / FULL);
    body = lead(11) +
      (glow > 0.01 ? `<circle r="${12 + 14 * glow}" fill="#ffd400" opacity="${0.15 + 0.45 * glow}"/>` : "") +
      `<circle r="11" fill="${glow > 0.01 ? `rgba(255,212,0,${0.25 + 0.75 * glow})` : "#fff"}" stroke="#2b2b28" stroke-width="2"/>` +
      `<path d="M-7 -7 L7 7 M-7 7 L7 -7" stroke="#2b2b28" stroke-width="1.5"/>`;
  } else if (p.t === "switch") {
    body = lead(15) + `<circle cx="-15" r="4" fill="#2b2b28"/><circle cx="15" r="4" fill="#2b2b28"/>` +
      (p.on ? `<line x1="-15" y1="0" x2="15" y2="0" stroke="${wc}" stroke-width="4"/>`
            : `<line x1="-15" y1="0" x2="10" y2="-18" stroke="#2b2b28" stroke-width="4" stroke-linecap="round"/>`) +
      `<text y="${p.on ? 14 : 13}" font-size="9" font-weight="bold" text-anchor="middle" fill="${p.on ? "#2e8b3a" : "#c0392b"}" transform="rotate(${-rot})">${p.on ? "ON" : "OFF"}</text>`;
  }
  return `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${rot})">${body}</g>`;
}

function render() {
  const I = solve();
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
  $("status").innerHTML = explain(I);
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
});
$("tools").addEventListener("click", e => {
  const t = e.target.closest("button")?.dataset.t;
  if (t === "clear") { if (confirm("Clear the board?")) { parts = {}; save(); render(); } }
  else if (t) setTool(t);
});
setTool("wire");
render();
