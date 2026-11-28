// Chapter 7 (Code, Petzold): electromagnet, telegraph sounder, relay, relay chain across America.
const P = makeProgress(7);
const { st, save, done } = P;
const ON = "#ffd43b", OFF = "#777", WEAK = "#a08a3a";
const line = (x1, y1, x2, y2, c, w = 4) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const battery = (x, y, lab = "") => `<rect x="${x - 11}" y="${y}" width="22" height="36" rx="3" fill="#2b3b2b" stroke="#bbb" stroke-width="1.5"/>
  <text x="${x}" y="${y + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">+</text>
  <text x="${x}" y="${y + 31}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">−</text>
  ${lab ? `<text x="${x}" y="${y + 50}" text-anchor="middle" font-size="10" fill="#aaa">${lab}</text>` : ""}`;
const coil = (x, y, w, n, c) => { let s = ""; for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * w / n; s += `<ellipse cx="${cx}" cy="${y}" rx="${Math.max(1.5, w / n / 2 - 0.5)}" ry="13" fill="none" stroke="${c}" stroke-width="2"/>`; } return s; };
function chal(id, list, set, notes) {
  $(id).innerHTML = list.map(([t, k]) => `<li class="${set.has(k) ? "ok" : ""}">${t}${set.has(k) ? notes[k] : ""}</li>`).join("");
}
function hold(btn, down, up) {
  btn.addEventListener("pointerdown", e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) {} btn.classList.add("down"); down(); });
  const rel = () => { if (btn.classList.contains("down")) { btn.classList.remove("down"); up(); } };
  btn.addEventListener("pointerup", rel); btn.addEventListener("pointercancel", rel);
  btn.addEventListener("contextmenu", e => e.preventDefault());
}

/* sound: a short filtered noise burst. click = sharp/high, clack = duller/low */
let AC = null;
function snd(freq) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    const len = 0.04, buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length / 6));
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 3; g.gain.value = 1.6;
    src.buffer = buf; src.connect(f).connect(g).connect(AC.destination); src.start();
  } catch (e) { /* no audio: visuals still work */ }
}
const click = () => snd(2600), clack = () => snd(900);

/* 1. electromagnet picks up paper clips */
let on1 = false;
const ch1 = new Set(st.ch1 || []);
const CH1 = [["Switch on: pick up some clips", "lift"], ["Switch off while clips hang on it", "drop"], ["Try 0 turns of wire", "zero"], ["Lift all 8 clips", "all"]];
const N1 = { lift: ": current in a coil = magnet.", drop: ": no current, no magnet. That on/off control is the whole trick.", zero: ": a straight wire barely makes a magnet. The coil concentrates it.", all: ": more turns = stronger magnet." };
function draw1() {
  const turns = +$("turns1").value, c = on1 ? ON : OFF;
  const strength = on1 ? turns / 25 : 0;                       // 0..8 clips
  let s = "";
  // battery left, switch on top wire, coil around iron bar (x 110–270, y 70)
  s += line(30, 60, 30, 30, c) + line(30, 30, 70, 30, c) + line(110, 30, 120, 30, c) + line(120, 30, 120, 57, c)
     + line(260, 83, 260, 120, c) + line(260, 120, 30, 120, c) + line(30, 120, 30, 96, c);
  s += battery(30, 60);
  s += `<circle cx="70" cy="30" r="4" fill="#fff"/><circle cx="110" cy="30" r="4" fill="#fff"/>${line(70, 30, on1 ? 110 : 104, on1 ? 30 : 12, "#fff", 5)}`;
  s += `<rect x="105" y="62" width="170" height="16" rx="3" fill="#6b7177" stroke="#9aa"/><text x="100" y="74" text-anchor="end" font-size="10" fill="#aaa">iron bar</text>`;
  if (turns) s += coil(120, 70, 140, Math.min(16, turns / 12.5), on1 ? "#e8a33d" : "#a0703a");
  else s += line(120, 57, 120, 70, c, 2) + line(120, 70, 260, 70, c, 2) + line(260, 70, 260, 83, c, 2);
  if (on1 && turns) s += `<ellipse cx="190" cy="70" rx="100" ry="34" fill="none" stroke="rgba(255,212,59,.35)" stroke-dasharray="3 5"/>`;
  // 8 clips: lifted ones hang under the bar
  for (let i = 0; i < 8; i++) {
    const x = 128 + i * 16, up = i < Math.floor(strength);
    s += `<g style="transition:transform .25s ${up ? "ease-out" : "ease-in"};transform:translateY(${up ? 0 : 82}px)">
      <rect x="${x - 4}" y="80" width="9" height="20" rx="4" fill="none" stroke="#c9d1d9" stroke-width="2"/></g>`;
  }
  s += `<rect x="100" y="182" width="190" height="4" fill="#444"/><text x="195" y="178" text-anchor="middle" font-size="10" fill="#666">table</text>`;
  $("sv1").innerHTML = s;
  $("tv1").textContent = turns;
  $("sw1").textContent = `switch: ${on1 ? "ON" : "off"}`;
  if (on1 && strength >= 1) ch1.add("lift");
  if (on1 && turns === 0) ch1.add("zero");
  if (on1 && strength >= 8) ch1.add("all");
  st.ch1 = [...ch1]; save(); chal("chal1", CH1, ch1, N1);
  if (ch1.size === CH1.length) done("magnet");
}
$("sw1").onclick = () => {
  if (on1 && +$("turns1").value >= 25) ch1.add("drop");
  on1 = !on1; draw1();
};
$("turns1").oninput = draw1;
draw1();

/* 2. key + sounder; dot/dash by hold time, letters after a pause */
let down2 = false, t2 = 0, sym = "", word = "", gapT = null;
const ch2 = new Set(st.ch2 || []);
const CH2 = [["Send a dot (quick tap)", "dot"], ["Send a dash (hold a bit longer)", "dash"], ["Send any letter (wait after it)", "let"]];
const N2 = { dot: ": click-clack.", dash: ": click……clack.", let: ": you just sent a telegram, like Washington → Baltimore in 1844." };
function draw2() {
  const c = down2 ? ON : OFF;
  let s = "";
  // key (left) → wire → sounder (right): magnet + pivoting bar; earth return drawn as ground symbols
  s += `<text x="45" y="16" text-anchor="middle" font-size="11" fill="#9cc">key</text><text x="245" y="16" text-anchor="middle" font-size="11" fill="#cb9">sounder</text>`;
  s += `<rect x="10" y="98" width="80" height="10" rx="2" fill="#5a4630"/>`;
  s += `<g style="transform-origin:20px 80px;transition:transform .04s;transform:rotate(${down2 ? 8 : 0}deg)"><rect x="18" y="76" width="64" height="7" rx="3" fill="#b88a4a"/><circle cx="78" cy="72" r="7" fill="#222" stroke="#999"/></g>`;
  s += line(80, 98, 80, 90, c, 3) + line(90, 103, 108, 103, c) + line(132, 103, 200, 103, c) + `<text x="166" y="96" text-anchor="middle" font-size="10" fill="#888">long wire</text>`;
  s += `<rect x="108" y="94" width="24" height="18" rx="3" fill="#2b3b2b" stroke="#bbb" stroke-width="1.5"/><text x="120" y="107" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">+ −</text><text x="120" y="126" text-anchor="middle" font-size="10" fill="#888">battery</text>`;
  s += `<rect x="190" y="120" width="120" height="10" rx="2" fill="#5a4630"/><rect x="200" y="40" width="10" height="80" fill="#555"/>`;
  s += `<rect x="243" y="104" width="10" height="16" fill="#555"/><rect x="235" y="64" width="26" height="42" rx="3" fill="#6b7177"/>` + coil(235, 85, 26, 5, down2 ? "#e8a33d" : "#a0703a");
  s += line(200, 103, 235, 103, c, 3);
  s += `<g style="transform-origin:205px 50px;transition:transform .04s;transform:rotate(${down2 ? 14 : 0}deg)"><rect x="203" y="45" width="100" height="9" rx="3" fill="#c9d1d9"/></g>`;
  s += `<text x="300" y="${down2 ? 105 : 42}" text-anchor="middle" font-size="14" font-weight="700" fill="${ON}">${down2 ? "click!" : ""}</text>`;
  $("sv2").innerHTML = s;
}
hold($("key2"), () => { down2 = true; t2 = performance.now(); clearTimeout(gapT); click(); draw2(); }, () => {
  down2 = false; clack(); draw2();
  const ms = performance.now() - t2, k = ms < 220 ? "." : "-";
  sym += k; ch2.add(k === "." ? "dot" : "dash");
  $("tape2").innerHTML = pretty(sym);
  gapT = setTimeout(() => {
    const L = FROM[sym];
    if (L) { word += L; ch2.add("let"); } else word += "?";
    sym = ""; $("tape2").innerHTML = "";
    $("msg2").innerHTML = `received: <b class="mono">${word.slice(-12)}</b>${L ? "" : " <span class=\"muted small\">(? = not a letter)</span>"}`;
    st.ch2 = [...ch2]; save(); chal("chal2", CH2, ch2, N2);
    if (ch2.size === 3) done("sounder");
  }, 700);
  st.ch2 = [...ch2]; save(); chal("chal2", CH2, ch2, N2);
});
draw2(); chal("chal2", CH2, ch2, N2);

/* 3. relay: weak IN pulls the lever, lever closes a local battery circuit, strong OUT */
let in3 = false, holds3 = st.h3 || 0;
const ch3 = new Set(st.ch3 || []);
const CH3 = [["Send a signal in: watch the lever close", "in"], ["Let go: the lever springs back", "off"], ["Relay 3 signals", "three"]];
const N3 = { in: ": the weak current only has to move a light lever.", off: ": no hand touched the switch, electricity did it.", three: ": the hut runs by itself. Go fishing 🎣" };
function draw3() {
  const ci = in3 ? WEAK : OFF, co = in3 ? ON : OFF;
  let s = `<text x="4" y="146" font-size="11" fill="#9cc">← from New York (weak)</text><text x="336" y="50" text-anchor="end" font-size="11" fill="#cb9">to California (strong) →</text>`;
  const gnd = (x, y) => `<path d="M${x - 14} ${y} H${x + 14} M${x - 9} ${y + 6} H${x + 9} M${x - 4} ${y + 12} H${x + 4}" stroke="#888" stroke-width="2"/>`;
  // IN: weak wire from the left into the coil, coil down to ground
  s += line(0, 126, 150, 126, ci, 2.5);
  s += `<rect x="150" y="100" width="36" height="52" rx="3" fill="#6b7177"/><g transform="rotate(90 168 126)">${coil(140, 126, 56, 6, in3 ? "#e8a33d" : "#a0703a")}</g>`;
  s += line(168, 152, 168, 194, ci, 2.5) + gnd(168, 194) + `<text x="168" y="224" text-anchor="middle" font-size="10" fill="#888">ground</text>`;
  if (in3) s += `<text x="194" y="140" font-size="10" fill="${ON}">magnet!</text>`;
  // hut battery above the pivot; lever pivots at (60, 84) over the coil, pulled down onto the contact
  s += battery(60, 26) + `<text x="78" y="48" font-size="10" fill="#aaa">hut battery</text>`;
  s += line(60, 26, 60, 14, co) + line(60, 14, 16, 14, co) + line(16, 14, 16, 46, co) + gnd(16, 46);
  s += line(60, 62, 60, 72, co) + `<rect x="52" y="70" width="16" height="22" fill="#555"/>`;
  s += `<g style="transform-origin:60px 84px;transition:transform .06s;transform:rotate(${in3 ? 5.6 : 0}deg)"><rect x="60" y="80" width="192" height="8" rx="3" fill="#c9d1d9"/></g>`;
  s += `<rect x="238" y="103" width="24" height="7" fill="#d9a066"/><text x="250" y="124" text-anchor="middle" font-size="10" fill="#888">contact</text>`;
  s += line(262, 106, 300, 106, co) + line(300, 106, 300, 60, co) + line(300, 60, 340, 60, co, in3 ? 5 : 4);
  $("sv3").innerHTML = s;
  $("out3").innerHTML = in3 ? `in: <b style="color:${WEAK}">weak</b> (tired after 300 miles) → out: <b style="color:${ON}">fresh &amp; strong</b>` : `<span class="muted">lever up: the out-wire is off</span>`;
}
hold($("key3"), () => { in3 = true; ch3.add("in"); click(); draw3(); }, () => {
  in3 = false; clack(); holds3++; st.h3 = holds3; ch3.add("off"); if (holds3 >= 3) ch3.add("three");
  st.ch3 = [...ch3]; save(); draw3(); chal("chal3", CH3, ch3, N3);
  if (ch3.size === 3) done("relay");
});
draw3(); chal("chal3", CH3, ch3, N3);

/* 4. relay chain: segments ≤ 300 miles work; the signal hops hut to hut (each relay takes a moment) */
const MILES = 3000, MAXSEG = 300;
let lit4 = 0, timer4 = null, held4 = false;
const ch4 = new Set(st.ch4 || []);
const CH4 = [["Send with 0 huts", "zero"], ["Reach California", "ok"], ["Find the FEWEST huts that still works", "min"]];
const N4 = { zero: ": 3,000 miles of wire, nothing arrives.", ok: ": hut by hut, the signal is refreshed.", min: ": 9 huts = 10 wires of 300 miles each. That's just 3000 ÷ 300 − 1." };
function draw4() {
  const n = +$("huts4").value, segs = n + 1, seg = MILES / segs, good = seg <= MAXSEG;
  const x0 = 26, x1 = 314, X = i => x0 + (x1 - x0) * i / segs;
  let s = `<text x="${x0}" y="20" text-anchor="middle" font-size="11" fill="#9cc">NY</text><text x="${x1}" y="20" text-anchor="middle" font-size="11" fill="#cb9">CA</text>`;
  for (let i = 0; i < segs; i++) {
    const on = i < lit4, ok = seg <= MAXSEG;
    const col = on ? (ok ? ON : "#fc6255") : OFF;
    s += line(X(i), 60, X(i + 1), 60, col, on && !ok ? 2 : 4);
    if (on && !ok) s += `<text x="${(X(i) + X(i + 1)) / 2}" y="84" text-anchor="middle" font-size="10" fill="#fc6255">too weak: fades out</text>`;
  }
  for (let i = 1; i < segs; i++) s += `<rect x="${X(i) - 6}" y="48" width="12" height="12" fill="${i <= lit4 - 1 || (i < lit4 && good) ? "#8fd17a" : "#55493a"}"/><path d="M${X(i) - 8} 49 L${X(i)} 41 L${X(i) + 8} 49Z" fill="#a0703a"/>`;
  s += `<circle cx="${x0}" cy="60" r="7" fill="#9cc"/><circle cx="${x1}" cy="60" r="9" fill="${lit4 > segs - 1 && good ? ON : "#333"}" stroke="#cb9" stroke-width="2"/>`;
  s += `<text x="170" y="108" text-anchor="middle" font-size="12" fill="#ccc">${segs} wire${segs > 1 ? "s" : ""} of <tspan font-weight="700" fill="${good ? "#8fd17a" : "#fc6255"}">${Math.round(seg).toLocaleString()} miles</tspan> each</text>`;
  $("sv4").innerHTML = s;
  $("hv4").textContent = n;
}
function arrived() {
  const n = +$("huts4").value, good = MILES / (n + 1) <= MAXSEG;
  if (n === 0) ch4.add("zero");
  if (good) ch4.add("ok");
  if (good && n === 9) ch4.add("min");
  $("out4").innerHTML = good ? `💡 <b>California hears the click.</b>` : `Nothing in California. The wire after New York is too long.`;
  $("out4").className = "center fb " + (good ? "ok" : "no");
  st.ch4 = [...ch4]; save(); chal("chal4", CH4, ch4, N4);
  if (ch4.size === 3) done("usa");
}
hold($("key4"), () => {
  held4 = true; lit4 = 0; click();
  const n = +$("huts4").value, good = MILES / (n + 1) <= MAXSEG;
  const step = () => {
    if (!held4) return;
    lit4++; draw4();
    if (good && lit4 <= n) timer4 = setTimeout(step, 120); else arrived();
  };
  step();
}, () => { held4 = false; clearTimeout(timer4); clack(); lit4 = 0; draw4(); });
$("huts4").oninput = () => { lit4 = 0; draw4(); $("out4").textContent = ""; };
draw4(); chal("chal4", CH4, ch4, N4); chal("chal1", CH1, ch1, N1);

/* 5. quiz */
const QZ = [
  ["Iron bar + coil of wire + current = …", ["a magnet", "a battery", "a bulb"], 0, "And it stops being a magnet when the current stops."],
  ["What flips a relay's switch?", ["a person's finger", "an electric current", "a spring"], 1, "A switch worked by electricity: the key idea of this chapter."],
  ["Why does a relay help over long distances?", ["it makes the wire shorter", "it sends a fresh, strong current onward", "it speeds up electrons"], 1, "Weak in, strong out, from its own battery."],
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
