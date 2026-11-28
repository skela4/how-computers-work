// Chapter 1 (Code, Petzold): blink counting vs Morse. Progress in localStorage.
const KEY = "hcw-c01";
const st = JSON.parse(localStorage.getItem(KEY) || "{}");
const steps = [...document.querySelectorAll("[data-step]")].map(s => s.dataset.step);
const $ = id => document.getElementById(id);
const save = () => localStorage.setItem(KEY, JSON.stringify(st));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function done(step) { if (!st[step]) { st[step] = 1; save(); } render(); }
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
  if (n === steps.length) localStorage.setItem("hcw-done-c1", "1");
}

const MORSE = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---",
  K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-",
  U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
  "?": "..--..", ".": ".-.-.-", ",": "--..--",
};
const FROM = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
// draw each dot/dash as its own shape with gaps, so "–––" never looks like one line
const pretty = c => `<span class="mc">${[...c].map(s => `<i class="${s === "." ? "d" : "h"}"></i>`).join("")}</span>`;

/* light + sound */
let actx, osc, gain;
function tone(on) {
  if (!$("snd").checked) return;
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    osc = actx.createOscillator(); gain = actx.createGain();
    osc.frequency.value = 620; gain.gain.value = 0;
    osc.connect(gain).connect(actx.destination); osc.start();
  }
  gain.gain.setTargetAtTime(on ? 0.15 : 0, actx.currentTime, 0.005);
}
function light(el, on) { el.classList.toggle("on", on); tone(on); }
let busy = false;
async function blinkSeq(el, seq) { // seq: [[onMs, offMs], ...]
  busy = true;
  for (const [a, b] of seq) { light(el, true); await sleep(a); light(el, false); await sleep(b); }
  busy = false;
}
const U = 220; // one Morse "dot" length in ms
function morseSeq(code) {
  return [...code].map((s, i) => [s === "." ? U : 3 * U, i < code.length - 1 ? U : 3 * U]);
}
function buttons(el, items, cls = "") {
  el.innerHTML = items.map(x => `<button class="${cls}" data-v="${x}">${x}</button>`).join("");
}
function fb(el, ok, text) { el.innerHTML = text; el.className = "fb center " + (ok ? "ok" : "no"); }

/* 1. counting */
let ans1 = null, right1 = st.r1 || 0;
const L1 = "ABCDEFGHI";
buttons($("pick1"), [...L1]);
$("sc1").textContent = `${right1} / 3 right`;
$("play1").onclick = async () => {
  if (busy) return;
  ans1 = L1[Math.floor(Math.random() * L1.length)];
  $("fb1").textContent = "";
  await blinkSeq($("fl1"), Array(L1.indexOf(ans1) + 1).fill([300, 300]));
};
$("pick1").onclick = e => {
  const v = e.target.dataset.v; if (!v || !ans1 || busy) return;
  const ok = v === ans1;
  fb($("fb1"), ok, ok ? `✓ ${L1.indexOf(ans1) + 1} blinks = ${ans1}` : `✗ it was ${L1.indexOf(ans1) + 1} blinks = ${ans1}`);
  if (ok) { right1++; st.r1 = right1; save(); }
  $("sc1").textContent = `${right1} / 3 right` + (right1 >= 3 ? ". Works, but imagine counting to 26 for Z…" : "");
  ans1 = null;
  if (right1 >= 3) done("count");
};

/* 2. pauses */
$("play2a").onclick = async () => {
  if (busy) return;
  await blinkSeq($("fl2"), Array(7).fill([300, 300]));
  $("q2").hidden = false;
  buttons($("pick2"), ["C", "E", "G", "BAD"]);
};
$("play2b").onclick = async () => {
  if (busy) return;
  const seq = [];
  for (const n of [2, 1, 4]) { for (let i = 0; i < n; i++) seq.push([300, i < n - 1 ? 300 : 1300]); }
  await blinkSeq($("fl2"), seq);
};
$("pick2").onclick = e => {
  const v = e.target.dataset.v; if (!v) return;
  if (v === "G") { fb($("fb2"), true, "✓ 7 blinks = G. Without pauses, BAD and G look the same! So letters need a pause between them. Now try ▶ with pauses."); done("pause"); }
  else if (v === "BAD") fb($("fb2"), false, "That's what was meant, but your friend only sees 7 blinks. Which letter is 7?");
  else fb($("fb2"), false, "Count: A=1, B=2, C=3 … which letter is 7?");
};

/* 3. compare */
function countAlpha(s) {
  let n = 0, unknown = new Set();
  for (const ch of s.toUpperCase()) {
    if (ch >= "A" && ch <= "Z") n += ch.charCodeAt(0) - 64;
    else if (ch !== " ") unknown.add(ch);
  }
  return [n, unknown];
}
function countMorse(s) {
  let n = 0;
  for (const ch of s.toUpperCase()) if (MORSE[ch]) n += MORSE[ch].length;
  return n;
}
let typed = false;
function drawCompare() {
  const s = $("msg").value;
  const [a, unk] = countAlpha(s);
  $("cntA").textContent = a;
  $("cntM").textContent = countMorse(s);
  $("mshow").innerHTML = s.toUpperCase().split(" ").map(w =>
    [...w].map(ch => MORSE[ch] ? `<span title="${ch}"><b>${ch}</b>${pretty(MORSE[ch])} <span class="n">${MORSE[ch].length}</span></span>` : "").join(" ")).join(" &nbsp;/&nbsp; ");
  $("cnote").innerHTML = unk.size
    ? `Counting has <b>no code</b> for: ${[...unk].join(" ")}. Morse does.`
    : "E and T are the shortest in Morse because they're the most common letters.";
}
$("msg").oninput = () => { drawCompare(); if (!typed) { typed = true; done("compare"); } };
drawCompare();

/* 4. read Morse */
const L4 = ["E", "T", "A", "N", "I", "M", "S", "O"];
function table(el, letters) {
  el.innerHTML = letters.map(c => `<span><b>${c}</b> ${pretty(MORSE[c])}</span>`).join("");
}
table($("tab4"), L4);
buttons($("pick4"), L4);
let ans4 = null, right4 = st.r4 || 0;
$("sc4").textContent = `${right4} / 4 right`;
$("play4").onclick = async () => {
  if (busy) return;
  if (!ans4) ans4 = L4[Math.floor(Math.random() * L4.length)];
  $("fb4").textContent = ""; $("seen4").innerHTML = "&nbsp;";
  await blinkSeq($("fl4"), morseSeq(MORSE[ans4]));
};
$("pick4").onclick = e => {
  const v = e.target.dataset.v; if (!v || !ans4 || busy) return;
  const ok = v === ans4;
  $("seen4").innerHTML = pretty(MORSE[ans4]);
  fb($("fb4"), ok, ok ? `✓ ${pretty(MORSE[ans4])} = ${ans4}` : `✗ that was ${pretty(MORSE[ans4])} = ${ans4}. Press ▶ for another.`);
  if (ok) { right4++; st.r4 = right4; save(); }
  $("sc4").textContent = `${right4} / 4 right`;
  ans4 = null;
  if (right4 >= 4) done("read");
};

/* 5. send Morse: hold < 250 ms = dot, longer = dash; 700 ms silence ends the letter */
const CH5 = [["Send E (·)", t => t.includes("E")], ["Send A (·–)", t => t.includes("A")], ["Send SOS", t => t.replace(/ /g, "").includes("SOS")]];
const chDone = new Set(st.ch5 || []);
let cur = "", text = "", downAt = 0, lastUp = 0, gapTimer = null, wordTimer = null;
function endLetter() { if (cur) { text += FROM[cur] || "?"; cur = ""; } }
function endWord() { if (text && !text.endsWith(" ")) text += " "; }
table($("tab5"), ["E", "T", "A", "S", "O", "H", "I"]);
function drawSend() {
  $("cur5").innerHTML = cur ? pretty(cur) : "&nbsp;";
  $("txt5").textContent = text || "\u00a0";
  CH5.forEach(([, f], i) => { if (f(text)) chDone.add(i); });
  st.ch5 = [...chDone]; save();
  $("chal5").innerHTML = CH5.map(([t], i) => `<li class="${chDone.has(i) ? "ok" : ""}">${t}</li>`).join("");
  if (chDone.size === CH5.length) done("send");
}
const key = $("key");
key.addEventListener("pointerdown", e => {
  e.preventDefault(); key.setPointerCapture(e.pointerId);
  clearTimeout(gapTimer); clearTimeout(wordTimer);
  downAt = performance.now();
  // timers can fire late (phone in background, slow tab): decide gaps from real time too
  if (lastUp && downAt - lastUp > 700) endLetter();
  if (lastUp && downAt - lastUp > 2200) endWord(); light($("fl5"), true); key.classList.add("down");
});
function release() {
  if (!downAt) return;
  lastUp = performance.now();
  const held = lastUp - downAt; downAt = 0;
  light($("fl5"), false); key.classList.remove("down");
  cur += held < 250 ? "." : "-";
  drawSend();
  gapTimer = setTimeout(() => {
    endLetter(); drawSend();
    wordTimer = setTimeout(() => { endWord(); drawSend(); }, 1500);
  }, 700);
}
key.addEventListener("pointerup", release);
key.addEventListener("pointercancel", release);
key.addEventListener("contextmenu", e => e.preventDefault());
$("clr5").onclick = () => { cur = ""; text = ""; lastUp = 0; drawSend(); };
drawSend();

/* 6. key idea */
const OPTS = ["light", "two", "Morse", "code"];
buttons($("pick6"), OPTS);
$("pick6").onclick = e => {
  const v = e.target.dataset.v; if (!v) return;
  if (v === "two") {
    $("fb6").innerHTML = "✓ <i>“The key word here is <b>two</b>. Two types of blinks, two vowel sounds, two different anything, really, can with suitable combinations convey all types of information.”</i> (p. 6)";
    $("fb6").className = "fb ok"; done("two");
  } else { $("fb6").textContent = "Not that one. Think: how many kinds of blink does Morse use?"; $("fb6").className = "fb no"; }
};

render();
