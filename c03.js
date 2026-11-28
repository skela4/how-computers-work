// Chapter 3 (Code, Petzold): Braille cells, the a–j / +3 / +3,6 pattern, shift codes.
const P = makeProgress(3);
const { st, save, done } = P;

// letters as sets of raised dots (1–3 left column top→bottom, 4–6 right column)
const AJ = { a: "1", b: "12", c: "14", d: "145", e: "15", f: "124", g: "1245", h: "125", i: "24", j: "245" };
const BR = {};
"abcdefghij".split("").forEach((c, i) => {
  BR[c] = AJ[c];
  BR["klmnopqrst"[i]] = AJ[c] + "3";
});
"uvxyz".split("").forEach((c, i) => BR[c] = AJ["abcde"[i]] + "36");
BR.w = "2456"; // not in Braille's original French system (p. 16)
const norm = s => [...new Set(s)].sort().join("");
for (const k in BR) BR[k] = norm(BR[k]);
const LETTER = Object.fromEntries(Object.entries(BR).map(([k, v]) => [v, k]));
const CAP = "6", NUM = "3456";

// draw a cell: dots in reading order 1 4 / 2 5 / 3 6
function cellHTML(dots, opts = {}) {
  const order = ["1", "4", "2", "5", "3", "6"];
  return `<div class="bcell ${opts.cls || ""}">${order.map(d =>
    `<span class="bd ${dots.includes(d) ? "up" : ""} ${opts.hl && opts.hl.includes(d) ? "hl" : ""}" data-d="${d}">${opts.nums ? d : ""}</span>`).join("")}</div>`;
}

/* 1. tap the cell */
let dots1 = "";
const CH1 = [["Make a (one dot: dot 1)", "a"], ["Make b (dots 1 2)", "b"], ["Make c (dots 1 4)", "c"], ["Make the first letter of your name", null]];
const ch1 = new Set(st.ch1 || []);
function draw1() {
  $("cell1").outerHTML = cellHTML(dots1, { nums: true, cls: "big", }).replace('class="bcell big', 'id="cell1" class="bcell big');
  const L = LETTER[norm(dots1)];
  $("dots1").textContent = dots1 ? "dots " + norm(dots1).split("").join(" ") : "no dots raised";
  $("let1").textContent = L ? "= " + L : dots1 ? "= (not a letter)" : "";
  CH1.forEach(([, t], i) => { if (L && (t ? L === t : !"abc".includes(L))) ch1.add(i); });
  st.ch1 = [...ch1]; save();
  $("chal1").innerHTML = CH1.map(([t], i) => `<li class="${ch1.has(i) ? "ok" : ""}">${t}</li>`).join("");
  if (ch1.size === CH1.length) done("cell");
}
document.addEventListener("click", e => {
  const d = e.target.closest("#cell1 .bd"); if (!d) return;
  const k = d.dataset.d;
  dots1 = dots1.includes(k) ? dots1.replace(k, "") : dots1 + k;
  draw1();
});
$("clr1").onclick = () => { dots1 = ""; draw1(); };
draw1();

/* 2. the pattern: base a–j, + dot 3, + dots 3 and 6 */
let base = "c", used3 = !!st.u3, used6 = !!st.u6;
buttons($("pick2"), "abcdefghij".split(""));
function draw2(extra) {
  const b = AJ[base], i = "abcdefghij".indexOf(base);
  const k = "klmnopqrst"[i], u = "uvxyz"[i];
  let html = `<div><div>${cellHTML(b)}</div><b>${base}</b></div>`;
  if (used3) html += `<div class="arrow">→</div><div><div>${cellHTML(b + "3", { hl: "3" })}</div><b>${k}</b><div class="tiny">+3</div></div>`;
  if (used6) html += `<div class="arrow">→</div><div><div>${u ? cellHTML(b + "36", { hl: "36" }) : cellHTML("")}</div><b>${u || "–"}</b><div class="tiny">+3 +6</div></div>`;
  $("trio2").innerHTML = html;
  $("note2").innerHTML = used6 && !u ? "The +3+6 row stops at z (only 5 letters: u v x y z; w was added later)." :
    used3 && used6 ? `Same shape on top for <b>${base}</b>, <b>${k}</b>${u ? `, <b>${u}</b>` : ""}. Only the bottom dots change.` : "";
  if (used3 && used6) done("rows");
}
$("pick2").onclick = e => { const v = e.target.dataset.v; if (v) { base = v; draw2(); } };
$("add3").onclick = () => { used3 = st.u3 = true; save(); draw2(); };
$("add6").onclick = () => { used3 = used6 = st.u3 = st.u6 = true; save(); draw2(); };
draw2();

/* 3. read a random cell */
let ans3 = null, right3 = st.r3 || 0;
const POOL3 = "abcdeklmnouvxyz".split("");
function new3() {
  ans3 = POOL3[Math.floor(Math.random() * POOL3.length)];
  $("cell3").outerHTML = cellHTML(BR[ans3], { cls: "big ro" }).replace('class="bcell', 'id="cell3" class="bcell');
  const opts = new Set([ans3]);
  while (opts.size < 4) opts.add(POOL3[Math.floor(Math.random() * POOL3.length)]);
  buttons($("pick3"), [...opts].sort());
  $("sc3").textContent = `${right3} / 4 right`;
}
$("pick3").onclick = e => {
  const v = e.target.dataset.v; if (!v || !ans3) return;
  const ok = v === ans3;
  fb($("fb3"), ok, ok ? `✓ ${ans3}` : `✗ it was <b>${ans3}</b> (dots ${BR[ans3].split("").join(" ")})`);
  if (ok) { right3++; st.r3 = right3; save(); }
  if (right3 >= 4) done("read");
  ans3 = null; setTimeout(new3, 1100);
};
new3();

/* 4. text → Braille with capital and number indicators */
const DIG = "1234567890";
function toCells(s) {
  const out = []; let inNum = false;
  for (const ch of s) {
    if (ch === " ") { out.push({ d: "", lab: "space" }); inNum = false; continue; }
    if (DIG.includes(ch)) {
      if (!inNum) { out.push({ d: NUM, lab: "number", sh: 1 }); inNum = true; }
      out.push({ d: AJ["abcdefghij"[DIG.indexOf(ch)]], lab: ch });
      continue;
    }
    inNum = false;
    const lo = ch.toLowerCase();
    if (!BR[lo]) continue;
    if (ch !== lo) out.push({ d: CAP, lab: "capital", sh: 1 });
    out.push({ d: BR[lo], lab: ch });
  }
  return out;
}
const cellsRow = cells => cells.map(c => `<div class="bc ${c.sh ? "shift" : ""}">${cellHTML(c.d)}<div class="tiny">${c.lab}</div></div>`).join("");
function draw4() {
  const s = $("txt4").value, cells = toCells(s);
  $("out4").innerHTML = cellsRow(cells);
  if (/[A-Z]/.test(s) && /\d/.test(s) && s !== "Louis 1809") done("shift");
}
$("txt4").oninput = draw4;
draw4();

/* 5. quiz */
$("qnum").innerHTML = toCells("256").map(c => cellHTML(c.d)).join("");
const ANS = {
  1: ["64", "✓ 2⁶ = 64.", "Each dot is flat or raised: multiply 2 by itself 6 times."],
  2: ["256", "✓ 2⁸ = 256. Remember 256 from chapter 2? It will keep coming back.", "Multiply 2 by itself 8 times."],
  3: ["256", "✓ number sign, then b e f = 2 5 6. The same number the book uses (p. 18).", "First cell = number sign. Then a=1, b=2 … j=0."],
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
