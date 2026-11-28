// Chapter 2 (Code, Petzold): codes grouped by length, the Morse tree, powers of 2.
const P = makeProgress(2);
const { st, save, done } = P;

/* 1. receiving: find -.-- (Y) in an A–Z table, timed */
const TARGET = "-.--";
$("code1").innerHTML = pretty(TARGET);
$("tab1").innerHTML = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(c =>
  `<button class="cell" data-v="${c}"><b>${c}</b> ${pretty(MORSE[c])}</button>`).join("");
let t0 = 0, tick = null;
$("start1").onclick = () => {
  $("tab1").hidden = false; t0 = performance.now(); $("fb1").textContent = "";
  clearInterval(tick);
  tick = setInterval(() => $("timer1").textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s", 100);
};
$("tab1").onclick = e => {
  const b = e.target.closest("[data-v]"); if (!b || !t0) return;
  if (b.dataset.v === "Y") {
    clearInterval(tick);
    const s = ((performance.now() - t0) / 1000).toFixed(1);
    fb($("fb1"), true, `✓ Y, in ${s} s. You had to scan letter by letter. Sending is easy, receiving is slow. Let's fix that.`);
    t0 = 0; done("receive");
  } else fb($("fb1"), false, `✗ ${b.dataset.v} is ${pretty(MORSE[b.dataset.v])}. Keep looking.`);
};

/* 2. tables by length. Table n = table n-1 followed by a dot, + table n-1 followed by a dash (p. 9) */
const EXTRA = { "..--": "Ü", ".-.-": "Ä", "---.": "Ö", "----": "*" }; // 4 leftover codes: accented letters
const letterOf = c => FROM[c] && !/\d/.test(FROM[c]) ? FROM[c] : (EXTRA[c] || "?");
function codesOfLen(n) {
  let list = [], prev = [""];
  for (let i = 0; i < n; i++) { list = [...prev.map(c => c + "."), ...prev.map(c => c + "-")]; prev = list; }
  return list;
}
let shown = 0;
function drawTables(animate) {
  let html = "", total = 0;
  for (let n = 1; n <= shown; n++) {
    const list = codesOfLen(n); total += list.length;
    const half = list.length / 2;
    const cell = c => `<span class="cell2"><b>${letterOf(c)}</b>${pretty(c)}</span>`;
    html += `<div class="ltable ${animate && n === shown ? "slidein" : ""}">
      <div class="tag">${n} symbol${n > 1 ? "s" : ""}: <b>${list.length} codes</b></div>
      ${n > 1 ? `<div class="sub a">previous table + <b>dot</b></div>` : ""}
      <div class="cells">${list.slice(0, half).map(cell).join("")}</div>
      ${n > 1 ? `<div class="sub b">previous table + <b>dash</b></div>` : ""}
      <div class="cells">${list.slice(half).map(cell).join("")}</div></div>`;
  }
  $("tabs2").innerHTML = html;
  $("next2").textContent = shown < 4 ? `+ next table (${shown + 1} symbol${shown ? "s" : ""})` : "all 4 tables built";
  $("next2").disabled = shown >= 4;
  if (shown >= 2) $("note2").innerHTML = `Each table is <b>twice</b> the one before: ${[2, 4, 8, 16].slice(0, shown).join(" → ")}.`;
  if (shown >= 4) {
    $("note2").innerHTML += ` Total 2 + 4 + 8 + 16 = <b>${total}</b>: 4 more than the 26 letters, so the last 4 codes are used for accented letters (Ü, Ä, Ö…, marked *).`;
    done("tables");
  }
}
$("next2").onclick = () => { if (shown < 4) { shown++; drawTables(true); } };
drawTables(false);

/* 3. tree: left to right, dot = up branch, dash = down branch, 4 levels */
const X = [70, 150, 230, 310], ROOT = 22, ROWS = 16, TOP = 14, H = 400; // x of levels 1–4
const nodeY = (code) => { // position by binary value of the path, dot = upper half
  const d = code.length; let idx = 0;
  for (const s of code) idx = idx * 2 + (s === "-" ? 1 : 0);
  const span = ROWS / 2 ** d;
  return TOP + H * ((idx * span + span / 2) / ROWS);
};
let path = "";
function drawTree() {
  let s = "";
  const all = [1, 2, 3, 4].flatMap(n => codesOfLen(n));
  const onPath = c => path.startsWith(c);
  for (const c of all) {
    const parent = c.slice(0, -1);
    const x1 = parent ? X[parent.length - 1] : ROOT, y1 = parent ? nodeY(parent) : TOP + H / 2;
    const x2 = X[c.length - 1], y2 = nodeY(c);
    const hot = onPath(c);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot ? "#ffd43b" : "#777"}" stroke-width="${hot ? 3.5 : 1.5}"/>`;
  }
  for (const c of all) {
    const x = X[c.length - 1], y = nodeY(c), here = c === path, hot = onPath(c);
    s += `<circle cx="${x}" cy="${y}" r="${c.length === 4 ? 10.5 : 13}" fill="${here ? "#ffd43b" : hot ? "#4a4320" : "#222"}" stroke="${hot ? "#ffd43b" : "#666"}"/>
          <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="${here ? "#000" : "#ddd"}">${letterOf(c)}</text>`;
  }
  s += `<circle cx="${ROOT}" cy="${TOP + H / 2}" r="6" fill="${path ? "#ffd43b" : "#fff"}"/>`;
  $("tree").innerHTML = s;
  $("path3").innerHTML = path ? `${pretty(path)} = <b>${letterOf(path)}</b>` : "&nbsp;";
  drawChal3();
}
const CH3 = [["Find R (· – ·)", "R"], ["Find Y", "Y"], ["Find Q", "Q"], ["Find your first initial", null]];
const ch3 = new Set(st.ch3 || []);
function drawChal3() {
  const L = letterOf(path);
  CH3.forEach(([, t], i) => { if (path && (t ? L === t : /[A-Z]/.test(L) && !["R", "Y", "Q"].includes(L))) ch3.add(i); });
  st.ch3 = [...ch3]; save();
  $("chal3").innerHTML = CH3.map(([t], i) => `<li class="${ch3.has(i) ? "ok" : ""}">${t}</li>`).join("");
  if (ch3.size === CH3.length) done("tree");
}
$("dot3").onclick = () => { path = path.length >= 4 ? "." : path + "."; drawTree(); };
$("dash3").onclick = () => { path = path.length >= 4 ? "-" : path + "-"; drawTree(); };
$("back3").onclick = () => { path = path.slice(0, -1); drawTree(); };
drawTree();

/* 4. powers of 2 */
let n4 = 1;
function drawPow() {
  const v = 2 ** n4;
  $("n4").textContent = n4;
  $("mul4").textContent = Array(n4).fill("2").join(" × ");
  $("res4").innerHTML = `2<sup>${n4}</sup> = ${v.toLocaleString()} codes`;
  const notes = { 4: "16: the 4-symbol table you built.", 5: "32: enough for the 10 digits (all 5 symbols long).", 6: "64: needed so every punctuation mark fits.", 8: "256: remember this one. It comes back with bytes.", 10: "1024: same as flipping a coin 10 times (heads/tails = 2 things, just like dot/dash)." };
  $("note4").textContent = notes[n4] || "";
  if (n4 >= 10) done("powers");
}
$("plus4").onclick = () => { if (n4 < 16) { n4++; drawPow(); } };
$("minus4").onclick = () => { if (n4 > 1) { n4--; drawPow(); } };
drawPow();

/* 5. quiz */
const ANS = {
  1: ["32", "✓ 2×2×2×2×2 = 2⁵ = 32.", "Multiply 2 by itself 5 times (step 4)."],
  2: ["30", "✓ 2 + 4 + 8 + 16 = 30 (step 2).", "Add the sizes of the four tables in step 2."],
  3: ["1024", "✓ 2¹⁰ = 1024. A coin has two sides, like dot and dash: it's binary.", "Two sides, 10 flips: 2 multiplied by itself 10 times."],
};
const qok = new Set(st.q || []);
document.querySelectorAll("[data-q]").forEach(btn => btn.onclick = () => {
  const q = btn.dataset.q, v = $("q" + q).value.trim().replace(/[\s,.]/g, "");
  const [a, yes, no] = ANS[q], ok = v === a;
  $("f" + q).textContent = ok ? yes : no;
  $("f" + q).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(q);
  st.q = [...qok]; save();
  if (qok.size === 3) done("quiz");
});

P.render();
