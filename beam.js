// BEAM · Unit 04: a flashlight in 3D (Petzold ch 4). One loop: battery − → spring → strip → switch → bulb → battery +.
// Dots are electrons going from − to + round the outside of the loop. One gap anywhere (the switch) stops them all.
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
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 2.5; controls.maxDistance = 30;
const TARGET = new THREE.Vector3(0.6, 0.1, 0);
controls.target.copy(TARGET);

scene.add(new THREE.HemisphereLight(0xffffff, 0x9a968c, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(3, 6, 5); scene.add(sun);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...o });
const add = (geo, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
const alongX = g => g.rotateZ(Math.PI / 2);   // cylinders point along y by default; the flashlight lies along x
const STEEL = mat(0xc3c7cf, { metalness: 0.7, roughness: 0.3 }), COPPER = mat(0xc27a3a, { metalness: 0.7, roughness: 0.35 });

/* case (X-ray = see-through) */
const CASE = mat(0x2a2a28, { metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
add(alongX(new THREE.CylinderGeometry(0.72, 0.72, 5.9, 40, 1, true)), CASE, -0.5, 0, 0);
add(alongX(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 40)), CASE, -3.45, 0, 0);
add(alongX(new THREE.CylinderGeometry(0.72, 0.72, 0.03, 40)), mat(0xffffff, { transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.05 }), 2.45, 0, 0);

/* batteries: 1.9 long; + nub on the local +x end */
function battery() {
  const g = new THREE.Group(); scene.add(g);
  add(alongX(new THREE.CylinderGeometry(0.5, 0.5, 1.9, 32)), mat(0x1d1d1b, { roughness: 0.6 }), 0, 0, 0, g);
  add(alongX(new THREE.CylinderGeometry(0.505, 0.505, 0.5, 32)), mat(0xb6e01f, { roughness: 0.5 }), 0.7, 0, 0, g);
  add(alongX(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16)), STEEL, 1.0, 0, 0, g);
  add(alongX(new THREE.CylinderGeometry(0.35, 0.35, 0.02, 24)), STEEL, -0.96, 0, 0, g);
  return g;
}
const B1 = battery(); B1.position.x = 0.1;      // + at x 1.15 touches the bulb
const B2 = battery(); B2.position.x = -1.85;    // + at x -0.8 touches B1's − (when not flipped)

/* spring at the back (touches B2's bottom) */
class Helix extends THREE.Curve {
  constructor(r, len, turns) { super(); Object.assign(this, { r, len, turns }); }
  getPoint(t, v = new THREE.Vector3()) { const a = t * this.turns * Math.PI * 2; return v.set(t * this.len, Math.cos(a) * this.r, Math.sin(a) * this.r); }
}
add(new THREE.TubeGeometry(new Helix(0.28, 0.5, 6), 160, 0.03, 6), STEEL, -3.42, 0, 0);

/* contact strip along the top inside the case, with a gap under the switch */
const SW_A = 0.0, SW_B = 0.45, SY = 0.6;
const strip = (x0, x1) => add(new THREE.BoxGeometry(x1 - x0, 0.03, 0.18), COPPER, (x0 + x1) / 2, SY, 0);
strip(-3.42, SW_A); strip(SW_B, 1.3);
add(new THREE.BoxGeometry(0.03, SY, 0.18), COPPER, -3.42, SY / 2, 0);            // down to the spring
add(new THREE.BoxGeometry(0.03, SY - 0.15, 0.18), COPPER, 1.3, (SY + 0.15) / 2, 0); // down to the bulb's metal base

/* switch: knob on top, copper bridge underneath that drops onto the strip gap */
const sw = new THREE.Group(); sw.position.set((SW_A + SW_B) / 2, 0, 0); scene.add(sw);
const KNOB = mat(0x161616), knob = add(new THREE.BoxGeometry(0.55, 0.16, 0.36), KNOB, 0, 0.8, 0, sw);
const bridge = add(new THREE.BoxGeometry(SW_B - SW_A + 0.16, 0.035, 0.16), COPPER, 0, 0.7, 0, sw);
add(new THREE.BoxGeometry(0.05, 0.12, 0.05), STEEL, 0, 0.75, 0, sw);   // stem from knob to bridge

/* bulb: centre contact, metal base, glass, filament; reflector cone; lens */
add(alongX(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12)), STEEL, 1.17, 0, 0);
add(alongX(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 20)), STEEL, 1.3, 0, 0);
const GLASS = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false });
add(new THREE.SphereGeometry(0.24, 24, 16), GLASS, 1.62, 0, 0);
const FIL = mat(0x3a3a38, { emissive: 0xff9a2a, emissiveIntensity: 0 });
const fil = add(new THREE.TubeGeometry(new Helix(0.025, 0.16, 7), 80, 0.008, 5), FIL, 1.58, 0.06, 0); fil.rotation.y = Math.PI / 2; fil.position.z = 0.08;
add(new THREE.BoxGeometry(0.2, 0.01, 0.01), STEEL, 1.5, 0.06, 0.08); add(new THREE.BoxGeometry(0.2, 0.01, 0.01), STEEL, 1.5, 0.06, -0.08);
const prof = []; for (let i = 0; i <= 12; i++) { const u = i / 12; prof.push(new THREE.Vector2(0.2 + 0.48 * Math.sqrt(u), 1.42 + 1.0 * u)); }
add(new THREE.LatheGeometry(prof, 40).rotateZ(-Math.PI / 2), mat(0xdedede, { metalness: 0.9, roughness: 0.15, side: THREE.DoubleSide }));
const lampLight = new THREE.PointLight(0xffd27a, 0, 6); lampLight.position.set(1.7, 0, 0); scene.add(lampLight);
// light cone that fades with distance from the lens (uv.y = 1 at the lens end)
const BEAM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
  vertexShader: "varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "uniform float k; varying float v; void main(){ gl_FragColor = vec4(1., .82, .25, k * .45 * v * v); }" });
add(alongX(new THREE.CylinderGeometry(0.7, 1.25, 1.9, 40, 1, true)), BEAM, 3.4, 0, 0);

/* electron path (outside the batteries), from B2's − end round to B1's + end */
function pathFor(flipped) {
  const back = flipped ? -2.95 : -2.85;
  const pts = [[back, 0, 0], [-3.42, 0, 0], [-3.42, SY, 0], [SW_A, SY, 0], [SW_A, 0.69, 0], [SW_B, 0.69, 0], [SW_B, SY, 0], [1.3, SY, 0],
    [1.3, 0.16, 0], [1.42, 0.06, 0.08], [1.58, 0.06, 0.08], [1.66, 0.06, 0], [1.58, 0.06, -0.08], [1.42, 0.06, -0.08], [1.2, 0, 0]];
  const p = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i++) p.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]), new THREE.Vector3(...pts[i + 1])));
  return { p, len: p.getLength() };
}
let path = pathFor(false);
const DOT_GAP = 0.32, DOT_SPEED = 0.9, dotGeo = new THREE.SphereGeometry(0.045, 8, 6), dotMat = new THREE.MeshBasicMaterial({ color: 0x161616 });
const pool = []; let used = 0;
function dot(v) { if (used >= pool.length) { const m = new THREE.Mesh(dotGeo, dotMat); scene.add(m); pool.push(m); } const m = pool[used++]; m.visible = true; m.position.copy(v); }

/* labels */
const labels = new THREE.Group(); scene.add(labels);
function label(text, x, y, z, big = false) {
  text = text.toUpperCase();
  const c = document.createElement("canvas"), g = c.getContext("2d"), fs = big ? 60 : 40;
  g.font = `500 ${fs}px ui-monospace, Menlo, monospace`;
  const w = Math.ceil(g.measureText(text).width) + 24; c.width = w; c.height = fs + 18;
  g.font = `500 ${fs}px ui-monospace, Menlo, monospace`;
  g.fillStyle = "rgba(231,231,227,.9)"; g.fillRect(0, 0, w, c.height); g.strokeStyle = "#161616"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, c.height - 3);
  g.fillStyle = "#161616"; g.textBaseline = "middle"; g.fillText(text, 12, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(w / 170, c.height / 170, 1); s.position.set(x, y, z); s.renderOrder = 10; labels.add(s); return s;
}
label("battery 1 · 1.5 V", 0.1, -0.85, 0.3); label("battery 2 · 1.5 V", -1.85, -0.85, 0.3);
label("spring", -3.3, -0.75, 0.3); label("switch", 0.22, 1.15, 0); label("contact strip", -1.6, 1.0, 0);
label("bulb", 1.65, 0.6, 0.2); label("reflector", 2.3, -0.95, 0.2);
const sign = { b1p: label("+", 1.12, 0.32, 0.45, true), b1m: label("−", -0.6, 0.32, 0.45, true), b2p: label("+", -1.1, 0.32, 0.45, true), b2m: label("−", -2.8, 0.32, 0.45, true) };

/* state + UI */
let on = false, flipped = false, slow = false, simT = 0, glow = 0, camView = "34", fly = null;
const done = new Set(JSON.parse(localStorage.getItem("hcw-3d-beam") || "[]"));
const CH = [["Turn the switch ON: the loop closes, the bulb lights", "on"], ["Switch OFF, then Side view: find the gap under the switch", "gap"],
  ["Flip battery 2, then switch ON", "flip"], ["Slow motion, switch ON: follow one dot from − round to +", "slow"]];
const NOTE = { on: ": a circuit is a full loop, with no gaps.", gap: ": one gap anywhere stops the whole loop.", flip: ": the batteries push against each other, 1.5 − 1.5 = 0 V.", slow: ": the same electrons go round and round. The battery just pushes them." };
const chal = () => {
  const next = CH.find(([, k]) => !done.has(k)), last = [...done].pop();
  $("task").innerHTML = (last ? `✓ <b>${CH.find(c => c[1] === last)[0]}</b>${NOTE[last]}<br>` : "") + (next ? `Next ${CH.indexOf(next) + 1}/4 → <b>${next[0]}</b>` : "All 4 done ✓");
  localStorage.setItem("hcw-3d-beam", JSON.stringify([...done]));
};
const tick = k => { if (!done.has(k)) { done.add(k); chal(); } };
chal();
$("sw").onclick = () => { on = !on; $("sw").classList.toggle("down", on); $("sw").innerHTML = `<b>Switch</b>Turn ${on ? "OFF" : "ON"}`; };
$("flip").onclick = () => {
  flipped = !flipped; B2.rotation.y = flipped ? Math.PI : 0; path = pathFor(flipped);
  $("flip").classList.toggle("on", flipped); $("flip").innerHTML = `<b>01 battery 2</b>${flipped ? "Flip back" : "Flip it"}`;
  sign.b2p.position.x = flipped ? -2.8 : -1.1; sign.b2m.position.x = flipped ? -1.1 : -2.8;
};
$("xray").onclick = () => { const x = CASE.opacity < 0.5; CASE.opacity = x ? 0.92 : 0.16; CASE.depthWrite = x; $("xray").classList.toggle("on", !x); };
$("lab").onclick = () => { labels.visible = !labels.visible; $("lab").classList.toggle("on", labels.visible); };
$("slow").onclick = () => { slow = !slow; $("slow").classList.toggle("on", slow); };

const VIEWS = { 34: new THREE.Vector3(0.35, 0.55, 1), side: new THREE.Vector3(0, 0.03, 1), front: new THREE.Vector3(1, 0.2, 0.35) };
let fitDist = 12;
const homeFor = v => VIEWS[v].clone().normalize().multiplyScalar(v === "front" ? fitDist * 0.55 : fitDist).add(TARGET);
document.querySelectorAll("#cams [data-v]").forEach(b => b.onclick = () => {
  camView = b.dataset.v; document.querySelectorAll("#cams [data-v]").forEach(x => x.classList.toggle("on", x === b));
  fly = { from: camera.position.clone(), to: homeFor(camView), t0: null };
});
controls.addEventListener("start", () => { fly = null; });

let fitted = false;
function resize() {
  const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const v = THREE.MathUtils.degToRad(camera.fov / 2), hf = Math.atan(Math.tan(v) * camera.aspect);
  fitDist = Math.max(1.6 / Math.tan(v), 4.0 / Math.tan(hf));   // ~8 units long incl. the beam
  if (!fitted) { camera.position.copy(homeFor(camView)); fitted = true; }
}
new ResizeObserver(resize).observe(view); resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * (slow ? 0.25 : 1); last = now;
  const volts = flipped ? 0 : 3.0, closed = on, amps = closed ? volts / 10 : 0, lit = amps > 0;
  if (lit) simT += dt;
  glow += ((lit ? 1 : 0) - glow) * Math.min(1, dt * 12);
  bridge.position.y = on ? SY + 0.032 : 0.7; knob.position.y = on ? 0.76 : 0.8;
  FIL.emissiveIntensity = glow * 3; lampLight.intensity = glow * 4; BEAM.uniforms.k.value = glow; GLASS.emissive.setHex(0xffd27a); GLASS.emissiveIntensity = glow * 1.5; GLASS.opacity = 0.25 + glow * 0.5; KNOB.color.setHex(on ? 0xb6e01f : 0x161616);
  used = 0;
  if (lit) { const off = (simT * DOT_SPEED) % DOT_GAP; for (let s = off; s < path.len; s += DOT_GAP) dot(path.p.getPointAt(s / path.len)); }
  for (let i = used; i < pool.length; i++) pool[i].visible = false;
  if (on && !flipped) tick("on");
  if (!on && camView === "side") tick("gap");
  if (on && flipped) tick("flip");
  if (slow && lit) tick("slow");
  if (now - (frame.ls || 0) > 120) { frame.ls = now;
    const hi = (c, t) => c ? `<i class="hi" style="font-style:normal">${t}</i>` : t;
    const rows = [["Switch", hi(on, on ? "ON" : "off")], ["Loop", closed ? "closed" : "gap at switch"],
      ["Batteries", flipped ? "1.5 − 1.5 = 0 V" : "1.5 + 1.5 = 3 V"], ["Current", amps.toFixed(2) + " A"],
      ["Bulb", hi(lit, lit ? "lit · 0.9 W" : "dark")], ["Dots", "electrons − → +"]];
    $("spec").innerHTML = rows.map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join("");
  }
  $("fS").classList.toggle("on", on); $("fL").classList.toggle("on", closed); $("fB").classList.toggle("on", lit);
  if (fly) { fly.t0 ??= now; const k = Math.min(1, (now - fly.t0) / 700); camera.position.lerpVectors(fly.from, fly.to, k * k * (3 - 2 * k)); if (k >= 1) fly = null; }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__b = { camera, controls, get state() { return { on, flipped, glow }; } };
