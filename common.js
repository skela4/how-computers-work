// Shared helpers for chapter pages (c02+): progress, Morse table, small UI bits.
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function makeProgress(chapter) {
  const key = `hcw-c${String(chapter).padStart(2, "0")}`;
  const st = JSON.parse(localStorage.getItem(key) || "{}");
  const steps = [...document.querySelectorAll("[data-step]")].map(s => s.dataset.step);
  const save = () => localStorage.setItem(key, JSON.stringify(st));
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
    if (n === steps.length) localStorage.setItem("hcw-done-c" + chapter, "1");
  }
  const done = step => { if (!st[step]) { st[step] = 1; save(); } render(); };
  return { st, save, done, render };
}

const MORSE = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---",
  K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-",
  U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
  "?": "..--..", ".": ".-.-.-", ",": "--..--",
};
const FROM = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

// each dot/dash is its own shape with a gap, so "–––" never looks like one line
const pretty = c => `<span class="mc">${[...c].map(s => `<i class="${s === "." ? "d" : "h"}"></i>`).join("")}</span>`;

function buttons(el, items) {
  el.innerHTML = items.map(x => `<button data-v="${x}">${x}</button>`).join("");
}
function fb(el, ok, html) { el.innerHTML = html; el.className = "fb center " + (ok ? "ok" : "no"); }
