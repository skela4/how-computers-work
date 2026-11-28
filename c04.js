// Chapter 4 (Code, Petzold): the flashlight circuit, batteries, conductors, push/pipe/flow, the switch.
const P = makeProgress(4);
const { st, save, done } = P;

/* A loop circuit: battery on the left side, bulb on top, switch/gap on the bottom.
   opts: { level 0..1 (bulb brightness + electron speed), batts: [{flip}], parallel, gapRight: "wire"|"gap"|label,
           sw: "closed"|"open"|null, gapBottom: label|null, onBatt: index => {} } */
const L = 40, R = 300, T = 40, B = 175;
function circuit(svg, o) {
  const lv = o.level || 0, on = lv > 0;
  const wire = on ? "#ffd43b" : "#888";
  let s = "";
  // the loop, drawn as segments so gaps can be left open
  const seg = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${wire}" stroke-width="5" stroke-linecap="round"/>`;
  s += seg(L, T, 150, T) + seg(190, T, R, T);                     // top, bulb sits in the gap 150–190
  if (o.gapRight === "gap") s += seg(R, T, R, 85) + seg(R, 130, R, B);
  else s += seg(R, T, R, B);
  if (o.sw) s += seg(R, B, 195, B) + seg(145, B, L, B);           // switch sits in 145–195
  else if (o.gapBottom !== undefined && o.gapBottom !== null) s += seg(R, B, 200, B) + seg(140, B, L, B);
  else s += seg(R, B, L, B);
  s += seg(L, B, L, 135) + seg(L, 80, L, T);                      // battery area 80–135 on the left
  // electrons: dashed overlay moving counterclockwise (from − to +)
  if (on) {
    const dur = (2.6 / Math.max(lv, 0.15)).toFixed(2);
    s += `<path d="M${L} 80 V${T} H${R} V${B} H${L} V135" fill="none" stroke="#fff3a0" stroke-width="3" stroke-dasharray="2 16" stroke-linecap="round" class="elec" style="animation-duration:${dur}s"/>`;
  }
  // bulb
  const glow = on ? `<circle cx="170" cy="${T - 4}" r="${18 + 26 * lv}" fill="rgba(255,212,59,${0.15 + 0.35 * lv})"/>` : "";
  s += glow + `<circle cx="170" cy="${T - 4}" r="17" fill="${on ? `rgba(255,236,140,${0.4 + 0.6 * lv})` : "#222"}" stroke="${on ? "#ffd43b" : "#aaa"}" stroke-width="3"/>
    <path d="M160 ${T - 2} q5 -12 10 0 q5 12 10 0" fill="none" stroke="${on ? "#a65f00" : "#777"}" stroke-width="2"/>
    <line x1="150" y1="${T}" x2="160" y2="${T - 2}" stroke="${wire}" stroke-width="3"/><line x1="180" y1="${T - 2}" x2="190" y2="${T}" stroke="${wire}" stroke-width="3"/>`;
  // batteries
  const batt = (x, y, flip, i) => {
    const plusTop = !flip;
    return `<g class="batt" data-i="${i}" style="cursor:pointer">
      <rect x="${x - 15}" y="${y}" width="30" height="50" rx="4" fill="#2b3b2b" stroke="#bbb" stroke-width="2"/>
      <rect x="${x - 6}" y="${plusTop ? y - 5 : y + 50}" width="12" height="5" fill="#bbb"/>
      <text x="${x}" y="${y + 18}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${plusTop ? "+" : "−"}</text>
      <text x="${x}" y="${y + 42}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${plusTop ? "−" : "+"}</text></g>`;
  };
  const bs = o.batts || [{ flip: false }];
  if (bs.length === 1) s += batt(L, 82, bs[0].flip, 0);
  else if (!o.parallel) { // stacked end to end; draw smaller
    s += `<g transform="translate(0,0)">${batt(L, 58, bs[0].flip, 0)}${batt(L, 112, bs[1].flip, 1)}</g>`;
    s = s.replace(seg(L, B, L, 135) + seg(L, 80, L, T), seg(L, B, L, 167) + seg(L, 53, L, T));
  } else {
    s += batt(L - 22, 82, false, 0) + batt(L + 22, 82, false, 1);
    s += `<line x1="${L - 22}" y1="77" x2="${L + 22}" y2="77" stroke="${wire}" stroke-width="4"/><line x1="${L - 22}" y1="137" x2="${L + 22}" y2="137" stroke="${wire}" stroke-width="4"/>`;
  }
  // right-side gap content
  if (o.gapRight === "gap") s += `<text x="${R + 8}" y="112" font-size="13" fill="#fc6255">gap</text>`;
  // bottom: switch or gap with a material
  if (o.sw) {
    const closed = o.sw === "closed";
    s += `<g id="swg" style="cursor:pointer"><rect x="135" y="${B - 40}" width="70" height="60" fill="transparent"/>
      <circle cx="145" cy="${B}" r="5" fill="#fff"/><circle cx="195" cy="${B}" r="5" fill="#fff"/>
      <line x1="145" y1="${B}" x2="${closed ? 195 : 185}" y2="${closed ? B : B - 30}" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
  } else if (o.gapBottom !== undefined && o.gapBottom !== null) {
    s += `<rect x="140" y="${B - 14}" width="60" height="28" rx="6" fill="#1a1a1a" stroke="#666" stroke-dasharray="4 3"/>
      <text x="170" y="${B + 5}" text-anchor="middle" font-size="20">${o.gapBottom || ""}</text>`;
  }
  svg.innerHTML = s;
  if (o.onBatt) svg.querySelectorAll(".batt").forEach(g => g.onclick = () => o.onBatt(+g.dataset.i));
  if (o.onSw) { const g = svg.querySelector("#swg"); if (g) g.onclick = o.onSw; }
}

/* 1. build: add the wire, close the switch */
let w1 = false, s1 = false;
function draw1() {
  const lit = w1 && s1;
  circuit($("sv1"), { level: lit ? 0.8 : 0, gapRight: w1 ? "wire" : "gap", sw: s1 ? "closed" : "open", onSw: () => { s1 = !s1; draw1(); } });
  $("wire1").disabled = w1;
  $("sw1").textContent = s1 ? "pull the ends apart" : "touch the 2 loose ends";
  if (lit) { fb($("fb1"), true, "💡 It lights! The path goes all the way round: battery → wire → bulb → wire → back to the battery. <b>A circuit is a circle.</b>"); done("build"); }
  else if (w1 || s1) fb($("fb1"), false, "Still dark: there's a break somewhere. Any break = no light.");
  else $("fb1").textContent = "";
}
$("wire1").onclick = () => { w1 = true; draw1(); };
$("sw1").onclick = () => { s1 = !s1; draw1(); };
draw1();

/* 2. batteries: series (flip each) vs parallel */
let b2 = [false, false], par = false;
const seen2 = new Set(st.seen2 || []);
const CH2 = [["Light it with 2 batteries end to end", "ok"], ["Flip one: what happens?", "flip"], ["Try them side by side", "par"]];
function draw2() {
  let lv, volts, light, lasts;
  if (par) { lv = 0.45; volts = "1.5 V"; light = "dimmer"; lasts = "2×"; seen2.add("par"); }
  else if (b2[0] === b2[1]) { lv = 1; volts = "3 V"; light = "bright"; lasts = "1×"; seen2.add("ok"); }
  else { lv = 0; volts = "0 V"; light = "off"; lasts = "–"; seen2.add("flip"); }
  circuit($("sv2"), { level: lv, batts: [{ flip: b2[0] }, { flip: b2[1] }], parallel: par, onBatt: i => { if (!par) { b2[i] = !b2[i]; draw2(); } } });
  $("v2").textContent = volts; $("b2").textContent = light; $("l2").textContent = lasts;
  $("ser2").classList.toggle("sel", !par); $("par2").classList.toggle("sel", par);
  $("f2a").disabled = $("f2b").disabled = par;
  st.seen2 = [...seen2]; save();
  $("chal2").innerHTML = CH2.map(([t, k]) => `<li class="${seen2.has(k) ? "ok" : ""}">${t}${seen2.has(k) ? note2(k) : ""}</li>`).join("");
  if (seen2.size === 3) done("batt");
}
const note2 = k => ({ ok: ": 1.5 + 1.5 = 3 V, like one bigger battery.", flip: ": dark. The two + ends face each other and nothing can flow.", par: ": still 1.5 V, so dimmer, but they last twice as long." })[k];
$("f2a").onclick = () => { b2[0] = !b2[0]; draw2(); };
$("f2b").onclick = () => { b2[1] = !b2[1]; draw2(); };
$("ser2").onclick = () => { par = false; b2 = [false, false]; draw2(); };
$("par2").onclick = () => { par = true; draw2(); };
draw2();

/* 3. materials in the gap */
const MATS = [
  ["🔩", "steel bolt", 1], ["🪙", "coin", 1], ["💍", "gold ring", 1], ["🧵", "copper wire", 1], ["🍴", "fork", 1],
  ["🧽", "rubber", 0], ["📏", "plastic ruler", 0], ["✏️", "wood pencil", 0], ["🧦", "cloth", 0], ["💨", "air", 0],
];
const tried = new Set(st.tried3 || []);
let cur3 = null;
$("pick3").innerHTML = MATS.map(([e, n], i) => `<button data-v="${i}">${e} ${n}</button>`).join("");
function draw3() {
  const m = cur3 === null ? null : MATS[cur3];
  circuit($("sv3"), { level: m && m[2] ? 0.8 : 0, gapBottom: m ? m[0] : "" });
  $("tried3").textContent = `tried ${tried.size} / 5`;
  if (tried.size >= 5) done("mat");
}
$("pick3").onclick = e => {
  const b = e.target.closest("[data-v]"); if (!b) return;
  cur3 = +b.dataset.v; tried.add(cur3); st.tried3 = [...tried]; save();
  const [, n, c] = MATS[cur3];
  fb($("fb3"), !!c, c ? `💡 ${n}: metal is a <b>conductor</b>. Its electrons move easily.` :
    `✗ ${n}: an <b>insulator</b>. That's why wires are covered in plastic or rubber.`);
  draw3();
};
draw3();

/* 4. push / pipe / flow (flow = push ÷ thinness) */
let flowT = 0, flowAmps = 0;
const ch4 = new Set(st.ch4 || []);
const CH4 = [["Set the book's flashlight: 3 volts, 4 ohms", (v, r) => v === 3 && r === 4], ["Make the most flow you can", (v, r) => v === 6 && r === 1], ["Make zero flow", v => v === 0]];
function draw4() {
  const v = +$("push4").value, r = +$("res4").value;
  flowAmps = v / r;
  $("pv4").textContent = v; $("rv4").textContent = r;
  $("flow4").innerHTML = `flow: <b>${flowAmps.toFixed(2)}</b> amps` + (v === 3 && r === 4 ? ` <span class="small muted">(the book: 750 milliamps, a 2.25-watt bulb)</span>` : "");
  CH4.forEach(([, f], i) => { if (f(v, r)) ch4.add(i); });
  st.ch4 = [...ch4]; save();
  $("chal4").innerHTML = CH4.map(([t], i) => `<li class="${ch4.has(i) ? "ok" : ""}">${t}</li>`).join("");
  if (ch4.size === CH4.length) done("pipe");
}
function anim4(t) {
  const r = +$("res4").value, h = 50 - 4 * r, y = 60 - h / 2;   // thinner pipe for more ohms
  const lv = Math.min(1, flowAmps / 1.5);
  // drops are 20px apart: moving more than 10px per frame makes them look like they go BACKWARDS
  // (wagon-wheel effect), so speed grows with flow but stays under 9px/frame
  flowT = (flowT + 9 * (1 - Math.exp(-flowAmps / 1.5))) % 20;
  let drops = "";
  for (let x = -20 + flowT; x < 290; x += 20) drops += `<circle cx="${30 + x}" cy="60" r="${Math.max(2, h / 5)}" fill="#58c4dd"/>`;
  $("sv4").innerHTML = `<rect x="20" y="${y}" width="260" height="${h}" rx="${h / 2}" fill="#163a46" stroke="#58c4dd" stroke-width="2"/>
    <clipPath id="cp4"><rect x="20" y="${y}" width="260" height="${h}" rx="${h / 2}"/></clipPath>
    <g clip-path="url(#cp4)">${flowAmps > 0 ? drops : ""}</g>
    <circle cx="310" cy="60" r="${14 + 12 * lv}" fill="rgba(255,212,59,${0.12 + 0.4 * lv})"/>
    <circle cx="310" cy="60" r="14" fill="${lv > 0 ? `rgba(255,236,140,${0.3 + 0.7 * lv})` : "#222"}" stroke="#ffd43b" stroke-width="2"/>
    <text x="20" y="${y - 6}" font-size="12" fill="#aaa">push →</text>`;
  requestAnimationFrame(anim4);
}
$("push4").oninput = $("res4").oninput = draw4;
draw4(); requestAnimationFrame(anim4);

/* 5. the switch: closed = on (opposite of a door) */
let s5 = false, flips5 = 0;
function draw5() {
  circuit($("sv5"), { level: s5 ? 0.8 : 0, sw: s5 ? "closed" : "open", onSw: () => { s5 = !s5; flips5++; draw5(); } });
  $("lab5").innerHTML = s5 ? "switch <b style='color:var(--yel)'>CLOSED</b> → light ON" : "switch <b>OPEN</b> → light OFF";
  $("note5").innerHTML = "Opposite of a door! A closed door stops you. A <b>closed switch lets electricity through</b>. Either it's closed or open, there's no in-between.";
  if (flips5 >= 2) done("sw");
}
draw5();

/* 6. quiz: concept questions, tap an answer */
const QZ = [
  ["Two batteries end to end, and you flip one. The light…", ["gets brighter", "goes out", "gets dimmer"], 1, "Two + ends face each other, so electrons have nowhere to go."],
  ["Why are wires covered in plastic?", ["plastic is an insulator", "to make them thicker", "it adds voltage"], 0, "Plastic doesn't let electricity through, so it can't leak out."],
  ["A switch is “closed”. The light is…", ["off", "on"], 1, "Closed switch = the circle is complete = on."],
  ["What does the flashlight have in common with Morse and Braille?", ["it uses electrons", "it has only two states: on or off", "it's very old"], 1, "On or off, nothing in between: binary."],
];
const qok = new Set(st.q || []);
$("quiz6").innerHTML = QZ.map(([q, opts], i) => `<div class="q"><p>${String.fromCharCode(97 + i)}) ${q}</p>
  <div class="guess wide left">${opts.map((o, j) => `<button data-q="${i}" data-a="${j}">${o}</button>`).join("")}</div>
  <div id="qf${i}" class="fb"></div></div>`).join("");
$("quiz6").onclick = e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  const i = +b.dataset.q, ok = +b.dataset.a === QZ[i][2];
  $("qf" + i).textContent = ok ? "✓ " + QZ[i][3] : "✗ Not quite. Look back at the steps above.";
  $("qf" + i).className = "fb " + (ok ? "ok" : "no");
  if (ok) qok.add(i);
  st.q = [...qok]; save();
  if (qok.size === QZ.length) done("quiz");
};

P.render();
