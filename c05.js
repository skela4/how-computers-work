// Chapter 5 (Code, Petzold), visual version: the loop, shared way back, the ground, tired long wires → relay huts.
const P = makeProgress(5);
const { st, save, done } = P;

const ON = "#ffd43b", OFF = "#666", BLUE = "#58c4dd", ORNG = "#ff9f43", COPPER = "#d98c4a";
const line = (x1, y1, x2, y2, c, w = 4, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const flow = (d, c = "#fff3a0", dur = 1.6, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="2 14" stroke-linecap="round" class="elec" style="animation-duration:${dur}s" opacity="${op}"/>`;
function houses(h) {
  return `<rect x="4" y="6" width="150" height="${h}" rx="10" fill="#1b2328" stroke="#3a4a55"/>
    <rect x="186" y="6" width="150" height="${h}" rx="10" fill="#28221b" stroke="#55493a"/>
    <text x="79" y="22" text-anchor="middle" font-size="12" fill="#9cc">your house</text>
    <text x="261" y="22" text-anchor="middle" font-size="12" fill="#cb9">friend's house</text>
    <line x1="170" y1="4" x2="170" y2="${h + 8}" stroke="#666" stroke-width="3" stroke-dasharray="6 5"/>`;
}
// vertical battery: top at y, 36 tall; + on top unless flip
const battery = (x, y, flip = false, big = false) => {
  const w = big ? 34 : 22, h = big ? 44 : 36, y0 = y - (big ? 4 : 0);
  return `<rect x="${x - w / 2}" y="${y0}" width="${w}" height="${h}" rx="3" fill="${big ? "#2f5d3a" : "#2b3b2b"}" stroke="#bbb" stroke-width="1.5"/>
  <text x="${x}" y="${y0 + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${flip ? "−" : "+"}</text>
  <text x="${x}" y="${y0 + h - 5}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${flip ? "+" : "−"}</text>`;
};
// bulb with brightness b (0..1)
const bulb = (x, y, b = 0) => `${b > 0 ? `<circle cx="${x}" cy="${y}" r="${13 + 15 * b}" fill="rgba(255,212,59,${(0.15 + 0.3 * b).toFixed(2)})"/>` : ""}
  <circle cx="${x}" cy="${y}" r="13" fill="${b > 0 ? `rgb(${Math.round(60 + 195 * b)},${Math.round(55 + 181 * b)},${Math.round(40 + 100 * b)})` : "#222"}" stroke="${b > 0 ? ON : "#aaa"}" stroke-width="2.5"/>`;
const swH = (x1, x2, y, closed) => `<circle cx="${x1}" cy="${y}" r="4" fill="#fff"/><circle cx="${x2}" cy="${y}" r="4" fill="#fff"/>
  ${line(x1, y, closed ? x2 : x2 - 6, closed ? y : y - 18, "#fff", 5)}`;
function hold(btn, down, up) {
  btn.addEventListener("pointerdown", e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) {} btn.classList.add("down"); down(); });
  const rel = () => { if (btn.classList.contains("down")) { btn.classList.remove("down"); up(); } };
  btn.addEventListener("pointerup", rel); btn.addEventListener("pointercancel", rel);
  btn.addEventListener("contextmenu", e => e.preventDefault());
}

/* 1. the loop: one wire does nothing; add the wire back and it works */
let on1 = false, fixed1 = !!st.fixed1, blinks1 = 0, tried1 = false;
function draw1() {
  const lit = on1 && fixed1, c = lit ? ON : OFF;
  let s = houses(160);
  s += line(50, 70, 50, 50, c) + line(50, 50, 95, 50, c) + line(135, 50, 290, 50, c) + line(290, 50, 290, 87, c);
  s += battery(50, 70) + bulb(290, 100, lit ? 1 : 0) + swH(95, 135, 50, on1);
  s += `<text x="115" y="70" text-anchor="middle" font-size="10" fill="#888">switch</text>`;
  if (fixed1) s += line(290, 113, 290, 150, c) + line(290, 150, 50, 150, c) + line(50, 150, 50, 106, c)
    + `<text x="170" y="143" text-anchor="middle" font-size="11" fill="${lit ? ON : "#aaa"}">the way back</text>`;
  else s += line(290, 113, 290, 150, "#444", 3, 'stroke-dasharray="5 6"') + line(290, 150, 50, 150, "#444", 3, 'stroke-dasharray="5 6"') + line(50, 150, 50, 106, "#444", 3, 'stroke-dasharray="5 6"')
    + `<text x="170" y="143" text-anchor="middle" font-size="12" fill="#fc6255">no way back ✗</text>`;
  if (lit) s += flow("M50 70 V50 H290 V150 H50 V106");
  if (on1 && !fixed1) s += flow("M50 70 V50 H120", "#fff3a0", 1.6, .5) + `<text x="210" y="40" text-anchor="middle" font-size="11" fill="#fc6255">stuck: nowhere to go</text>`;
  $("sv1").innerHTML = s;
  $("fix1").hidden = fixed1;
}
hold($("key1"), () => { on1 = true; draw1(); }, () => {
  on1 = false; draw1();
  if (!fixed1) { tried1 = true; fb($("fb1"), false, "Nothing! Electricity only flows around a <b>full loop</b>: out to the bulb <b>and back</b> to the battery."); return; }
  blinks1++;
  if (blinks1 >= 2) { fb($("fb1"), true, "It blinks! A circuit is a <b>circle</b>: 2 wires, one out and one back."); done("loop"); }
});
$("fix1").onclick = () => { fixed1 = true; st.fixed1 = 1; save(); draw1(); fb($("fb1"), true, tried1 ? "Now hold the switch again." : "Now hold the switch."); };
draw1();

/* 2. two loops, then share one wire back (animated merge) */
let you2 = false, fr2 = false, merged = false, mt = 0, raf2 = 0;
const seen2 = new Set();
function draw2() {
  const yB = 100 + 12 * mt, yO = 125 - 13 * mt;   // both slide to y=112
  const b = you2 ? BLUE : "#2f5a66", o = fr2 ? ORNG : "#7a5030";
  let s = houses(200);
  // blue loop: your battery → your switch → friend's bulb → back
  s += line(50, 45, 50, 35, b) + line(50, 35, 95, 35, b) + line(135, 35, 290, 35, b) + line(290, 35, 290, 47, b) + line(290, 73, 290, yB, b) + line(50, yB, 50, 81, b);
  s += battery(50, 45) + bulb(290, 60, you2 ? 1 : 0) + swH(95, 135, 35, you2);
  // orange loop: friend's battery (+ at bottom) → friend's switch → your bulb → back
  s += line(290, 186, 290, 205, o) + line(290, 205, 245, 205, o) + line(205, 205, 50, 205, o) + line(50, 205, 50, 178, o) + line(50, 152, 50, yO, o) + line(290, yO, 290, 150, o);
  s += battery(290, 150, true) + bulb(50, 165, fr2 ? 1 : 0) + swH(205, 245, 205, fr2);
  // way-back wires
  if (mt < 1) {
    s += line(50, yB, 290, yB, b, 4) + line(50, yO, 290, yO, o, 4);
    s += `<text x="170" y="${yB - 5}" text-anchor="middle" font-size="10" fill="#9cc">blue way back</text><text x="170" y="${yO + 14}" text-anchor="middle" font-size="10" fill="#e9a060">orange way back</text>`;
  } else {
    s += line(50, 112, 290, 112, you2 ? BLUE : fr2 ? ORNG : "#888", 6);
    if (you2 && fr2) s += line(50, 112, 290, 112, ORNG, 6, 'stroke-dasharray="10 10"');
    s += `<text x="170" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#ddd">shared way back</text>`;
  }
  if (you2) s += flow(`M50 45 V35 H290 V${yB} H50 V81`, "#dff6ff");
  if (fr2) s += flow(`M290 186 V205 H50 V${yO} H290 V150`, "#ffe2c4");
  s += `<text x="170" y="229" text-anchor="middle" font-size="12" fill="#fff">wires crossing the fence: <tspan font-weight="700" fill="${ON}">${mt < 1 ? 4 : 3}</tspan></text>`;
  $("sv2").innerHTML = s;
  $("mrg2").hidden = merged;
}
function check2() {
  if (!merged) { if (you2 || fr2) fb($("fb2"), true, "Two loops, two ways back: 4 wires over the fence. Now try sharing."); return; }
  if (you2) seen2.add("y"); if (fr2) seen2.add("f");
  if (seen2.size === 2) { fb($("fb2"), true, "Both loops use the <b>same</b> wire back and both still work. The book calls it the <b>common</b>: 3 wires instead of 4."); done("share"); }
  else fb($("fb2"), true, `Works for ${seen2.has("y") ? "you" : "your friend"}. Now the other side.`);
}
hold($("you2"), () => { you2 = true; draw2(); check2(); }, () => { you2 = false; draw2(); });
hold($("fr2"), () => { fr2 = true; draw2(); check2(); }, () => { fr2 = false; draw2(); });
$("mrg2").onclick = () => {
  merged = true; const t0 = performance.now();
  fb($("fb2"), true, "The two wires back become one. Hold each side to test.");
  const step = now => { mt = Math.min(1, (now - t0) / 700); draw2(); if (mt < 1) raf2 = requestAnimationFrame(step); };
  raf2 = requestAnimationFrame(step);
};
draw2();

/* 3. the ground as the way back */
let ground = false, big = false;
function draw3() {
  const bright = !ground ? 1 : big ? 1 : 0.12, c = ON;
  let s = houses(150);
  s += `<rect x="0" y="160" width="340" height="55" fill="#4a3424"/><text x="170" y="211" text-anchor="middle" font-size="11" fill="#e8c9a8">the Earth</text>`;
  s += line(50, 70, 50, 50, c) + line(50, 50, 290, 50, c) + line(290, 50, 290, 77, c);
  s += battery(50, 70, false, big) + bulb(290, 90, bright);
  if (!ground) {
    s += line(290, 103, 290, 135, c) + line(290, 135, 50, 135, c) + line(50, 135, 50, 110, c);
    s += flow("M50 70 V50 H290 V135 H50 V110");
    s += `<text x="110" y="129" text-anchor="middle" font-size="11" fill="${ON}">wire back</text>`;
  } else {
    s += line(290, 103, 290, 160, c) + line(50, 110, 50, 160, c);
    s += line(290, 160, 290, 195, COPPER, 7) + line(50, 160, 50, 195, COPPER, 7);
    s += `<text x="282" y="172" text-anchor="end" font-size="10" fill="#ffcf9e">copper pole</text><text x="58" y="172" font-size="10" fill="#ffcf9e">copper pole</text>`;
    const sp = big ? 1.6 : 4.5, op = big ? 0.8 : 0.35;
    s += flow("M50 70 V50 H290 V175", "#fff3a0", sp, op);
    for (const y of [182, 194]) s += flow(`M290 ${y} H50`, "#ffe9a8", sp * 1.3, op * 0.8);
    s += flow("M50 175 V110", "#fff3a0", sp, op);
  }
  s += `<rect x="105" y="29" width="130" height="16" rx="4" fill="#141414"/><text x="170" y="41" text-anchor="middle" font-size="11" fill="#fff">wires over the fence: <tspan font-weight="700" fill="${ON}">${ground ? 1 : 2}</tspan></text>`;
  $("sv3").innerHTML = s;
  ["w3", "g3"].forEach((id, i) => $(id).classList.toggle("sel", ground === !!i));
  ["b3s", "b3b"].forEach((id, i) => $(id).classList.toggle("sel", big === !!i));
  if (!ground) fb($("fb3"), true, "Normal loop: one wire out, one wire back.");
  else if (!big) fb($("fb3"), false, "Only a faint glow. The ground is a long, bumpy road back; a small battery can't push hard enough. Try the big one.");
  else { fb($("fb3"), true, "Lit, with <b>one</b> wire! The ground carries the flow back. It just needs a stronger push."); done("ground"); }
}
$("w3").onclick = () => { ground = false; draw3(); }; $("g3").onclick = () => { ground = true; draw3(); };
$("b3s").onclick = () => { big = false; draw3(); }; $("b3b").onclick = () => { big = true; draw3(); };
draw3();

/* 4. tired wires: brightness fades with miles since the last power source; relay huts refresh it */
const STOPS = [["next door", 0.02], ["1 mile", 1], ["10 miles", 10], ["100 miles", 100], ["300 miles", 300], ["600 miles", 600], ["1,500 miles", 1500], ["California, 3,000 miles", 3000]];
const XY = 30, XS = STOPS.map((_, i) => 62 + 258 * i / 7), RY = 78;
const FADE = 400;   // miles until the push is all used up; under 1/4 left = unreadable (book: "a couple of hundred miles")
let di = 0, huts = 0;
const ch4 = new Set(st.ch4 || []);
// miles → x on the strip: straight scale from you to your friend, so huts sit evenly
const mx = m => XY + (XS[di] - XY) * m / STOPS[di][1];
const xm = x => (x - XY) / (XS[di] - XY) * STOPS[di][1];
const mix = b => `rgb(${Math.round(90 + 165 * b)},${Math.round(90 + 122 * b)},${Math.round(90 - 31 * b)})`;
function draw4() {
  const D = STOPS[di][1], L = D / (huts + 1), xf = XS[di];
  const left = m => Math.max(0, 1 - (m - Math.floor(m / L + 1e-9) * L) / FADE);
  const bEnd = Math.max(0, 1 - L / FADE), lit = bEnd >= 0.25 - 1e-9;
  let s = `<line x1="${XY}" y1="${RY + 18}" x2="330" y2="${RY + 18}" stroke="#333" stroke-width="10" stroke-linecap="round"/>`;
  for (let x = XY; x < xf; x += 2) s += line(x, RY, Math.min(x + 2.5, xf), RY, mix(left(xm(x + 1))), 5, 'stroke-linecap="butt"');
  // you
  s += `<rect x="${XY - 13}" y="${RY - 10}" width="26" height="22" rx="3" fill="#1b2328" stroke="#58c4dd"/><text x="${XY}" y="${RY + 5}" text-anchor="middle" font-size="12">🔋</text>`;
  s += `<text x="${XY}" y="${RY + 40}" text-anchor="middle" font-size="11" fill="#9cc">you</text>`;
  // huts
  for (let k = 1; k <= huts; k++) {
    const x = mx(k * L);
    if (x < xf - 4) s += `<path d="M${x - 7} ${RY - 4} L${x} ${RY - 13} L${x + 7} ${RY - 4} V${RY + 6} H${x - 7} Z" fill="#3a3020" stroke="${ON}" stroke-width="1.5"/><text x="${x}" y="${RY - 16}" text-anchor="middle" font-size="9">⚡</text>`;
  }
  // friend + bulb
  s += `<rect x="${xf - 9}" y="${RY - 6}" width="18" height="16" rx="3" fill="#28221b" stroke="#cb9"/>`;
  s += bulb(xf, RY - 40, lit ? bEnd : 0);
  if (!lit) s += `<text x="${xf}" y="${RY - 36}" text-anchor="middle" font-size="11" fill="#fc6255">✗</text>`;
  const anchor = xf > 250 ? "end" : xf < 90 ? "start" : "middle";
  s += `<text x="${anchor === "end" ? 334 : xf}" y="${RY + 40}" text-anchor="${anchor}" font-size="11" fill="#cb9">friend</text>`;
  $("sv4").innerHTML = s;
  $("dv4").textContent = STOPS[di][0];
  $("hm4").disabled = huts === 0; $("hp4").disabled = huts >= 12;
  const hutTxt = huts ? ` Each ⚡ hut is a <b>relay</b> (chapter 7): it hears the tired blink and sends a fresh one with its own battery.` : "";
  if (bEnd > 0.6) fb($("out4"), true, "Bright 💡: the wire is short, almost no push is lost." + hutTxt);
  else if (lit) fb($("out4"), true, "Dim, but you can still read the blinks." + hutTxt);
  else fb($("out4"), false, "Too dark: the push is used up before it arrives. A longer wire alone can't fix this." + (huts ? hutTxt : " Try <b>+ relay hut</b>."));
  if (!lit && huts === 0) ch4.add("dark");
  if (di === 7 && lit) ch4.add("ca");
  st.ch4 = [...ch4]; save();
  $("chal4").innerHTML = [["Move your friend until the light dies", "dark"], ["Get a blink to California (3,000 miles)", "ca"]]
    .map(([t, k]) => `<li class="${ch4.has(k) ? "ok" : ""}">${t}</li>`).join("");
  if (ch4.has("dark") && ch4.has("ca")) done("distance");
}
$("dist4").oninput = e => { di = +e.target.value; draw4(); };
$("hp4").onclick = () => { huts = Math.min(12, huts + 1); draw4(); };
$("hm4").onclick = () => { huts = Math.max(0, huts - 1); draw4(); };
draw4();

/* 5. quiz */
const QZ = [
  ["Why did the bulb stay dark with only one wire?", ["the wire was too thin", "electricity needs a full loop: out and back", "the switch was broken"], 1, "No way back = no flow."],
  ["The Earth can replace…", ["the wire back", "the battery", "the bulb"], 0, "Copper poles in the ground at both ends; the dirt carries the flow back."],
  ["Why can't one long wire reach California?", ["the push gets used up along the wire", "the Earth is round", "wires are illegal"], 0, "Long wire = the push fades. Relay huts give it fresh power (ch 7)."],
];
const qok = new Set(st.q || []);
$("quiz5").innerHTML = QZ.map(([q, opts], i) => `<div class="q"><p>${String.fromCharCode(97 + i)}) ${q}</p>
  <div class="guess wide left">${opts.map((o, j) => `<button data-q="${i}" data-a="${j}">${o}</button>`).join("")}</div>
  <div id="qf${i}" class="fb"></div></div>`).join("");
$("quiz5").onclick = e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  const i = +b.dataset.q, ok = +b.dataset.a === QZ[i][2];
  $("qf" + i).textContent = ok ? "✓ " + QZ[i][3] : "✗ Not quite. Look back at the pictures.";
  $("qf" + i).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(i);
  st.q = [...qok]; save();
  if (qok.size === QZ.length) done("check");
};

P.render();
