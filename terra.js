import { toast, clamp } from "./main.js";
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";

function terrainHeight(x, z) {
  const r = Math.sqrt(x * x + z * z);
  const hills =
    Math.sin(x * 0.052) * 2.6 +
    Math.cos(z * 0.049) * 2.4 +
    Math.sin((x + z) * 0.036) * 1.7 +
    Math.sin(x * 0.11 + z * 0.08) * 0.9;
  const crater = Math.exp(-Math.pow((r - 54) / 19, 2)) * -6.2;
  const basin = Math.exp(-Math.pow((z - 72) / 58, 2)) * -2.8;
  return hills + crater + basin;
}

const _move = new THREE.Vector3();

const canvas = document.getElementById("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xff6a2a);
scene.fog = new THREE.FogExp2(0x6b2a18, 0.038);

const camera = new THREE.PerspectiveCamera(
  68,
  canvas.clientWidth / canvas.clientHeight,
  0.1,
  900
);
camera.position.set(0, 5.5, 18);

const skyGeo = new THREE.SphereGeometry(420, 32, 24);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vDir;
    uniform float uTime;
    void main() {
      float h = vDir.y * 0.5 + 0.5;
      vec3 top = vec3(1.0, 0.72, 0.38);
      vec3 mid = vec3(0.75, 0.22, 0.08);
      vec3 low = vec3(0.18, 0.05, 0.03);
      vec3 col = mix(low, mid, smoothstep(0.0, 0.55, h));
      col = mix(col, top, smoothstep(0.35, 1.0, h));
      float dust = 0.12 * sin(vDir.x * 6.0 + uTime * 0.35) * sin(vDir.z * 5.0 + uTime * 0.28);
      col += vec3(dust * 0.4, dust * 0.15, 0.0);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

const hemi = new THREE.HemisphereLight(0xffb890, 0x3a1208, 0.42);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2dd, 2.35);
sun.position.set(55, 110, 35);
scene.add(sun);

const uvFill = new THREE.DirectionalLight(0x9ab6ff, 0.22);
uvFill.position.set(-60, 70, -40);
scene.add(uvFill);

const terrainSize = 320;
const terrainSeg = 200;
const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSeg, terrainSeg);
terrainGeo.rotateX(-Math.PI / 2);
const tpos = terrainGeo.attributes.position;
for (let i = 0; i < tpos.count; i++) {
  const x = tpos.getX(i);
  const z = tpos.getZ(i);
  tpos.setY(i, terrainHeight(x, z));
}
tpos.needsUpdate = true;
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  color: 0x2a1812,
  roughness: 0.92,
  metalness: 0.08,
  emissive: 0x3a0804,
  emissiveIntensity: 0.35,
});
const terrain = new THREE.Mesh(terrainGeo, terrainMat);
scene.add(terrain);

function addLavaPool(cx, cz, rx, rz) {
  const g = new THREE.CircleGeometry(Math.max(rx, rz), 40);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({
    color: 0xff2a00,
    emissive: 0xff5500,
    emissiveIntensity: 2.2,
    roughness: 0.45,
    metalness: 0.2,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(cx, terrainHeight(cx, cz) + 0.08, cz);
  mesh.scale.set(rx / Math.max(rx, rz), 1, rz / Math.max(rx, rz));
  scene.add(mesh);

  const pl = new THREE.PointLight(0xff4400, 3.5, 28, 2);
  pl.position.copy(mesh.position).add(new THREE.Vector3(0, 0.6, 0));
  scene.add(pl);
}
addLavaPool(-28, -8, 7, 5);
addLavaPool(18, -22, 9, 6);
addLavaPool(-5, 35, 5, 12);

const oceanGeo = new THREE.PlaneGeometry(420, 220, 64, 32);
oceanGeo.rotateX(-Math.PI / 2);
const oceanMat = new THREE.MeshStandardMaterial({
  color: 0x041a28,
  metalness: 0.65,
  roughness: 0.22,
  emissive: 0x001c24,
  emissiveIntensity: 0.55,
});
const ocean = new THREE.Mesh(oceanGeo, oceanMat);
ocean.position.set(0, -1.85, 105);
scene.add(ocean);

const volcanoes = [];
function makeVolcano(x, z, scale = 1) {
  const baseY = terrainHeight(x, z);
  const g = new THREE.ConeGeometry(9 * scale, 22 * scale, 14, 1, true);
  const m = new THREE.MeshStandardMaterial({
    color: 0x1a0a08,
    roughness: 0.98,
    metalness: 0,
    emissive: 0x2a0604,
    emissiveIntensity: 0.5,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(g, m);
  cone.position.set(x, baseY + 11 * scale, z);
  scene.add(cone);

  const lavaGlow = new THREE.PointLight(0xff3300, 4.5 * scale, 40 * scale, 2);
  lavaGlow.position.set(x, baseY + 20 * scale, z);
  scene.add(lavaGlow);

  const eruptGeo = new THREE.BufferGeometry();
  const n = 220;
  const arr = new Float32Array(n * 3);
  const v = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = x + (Math.random() - 0.5) * 3;
    arr[i * 3 + 1] = baseY + 18 * scale;
    arr[i * 3 + 2] = z + (Math.random() - 0.5) * 3;
    v[i * 3] = (Math.random() - 0.5) * 0.35;
    v[i * 3 + 1] = 0.4 + Math.random() * 0.9;
    v[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
  }
  eruptGeo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  eruptGeo.setAttribute("velocity", new THREE.BufferAttribute(v, 3));
  const eruptMat = new THREE.PointsMaterial({
    color: 0xffaa44,
    size: 0.22,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const erupt = new THREE.Points(eruptGeo, eruptMat);
  scene.add(erupt);

  volcanoes.push({ x, z, baseY, scale, eruptGeo, erupt, lavaGlow });
}
makeVolcano(-38, -42, 1.15);
makeVolcano(32, -55, 1.0);
makeVolcano(-12, -48, 0.85);
makeVolcano(48, -12, 1.05);
makeVolcano(-48, 8, 0.9);

const ashGeo = new THREE.BufferGeometry();
const ACOUNT = 2800;
const apos = new Float32Array(ACOUNT * 3);
for (let i = 0; i < ACOUNT; i++) {
  apos[i * 3] = (Math.random() - 0.5) * 260;
  apos[i * 3 + 1] = Math.random() * 55 + 3;
  apos[i * 3 + 2] = (Math.random() - 0.5) * 260;
}
ashGeo.setAttribute("position", new THREE.BufferAttribute(apos, 3));
const ashMat = new THREE.PointsMaterial({
  color: 0xc98a5a,
  size: 0.09,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});
const ash = new THREE.Points(ashGeo, ashMat);
scene.add(ash);

const steamGeo = new THREE.BufferGeometry();
const SCOUNT = 900;
const spos = new Float32Array(SCOUNT * 3);
for (let i = 0; i < SCOUNT; i++) {
  spos[i * 3] = (Math.random() - 0.5) * 380;
  spos[i * 3 + 1] = Math.random() * 12 + 0.5;
  spos[i * 3 + 2] = 70 + Math.random() * 120;
}
steamGeo.setAttribute("position", new THREE.BufferAttribute(spos, 3));
const steamMat = new THREE.PointsMaterial({
  color: 0xaaddff,
  size: 0.14,
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
});
const steam = new THREE.Points(steamGeo, steamMat);
scene.add(steam);

const orgGeo = new THREE.BufferGeometry();
const OCOUNT = 400;
const op = new Float32Array(OCOUNT * 3);
for (let i = 0; i < OCOUNT; i++) {
  op[i * 3] = (Math.random() - 0.5) * 200;
  op[i * 3 + 1] = Math.random() * 4 + 0.3;
  op[i * 3 + 2] = 88 + Math.random() * 70;
}
orgGeo.setAttribute("position", new THREE.BufferAttribute(op, 3));
const orgMat = new THREE.PointsMaterial({
  color: 0x55ffcc,
  size: 0.1,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const organicMist = new THREE.Points(orgGeo, orgMat);
scene.add(organicMist);

const totems = [];
const totemInfo = [
  {
    title: "Atmosfera sem oxigênio livre",
    text: "CO₂, N₂, vapor e gases redutores possíveis (ex.: CH₄, NH₃). Sem O₂ como hoje — favorece certas sínteses orgânicas e evita oxidação imediata.",
  },
  {
    title: "Calor extremo e vulcões",
    text: "Lava e gases liberam energia e minerais; criam gradientes químicos e aquecem oceanos — motor geológico de um mundo violento.",
  },
  {
    title: "Raios e tempestades",
    text: "Descargas elétricas fornecem energia para quebrar e refazer ligações (ideia central de experimentos como Miller-Urey).",
  },
  {
    title: "Bombardeio de meteoritos",
    text: "Impactos liberam energia enorme, vaporizam rocha e podem espalhar ou gerar precursores orgânicos — um planeta sob bombardeio tardio.",
  },
  {
    title: "Oceanos primitivos + UV solar",
    text: "Água dissolve e mistura compostos; o Sol emite UV intenso (sem ozônio moderno), alterando química na superfície e na interface ar–água.",
  },
  {
    title: "Ambiente para moléculas orgânicas",
    text: "Energia + água + gases/minerais podem produzir aminoácidos e outros blocos — ainda não é vida, mas é o ‘caldo’ da química pré-biótica.",
  },
];

const totemGeo = new THREE.CylinderGeometry(0.42, 0.55, 3.4, 14);
const totemMat = new THREE.MeshStandardMaterial({
  color: 0x1a1518,
  roughness: 0.4,
  metalness: 0.35,
  emissive: 0x331008,
  emissiveIntensity: 0.9,
});

totemInfo.forEach((inf, i) => {
  const ang = (i / totemInfo.length) * Math.PI * 2 + 0.2;
  const rad = 16 + (i % 3) * 6;
  const tx = Math.cos(ang) * rad;
  const tz = Math.sin(ang) * rad - 6;
  const ty = terrainHeight(tx, tz) + 1.7;
  const t = new THREE.Mesh(totemGeo, totemMat.clone());
  t.position.set(tx, ty, tz);
  t.userData = { ...inf, seen: false };
  scene.add(t);
  totems.push(t);
});

const lightningGroup = new THREE.Group();
scene.add(lightningGroup);
let nextLightning = 0;

function spawnLightning(now) {
  const lx = (Math.random() - 0.5) * 180;
  const lz = (Math.random() - 0.5) * 180;
  const base = terrainHeight(lx, lz) + 1;
  const pts = [];
  let y = 55 + Math.random() * 35;
  let cx = lx;
  let cz = lz;
  while (y > base) {
    pts.push(new THREE.Vector3(cx, y, cz));
    y -= 4 + Math.random() * 5;
    cx += (Math.random() - 0.5) * 4;
    cz += (Math.random() - 0.5) * 4;
  }
  pts.push(new THREE.Vector3(lx, base, lz));
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xffffee, transparent: true, opacity: 0.95 })
  );
  const flash = new THREE.PointLight(0xffffff, 400, 120, 2);
  flash.position.set(lx, base + 8, lz);
  line.userData = { die: now + 120, flash };
  lightningGroup.add(line);
  lightningGroup.add(flash);
}

const meteorGroup = new THREE.Group();
scene.add(meteorGroup);

const activeBursts = [];

function meteorImpact(pos) {
  const flash = new THREE.PointLight(0xffaa66, 260, 45, 2);
  flash.position.copy(pos).add(new THREE.Vector3(0, 2, 0));
  scene.add(flash);
  window.setTimeout(() => scene.remove(flash), 180);

  const burstGeo = new THREE.BufferGeometry();
  const n = 60;
  const bpos = new Float32Array(n * 3);
  const bvel = [];
  for (let i = 0; i < n; i++) {
    bpos[i * 3] = pos.x;
    bpos[i * 3 + 1] = pos.y;
    bpos[i * 3 + 2] = pos.z;
    bvel.push(
      new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(8 + Math.random() * 18)
    );
  }
  burstGeo.setAttribute("position", new THREE.BufferAttribute(bpos, 3));
  const burst = new THREE.Points(
    burstGeo,
    new THREE.PointsMaterial({
      color: 0xff8844,
      size: 0.35,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  burst.userData = { vel: bvel, born: performance.now() };
  scene.add(burst);
  activeBursts.push(burst);
}

function spawnMeteor() {
  const mx = (Math.random() - 0.5) * 200;
  const mz = (Math.random() - 0.5) * 200;
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.55 + Math.random() * 0.45, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0x6a4a3a,
      emissive: 0xff6622,
      emissiveIntensity: 0.8,
      roughness: 0.85,
      metalness: 0.1,
    })
  );
  body.position.set(
    mx + (Math.random() - 0.5) * 40,
    75 + Math.random() * 40,
    mz + (Math.random() - 0.5) * 40
  );
  meteorGroup.add(body);

  const dir = new THREE.Vector3(
    (Math.random() - 0.5) * 0.35,
    -1,
    (Math.random() - 0.5) * 0.35
  ).normalize();
  body.userData = { dir, speed: 38 + Math.random() * 32 };
}

let pointerLocked = false;
const vel = new THREE.Vector3();
const dirKey = new THREE.Vector3();
const keys = new Set();

canvas.addEventListener("click", () => {
  canvas.requestPointerLock();
});

document.addEventListener("pointerlockchange", () => {
  pointerLocked = document.pointerLockElement === canvas;
  toast(
    pointerLocked
      ? "Terra primitiva: explore os totens. Meteoros, raios e calor à vista."
      : "Mouse solto.",
    2000
  );
});

document.addEventListener("mousemove", (e) => {
  if (!pointerLocked) return;
  const mx = e.movementX || 0;
  const my = e.movementY || 0;
  camera.rotation.order = "YXZ";
  camera.rotation.y -= mx * 0.002;
  camera.rotation.x -= my * 0.0016;
  camera.rotation.x = clamp(camera.rotation.x, -1.25, 1.25);
});

document.addEventListener("keydown", (e) => keys.add(e.key.toLowerCase()));
document.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

const ray = new THREE.Raycaster();
let lastToast = 0;

function checkTotems() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = ray.intersectObjects(totems, false);
  if (!hits.length) return;
  const obj = hits[0].object;
  const dist = hits[0].distance;
  if (dist < 3.8 && !obj.userData.seen) {
    obj.userData.seen = true;
    const now = performance.now();
    if (now - lastToast > 500) {
      toast(`${obj.userData.title} — ${obj.userData.text}`, 5200);
      lastToast = now;
    }
  }
}

let last = performance.now();
let meteorClock = 0;

function tick() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  skyMat.uniforms.uTime.value = now * 0.001;

  oceanMat.emissiveIntensity = 0.45 + Math.sin(now * 0.002) * 0.12;

  const a = ashGeo.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i);
    let y = a.getY(i);
    let z = a.getZ(i);
    y += Math.sin(now * 0.0004 + x * 0.02) * 0.04;
    z += 0.06;
    x += (Math.random() - 0.5) * 0.02;
    if (z > 130) z = -130;
    if (y > 58) y = 4;
    a.setXYZ(i, x, y, z);
  }
  a.needsUpdate = true;

  const sAttr = steamGeo.attributes.position;
  for (let i = 0; i < sAttr.count; i++) {
    let x = sAttr.getX(i);
    let y = sAttr.getY(i);
    let z = sAttr.getZ(i);
    y += 0.04 + Math.sin(now * 0.001 + z * 0.05) * 0.02;
    x += (Math.random() - 0.5) * 0.015;
    if (y > 16) y = 0.5;
    sAttr.setXYZ(i, x, y, z);
  }
  sAttr.needsUpdate = true;

  const oAttr = orgGeo.attributes.position;
  for (let i = 0; i < oAttr.count; i++) {
    let x = oAttr.getX(i);
    let y = oAttr.getY(i);
    let z = oAttr.getZ(i);
    y += 0.015 + Math.sin(now * 0.002 + x) * 0.008;
    z += 0.02;
    oAttr.setXYZ(i, x, y, z);
  }
  oAttr.needsUpdate = true;

  for (const v of volcanoes) {
    const pos = v.eruptGeo.attributes.position;
    const vel = v.eruptGeo.attributes.velocity;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i);
      let py = pos.getY(i);
      let pz = pos.getZ(i);
      const vx = vel.getX(i);
      const vy = vel.getY(i);
      const vz = vel.getZ(i);
      py += vy * dt * 18;
      px += vx * dt * 6;
      pz += vz * dt * 6;
      if (py > v.baseY + 32 * v.scale) {
        px = v.x + (Math.random() - 0.5) * 3;
        py = v.baseY + 18 * v.scale;
        pz = v.z + (Math.random() - 0.5) * 3;
      }
      pos.setXYZ(i, px, py, pz);
    }
    pos.needsUpdate = true;
    v.lavaGlow.intensity = 4 + Math.sin(now * 0.008) * 1.2;
  }

  meteorClock += dt;
  if (meteorClock > 1.8 + Math.random() * 2.2) {
    meteorClock = 0;
    if (meteorGroup.children.length < 6) spawnMeteor();
  }
  for (let i = meteorGroup.children.length - 1; i >= 0; i--) {
    const m = meteorGroup.children[i];
    const sp = m.userData.speed * dt;
    m.position.addScaledVector(m.userData.dir, sp);
    const th = terrainHeight(m.position.x, m.position.z) + 0.6;
    if (m.position.y <= th) {
      meteorImpact(new THREE.Vector3(m.position.x, th, m.position.z));
      meteorGroup.remove(m);
    }
  }

  for (let i = activeBursts.length - 1; i >= 0; i--) {
    const b = activeBursts[i];
    const age = now - b.userData.born;
    const pos = b.geometry.attributes.position;
    const vels = b.userData.vel;
    for (let j = 0; j < pos.count; j++) {
      const g = -22 * dt;
      vels[j].y += g * dt;
      pos.setXYZ(
        j,
        pos.getX(j) + vels[j].x * dt,
        pos.getY(j) + vels[j].y * dt,
        pos.getZ(j) + vels[j].z * dt
      );
    }
    pos.needsUpdate = true;
    b.material.opacity = Math.max(0, 1 - age / 600);
    if (age > 650) {
      scene.remove(b);
      activeBursts.splice(i, 1);
    }
  }

  if (now > nextLightning) {
    nextLightning = now + 400 + Math.random() * 2200;
    spawnLightning(now);
  }
  for (let i = lightningGroup.children.length - 1; i >= 0; i--) {
    const ch = lightningGroup.children[i];
    if (ch.userData.die && now > ch.userData.die) {
      if (ch.userData.flash) lightningGroup.remove(ch.userData.flash);
      lightningGroup.remove(ch);
    }
  }

  const speed = keys.has("shift") ? 14 : 8;
  const upSpeed = 7;
  dirKey.set(0, 0, 0);
  if (keys.has("w")) dirKey.z -= 1;
  if (keys.has("s")) dirKey.z += 1;
  if (keys.has("a")) dirKey.x -= 1;
  if (keys.has("d")) dirKey.x += 1;
  dirKey.normalize();
  _move.copy(dirKey).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
  camera.position.x += _move.x * speed * dt;
  camera.position.z += _move.z * speed * dt;
  if (keys.has(" ")) camera.position.y += upSpeed * dt;
  if (keys.has("c")) camera.position.y -= upSpeed * dt;

  const gx = camera.position.x;
  const gz = camera.position.z;
  const ground = terrainHeight(gx, gz) + 2.2;
  camera.position.y = clamp(camera.position.y, ground, 42);

  checkTotems();

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

resize();
tick();
toast(
  "Terra primitiva (hostil): clique na cena. WASD, Espaço/C, Shift. Encoste nos totens.",
  3400
);