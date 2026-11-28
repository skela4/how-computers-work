// Lesson 1: switches -> bits. Progress is kept in localStorage.
const KEY = "hcw-l01";
const st = JSON.parse(localStorage.getItem(KEY) || "{}");
const steps = [...document.querySelectorAll("[data-step]")].map(s => s.dataset.step);
const $ = id => document.getElementById(id);

function done(step) {
  if (!st[step]) { st[step] = 1; localStorage.setItem(KEY, JSON.stringify(st)); }
  render();
}
function render() {
  let n = 0;
  for (const s of steps) {
    const ok = !!st[s];
    document.querySelector(`[data-step="${s}"]`).classList.toggle("ok", ok);
    n += ok;
  }
  $("pbar").style.width = (100 * n / steps.length) + "%";
  $("ptext").textContent = `${n} / ${steps.length} steps done`;
  $("donecard").hidden = n < steps.length;
  if (n === steps.length) localStorage.setItem("hcw-done-1", "1");
}

/* 1. switch */
let on = false, flips = 0;
$("swbtn").onclick = $("circuit").onclick = () => {
  on = !on; flips++;
  $("lever").setAttribute("x2", on ? 180 : 175);
  $("lever").setAttribute("y2", on ? 40 : 10);
  $("wire").setAttribute("stroke", on ? "#ffd43b" : "#666");
  $("bulb").setAttribute("fill", on ? "#ffd43b" : "#1c1c1c");
  $("bulb").setAttribute("stroke", on ? "#ffd43b" : "#666");
  $("swbtn").textContent = on ? "ON = 1" : "OFF = 0";
  if (flips >= 2) done("switch");
};

/* 2. noise game: a glass whose water level wobbles; guess which level was sent */
let mode = 10, sent = 0, answered = false;
const score = { 10: [0, 0], 2: [0, 0] };
const cv = $("glass"), cx = cv.getContext("2d");
const ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
function newRound() {
  sent = Math.floor(Math.random() * mode);
  answered = false;
  $("gfb").textContent = "";
  $("guess").innerHTML = [...Array(mode).keys()].reverse()
    .map(v => `<button data-g="${v}">${mode === 2 ? (v ? "1 · full" : "0 · empty") : v}</button>`).join("");
}
function setMode(m) {
  mode = m;
  $("m10").classList.toggle("sel", m === 10); $("m2").classList.toggle("sel", m === 2);
  newRound();
}
function drawGlass(t) {
  const H = 230, top = 15, L = 40, R = 160;
  // level 0 = empty-ish, top level = full; wobble ~0.09 of full height (same in both modes)
  const base = mode === 2 ? (sent ? 0.92 : 0.08) : 0.05 + 0.9 * sent / 9;
  const wob = 0.055 * Math.sin(t / 310 + ph[0]) + 0.03 * Math.sin(t / 170 + ph[1]) + 0.02 * Math.sin(t / 97 + ph[2]);
  const lvl = Math.min(1, Math.max(0, base + wob));
  cx.clearRect(0, 0, cv.width, cv.height);
  const y = top + H * (1 - lvl);
  const g = cx.createLinearGradient(0, y, 0, top + H);
  g.addColorStop(0, "#58c4dd"); g.addColorStop(1, "#1e6f8a");
  cx.fillStyle = g;
  cx.beginPath(); cx.moveTo(L, top + H);
  for (let x = L; x <= R; x += 4) cx.lineTo(x, y + 4 * Math.sin(x / 14 + t / 120));
  cx.lineTo(R, top + H); cx.fill();
  cx.strokeStyle = "#ddd"; cx.lineWidth = 3; cx.strokeRect(L, top, R - L, H);
  cx.fillStyle = "#ddd"; cx.font = "bold 16px monospace"; cx.textAlign = "right";
  for (let i = 0; i < mode; i++) {
    const ly = top + H * (1 - (mode === 2 ? (i ? 0.92 : 0.08) : 0.05 + 0.9 * i / 9));
    cx.strokeStyle = "rgba(255,255,255,.25)"; cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(L - 8, ly); cx.lineTo(R, ly); cx.stroke();
    cx.fillText(i, L - 12, ly + 4);
  }
  requestAnimationFrame(drawGlass);
}
$("guess").onclick = e => {
  const b = e.target.closest("[data-g]"); if (!b || answered) return;
  answered = true;
  const g = +b.dataset.g, ok = g === sent, s = score[mode];
  s[1]++; if (ok) s[0]++;
  $("gfb").textContent = ok ? `✓ right, it was ${sent}` : `✗ it was ${sent}, you said ${g}`;
  $("gfb").className = "fb center " + (ok ? "ok" : "no");
  $("sc10").textContent = `${score[10][0]} / ${score[10][1]}`;
  $("sc2").textContent = `${score[2][0]} / ${score[2][1]}`;
  if (score[10][1] >= 5 && score[2][1] >= 5) {
    $("glesson").innerHTML = "See it? <b>Same wobble</b> in both. With 10 levels you mix up neighbours; with 2 (empty/full) you're never wrong. That's why computers use only 0 and 1.";
    done("noise");
  }
  setTimeout(newRound, 1300);
};
$("m10").onclick = () => setMode(10);
$("m2").onclick = () => setMode(2);
setMode(10);
requestAnimationFrame(drawGlass);

/* 3. doubling */
// Visual: each + copies the whole list. Copy 1 gets the new switch OFF, copy 2 gets it ON.
let n = 1;
const lamps = (bits, isNew) => [...bits].map((b, i) =>
  `<span class="lamp ${b === "1" ? "on" : ""} ${i === 0 && isNew ? "new" : ""}"></span>`).join("");
function drawDouble(grew) {
  const total = 2 ** n;
  $("ncount").textContent = n;
  $("pattot").innerHTML = `${total.toLocaleString()} patterns` + (n > 1 ? ` <span class="muted small">= ${2 ** (n - 1)} × 2</span>` : "");
  if (n === 1) {
    $("patlist").innerHTML = `<div class="half"><div class="prow">${lamps("0")}</div><div class="prow">${lamps("1")}</div></div>
      <p class="small muted">1 switch: off or on. 2 patterns.</p>`;
  } else if (n <= 5) {
    const half = total / 2, rows = h => [...Array(half).keys()].map(i =>
      `<div class="prow">${lamps((i + h * half).toString(2).padStart(n, "0"), true)}</div>`).join("");
    $("patlist").innerHTML =
      `<div class="half a"><div class="tag">old list (${half}) + new switch <b>OFF</b></div>${rows(0)}</div>
       <div class="copyarrow">⬇ photocopy ⬇</div>
       <div class="half b ${grew ? "slidein" : ""}"><div class="tag">same list copied (${half}) + new switch <b>ON</b></div>${rows(1)}</div>`;
  } else {
    $("patlist").innerHTML = `<p class="small">Too many to draw now. Same trick though:<br><b>${(total / 2).toLocaleString()}</b> with the new switch off + <b>${(total / 2).toLocaleString()}</b> with it on = <b>${total.toLocaleString()}</b>.</p>`;
  }
  if (n >= 8) $("dblhint").innerHTML = "8 switches → 256. Every + <b>copies the list</b>: 2, 4, 8, 16, 32, 64, 128, 256.";
  if (n >= 8) done("double");
}
$("plus").onclick = () => { if (n < 16) { n++; drawDouble(true); } };
$("minus").onclick = () => { if (n > 1) { n--; drawDouble(false); } };
drawDouble(false);

/* 4. byte builder */
const W = [128, 64, 32, 16, 8, 4, 2, 1];
let bv = 0;
const CH = [
  ["Make the number 5", v => v === 5],
  ["Make the letter A (65)", v => v === 65],
  ["Make the first letter of your name, uppercase", v => v >= 65 && v <= 90 && v !== 65],
  ["Make the biggest number a byte can hold", v => v === 255],
];
const chDone = new Set(st.ch || []);
function drawByte() {
  $("byte").innerHTML = W.map((w, i) => `<div class="bit ${bv & w ? "on" : ""}" data-i="${i}">${bv & w ? 1 : 0}</div>`).join("");
  $("weights").innerHTML = W.map(w => `<div class="w ${bv & w ? "on" : ""}">${w}</div>`).join("");
  $("bnum").textContent = bv;
  $("bchr").textContent = bv >= 33 && bv <= 126 ? String.fromCharCode(bv) : bv === 32 ? "space" : "–";
  CH.forEach(([, f], i) => { if (f(bv)) chDone.add(i); });
  st.ch = [...chDone]; localStorage.setItem(KEY, JSON.stringify(st));
  $("chal").innerHTML = CH.map(([t], i) => `<li class="${chDone.has(i) ? "ok" : ""}">${t}</li>`).join("");
  if (chDone.size === CH.length) done("byte");
}
$("byte").onclick = e => { const b = e.target.closest(".bit"); if (b) { bv ^= W[b.dataset.i]; drawByte(); } };
$("clr").onclick = () => { bv = 0; drawByte(); };
drawByte();

/* 5. text -> bits, tap to flip */
let codes = [], orig = [], flipped = 0;
function loadText() {
  codes = [...$("txt").value].map(c => c.charCodeAt(0) & 255);
  orig = codes.slice();
  drawText();
}
function drawText() {
  $("txtbits").innerHTML = codes.map((c, k) => {
    const ch = c >= 32 && c <= 126 ? String.fromCharCode(c) : "?";
    const bits = W.map((w, i) => `<div class="bit ${c & w ? "on" : ""}" data-k="${k}" data-i="${i}">${c & w ? 1 : 0}</div>`).join("");
    return `<div class="charrow"><div class="ch ${c !== orig[k] ? "changed" : ""}">${ch === " " ? "␣" : ch}</div><div class="mini">${bits}</div><span class="muted small">${c}</span></div>`;
  }).join("");
}
$("txt").oninput = loadText;
$("txtbits").onclick = e => {
  const b = e.target.closest(".bit"); if (!b) return;
  codes[b.dataset.k] ^= W[b.dataset.i];
  drawText();
  if (++flipped >= 2) done("text");
};
loadText();

/* 6. quiz */
const ANS = {
  1: [v => v === "16", "Yes: 2×2×2×2 = 16.", "Not quite. Each switch doubles: 2, 4, 8, …"],
  2: [v => v === "10", "Yes: 2^10 = 1024 ≥ 1000, and 9 switches give only 512.", "Try doubling until you pass 1000 (step 3 can help)."],
  3: [v => v === "01100001", "Yes: 64 + 32 + 1 = 97. Lowercase = uppercase + 32 (one extra bit!).", "Use step 4: which values add up to 97?"],
};
const qok = new Set(st.q || []);
document.querySelectorAll("[data-q]").forEach(btn => btn.onclick = () => {
  const q = btn.dataset.q, v = $("q" + q).value.trim().replace(/\s/g, "");
  const [f, yes, no] = ANS[q], ok = f(v);
  $("f" + q).textContent = ok ? yes : no;
  $("f" + q).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(q);
  st.q = [...qok]; localStorage.setItem(KEY, JSON.stringify(st));
  if (qok.size === 3) done("quiz");
});

render();
