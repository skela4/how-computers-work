// K-9 robot dog, step 1: the body only (static stand), spec-sheet page.
// Built for step 2: every leg is a chain hip → thigh → shin → foot, posed by 2-link IK (legIK).
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe7e7e3);
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 1.2; controls.maxDistance = 9; controls.maxPolarAngle = Math.PI * 0.495;
const TARGET = new THREE.Vector3(-0.08, 0.62, 0);
controls.target.copy(TARGET);

/* lights: soft studio */
scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b8b0, 1.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(2.5, 5, 3); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0005;
Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 });
scene.add(key);
const rim = new THREE.DirectionalLight(0xdfe8ff, 0.8); rim.position.set(-3, 2, -3); scene.add(rim);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.16 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* materials */
const M = {
  white: new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.45, metalness: 0.05, flatShading: true }),
  grey: new THREE.MeshStandardMaterial({ color: 0xb9bcbf, roughness: 0.5, metalness: 0.3, flatShading: true }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.6, metalness: 0.35 }),
  black: new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.35, metalness: 0.5 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.25, metalness: 0.9 }),
  lime: new THREE.MeshStandardMaterial({ color: 0xb6e01f, roughness: 0.4, emissive: 0x2a3500 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5 }),
  cyan: new THREE.MeshStandardMaterial({ color: 0x7ff3ff, emissive: 0x27d8ff, emissiveIntensity: 1.6 }),
};
let parts = 0;
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); parts++; return m;
}
// side-profile shape (x forward, y up) extruded across the body width, centred on z
function slab(points, depth, mat, parent, bevel = 0.012) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return mesh(g, mat, parent);
}
function decal(text, w, h, { fg = "#161616", bg = null, size = 64, weight = 700 } = {}) {
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
  g.fillStyle = fg; g.font = `${weight} ${size}px ui-monospace, Menlo, monospace`; g.textBaseline = "middle";
  g.fillText(text, 16, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
}

/* ===== dog: faces +x, up +y, width z ===== */
const dog = new THREE.Group(); scene.add(dog);
const body = new THREE.Group(); body.position.y = 0.70; dog.add(body);   // step 2 moves/tilts this

// core frame + white armour shell (angular side profile)
mesh(new THREE.BoxGeometry(0.92, 0.17, 0.30), M.dark, body, 0, -0.02, 0);
slab([[-0.50, -0.02], [-0.44, 0.13], [-0.10, 0.16], [0.36, 0.16], [0.52, 0.06], [0.48, -0.10], [0.30, -0.15], [0.05, -0.10], [-0.42, -0.07]], 0.34, M.white, body);
// top spine plate + shoulder plates
mesh(new THREE.BoxGeometry(0.62, 0.025, 0.16), M.grey, body, -0.05, 0.19, 0);
for (const s of [1, -1]) {
  const sh = slab([[0.16, -0.04], [0.20, 0.11], [0.44, 0.10], [0.50, 0.01], [0.42, -0.07]], 0.02, M.grey, body, 0.006);
  sh.position.z = s * 0.185;
  // vents on the flank
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.012, 0.075, 0.01), M.black, body, -0.06 + i * 0.03, 0.03, s * 0.183);
  // decal "K9" on the flank
  const k = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), decal("K9 · 01", 0.16, 0.06, { size: 84 }));
  k.position.set(-0.26, 0.05, s * 0.181); if (s < 0) k.rotation.y = Math.PI; body.add(k);
}
// rear power block with hazard triangle + cyan status light
slab([[-0.62, -0.06], [-0.60, 0.10], [-0.44, 0.12], [-0.42, -0.07]], 0.28, M.dark, body, 0.01);
for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.008, 0.12, 0.29), M.black, body, -0.585 + i * 0.035, 0.03, 0);
for (const s of [1, -1]) {
  const tri = new THREE.Mesh(new THREE.CircleGeometry(0.028, 3), M.yellow);
  tri.position.set(-0.52, 0.035, s * 0.152); tri.rotation.z = Math.PI / 2; if (s < 0) tri.rotation.y = Math.PI; body.add(tri);
}
mesh(new THREE.SphereGeometry(0.014, 12, 8), M.cyan, body, -0.63, 0.06, 0);

// neck + head: cranium, long snout, nose, cyan eyes on the sides, pointed ears
const neck = new THREE.Group(); neck.position.set(0.46, 0.08, 0); neck.rotation.z = 0.5; body.add(neck);
mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.18, 12), M.dark, neck, 0, 0.07, 0);
const head = new THREE.Group(); head.position.set(0.0, 0.17, 0); head.rotation.z = -0.62; neck.add(head);
slab([[-0.07, -0.06], [-0.07, 0.06], [0.06, 0.075], [0.09, 0.03], [0.08, -0.07]], 0.16, M.white, head, 0.01);      // cranium
slab([[0.06, -0.06], [0.07, 0.04], [0.21, 0.015], [0.24, -0.01], [0.235, -0.05], [0.12, -0.07]], 0.11, M.white, head, 0.008); // snout
mesh(new THREE.BoxGeometry(0.035, 0.03, 0.07), M.black, head, 0.245, -0.012, 0);                                        // nose
mesh(new THREE.BoxGeometry(0.15, 0.012, 0.115), M.dark, head, 0.16, -0.055, 0);                                         // jaw line
for (const s of [1, -1]) {
  const eye = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.01, 16), M.cyan, head, 0.045, 0.025, s * 0.088);
  eye.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.006, 16), M.black, head, 0.045, 0.025, s * 0.085).rotation.x = Math.PI / 2;
  const ear = slab([[-0.035, 0], [0.03, 0], [-0.02, 0.10]], 0.012, M.grey, head, 0.004);
  ear.position.set(-0.03, 0.07, s * 0.06); ear.rotation.x = -s * 0.25;
  const inner = slab([[-0.02, 0.012], [0.015, 0.012], [-0.012, 0.07]], 0.004, M.lime, head, 0.002);
  inner.position.set(-0.03, 0.07, s * 0.068); inner.rotation.x = -s * 0.25;
}

// tail: short, raised, segmented
const tail = new THREE.Group(); tail.position.set(-0.63, 0.12, 0); tail.rotation.z = -0.55; body.add(tail);   // points back and up
mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.06, 10), M.dark, tail, 0, 0, 0).rotation.z = Math.PI / 2;
for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.07, 0.04 - i * 0.006, 0.045 - i * 0.006), i % 2 ? M.lime : M.white, tail, -0.07 - i * 0.075, 0, 0);
mesh(new THREE.SphereGeometry(0.012, 10, 8), M.cyan, tail, -0.36, 0, 0);

// railgun turret: base, yaw ring, pitched cradle, barrel with two rails, cyan muzzle, cables
const turret = new THREE.Group(); turret.position.set(-0.12, 0.21, 0); body.add(turret);
mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 20), M.dark, turret, 0, 0.02, 0);
mesh(new THREE.TorusGeometry(0.095, 0.008, 6, 28), M.lime, turret, 0, 0.045, 0).rotation.x = Math.PI / 2;
const cradle = new THREE.Group(); cradle.position.y = 0.09; cradle.rotation.z = 0.12; turret.add(cradle);
for (const s of [1, -1]) mesh(new THREE.BoxGeometry(0.10, 0.08, 0.02), M.grey, cradle, 0, -0.02, s * 0.06);
mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12), M.steel, cradle, 0, -0.02, 0).rotation.x = Math.PI / 2;
mesh(new THREE.BoxGeometry(0.30, 0.07, 0.08), M.black, cradle, -0.02, 0.02, 0);              // breech
for (const y of [0.035, -0.005]) mesh(new THREE.BoxGeometry(0.28, 0.018, 0.05), M.black, cradle, 0.25, y + 0.012, 0); // rails
for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.02, 0.06, 0.065), M.grey, cradle, 0.18 + i * 0.12, 0.02, 0); // rail clamps
mesh(new THREE.BoxGeometry(0.02, 0.012, 0.03), M.cyan, cradle, 0.395, 0.02, 0);
const serial = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.035), decal("40917", 0.2, 0.035, { fg: "#e7e7e3", size: 72 }));
serial.position.set(0.0, 0.02, 0.041); cradle.add(serial);
for (const s of [1]) {
  const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.06, 0.24, s * 0.04), new THREE.Vector3(-0.20, 0.24, s * 0.12), new THREE.Vector3(-0.32, 0.14, s * 0.17), new THREE.Vector3(-0.30, 0.06, s * 0.175)]);
  mesh(new THREE.TubeGeometry(c, 24, 0.011, 8), s > 0 ? M.yellow : M.white, body);
}

/* legs: hip (roll, around x) → thigh (pitch, around z) → shin (knee, around z) → foot */
const L1 = 0.33, L2 = 0.34, FOOT_R = 0.035;
const HIPS = { FL: [0.36, 0.20], FR: [0.36, -0.20], RL: [-0.38, 0.20], RR: [-0.38, -0.20] };
const legs = {};
for (const [name, [hx, hz]] of Object.entries(HIPS)) {
  const front = hx > 0, s = Math.sign(hz);
  const hip = new THREE.Group(); hip.position.set(hx, -0.05, hz); body.add(hip);
  mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 18), M.dark, hip, 0, 0, s * 0.01).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.066, 0.009, 6, 24), M.lime, hip, 0, 0, s * 0.05);
  const thigh = new THREE.Group(); thigh.position.z = s * 0.06; hip.add(thigh);
  // thigh armour: tapered angular plate + dark inner strut
  slab([[-0.045, 0.03], [0.045, 0.03], [0.03, -L1 + 0.04], [-0.025, -L1 + 0.03]], 0.045, M.white, thigh, 0.008);
  mesh(new THREE.BoxGeometry(0.035, L1, 0.075), M.dark, thigh, -0.01, -L1 / 2, 0);
  const knee = new THREE.Group(); knee.position.y = -L1; thigh.add(knee);
  mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.09, 16), M.steel, knee, 0, 0, 0).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.039, 0.007, 6, 20), M.lime, knee, 0, 0, s * 0.047);
  // shin: slim dark bar + small guard
  mesh(new THREE.BoxGeometry(0.04, L2 - 0.02, 0.05), M.black, knee, 0, -L2 / 2, 0);
  slab([[-0.02, -0.03], [0.025, -0.03], [0.018, -0.17], [-0.012, -0.16]], 0.045, M.grey, knee, 0.006);
  const foot = new THREE.Group(); foot.position.y = -L2; knee.add(foot);
  mesh(new THREE.SphereGeometry(FOOT_R + 0.008, 16, 12), M.dark, foot).scale.set(1.15, 0.9, 1.15);
  legs[name] = { hip, thigh, knee, foot, front, hx, hz };
}

/* 2-link IK in the leg's side plane. Target foot (dx forward, dy up) relative to the hip pivot.
   Knees bend backwards (knee sits behind the hip–foot line) on all four legs. */
function legIK(leg, dx, dy) {
  const d = Math.min(L1 + L2 - 1e-4, Math.hypot(dx, dy));
  const a = Math.atan2(dy, dx);
  const b = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const t1 = a - b;                                    // thigh angle (world, 0 = forward)
  const kx = L1 * Math.cos(t1), ky = L1 * Math.sin(t1);
  const t2 = Math.atan2(dy - ky, dx - kx);             // shin angle
  leg.thigh.rotation.z = t1 + Math.PI / 2;             // meshes hang along −y by default
  leg.knee.rotation.z = t2 - t1;
}
/* ===== gaits =====
   Treadmill: the dog stays at the origin and the floor scrolls back at the dog's speed.
   Each leg follows the gait clock with its own phase offset. Stance (foot on the floor): the foot slides back
   exactly with the floor, so it doesn't skid. Swing: the foot lifts and swings forward to the next landing spot.
   duty = share of the cycle each foot spends on the floor. */
const GAITS = {
  stand:  { name: "Alert stand",          v: 0,    f: 1.0, duty: 1,    lift: 0,    bob: 0,     bobN: 2, pitch: 0,     crouch: 0,     off: { FL: 0, FR: 0, RL: 0, RR: 0 } },
  walk:   { name: "4-beat walk",          v: 0.55, f: 1.1, duty: 0.75, lift: 0.07, bob: 0.006, bobN: 2, pitch: 0.015, crouch: 0,     off: { RL: 0, FL: 0.25, RR: 0.5, FR: 0.75 } },
  trot:   { name: "2-beat diagonal trot", v: 1.3,  f: 2.1, duty: 0.5,  lift: 0.09, bob: 0.014, bobN: 2, pitch: 0.02,  crouch: -0.01, off: { FL: 0, RR: 0, FR: 0.5, RL: 0.5 } },
  gallop: { name: "Rotary gallop",        v: 2.7,  f: 2.2, duty: 0.36, lift: 0.16, bob: 0.035, bobN: 1, pitch: 0.14,  crouch: -0.05, off: { RL: 0, RR: 0.12, FR: 0.45, FL: 0.57 } },
};
const BODY_Y = 0.70, MASS = 55, G = 9.81;
const NEUTRAL = { FL: 0.03, FR: 0.03, RL: -0.02, RR: -0.02 };
const clock = { stand: 0, walk: 0, trot: 0, gallop: 0 };
let gait = "stand", prev = "stand", blend = 1, timeScale = 1, travelled = 0;
const ease = s => s * s * (3 - 2 * s);

// one gait's pose at its current clock: foot targets (dog frame) + body bob/pitch + speed
function pose(gk) {
  const g = GAITS[gk], ph = clock[gk];
  const S = g.v * g.duty / g.f;                  // step length (how far the floor moves during one stance)
  const feet = {}, stance = {};
  for (const [n, leg] of Object.entries(legs)) {
    const p = (ph + g.off[n]) % 1;
    let x, y = 0;
    if (p < g.duty || g.duty >= 1) { x = S / 2 - S * (g.duty >= 1 ? 0.5 : p / g.duty); stance[n] = 1; }
    else { const s = (p - g.duty) / (1 - g.duty); x = -S / 2 + S * ease(s); y = g.lift * Math.sin(Math.PI * s); stance[n] = 0; }
    feet[n] = [leg.hx + NEUTRAL[n] + x, FOOT_R + y, leg.hz + Math.sign(leg.hz) * 0.06];
  }
  const w = 2 * Math.PI * g.bobN * ph;
  return { feet, stance, v: g.v, y: BODY_Y + g.crouch + g.bob * Math.cos(w), pitch: g.pitch * Math.sin(2 * Math.PI * ph),
           acc: -g.bob * (2 * Math.PI * g.bobN * g.f) ** 2 * Math.cos(w) };
}

/* calibration floor: lines across the path, scrolled with the treadmill, faded at the edges */
const SP = 0.25, floorLines = new THREE.Group(); scene.add(floorLines);
{
  const pos = [], col = [], bg = new THREE.Color(0xe7e7e3), ink = new THREE.Color(0x9a9a94);
  for (let x = -3; x <= 3 + 1e-6; x += SP) for (let k = 0; k < 2; k++) {
    pos.push(x, 0.001, k ? 0.9 : -0.9);
    const c = bg.clone().lerp(ink, Math.max(0, 1 - Math.abs(x) / 2.6)); col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  floorLines.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true })));
}

const tmp = new THREE.Vector3();
let telem = { v: 0, pitch: 0, force: MASS * G, stance: { FL: 1, FR: 1, RL: 1, RR: 1 } };
function step(dt) {
  for (const k in clock) clock[k] = (clock[k] + dt * GAITS[k].f) % 1;
  blend = Math.min(1, blend + dt / 0.5);
  const A = pose(gait), B = blend < 1 ? pose(prev) : null, w = ease(blend);
  const mix = (a, b) => B ? b + (a - b) * w : a;
  const v = mix(A.v, B?.v), y = mix(A.y, B?.y), pitch = mix(A.pitch, B?.pitch), acc = mix(A.acc, B?.acc);
  body.position.y = y; body.rotation.z = pitch;
  // head stays steadier than the body; tail swings; turret recoils a little with the pitch
  neck.rotation.z = 0.5 - pitch * 0.8;
  tail.rotation.z = -0.55 + 0.25 * Math.sin(2 * Math.PI * clock[gait] * (gait === "walk" ? 1 : 2)) * Math.min(1, v);
  dog.updateMatrixWorld(true);
  for (const [n, leg] of Object.entries(legs)) {
    const fa = A.feet[n], fb = B?.feet[n];
    tmp.set(mix(fa[0], fb?.[0]), mix(fa[1], fb?.[1]), mix(fa[2], fb?.[2]));
    leg.hip.worldToLocal(tmp);
    legIK(leg, tmp.x, tmp.y);
  }
  travelled += v * dt;
  floorLines.position.x = -(travelled % SP);
  const st = w > 0.5 ? A.stance : B.stance, nst = Object.values(st).reduce((s, x) => s + x, 0);
  telem = { v, pitch, force: Math.max(0, MASS * (G + acc)), stance: st, nst };
}
step(0);

const gaitBtns = document.querySelectorAll("#gaits button");
document.getElementById("gaits").onclick = e => {
  const b = e.target.closest("button"); if (!b || b.dataset.g === gait) return;
  prev = gait; gait = b.dataset.g; blend = 0;
  gaitBtns.forEach(x => x.classList.toggle("on", x === b));
};
document.getElementById("speed").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  timeScale = +b.dataset.s;
  document.querySelectorAll("#speed button").forEach(x => x.classList.toggle("on", x === b));
};

/* camera views + fit to screen */
const VIEWS = { "34": new THREE.Vector3(1.2, 0.55, 1.6), side: new THREE.Vector3(0, 0.15, 1), front: new THREE.Vector3(1, 0.2, 0.001), top: new THREE.Vector3(0.001, 1, 0.2) };
let viewDir = VIEWS["34"].clone().normalize(), fly = null;
function viewDist() {
  const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  return Math.max(2.2, 1.0 / Math.tan(hfov / 2));   // keep ~2.5 m on screen: dog (1.6 m) + margin
}
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); resize();
camera.position.copy(viewDir.clone().multiplyScalar(viewDist()).add(TARGET));
document.getElementById("cams").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll("#cams button").forEach(x => x.classList.toggle("on", x === b));
  viewDir = VIEWS[b.dataset.v].clone().normalize();
  fly = { from: camera.position.clone(), to: viewDir.clone().multiplyScalar(viewDist()).add(TARGET), t: 0 };
  controls.target.copy(TARGET);
};

/* spec panel: real numbers from the scene where possible */
const specEl = document.getElementById("spec");
let fps = 0, frames = 0, lastFps = performance.now();
function spec() {
  const tris = renderer.info.render.triangles, t = telem;
  const feet = ["FL", "FR", "RL", "RR"].map(n => `<i class="ft${t.stance[n] ? " on" : ""}">${n}</i>`).join("");
  const rows = [["Gait cycle", GAITS[gait].name], ["Velocity", t.v.toFixed(2) + " m/s"],
    ["Spine pitch", (t.pitch * 180 / Math.PI >= 0 ? "+" : "") + (t.pitch * 180 / Math.PI).toFixed(1) + "°"], ["Ground force", Math.round(t.force) + " N"],
    ["Footfall", feet], ["Joints", "12 (4 × 3)"], ["Triangles", tris.toLocaleString("en")], ["Frame rate", fps ? fps + " fps" : "—"]];
  specEl.innerHTML = rows.map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join("");
}
let lastSpec = 0, lastT = performance.now();
function frame(now) {
  if (fly) {
    fly.t = Math.min(1, (now - (fly.t0 ??= now)) / 600); const e = fly.t * fly.t * (3 - 2 * fly.t);
    camera.position.lerpVectors(fly.from, fly.to, e); if (fly.t >= 1) fly = null;
  }
  step(Math.min(0.05, (now - lastT) / 1000) * timeScale); lastT = now;
  controls.update();
  renderer.render(scene, camera);
  frames++;
  if (now - lastFps > 1000) { fps = Math.round(frames * 1000 / (now - lastFps)); frames = 0; lastFps = now; }
  if (now - lastSpec > 150) { lastSpec = now; spec(); }
  requestAnimationFrame(frame);
}
spec();
requestAnimationFrame(frame);
window.__dog = { camera, controls, legs, body, renderer, key, get telem() { return telem; }, get gait() { return gait; }, step };
