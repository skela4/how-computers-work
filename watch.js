// Calibre 011: a hand-wound mechanical watch movement (three.js, spec-sheet page).
// Real gear train: barrel 72 → center pinion 10 · center 80 → third pinion 10 · third 75 → fourth pinion 10 ·
// fourth 80 → escape pinion 8 · escape wheel 15 teeth. Balance 2.5 Hz = 5 beats/s = 18,000 beats/hour.
// Every wheel angle comes from ONE number (escape steps), so the ratios and directions are always right.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe7e7e3);
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 2.5; controls.maxDistance = 16;
const TARGET = new THREE.Vector3(0, 0, 0.05);
controls.target.copy(TARGET);

scene.add(new THREE.HemisphereLight(0xffffff, 0x9a968c, 1.7));
const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(3, 4, 6); scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 1.0); fill.position.set(-3, -2, -6); scene.add(fill);

const mat = (color, metal = 0.35, rough = 0.4) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
const M = {
  brass: mat(0xd2a64a, 0.45, 0.35), steel: mat(0xc3c7cf, 0.5, 0.3), plate: mat(0xd8d6d0, 0.2, 0.55),
  ruby: mat(0xc0103a, 0.1, 0.2), esc: mat(0x4f6a9e, 0.5, 0.3), brass2: mat(0xb8893a, 0.45, 0.4), black: mat(0x161616, 0.1, 0.5), case: mat(0xb9bcc2, 0.55, 0.3),
  lime: mat(0xb6e01f, 0, 0.5), blue: mat(0x2b4a8a, 0.4, 0.3), dark: mat(0x3a3a38, 0.3, 0.5),
};
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const cyl = (r, h, m, segs = 24) => { const g = new THREE.CylinderGeometry(r, r, h, segs); g.rotateX(Math.PI / 2); return mesh(g, m); };

/* ---------- gear geometry ---------- */
const MOD = 0.018;   // module: tooth size; pitch radius = MOD × teeth / 2
function gearGeo(N, depth, spokes = 0, ringOnly = false) {
  const r = MOD * N / 2, ro = r + MOD, rr = r - 1.25 * MOD, P = 2 * Math.PI / N, s = new THREE.Shape();
  const pt = (rad, a, first) => first ? s.moveTo(rad * Math.cos(a), rad * Math.sin(a)) : s.lineTo(rad * Math.cos(a), rad * Math.sin(a));
  for (let i = 0; i < N; i++) {
    const a = i * P;
    pt(rr, a - 0.5 * P, i === 0); pt(rr, a - 0.27 * P); pt(ro, a - 0.12 * P); pt(ro, a + 0.12 * P); pt(rr, a + 0.27 * P);
  }
  const rim = rr - Math.max(0.05, r * 0.12);
  if (ringOnly) { const h = new THREE.Path(); h.absarc(0, 0, rim, 0, 2 * Math.PI, true); s.holes.push(h); }
  else if (spokes) {
    const hub = Math.max(0.06, r * 0.2), half = Math.PI / spokes - 0.07 / r * 1.2;
    for (let k = 0; k < spokes; k++) {
      const c = (k + 0.5) * 2 * Math.PI / spokes, h = new THREE.Path();
      h.absarc(0, 0, rim, c - half, c + half, false);
      h.absarc(0, 0, hub, c + half * 0.8, c - half * 0.8, true);
      s.holes.push(h);
    }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function escapeGeo(depth) {   // 15 club teeth leaning the way the wheel turns (clockwise from the back)
  const N = 15, P = 2 * Math.PI / N, rr = 0.19, ro = 0.30, s = new THREE.Shape();
  for (let i = 0; i < N; i++) {
    const a = i * P, p = (rad, b) => [rad * Math.cos(b), rad * Math.sin(b)];
    const pts = [p(rr, a + 0.25 * P), p(ro, a), p(ro, a + 0.16 * P), p(rr, a + 0.7 * P)];   // tip leans forward (wheel turns towards lower angles)
    pts.forEach(([x, y], j) => (i === 0 && j === 0) ? s.moveTo(x, y) : s.lineTo(x, y));
  }
  for (let k = 0; k < 4; k++) { const c = (k + 0.5) * Math.PI / 2, h = new THREE.Path(); h.absarc(0, 0, 0.16, c - 0.55, c + 0.55, false); h.absarc(0, 0, 0.05, c + 0.4, c - 0.4, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g;
}

/* ---------- layout (units ≈ cm/1; seen from the back, +z towards you) ---------- */
const watch = new THREE.Group(); scene.add(watch);
const P = {   // arbor centres; distances = wheel radius + pinion radius so the teeth really mesh
  center: [0, 0], barrel: [0.45, 0.585], third: [0.608, -0.535], fourth: [0, -1.0], escape: [-0.70, -0.63],
  fork: [-0.93, -0.33], balance: [-1.20, 0.10],
};
const ang = (a, b) => Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]);

// main plate + case + crown
watch.add(mesh(new THREE.CylinderGeometry(1.86, 1.86, 0.05, 64).rotateX(Math.PI / 2), M.plate, 0, 0, -0.17));
const ring = mesh(new THREE.TorusGeometry(1.98, 0.13, 16, 96), M.case, 0, 0, 0.0); ring.scale.z = 2.7; watch.add(ring);
const crown = new THREE.Group(); crown.position.set(-2.17, 0, 0.0); watch.add(crown);   // 3 o'clock seen from the dial
{ const c = new THREE.CylinderGeometry(0.16, 0.16, 0.16, 20); c.rotateZ(Math.PI / 2); crown.add(mesh(c, M.case));
  for (let i = 0; i < 10; i++) { const r = mesh(new THREE.BoxGeometry(0.15, 0.02, 0.02), M.dark); const a = i / 10 * 2 * Math.PI; r.position.set(0, 0.16 * Math.cos(a), 0.16 * Math.sin(a)); crown.add(r); } }

// dial (front, faces -z) drawn on a canvas
const dialTex = (() => {
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), k = S / 2 / 1.86, X = x => S / 2 + x * k, Y = y => S / 2 - y * k;
  g.fillStyle = "#f3f2ec"; g.fillRect(0, 0, S, S); g.strokeStyle = g.fillStyle = "#161616";
  for (let i = 0; i < 60; i++) { const a = i / 60 * 2 * Math.PI, big = i % 5 === 0, r1 = 1.74, r0 = big ? 1.5 : 1.66;
    if (big && i === 30) continue;
    g.lineWidth = big ? 10 : 2; g.beginPath(); g.moveTo(X(r0 * Math.sin(a)), Y(r0 * Math.cos(a))); g.lineTo(X(r1 * Math.sin(a)), Y(r1 * Math.cos(a))); g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.arc(X(0), Y(-1), 0.34 * k, 0, 2 * Math.PI); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; g.lineWidth = i % 3 ? 1.5 : 3; g.beginPath(); g.moveTo(X(0.26 * Math.sin(a)), Y(-1 + 0.26 * Math.cos(a))); g.lineTo(X(0.33 * Math.sin(a)), Y(-1 + 0.33 * Math.cos(a))); g.stroke(); }
  g.font = "600 44px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.fillText("CALIBRE 011", X(0), Y(0.72));
  g.font = "26px ui-monospace, Menlo, monospace"; g.fillStyle = "#8a8a85"; g.fillText("ARCHIVE · 18000 A/h", X(0), Y(0.58));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
})();
const dial = mesh(new THREE.CircleGeometry(1.86, 96), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.7 }), 0, 0, -0.205);
dial.rotation.y = Math.PI; watch.add(dial);

// a wheel = arbor group at its centre; children: wheel, pinion, steel arbor, ruby cap
const arbors = {};
function arbor(name, zFrom, zTo) {
  const g = new THREE.Group(); g.position.set(P[name][0], P[name][1], 0); watch.add(g); arbors[name] = g;
  const a = cyl(0.016, zTo - zFrom, M.steel, 12); a.position.z = (zFrom + zTo) / 2; g.add(a);
  const j = cyl(0.03, 0.02, M.ruby, 16); j.position.z = zTo; g.add(j);
  return g;
}
const spin = {};   // name -> { obj, phase }
function part(name, geo, m, z, phase) { const o = mesh(geo, m, 0, 0, z); arbors[name].add(o); (spin[name] ||= []).push({ o, phase }); return o; }
// teeth line-up: a wheel shows a gap towards its pinion, the pinion shows a tooth towards the wheel
const gapTo = (a, b, N) => ang(a, b) + Math.PI / N;
const toothTo = (a, b) => ang(a, b);

arbor("barrel", -0.15, 0.17);
part("barrel", gearGeo(72, 0.03, 0, true), M.brass, 0.0, gapTo("barrel", "center", 72));
part("barrel", new THREE.CylinderGeometry(0.6, 0.6, 0.012, 48).rotateX(Math.PI / 2), M.dark, -0.02, 0);   // drum floor
const ratchet = mesh(gearGeo(24, 0.025), M.steel, 0, 0, 0.13); ratchet.scale.setScalar(0.6); arbors.barrel.add(ratchet);
arbor("center", -0.30, 0.10);
part("center", gearGeo(10, 0.06), M.steel, 0.0, toothTo("center", "barrel"));
part("center", gearGeo(80, 0.025, 4), M.brass, 0.065, gapTo("center", "third", 80));
arbor("third", -0.15, 0.16);
part("third", gearGeo(10, 0.05), M.steel, 0.065, toothTo("third", "center"));
part("third", gearGeo(75, 0.025, 5), M.brass2, 0.115, gapTo("third", "fourth", 75));
arbor("fourth", -0.28, 0.21);
part("fourth", gearGeo(10, 0.05), M.steel, 0.115, toothTo("fourth", "third"));
part("fourth", gearGeo(80, 0.025, 4), M.brass, 0.165, gapTo("fourth", "escape", 80));
arbor("escape", -0.15, 0.27);
part("escape", gearGeo(8, 0.05), M.steel, 0.165, toothTo("escape", "fourth"));
part("escape", escapeGeo(0.03), M.esc, 0.22, 0);

// pallet fork: pivot between escape wheel and balance; two ruby pallets reach over the escape wheel
const fork = new THREE.Group(); fork.position.set(P.fork[0], P.fork[1], 0.22); watch.add(fork);
{
  const toE = ang("fork", "escape"), toB = ang("fork", "balance"), dE = Math.hypot(P.escape[0] - P.fork[0], P.escape[1] - P.fork[1]);
  const bar = (len, a, w = 0.05) => { const b = mesh(new THREE.BoxGeometry(len, w, 0.02), M.esc); b.position.set(Math.cos(a) * len / 2, Math.sin(a) * len / 2, 0); b.rotation.z = a; return b; };
  fork.add(bar(0.43, toB));
  for (const s of [-1, 1]) {   // the two arms, each ending in a ruby pallet stone at the wheel's edge
    const a = toE + s * 0.55, L = dE - 0.24;
    fork.add(bar(L, a, 0.045));
    const st = mesh(new THREE.BoxGeometry(0.06, 0.03, 0.03), M.ruby, Math.cos(a) * L, Math.sin(a) * L, 0); st.rotation.z = a; fork.add(st);
  }
  const horn = mesh(new THREE.BoxGeometry(0.05, 0.08, 0.02), M.steel, Math.cos(toB) * 0.44, Math.sin(toB) * 0.44, 0); horn.rotation.z = toB; fork.add(horn);
  const piv = cyl(0.03, 0.03, M.ruby, 12); fork.add(piv);
}

// balance wheel + hairspring (the watch's pendulum)
arbor("balance", -0.15, 0.36);
const balance = new THREE.Group(); balance.position.z = 0.29; arbors.balance.add(balance);
{
  const rim = mesh(new THREE.TorusGeometry(0.40, 0.025, 10, 64), M.brass); rim.scale.z = 1.4; balance.add(rim);
  for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3, b = mesh(new THREE.BoxGeometry(0.40, 0.03, 0.015), M.brass); b.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); b.rotation.z = a; balance.add(b); }
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) * 2 * Math.PI / 12, sc = cyl(0.022, 0.035, M.steel, 10); sc.rotation.set(0, 0, 0); sc.position.set(Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0); balance.add(sc); }
  const pin = cyl(0.014, 0.08, M.ruby, 8); pin.position.set(Math.cos(ang("balance", "fork")) * 0.07, Math.sin(ang("balance", "fork")) * 0.07, -0.1); balance.add(pin);
}
const hsN = 260, hsPos = new Float32Array(hsN * 3), hsGeo = new THREE.BufferGeometry();
hsGeo.setAttribute("position", new THREE.BufferAttribute(hsPos, 3));
const hairspring = new THREE.Line(hsGeo, new THREE.LineBasicMaterial({ color: 0x0f2c7a })); hairspring.position.z = 0.33; arbors.balance.add(hairspring);
function drawHairspring(phi) {   // inner end turns with the balance, outer end is pinned: the coils "breathe"
  for (let i = 0; i < hsN; i++) { const u = i / (hsN - 1), th = u * 9 * 2 * Math.PI, r = (0.05 + 0.26 * u) * (1 - 0.035 * phi * 4 * u * (1 - u)), a = th + phi * (1 - u);
    hsPos.set([r * Math.cos(a), r * Math.sin(a), 0], i * 3); }
  hsGeo.attributes.position.needsUpdate = true;
}
// mainspring inside the barrel: wound = coils packed round the arbor, run down = packed against the wall
const msN = 360, msPos = new Float32Array(msN * 3), msGeo = new THREE.BufferGeometry();
msGeo.setAttribute("position", new THREE.BufferAttribute(msPos, 3));
arbors.barrel.add(new THREE.Line(msGeo, new THREE.LineBasicMaterial({ color: 0x1d3f8f })));
function drawMainspring(power) {
  const k = 0.45 + 2.4 * power;
  for (let i = 0; i < msN; i++) { const u = i / (msN - 1), r = 0.1 + 0.46 * Math.pow(u, k), a = u * 12 * 2 * Math.PI;
    msPos.set([r * Math.cos(a), r * Math.sin(a), 0], i * 3); }
  msGeo.attributes.position.needsUpdate = true;
}

// hands on the dial side, mounted on the real arbors (centre = minutes, fourth wheel = small seconds)
function hand(len, w, m, z, at) { const g = new THREE.Group(); g.position.set(at[0], at[1], z); watch.add(g);
  const b = mesh(new THREE.BoxGeometry(w, len, 0.012), m); b.position.y = len / 2 - 0.08 * len; g.add(b); g.add(cyl(w * 0.9, 0.02, m, 16)); return g; }
const hHour = hand(1.0, 0.07, M.black, -0.23, P.center), hMin = hand(1.5, 0.045, M.black, -0.25, P.center), hSec = hand(0.36, 0.02, M.lime, -0.23, P.fourth);

/* ---------- the movement: one balance clock drives everything ---------- */
const F = 2.5, BPS = 5, LIFT = 0.45, POWER_H = 40;
const now0 = new Date(), sec0 = now0.getHours() * 3600 + now0.getMinutes() * 60 + now0.getSeconds() + now0.getMilliseconds() / 1000;
let tb = 0, power = 0.8, timeScale = 1, winding = 0, ampDeg = 0;
const ease = s => s * s * (3 - 2 * s);
let state = {};
function step(dt) {
  if (winding > 0) { const d = Math.min(dt, winding); winding -= d; power = Math.min(1, power + d * 0.4); ratchet.rotation.z -= d * 9; crown.rotation.x += d * 12; }
  tb += dt * timeScale;
  power = Math.max(0, power - dt * timeScale / (POWER_H * 3600));
  const A = (215 + 90 * power) * Math.PI / 180;          // amplitude grows with spring power
  const phi = A * Math.sin(Math.PI * BPS * tb);            // zero crossing every 1/5 s
  // escapement: the wheel only moves while the roller pin is inside the fork (|phi| < lift)
  const x = tb * BPS, n = Math.floor(x + 0.5), d = x - n, w = Math.asin(Math.min(1, LIFT / A)) / Math.PI;
  const E = n - 1 + ease(Math.min(1, Math.max(0, (d + w) / (2 * w))));
  const sec = sec0 + E / BPS;
  const th4 = 2 * Math.PI * sec / 60, thC = 2 * Math.PI * sec / 3600;
  const theta = { escape: -th4 * 80 / 8, fourth: th4, third: -thC * 80 / 10, center: thC, barrel: -thC * 10 / 72 };
  for (const k in theta) for (const p of spin[k]) p.o.rotation.z = p.phase + theta[k];
  balance.rotation.z = phi; drawHairspring(phi);
  fork.rotation.z = -0.17 * Math.max(-1, Math.min(1, phi / LIFT));
  hSec.rotation.z = th4; hMin.rotation.z = thC; hHour.rotation.z = thC / 12;
  ampDeg = A * 180 / Math.PI;
  state = { phi, E, sec, theta, impulse: Math.abs(phi) < LIFT };
}
drawMainspring(power); step(0);

/* ---------- camera views + fit ---------- */
const VIEWS = { 34: [new THREE.Vector3(0.4, 0.45, 1)], back: [new THREE.Vector3(0, 0.001, 1)], dial: [new THREE.Vector3(0, 0.001, -1)],
  side: [new THREE.Vector3(-1, 0.3, 0.35)], esc: [new THREE.Vector3(0.15, -0.35, 1), new THREE.Vector3(-0.9, -0.3, 0.25), 0.8] };
let view = "34", fly = null;
function dist(R) { const vf = camera.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * camera.aspect); return R / Math.sin(Math.min(vf, hf)); }
function goView(v, animate = true) {
  view = v; const [dir, tgt = TARGET, R = 1.95] = VIEWS[v], to = dir.clone().normalize().multiplyScalar(dist(R)).add(tgt);
  if (!animate) { camera.position.copy(to); controls.target.copy(tgt); controls.update(); return; }
  fly = { from: camera.position.clone(), to, tf: controls.target.clone(), tt: tgt.clone(), t0: null };
}
document.getElementById("cams").onclick = e => { const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll("#cams button").forEach(x => x.classList.toggle("on", x === b)); goView(b.dataset.v); };
document.getElementById("speed").onclick = e => { const b = e.target.closest("button"); if (!b) return;
  if (b.id === "wind") { winding = 1.5; return; }
  timeScale = +b.dataset.s; document.querySelectorAll("#speed button[data-s]").forEach(x => x.classList.toggle("on", x === b)); };
controls.addEventListener("start", () => { fly = null; });

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (!resize.done) { resize.done = true; goView(view, false); }
}
new ResizeObserver(resize).observe(stage); resize();

/* ---------- spec panel ---------- */
const specEl = document.getElementById("spec"), fEsc = document.getElementById("fEsc"), fBal = document.getElementById("fBal"), windBtn = document.getElementById("wind");
const pad = n => String(Math.floor(n)).padStart(2, "0");
let fps = 0, frames = 0, lastFps = performance.now(), lastSpec = 0, lastT = performance.now(), lastPow = -1;
function spec() {
  const s = ((state.sec % 86400) + 86400) % 86400, h = power * POWER_H;
  const rows = [["Time", `${pad(s / 3600)}:${pad(s / 60 % 60)}:${pad(s % 60)}.${Math.floor(s * 10 % 10)}`], ["Beats", "5 / s · 2.5 Hz"],
    ["Amplitude", Math.round(ampDeg) + "°"], ["Reserve", `<span class="bar"><i style="width:${(power * 100).toFixed(0)}%"></i></span>${h.toFixed(1)} h`],
    ["Escape", "1 turn / 6 s"], ["Train", "60 : 1 → seconds"], ["Ticks", Math.floor(state.E).toLocaleString("en")], ["Frame", fps ? fps + " fps" : "—"]];
  specEl.innerHTML = rows.map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join("");
}
function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
  step(dt);
  if (Math.abs(power - lastPow) > 0.002) { drawMainspring(power); lastPow = power; }
  if (fly) { fly.t0 ??= t; const k = Math.min(1, (t - fly.t0) / 700); camera.position.lerpVectors(fly.from, fly.to, ease(k)); controls.target.lerpVectors(fly.tf, fly.tt, ease(k)); if (k >= 1) fly = null; }
  controls.update(); renderer.render(scene, camera);
  fEsc.classList.toggle("on", state.impulse); fBal.classList.toggle("on", state.impulse);
  windBtn.classList.toggle("on", winding > 0);
  frames++; if (t - lastFps > 1000) { fps = Math.round(frames * 1000 / (t - lastFps)); frames = 0; lastFps = t; }
  if (t - lastSpec > 100) { lastSpec = t; spec(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__w = { camera, renderer, controls, step, get state() { return state; }, get power() { return power; }, arbors, P };
