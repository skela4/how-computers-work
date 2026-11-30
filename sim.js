// sim.js — "Build a circuit" board. Step 1: the grid only (dots, gaps, tap targets).
const COLS = 6, ROWS = 5, GAP = 60, PAD = 24;
const W = PAD * 2 + GAP * (COLS - 1), H = PAD * 2 + GAP * (ROWS - 1);
const idx = (r, c) => r * COLS + c;
const xy = n => [PAD + (n % COLS) * GAP, PAD + Math.floor(n / COLS) * GAP];
const key = (a, b) => Math.min(a, b) + "-" + Math.max(a, b);

const EDGES = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  if (c + 1 < COLS) EDGES.push([idx(r, c), idx(r, c + 1)]);
  if (r + 1 < ROWS) EDGES.push([idx(r, c), idx(r + 1, c)]);
}

let picked = null;

function render() {
  let html = "";
  for (const [a, b] of EDGES) {
    const [x1, y1] = xy(a), [x2, y2] = xy(b), on = picked === key(a, b);
    html += on
      ? `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b6e01f" stroke-width="6" stroke-linecap="round"/>`
      : `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b9b9b2" stroke-width="1" stroke-dasharray="3 5"/>`;
  }
  for (let n = 0; n < ROWS * COLS; n++) {
    const [x, y] = xy(n);
    html += `<circle cx="${x}" cy="${y}" r="3.5" fill="#55554f"/>` +
      `<text x="${x + 5}" y="${y - 5}" font-size="9" fill="#8a8a85">${n}</text>`;
  }
  for (const [a, b] of EDGES) {   // invisible fat tap targets, on top
    const [x1, y1] = xy(a), [x2, y2] = xy(b);
    html += `<line data-k="${key(a, b)}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="24"/>`;
  }
  $("board").innerHTML = html;
}

$("svg").setAttribute("viewBox", `0 0 ${W} ${H}`);
$("svg").addEventListener("click", e => {
  const k = e.target.dataset && e.target.dataset.k;
  if (!k) return;
  picked = k;
  const [a, b] = k.split("-").map(Number), row = n => Math.floor(n / COLS), col = n => n % COLS;
  $("status").innerHTML = `gap <b>${k}</b>: dot ${a} (row ${row(a)}, col ${col(a)}) ↔ dot ${b} (row ${row(b)}, col ${col(b)}) · ${b - a === 1 ? "across" : "down"}`;
  render();
});
render();
