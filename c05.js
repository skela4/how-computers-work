// Chapter 5 (Code, Petzold): long-wire telegraph, two-way, common, earth ground, wire length limits.
const P = makeProgress(5);
const { st, save, done } = P;

const ON = "#ffd43b", OFF = "#777";
const line = (x1, y1, x2, y2, c, w = 4) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const flowPath = (d, dur = 1.6) => `<path d="${d}" fill="none" stroke="#fff3a0" stroke-width="2.5" stroke-dasharray="2 14" stroke-linecap="round" class="elec" style="animation-duration:${dur}s"/>`;
function houses(h) {
  return `<rect x="4" y="6" width="150" height="${h}" rx="10" fill="#1b2328" stroke="#3a4a55"/>
    <rect x="186" y="6" width="150" height="${h}" rx="10" fill="#28221b" stroke="#55493a"/>
    <text x="79" y="22" text-anchor="middle" font-size="12" fill="#9cc">your house</text>
    <text x="261" y="22" text-anchor="middle" font-size="12" fill="#cb9">friend's house</text>
    <line x1="170" y1="4" x2="170" y2="${h + 8}" stroke="#666" stroke-width="3" stroke-dasharray="6 5"/>
    <text x="170" y="${h + 20}" text-anchor="middle" font-size="11" fill="#888">fence</text>`;
}
// vertical battery at (x, y..y+36), + on top
const battery = (x, y) => `<rect x="${x - 11}" y="${y}" width="22" height="36" rx="3" fill="#2b3b2b" stroke="#bbb" stroke-width="1.5"/>
  <text x="${x}" y="${y + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">+</text>
  <text x="${x}" y="${y + 31}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">−</text>`;
const bulb = (x, y, on) => `${on ? `<circle cx="${x}" cy="${y}" r="26" fill="rgba(255,212,59,.35)"/>` : ""}
  <circle cx="${x}" cy="${y}" r="13" fill="${on ? "#ffec8c" : "#222"}" stroke="${on ? ON : "#aaa"}" stroke-width="2.5"/>`;
// horizontal switch between x1 and x2 at y
const swH = (x1, x2, y, closed) => `<circle cx="${x1}" cy="${y}" r="4" fill="#fff"/><circle cx="${x2}" cy="${y}" r="4" fill="#fff"/>
  ${line(x1, y, closed ? x2 : x2 - 6, closed ? y : y - 18, "#fff", 5)}`;

/* 1. one-way telegraph: hold to light the friend's bulb */
let on1 = false, blinks1 = st.b1 || 0;
function draw1() {
  const c = on1 ? ON : OFF;
  let s = houses(170);
  // loop: battery (x=50, y 70–106) → top wire y=50 → bulb (x=290, y=100) → bottom wire y=150 → switch (95–135) → battery
  s += line(50, 70, 50, 50, c) + line(50, 50, 290, 50, c) + line(290, 50, 290, 87, c) + line(290, 113, 290, 150, c)
     + line(290, 150, 135, 150, c) + line(95, 150, 50, 150, c) + line(50, 150, 50, 106, c);
  s += battery(50, 70) + bulb(290, 100, on1) + swH(95, 135, 150, on1);
  if (on1) s += flowPath("M50 106 V150 H290 V50 H50 V70");
  $("sv1").innerHTML = s;
  $("cnt1").textContent = blinks1 ? `${blinks1} blink${blinks1 > 1 ? "s" : ""} sent. Morse works again, around the corner!` : "";
}
function hold(btn, down, up) {
  btn.addEventListener("pointerdown", e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); btn.classList.add("down"); down(); });
  const rel = () => { if (btn.classList.contains("down")) { btn.classList.remove("down"); up(); } };
  btn.addEventListener("pointerup", rel); btn.addEventListener("pointercancel", rel);
  btn.addEventListener("contextmenu", e => e.preventDefault());
}
hold($("key1"), () => { on1 = true; draw1(); }, () => {
  on1 = false; blinks1++; st.b1 = blinks1; save(); draw1();
  if (blinks1 >= 3) done("one");
});
draw1();

/* 2. two circuits; 4 wires or 3 with a common.
   Circuit A: your battery (left) + your switch → friend's bulb (right).
   Circuit B: friend's battery (right) + friend's switch → your bulb (left). */
let common = false, you = false, fr = false;
const seen2 = new Set(st.seen2 || []);
const CH2 = [["4 wires: send from your side", "y4"], ["Switch to 3 wires (common)", "c"], ["With 3 wires, both switches on: look at the common wire", "both"]];
function draw2() {
  const a = you ? ON : OFF, b = fr ? ON : OFF;
  let s = houses(200);
  if (!common) {
    // A: top wire y=40, return y=95
    s += line(50, 60, 50, 40, a) + line(50, 40, 290, 40, a) + line(290, 40, 290, 52, a) + line(290, 78, 290, 95, a)
       + line(290, 95, 135, 95, a) + line(95, 95, 50, 95, a) + line(50, 95, 50, 96, a);
    s += battery(50, 52) + bulb(290, 65, you) + swH(95, 135, 95, you);
    // B: wires y=130 and y=190
    s += line(290, 150, 290, 130, b) + line(290, 130, 50, 130, b) + line(50, 130, 50, 142, b) + line(50, 168, 50, 190, b)
       + line(50, 190, 205, 190, b) + line(245, 190, 290, 190, b) + line(290, 190, 290, 186, b);
    s += battery(290, 148) + bulb(50, 155, fr) + swH(205, 245, 190, fr);
    if (you) s += flowPath("M50 88 V95 H290 V40 H50 V52");
    if (fr) s += flowPath("M290 184 V190 H50 V130 H290 V148");
    s += `<text x="170" y="222" text-anchor="middle" font-size="12" fill="#fff">wires over the fence: <tspan font-weight="700" fill="${ON}">4</tspan></text>`;
  } else {
    // shared middle wire y=115 joins the − of your battery and the bottom of your friend's bulb… (book p. 33)
    const midOn = (you || fr) && !(you && fr);
    const m = midOn ? ON : OFF;
    s += line(50, 60, 50, 40, a) + line(50, 40, 95, 40, a) + line(135, 40, 290, 40, a) + line(290, 40, 290, 52, a) + line(290, 78, 290, 115, a);
    s += line(50, 96, 50, 115, (you || fr) ? ON : OFF);
    s += line(50, 115, 290, 115, m, 5);
    s += line(290, 115, 290, 148, b) + line(290, 184, 290, 190, b) + line(290, 190, 245, 190, b) + line(205, 190, 50, 190, b)
       + line(50, 190, 50, 168, b) + line(50, 142, 50, 115, b);
    s += battery(50, 60) + bulb(290, 65, you) + swH(95, 135, 40, you);
    s += battery(290, 148) + bulb(50, 155, fr) + swH(205, 245, 190, fr);
    s += `<circle cx="50" cy="115" r="5" fill="#fff"/><circle cx="290" cy="115" r="5" fill="#fff"/>
      <text x="170" y="109" text-anchor="middle" font-size="11" fill="#ccc">common</text>`;
    if (you && !fr) s += flowPath("M50 96 V115 H290 V40 H50 V60");
    if (fr && !you) s += flowPath("M290 184 V190 H50 V115 H290 V148");
    if (you && fr) s += flowPath("M50 96 V115 M290 115 V40 H50 V60") + flowPath("M290 184 V190 H50 V115 M290 115 V148");
    s += `<text x="170" y="222" text-anchor="middle" font-size="12" fill="#fff">wires over the fence: <tspan font-weight="700" fill="${ON}">3</tspan>${you && fr ? ` · <tspan fill="${ON}">common: no current!</tspan>` : ""}</text>`;
  }
  $("sv2").innerHTML = s;
  $("you2").textContent = `your switch: ${you ? "ON" : "off"}`;
  $("fr2").textContent = `friend's switch: ${fr ? "ON" : "off"}`;
  $("m2a").classList.toggle("sel", !common); $("m2b").classList.toggle("sel", common);
  if (!common && you) seen2.add("y4");
  if (common) seen2.add("c");
  if (common && you && fr) seen2.add("both");
  st.seen2 = [...seen2]; save();
  const notes = { y4: ": two separate circles, 4 wires.", c: ": 25% less wire, and each circle still works on its own.", both: ": both bulbs lit, yet no current in the common (the two flows cancel out, p. 35)." };
  $("chal2").innerHTML = CH2.map(([t, k]) => `<li class="${seen2.has(k) ? "ok" : ""}">${t}${seen2.has(k) ? notes[k] : ""}</li>`).join("");
  if (seen2.size === 3) done("two");
}
$("you2").onclick = () => { you = !you; draw2(); };
$("fr2").onclick = () => { fr = !fr; draw2(); };
$("m2a").onclick = () => { common = false; draw2(); };
$("m2b").onclick = () => { common = true; draw2(); };
draw2();

/* 3. earth ground: works only with high voltage */
let hi = false, sw3 = false;
const seen3 = new Set(st.seen3 || []);
function draw3() {
  const lit = sw3 && hi, c = lit ? ON : OFF;
  let s = houses(150);
  s += `<rect x="0" y="175" width="340" height="45" fill="#3b2a1a"/><text x="170" y="210" text-anchor="middle" font-size="12" fill="#c9a77a">the Earth: a huge sea of electrons</text>`;
  // battery − to ground (left), + to switch, wire over fence to bulb, bulb to ground (right)
  s += line(50, 60, 50, 45, c) + line(50, 45, 95, 45, c) + line(135, 45, 290, 45, c) + line(290, 45, 290, 77, c)
     + line(290, 103, 290, 185, c) + line(50, 96, 50, 185, c);
  s += battery(50, 60) + bulb(290, 90, lit) + swH(95, 135, 45, sw3);
  s += `<rect x="44" y="160" width="12" height="40" fill="#b87333"/><rect x="284" y="160" width="12" height="40" fill="#b87333"/>
    <text x="64" y="172" font-size="10" fill="#d9a066">copper pole</text>`;
  s += `<text x="66" y="82" font-size="11" fill="#aaa">${hi ? "100 V" : "1.5 V"}</text>`;
  if (lit) s += flowPath("M290 185 V45 H50 V60") + flowPath("M50 96 V190 H290", 2.4);
  $("sv3").innerHTML = s;
  $("lo3").classList.toggle("sel", !hi); $("hi3").classList.toggle("sel", hi);
  $("sw3").textContent = `switch: ${sw3 ? "ON" : "off"}`;
  if (sw3 && !hi) { fb($("fb3"), false, "Still dark. The Earth is huge but it resists: too much for a little 1.5 V battery."); seen3.add("lo"); }
  else if (lit) { fb($("fb3"), true, "💡 With a big push (high voltage) the Earth works as the return wire. Only 1 wire over the fence!"); seen3.add("hi"); }
  else $("fb3").textContent = "";
  st.seen3 = [...seen3]; save();
  if (seen3.size === 2) done("earth");
}
$("lo3").onclick = () => { hi = false; draw3(); };
$("hi3").onclick = () => { hi = true; draw3(); };
$("sw3").onclick = () => { sw3 = !sw3; draw3(); };
draw3();

/* 4. wire length: book numbers. Thin (20-gauge) 10 Ω / 1000 ft, thick (10-gauge) 1 Ω / 1000 ft.
   Flashlight: 3 V, 4 Ω bulb. High voltage: 120 V, house bulb 144 Ω. Wire counts twice (there and back). */
const DIST = [[50, "50 feet (next door)"], [500, "500 feet"], [5280, "1 mile"], [52800, "10 miles"], [528000, "100 miles"], [1056000, "200 miles"], [15840000, "3,000 miles (New York → California)"]];
let thick = false, hv = false;
const ch4 = new Set(st.ch4 || []);
const CH4 = [["Light it next door with the flashlight", "near"], ["Go 1 mile with the flashlight: what happens?", "mile"], ["Reach 10 miles (hint: you need BOTH buttons below)", "ten"], ["Try to reach California", "cal"]];
function draw4() {
  const i = +$("dist4").value, [ft, label] = DIST[i];
  const ohmsPer1000 = thick ? 1 : 10, Rw = 2 * ft * ohmsPer1000 / 1000;
  const V = hv ? 120 : 3, Rb = hv ? 144 : 4;
  const amps = V / (Rb + Rw);
  const bright = (Rb / (Rb + Rw)) ** 2;            // share of the bulb's full power
  $("dv4").textContent = label;
  const b = $("bulb4");
  b.classList.toggle("on", bright > 0.05);
  b.style.opacity = bright > 0.05 ? 0.35 + 0.65 * Math.min(1, bright) : 1;
  b.style.boxShadow = bright > 0.05 ? `0 0 ${10 + 40 * bright}px ${4 + 10 * bright}px rgba(255,212,59,${0.2 + 0.5 * bright})` : "none";
  const word = bright > 0.6 ? "bright" : bright > 0.2 ? "dim" : bright > 0.05 ? "barely glowing" : "dark";
  $("out4").innerHTML = `wire: <b>${Rw < 10 ? Rw.toFixed(1) : Math.round(Rw).toLocaleString()} ohms</b> · bulb: ${Rb} ohms<br>flow: <b>${amps < 0.01 ? amps.toFixed(4) : amps.toFixed(2)} amps</b> → <b>${word}</b>`;
  $("thin4").classList.toggle("sel", !thick); $("thick4").classList.toggle("sel", thick);
  $("lowv4").classList.toggle("sel", !hv); $("highv4").classList.toggle("sel", hv);
  if (i === 0 && !hv && bright > 0.6) ch4.add("near");
  if (i === 2 && !hv) ch4.add("mile");
  if (i === 3 && bright > 0.2) ch4.add("ten");
  if (i === 6) ch4.add("cal");
  st.ch4 = [...ch4]; save();
  const notes = { near: ": the wire adds only 1 ohm.", mile: ": over 100 ohms of thin wire, flow drops below 0.03 amps (book p. 38).", ten: ": a thick wire AND high voltage together just make it…", cal: ": hopeless, even with high voltage. The telegraph needed a new invention." };
  $("chal4").innerHTML = CH4.map(([t, k]) => `<li class="${ch4.has(k) ? "ok" : ""}">${t}${ch4.has(k) ? notes[k] : ""}</li>`).join("");
  if (ch4.size === CH4.length) done("far");
}
$("dist4").oninput = draw4;
$("thin4").onclick = () => { thick = false; draw4(); };
$("thick4").onclick = () => { thick = true; draw4(); };
$("lowv4").onclick = () => { hv = false; draw4(); };
$("highv4").onclick = () => { hv = true; draw4(); };
draw4();

/* 5. quiz */
const QZ = [
  ["With a shared “common” wire, how many wires cross the fence for 2-way talk?", ["4", "3", "1"], 1, "Each circuit still has its own wire, and they share the third."],
  ["Why can't you use the Earth as a wire with flashlight batteries?", ["the Earth is not metal", "the Earth resists too much for 1.5 V", "electrons get lost in the ground"], 1, "It works, but only with a bigger push (high voltage)."],
  ["You make the wire 10 times longer. The bulb gets…", ["brighter", "dimmer", "the same"], 1, "Longer wire = more resistance = less flow."],
];
const qok = new Set(st.q || []);
$("quiz5").innerHTML = QZ.map(([q, opts], i) => `<div class="q"><p>${String.fromCharCode(97 + i)}) ${q}</p>
  <div class="guess wide left">${opts.map((o, j) => `<button data-q="${i}" data-a="${j}">${o}</button>`).join("")}</div>
  <div id="qf${i}" class="fb"></div></div>`).join("");
$("quiz5").onclick = e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  const i = +b.dataset.q, ok = +b.dataset.a === QZ[i][2];
  $("qf" + i).textContent = ok ? "✓ " + QZ[i][3] : "✗ Not quite. Look back at the steps above.";
  $("qf" + i).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(i);
  st.q = [...qok]; save();
  if (qok.size === QZ.length) done("quiz");
};

P.render();
