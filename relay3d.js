// 3D relay (Petzold ch 7–8): coil pulls an iron arm onto a contact, which closes a second circuit with a lamp.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const $ = id => document.getElementById(id);
const view = $("view");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
view.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe7e7e3);
scene.scale.z = -1;   // mirror front/back so button A (input) faces the viewer
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
const HOME_DIR = new THREE.Vector3(0, 0.95, 1).normalize(), TARGET = new THREE.Vector3(0.3, 1.6, 0);
let HOME = HOME_DIR.clone().multiplyScalar(20).add(TARGET);
camera.position.copy(HOME);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(TARGET); controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 6; controls.maxDistance = 45; controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight(0xffffff, 0x9a968c, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(5, 12, -8); scene.add(sun);   // z is mirrored, so this lights the front

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, ...o });
const IRON = mat(0x8a9099, { metalness: 0.7, roughness: 0.35 }), BRASS = mat(0xc9a050, { metalness: 0.8, roughness: 0.3 });
const add = (geo, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

/* board */
add(new THREE.BoxGeometry(15, 0.5, 8), mat(0xd3d1ca, { roughness: 0.8, metalness: 0 }), 0.2, -0.25, 0.1);

/* coil: iron core + copper helix */
add(new THREE.CylinderGeometry(0.6, 0.6, 3, 24), IRON, 0, 1.5, 0);
class Helix extends THREE.Curve {
  constructor(r, h, turns, a0 = -Math.PI / 2) { super(); Object.assign(this, { r, h, turns, a0 }); }
  getPoint(t, v = new THREE.Vector3()) { const a = this.a0 + t * this.turns * Math.PI * 2; return v.set(Math.cos(a) * this.r, t * this.h, Math.sin(a) * this.r); }
}
const COPPER = mat(0xb8662e, { metalness: 0.8, roughness: 0.35, emissive: 0x000000 });
add(new THREE.TubeGeometry(new Helix(0.82, 2.4, 12), 400, 0.1, 8), COPPER, 0, 0.3, 0);
// field lines (visible only while the coil is on)
const field = new THREE.Group(); scene.add(field);
const FIELD = new THREE.MeshBasicMaterial({ color: 0x7fa10f, transparent: true, opacity: 0 });
for (let i = 0; i < 4; i++) { const t = add(new THREE.TorusGeometry(1.8, 0.03, 6, 60), FIELD, 0, 1.6, 0, field); t.scale.set(0.75, 1.25, 1); t.rotation.y = i * Math.PI / 4; }

/* pivot post + arm (iron bar), pivot at (-3, 3.6, 0) */
add(new THREE.BoxGeometry(0.6, 3.6, 1.2), BRASS, -3, 1.8, 0);
const PIV = new THREE.Vector3(-3, 3.6, 0), ARM_LEN = 5.6, ARM_T = 0.25;
const arm = new THREE.Group(); arm.position.copy(PIV); scene.add(arm);
const ARM_M = mat(0xa9b1ba, { metalness: 0.75, roughness: 0.3 });
add(new THREE.BoxGeometry(ARM_LEN, ARM_T, 1.2), ARM_M, ARM_LEN / 2, 0, 0, arm);
add(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 16), BRASS, 0, 0, 0, arm).rotation.x = Math.PI / 2;
const PULLED = -Math.asin(0.46 / 3);   // drop of the bar over the coil (3 units from the pivot) = 0.46
const TIP_X = 5.3;                       // contact point along the arm
const tipY = ang => PIV.y + Math.sin(ang) * TIP_X;
const tipWX = PIV.x + Math.cos(PULLED) * TIP_X;

/* contacts: lower (under the tip when pulled), upper (above the tip at rest) */
const LO_TOP = tipY(PULLED) - ARM_T / 2, UP_BOT = PIV.y + ARM_T / 2;
add(new THREE.BoxGeometry(0.5, LO_TOP, 0.6), BRASS, tipWX, LO_TOP / 2, 0.15);
add(new THREE.BoxGeometry(0.5, 4.6, 0.5), BRASS, tipWX, 2.3, -1.3);
add(new THREE.BoxGeometry(0.5, 0.35, 1.55), BRASS, tipWX, UP_BOT + 0.17, -0.55);
const LOWER_PAD = add(new THREE.BoxGeometry(0.62, 0.08, 0.7), mat(0xffcc66, { metalness: 0.9, roughness: 0.2 }), tipWX, LO_TOP - 0.04, 0.15);
const UPPER_PAD = add(new THREE.BoxGeometry(0.62, 0.08, 0.7), mat(0xffcc66, { metalness: 0.9, roughness: 0.2 }), tipWX, UP_BOT + 0.04, 0);

/* spring: from a bracket down to the arm (x = 1.2 from the pivot) */
const SPR_X = 1.2, SPR_TOP = 5.6;
add(new THREE.BoxGeometry(0.4, SPR_TOP + 0.2, 0.4), IRON, PIV.x + SPR_X, (SPR_TOP + 0.2) / 2, -1.1);
add(new THREE.BoxGeometry(0.4, 0.3, 1.3), IRON, PIV.x + SPR_X, SPR_TOP, -0.5);
const spring = new THREE.Mesh(new THREE.TubeGeometry(new Helix(0.22, 1, 9), 200, 0.05, 6), IRON);
spring.position.set(PIV.x + SPR_X, 0, 0); scene.add(spring);

/* batteries */
function battery(x, z) {
  add(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 24), mat(0x2f5d3a), x, 0.9, z);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 16), BRASS, x, 1.9, z);
}
battery(-6, -2.5); battery(-6, 2.5);

/* input push button A */
add(new THREE.BoxGeometry(1.2, 0.4, 1.0), mat(0x333333), -3.5, 0.2, -2.5);
const btn = add(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 24), mat(0xff3b3b, { emissive: 0x440000 }), -3.5, 0.55, -2.5);

/* lamp */
add(new THREE.CylinderGeometry(0.6, 0.7, 1.2, 24), BRASS, 5.8, 0.6, 0);
const GLASS = new THREE.MeshStandardMaterial({ color: 0x555555, emissive: 0x000000, transparent: true, opacity: 0.85, roughness: 0.1 });
const bulb = add(new THREE.SphereGeometry(0.85, 32, 24), GLASS, 5.8, 2.0, 0);
const lampLight = new THREE.PointLight(0xffd43b, 0, 12); lampLight.position.set(5.8, 2.2, 0); scene.add(lampLight);

/* wires */
const WIRE_OFF = 0x3a3a38, WIRE_ON = 0xb6e01f;
function wire(pts) {
  const path = new THREE.CurvePath();
  const v = pts.map(p => new THREE.Vector3(...p));
  for (let i = 0; i < v.length - 1; i++) path.add(new THREE.LineCurve3(v[i], v[i + 1]));
  const m = mat(WIRE_OFF, { metalness: 0.1, emissive: 0x000000 });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, v.length * 12), 0.07, 6), m));
  return { path, m, len: path.getLength() };
}
const Y = 0.08, ZC = -0.82;
// input circle: battery+ → button → coil bottom … coil top → battery−
const IN = [
  wire([[-6, 1.95, -2.5], [-6, 2.3, -2.5], [-4.6, 2.3, -2.5], [-4.6, Y, -2.5], [-4.1, Y, -2.5]]),
  wire([[-2.9, Y, -2.5], [0, Y, -2.5], [0, Y, ZC], [0, 0.3, ZC]]),
  wire([[0, 2.7, ZC], [0, 2.7, -1.6], [1.6, 2.7, -1.6], [1.6, Y, -1.6], [1.6, Y, -3.4], [-6, Y, -3.4], [-6, Y, -3.05]]),
];
// output circle: battery+ → pivot post → (arm) → contact → lamp → battery−
const OUT_COMMON = [wire([[-6, 1.95, 2.5], [-6, 2.3, 2.5], [-4.5, 2.3, 2.5], [-4.5, Y, 2.5], [-3, Y, 2.5], [-3, Y, 0.6]])];
const OUT_LO = wire([[tipWX, Y, 0.45], [tipWX, Y, 1.5], [5.8, Y, 1.5], [5.8, Y, 0.7]]);
const OUT_UP = wire([[tipWX, Y, -1.55], [tipWX, Y, -2.2], [5.8, Y, -2.2], [5.8, Y, -0.7]]);
const OUT_RET = wire([[6.5, Y, 0], [7.3, Y, 0], [7.3, Y, 3.6], [-6, Y, 3.6], [-6, Y, 3.05]]);

/* moving dots: electrons along live paths. Even spacing, speed far below half the spacing per frame. */
const DOT_GAP = 0.7, DOT_SPEED = 1.4;
const dotMat = new THREE.MeshBasicMaterial({ color: 0x161616 });
const dotGeo = new THREE.SphereGeometry(0.09, 8, 6);
const pool = []; let used = 0;
function dot(p) { if (used >= pool.length) { const m = new THREE.Mesh(dotGeo, dotMat); scene.add(m); pool.push(m); } const m = pool[used++]; m.visible = true; m.position.copy(p); }
function dotsAlong(w, t) {
  const off = (t * DOT_SPEED) % DOT_GAP;
  for (let s = off; s < w.len; s += DOT_GAP) dot(w.path.getPointAt(s / w.len));
}

/* labels (sprites) */
const labels = new THREE.Group(); scene.add(labels);
function label(text, x, y, z, color = "#161616") {
  text = text.toUpperCase();
  const c = document.createElement("canvas"), g = c.getContext("2d"), fs = 44;
  g.font = `500 ${fs}px ui-monospace, Menlo, monospace`;
  const w = Math.ceil(g.measureText(text).width) + 28; c.width = w; c.height = fs + 22;
  g.font = `500 ${fs}px ui-monospace, Menlo, monospace`;
  g.fillStyle = "rgba(231,231,227,.9)"; g.fillRect(0, 0, w, c.height); g.strokeStyle = "#161616"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, c.height - 3);
  g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, 14, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(w / 105, c.height / 105, 1); s.position.set(x, y, z); s.renderOrder = 10; labels.add(s);
}
label("button A", -3.5, 0.2, -4.3);
label("battery 1", -6, 3.0, -2.5);
label("battery 2", -6, 3.0, 2.5);
label("coil = magnet", -0.4, 0.3, -2.0);
label("iron arm", 0.8, 4.6, 0.9);
label("spring", PIV.x + SPR_X - 1.2, 6.2, -0.5);
label("upper contact", tipWX + 1.4, 5.3, -1.3);
label("lower contact", tipWX + 1.7, 2.4, 1.2);
label("lamp", 5.8, 3.5, 0);

/* state + UI */
let A = 0, mode = "lo", ang = 0, slow = false, t0 = performance.now(), az0 = null;
const done = new Set(JSON.parse(localStorage.getItem("hcw-3d-relay") || "[]"));
const CH = [["Hold A: the coil glows, the arm snaps down, the lamp lights", "hold"], ["Turn the model around (look at the gap under the arm)", "turn"],
  ["Switch to the upper contact: now the lamp is on when A = 0", "up"], ["Turn on slow motion and watch the order: coil → arm → lamp", "slow"]];
const NOTE = { hold: ": a switch pressed by electricity.", turn: ": the coil never touches the arm. Only the magnet's pull does.", up: ": that's a NOT gate (ch 8).", slow: ": the lamp lights only once the arm touches the contact." };
const chal = () => {
  const next = CH.find(([, k]) => !done.has(k)), last = [...done].pop();
  $("task").innerHTML = (last ? `✓ <b>${CH.find(c => c[1] === last)[0]}</b>${NOTE[last]}<br>` : "") + (next ? `Next ${CH.indexOf(next) + 1}/4 → <b>${next[0]}</b>` : "All 4 done ✓");
  localStorage.setItem("hcw-3d-relay", JSON.stringify([...done]));
};
chal();
const hb = $("hold");
hb.addEventListener("pointerdown", e => { e.preventDefault(); try { hb.setPointerCapture(e.pointerId); } catch (_) {} hb.classList.add("down"); A = 1; });
const up = () => { if (A) { hb.classList.remove("down"); A = 0; } };
hb.addEventListener("pointerup", up); hb.addEventListener("pointercancel", up); hb.addEventListener("contextmenu", e => e.preventDefault());
const setMode = m => { mode = m; $("mLo").classList.toggle("on", m === "lo"); $("mUp").classList.toggle("on", m === "up"); if (m === "up") { done.add("up"); chal(); } };
$("mLo").onclick = () => setMode("lo"); $("mUp").onclick = () => setMode("up");
$("lab").classList.add("on");
$("lab").onclick = () => { labels.visible = !labels.visible; $("lab").classList.toggle("on", labels.visible); };
$("slow").onclick = () => { slow = !slow; $("slow").classList.toggle("on", slow); };
const VIEWS = { 34: HOME_DIR, side: new THREE.Vector3(0, 0.03, 1).normalize(), top: new THREE.Vector3(0, 1, 0.02).normalize() };
let camView = "34", fly = null;
const homeFor = v => VIEWS[v].clone().multiplyScalar(fitDist).add(TARGET);
document.querySelectorAll("#cams [data-v]").forEach(b => b.onclick = () => {
  camView = b.dataset.v; document.querySelectorAll("#cams [data-v]").forEach(x => x.classList.toggle("on", x === b));
  fly = { from: camera.position.clone(), to: homeFor(camView), t0: null };
});
controls.addEventListener("start", () => { fly = null; });
controls.addEventListener("change", () => {
  const az = controls.getAzimuthalAngle();
  if (az0 === null) az0 = az;
  if (Math.abs(az - az0) > 0.7 && !done.has("turn")) { done.add("turn"); chal(); }
});

let fitted = false, fitDist = 20;
function resize() {
  const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  // fit the 15-unit board across the screen, even on a narrow portrait phone
  const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  const vfov = THREE.MathUtils.degToRad(camera.fov / 2);
  fitDist = Math.max(6.2 / Math.tan(vfov), 8.6 / Math.tan(hfov / 2));
  HOME = homeFor(camView);
  if (!fitted) { camera.position.copy(HOME); fitted = true; }
}
new ResizeObserver(resize).observe(view); resize();

let last = performance.now(), simT = 0, magnet = 0, sawSlowOrder = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * (slow ? 0.15 : 1); last = now; simT += dt;
  // magnet builds up quickly, then the arm follows (the order you'd see on a real relay)
  magnet += ((A ? 1 : 0) - magnet) * Math.min(1, dt * 30);
  const target = magnet > 0.5 ? PULLED : 0;
  const step = dt * 1.6;                              // radians per second, capped
  ang += Math.max(-step, Math.min(step, target - ang));
  arm.rotation.z = ang;
  const onLo = ang <= PULLED + 0.002, onUp = ang >= -0.002;
  const lit = mode === "lo" ? onLo : onUp;
  if (A && lit && mode === "lo" && !done.has("hold")) { done.add("hold"); chal(); }
  if (slow && A && lit && mode === "lo" && !done.has("slow")) { done.add("slow"); chal(); }
  // spring: from arm point up to bracket
  const sb = PIV.y + Math.sin(ang) * SPR_X + ARM_T / 2;
  spring.position.y = sb; spring.scale.y = SPR_TOP - 0.15 - sb;
  btn.position.y = A ? 0.45 : 0.55;
  // looks
  COPPER.emissive.setHex(0xff7a1a); COPPER.emissiveIntensity = magnet * 0.9;
  FIELD.opacity = magnet * (0.25 + 0.15 * Math.sin(now / 150));
  GLASS.color.setHex(lit ? 0xfff2b0 : 0x8a8a85); GLASS.emissive.setHex(lit ? 0xffd43b : 0x000000); GLASS.emissiveIntensity = lit ? 1.4 : 0;
  lampLight.intensity = lit ? 25 : 0;
  const paint = (w, on) => { w.m.color.setHex(on ? WIRE_ON : WIRE_OFF); w.m.emissive.setHex(on ? 0x7a5a00 : 0); };
  IN.forEach(w => paint(w, A));
  [...OUT_COMMON, OUT_RET].forEach(w => paint(w, lit));
  paint(OUT_LO, lit && mode === "lo"); paint(OUT_UP, lit && mode === "up");
  LOWER_PAD.material.emissive.setHex(mode === "lo" ? 0x553300 : 0); UPPER_PAD.material.emissive.setHex(mode === "up" ? 0x553300 : 0);
  // electrons
  used = 0;
  if (A) IN.forEach(w => dotsAlong(w, simT));
  if (lit) [...OUT_COMMON, mode === "lo" ? OUT_LO : OUT_UP, OUT_RET].forEach(w => dotsAlong(w, simT));
  for (let i = used; i < pool.length; i++) pool[i].visible = false;
  if (now - (frame.ls || 0) > 120) { frame.ls = now;
    const hi = (on, t) => on ? `<i class="hi" style="font-style:normal">${t}</i>` : t;
    const rows = [["Input A", hi(A, A ? "1 · pressed" : "0")], ["Coil", hi(magnet > 0.5, magnet > 0.5 ? "magnet ON" : "off")],
      ["Arm", ang <= PULLED + 0.002 ? "down" : ang >= -0.002 ? "up" : "moving"], ["Contact", mode === "lo" ? "lower" : "upper"],
      ["Lamp", hi(lit, lit ? "ON" : "off")], ["Gate", mode === "lo" ? "lamp = A" : "lamp = NOT A"]];
    $("spec").innerHTML = rows.map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join("");
  }
  $("fA").classList.toggle("on", !!A); $("fC").classList.toggle("on", magnet > 0.5); $("fM").classList.toggle("on", ang < -0.002); $("fL").classList.toggle("on", lit);
  if (fly) { fly.t0 ??= now; const k = Math.min(1, (now - fly.t0) / 700); camera.position.lerpVectors(fly.from, fly.to, k * k * (3 - 2 * k)); if (k >= 1) fly = null; }
  controls.update();
  renderer.render(scene, camera);
  window.__frames = (window.__frames || 0) + 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__relayReady = true;
window.__r = { camera, controls, get ang() { return ang; }, PULLED };   // used by the page tests
