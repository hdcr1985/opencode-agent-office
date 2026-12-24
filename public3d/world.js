/* Escenario 3D low-poly de la oficina: mapa ampliado, oficinas de vidrio y sala de conferencias */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ROOM, AGENTS, OFFICES, CONFERENCE, GLASS_HEIGHT, OFFICE_DOOR_HALF } from "./config.js";
import * as TX from "./textures.js";
import { OFFICE_PLANTS, resolveOfficeStyle, officeStyleColor } from "../office-style.mjs";

export function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.55, ...opts });
}

export function rbox(w, h, d, r, material) {
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), material);
}

export function box(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

export function cyl(rt, rb, h, seg, material, open = false) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), material);
}

export function sph(r, material, ws = 16, hs = 12) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), material);
}

export function put(mesh, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, receive = true) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function plane(w, h, material) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
}

const M = {
  wood: std("#8a5a34", { roughness: 0.72 }),
  woodMid: std("#a9743f", { roughness: 0.7 }),
  woodLight: std("#d5a263", { roughness: 0.64 }),
  woodDark: std("#5e3d22", { roughness: 0.8 }),
  white: std("#f5f0e6", { roughness: 0.55 }),
  cream: std("#efe6d6", { roughness: 0.7 }),
  metal: std("#64748b", { metalness: 0.75, roughness: 0.35 }),
  dark: std("#0f172a", { roughness: 0.6 }),
  navy: std("#22345a", { roughness: 0.9 }),
  navyDeep: std("#16233f", { roughness: 0.85 }),
  slate: std("#334155", { roughness: 0.7 }),
  brass: std("#e8c07a", { metalness: 0.8, roughness: 0.3 }),
  frame: std("#e2e8f0", { roughness: 0.5 }),
  pot: std("#d9824a", { roughness: 0.82 }),
  potRim: std("#ea9a5c", { roughness: 0.8 }),
  glassFrame: std("#243656", { metalness: 0.55, roughness: 0.32 }),
  chairFabric: std("#2f4568", { roughness: 0.86 }),
  chairFabricDark: std("#24365a", { roughness: 0.88 }),
  tableTop: std("#f3e6cf", { roughness: 0.5 }),
  tableFrame: std("#6b4526", { roughness: 0.72 }),
};

const LEAF_GEO = new THREE.SphereGeometry(1, 8, 6);
const LEAF_MATS = [
  std("#22c55e", { roughness: 0.7, flatShading: true }),
  std("#16a34a", { roughness: 0.72, flatShading: true }),
  std("#15803d", { roughness: 0.75, flatShading: true }),
  std("#4ade80", { roughness: 0.68, flatShading: true }),
];

export function createPlant(scale = 1) {
  const g = new THREE.Group();
  const pot = put(cyl(0.3, 0.21, 0.46, 10, M.pot), 0, 0.23, 0);
  g.add(pot);
  g.add(put(cyl(0.33, 0.33, 0.08, 12, M.potRim), 0, 0.47, 0));
  g.add(put(cyl(0.27, 0.27, 0.03, 12, M.soil), 0, 0.5, 0, 0, 0, 0, false, true));
  g.add(put(cyl(0.028, 0.036, 0.72, 6, M.woodDark), 0, 0.82, 0));

  const leaves = [
    [0.0, 1.26, 0.46, -0.52, 0.16, 0.045, 1],
    [0.62, 1.2, 0.44, -0.48, 0.15, 0.045, 0],
    [1.35, 1.16, 0.45, -0.5, 0.16, 0.045, 2],
    [2.1, 1.14, 0.44, -0.5, 0.15, 0.045, 1],
    [2.85, 1.2, 0.42, -0.48, 0.15, 0.045, 3],
    [3.6, 1.26, 0.44, -0.5, 0.15, 0.045, 0],
    [4.35, 1.2, 0.44, -0.48, 0.16, 0.045, 2],
    [5.1, 1.16, 0.45, -0.5, 0.15, 0.045, 1],
    [5.9, 1.22, 0.43, -0.52, 0.16, 0.045, 0],
    [0.3, 0.96, 0.4, -0.12, 0.15, 0.045, 2],
    [2.5, 0.94, 0.4, -0.1, 0.15, 0.045, 0],
    [4.7, 0.96, 0.4, -0.12, 0.15, 0.045, 1],
  ];
  leaves.forEach(([yaw, y, length, pitch, width, thickness, matIndex]) => {
    const leaf = new THREE.Mesh(LEAF_GEO, LEAF_MATS[matIndex % LEAF_MATS.length]);
    leaf.scale.set(width, thickness, length);
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = yaw;
    leaf.rotation.x = pitch;
    const reach = length * 0.62;
    leaf.position.set(Math.sin(yaw) * Math.cos(pitch) * reach, y, Math.cos(yaw) * Math.cos(pitch) * reach);
    leaf.castShadow = true;
    g.add(leaf);
  });

  g.scale.setScalar(scale);
  return g;
}

/* ---------- Variantes de planta para personalizar la oficina ---------- */
function addSimplePot(g) {
  g.add(put(cyl(0.3, 0.21, 0.46, 10, M.pot), 0, 0.23, 0));
  g.add(put(cyl(0.33, 0.33, 0.08, 12, M.potRim), 0, 0.47, 0));
  g.add(put(cyl(0.27, 0.27, 0.03, 12, M.soil), 0, 0.5, 0, 0, 0, 0, false, true));
}

export function createPlantVariant(type, scale = 1) {
  if (type === "monstera" || !type) return createPlant(scale);
  const g = new THREE.Group();
  if (type === "ninguna") {
    g.scale.setScalar(scale);
    return g;
  }
  const greenA = std("#22c55e", { roughness: 0.72 });
  const greenB = std("#16a34a", { roughness: 0.75 });
  const greenC = std("#15803d", { roughness: 0.78 });

  if (type === "cactus") {
    addSimplePot(g);
    g.add(put(cyl(0.15, 0.17, 0.72, 12, greenB), 0, 0.86, 0));
    const armL = cyl(0.08, 0.09, 0.34, 10, greenA);
    armL.position.set(-0.2, 0.92, 0);
    armL.rotation.z = 0.55;
    g.add(armL);
    const armR = cyl(0.075, 0.085, 0.28, 10, greenA);
    armR.position.set(0.2, 0.82, 0);
    armR.rotation.z = -0.6;
    g.add(armR);
    const flower = sph(0.07, std("#f472b6", { roughness: 0.6, emissive: "#f472b6", emissiveIntensity: 0.25 }), 10, 8);
    flower.scale.set(1, 0.7, 1);
    flower.position.set(0, 1.28, 0);
    g.add(flower);
    g.add(put(sph(0.045, std("#fbcfe8", { roughness: 0.6 }), 8, 6), 0.05, 1.33, 0.03));
  } else if (type === "helecho") {
    addSimplePot(g);
    for (let i = 0; i < 10; i++) {
      const yaw = (i / 10) * Math.PI * 2;
      const len = 0.52 + (i % 3) * 0.07;
      const leaf = new THREE.Mesh(LEAF_GEO, i % 2 ? greenA : greenC);
      leaf.scale.set(0.075, 0.03, len);
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = yaw;
      leaf.rotation.x = -0.72 - (i % 2) * 0.12;
      const reach = len * 0.62;
      leaf.position.set(Math.sin(yaw) * reach, 0.62 + len * 0.42, Math.cos(yaw) * reach);
      leaf.castShadow = true;
      g.add(leaf);
    }
  } else if (type === "bambu") {
    addSimplePot(g);
    const stalks = [
      [-0.09, 0.02, 1.45],
      [0.09, -0.04, 1.2],
      [0.01, 0.1, 1.6],
    ];
    stalks.forEach(([x, z, h], i) => {
      const stalk = cyl(0.032, 0.042, h, 8, i % 2 ? greenB : greenA);
      g.add(put(stalk, x, 0.48 + h / 2, z));
      for (let k = 0; k < 3; k++) {
        const y = 0.56 + h * (0.42 + k * 0.2);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 6, 10), greenC);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, y, z);
        g.add(ring);
        const yaw = i * 1.3 + k * 2.1;
        const leaf = new THREE.Mesh(LEAF_GEO, LEAF_MATS[(i + k) % LEAF_MATS.length]);
        leaf.scale.set(0.055, 0.018, 0.3);
        leaf.rotation.order = "YXZ";
        leaf.rotation.y = yaw;
        leaf.rotation.x = -0.5;
        leaf.position.set(x + Math.sin(yaw) * 0.12, y + 0.04, z + Math.cos(yaw) * 0.12);
        leaf.castShadow = true;
        g.add(leaf);
      }
    });
  } else if (type === "bonsai") {
    g.add(put(rbox(0.62, 0.2, 0.42, 0.06, M.pot), 0, 0.12, 0));
    g.add(put(rbox(0.56, 0.04, 0.36, 0.02, M.soil), 0, 0.23, 0, 0, 0, 0, false, true));
    const trunk = cyl(0.045, 0.075, 0.5, 8, M.woodDark);
    trunk.position.set(-0.05, 0.46, 0);
    trunk.rotation.z = 0.38;
    g.add(trunk);
    const branch = cyl(0.028, 0.045, 0.36, 8, M.woodDark);
    branch.position.set(0.12, 0.72, 0.02);
    branch.rotation.z = -0.7;
    g.add(branch);
    const canopy = (x, y, z, sx, sy, sz, mat) => {
      const m = sph(0.2, mat, 12, 9);
      m.scale.set(sx, sy, sz);
      m.position.set(x, y, z);
      g.add(m);
    };
    canopy(0.12, 0.92, 0, 1.35, 0.55, 1.15, greenA);
    canopy(-0.18, 0.8, 0.02, 1.0, 0.5, 0.95, greenB);
    canopy(0.3, 0.78, 0, 0.85, 0.42, 0.85, greenC);
  } else {
    return createPlant(scale);
  }

  g.scale.setScalar(scale);
  g.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });
  return g;
}

function addWindow(scene, skyTex, cx, cy = 3.45, cz = -10.9) {
  const g = new THREE.Group();
  g.position.set(cx, cy, cz);
  const ww = 3.5;
  const wh = 1.85;
  const border = 0.11;
  const depth = 0.15;
  const add = (w, h, d, x, y, z) => g.add(put(box(w, h, d, M.frame), x, y, z));
  add(ww + border * 2, border, depth, 0, wh / 2 + border / 2, 0.03);
  add(ww + border * 2, border, depth, 0, -wh / 2 - border / 2, 0.03);
  add(border, wh, depth, -ww / 2 - border / 2, 0, 0.03);
  add(border, wh, depth, ww / 2 + border / 2, 0, 0.03);
  add(0.075, wh, 0.1, 0, 0, 0.035);
  add(ww, 0.075, 0.1, 0, 0, 0.035);
  add(ww, 0.02, 0.11, 0, 0, 0.03).material = M.frame;
  const glass = plane(ww, wh, new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  glass.position.set(0, 0, 0.02);
  g.add(glass);
  const sill = put(rbox(ww + 0.55, 0.09, 0.34, 0.03, M.frame), 0, -wh / 2 - border - 0.045, 0.16);
  g.add(sill);
  scene.add(g);
}

function addWallClock(scene) {
  const root = new THREE.Group();
  root.position.set(7.05, 3.7, -10.86);
  const rim = put(cyl(0.42, 0.42, 0.08, 36, M.dark), 0, 0, 0, Math.PI / 2, 0, 0);
  root.add(rim);
  const face = put(cyl(0.35, 0.35, 0.03, 36, M.white), 0, 0, 0.05, Math.PI / 2, 0, 0);
  root.add(face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    const tick = box(major ? 0.03 : 0.018, major ? 0.075 : 0.045, 0.012, major ? M.dark : M.metal);
    tick.position.set(Math.sin(a) * 0.285, Math.cos(a) * 0.285, 0.07);
    tick.rotation.z = -a;
    tick.castShadow = false;
    root.add(tick);
  }
  const makeHand = (length, width, depth, material) => {
    const hand = new THREE.Group();
    const mesh = box(width, length, depth, material);
    mesh.position.y = length / 2 - 0.02;
    mesh.castShadow = false;
    hand.add(mesh);
    hand.position.z = 0.082;
    root.add(hand);
    return hand;
  };
  const hour = makeHand(0.17, 0.036, 0.02, M.dark);
  const minute = makeHand(0.25, 0.028, 0.02, M.dark);
  const second = makeHand(0.29, 0.012, 0.02, std("#ef4444", { roughness: 0.4 }));
  second.position.z = 0.092;
  root.add(put(sph(0.03, M.woodMid, 12, 8), 0, 0, 0.1, 0, 0, 0, false, false));
  scene.add(root);
  return { hour, minute, second };
}

function addPoster(scene, posterTex) {
  const g = new THREE.Group();
  g.position.set(-7.05, 3.62, -10.87);
  const frame = put(rbox(1.02, 1.24, 0.06, 0.02, M.woodDark), 0, 0, 0.01);
  g.add(frame);
  const mat = box(0.9, 1.12, 0.02, M.cream);
  mat.position.z = 0.04;
  g.add(mat);
  const art = plane(0.82, 1.04, new THREE.MeshBasicMaterial({ map: posterTex }));
  art.position.z = 0.055;
  g.add(art);
  scene.add(g);
}

function addCredenza(scene, steam) {
  const cx = -10.4;
  const cz = -10.42;
  scene.add(put(rbox(2.84, 0.72, 0.62, 0.06, M.wood), cx, 0.42, cz));
  scene.add(put(box(2.55, 0.09, 0.5, M.woodDark), cx, 0.045, cz));
  scene.add(put(rbox(2.96, 0.06, 0.7, 0.03, M.white), cx, 0.81, cz));
  for (const side of [-1, 1]) {
    scene.add(put(rbox(1.24, 0.56, 0.03, 0.02, M.woodLight), cx + side * 0.68, 0.43, cz + 0.315, 0, 0, 0, false, true));
    scene.add(put(sph(0.036, M.brass, 10, 8), cx + side * 0.12, 0.43, cz + 0.35));
  }

  // cafetera
  const mx = cx - 0.18;
  const mz = cz + 0.04;
  const my = 0.84;
  scene.add(put(rbox(0.56, 0.58, 0.46, 0.05, M.dark), mx, my + 0.29, mz));
  scene.add(put(rbox(0.5, 0.09, 0.42, 0.03, M.slate), mx, my + 0.56, mz));
  const panel = std("#1e293b", { metalness: 0.35, roughness: 0.35 });
  scene.add(put(box(0.36, 0.2, 0.03, panel), mx, my + 0.34, mz + 0.24, 0, 0, 0, false, true));
  scene.add(put(sph(0.03, std("#ef4444", { emissive: "#ef4444", emissiveIntensity: 1.4 }), 10, 8), mx - 0.11, my + 0.44, mz + 0.26, 0, 0, 0, false, false));
  scene.add(put(sph(0.03, std("#22c55e", { emissive: "#22c55e", emissiveIntensity: 1.4 }), 10, 8), mx - 0.03, my + 0.44, mz + 0.26, 0, 0, 0, false, false));
  scene.add(put(box(0.08, 0.14, 0.08, M.slate), mx, my + 0.22, mz + 0.27));
  scene.add(put(rbox(0.42, 0.035, 0.22, 0.015, M.slate), mx, my + 0.02, mz + 0.27));
  scene.add(put(cyl(0.065, 0.056, 0.11, 16, M.white), mx, my + 0.105, mz + 0.29));
  scene.add(put(cyl(0.052, 0.052, 0.012, 16, std("#3b2416", { roughness: 0.4 })), mx, my + 0.155, mz + 0.29, 0, 0, 0, false, false));

  // vapor
  for (let i = 0; i < 4; i++) {
    const material = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), material);
    puff.position.set(mx, my + 0.22, mz + 0.29);
    scene.add(puff);
    steam.push({ mesh: puff, material, offset: i * 0.27, index: i, base: new THREE.Vector3(mx, my + 0.22, mz + 0.29) });
  }

  // tazas
  const mugColors = ["#ffffff", "#fde68a", "#bfdbfe", "#fecdd3"];
  mugColors.forEach((color, i) => {
    const x = cx + 0.66 + i * 0.17;
    const z = cz + 0.06;
    scene.add(put(cyl(0.062, 0.054, 0.11, 14, std(color, { roughness: 0.4 })), x, my + 0.075, z));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12, Math.PI), std(color, { roughness: 0.4 }));
    handle.position.set(x + 0.07, my + 0.075, z);
    handle.rotation.z = -Math.PI / 2;
    handle.castShadow = true;
    scene.add(handle);
  });

  // plantita sobre la credenza
  const miniPlant = createPlant(0.36);
  miniPlant.position.set(cx + 1.28, my + 0.03, cz + 0.05);
  scene.add(miniPlant);
}

function addWaterCooler(scene, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(put(rbox(0.42, 0.95, 0.42, 0.05, std("#e2e8f0", { roughness: 0.5 })), 0, 0.48, 0, 0, 0, 0, true, true));
  g.add(put(box(0.3, 0.16, 0.03, std("#0f172a", { roughness: 0.4 })), 0, 0.62, 0.22, 0, 0, 0, false, true));
  g.add(put(sph(0.022, std("#38bdf8", { emissive: "#38bdf8", emissiveIntensity: 1 }), 8, 6), -0.06, 0.55, 0.24, 0, 0, 0, false, false));
  g.add(put(sph(0.022, std("#ef4444", { emissive: "#ef4444", emissiveIntensity: 1 }), 8, 6), 0.06, 0.55, 0.24, 0, 0, 0, false, false));
  g.add(put(cyl(0.16, 0.16, 0.42, 16, std("#bfe6ff", { roughness: 0.15, transparent: true, opacity: 0.82 })), 0, 1.2, 0));
  g.add(put(cyl(0.06, 0.09, 0.1, 12, std("#7dd3fc", { roughness: 0.3 })), 0, 1.0, 0));
  scene.add(g);
}

function addServerRack(scene) {
  const x = 10.4;
  const z = -10.46;
  const w = 1.26;
  const h = 1.98;
  const d = 0.68;
  const bodyMat = std("#16233c", { metalness: 0.35, roughness: 0.45 });
  scene.add(put(rbox(w, h, d, 0.06, bodyMat), x, h / 2 + 0.05, z));
  scene.add(put(box(w - 0.1, 0.05, 0.1, M.dark), x, 0.025, z));
  scene.add(put(box(w - 0.16, h - 0.18, 0.03, std("#0b1424", { roughness: 0.5 })), x, h / 2 + 0.05, z + d / 2 + 0.005, 0, 0, 0, false, true));
  const label = plane(0.96, 0.19, new THREE.MeshBasicMaterial({ map: TX.makeRackLabelTexture(), toneMapped: false }));
  label.position.set(x, h - 0.19, z + d / 2 + 0.024);
  scene.add(label);
  const leds = [];
  const slotMat = std("#111d33", { roughness: 0.55 });
  const ledGeo = new THREE.SphereGeometry(0.028, 8, 6);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const sx = x - 0.44 + col * 0.5;
      const sy = h - 0.42 - row * 0.32;
      const sz = z + d / 2 + 0.025;
      scene.add(put(box(0.4, 0.13, 0.02, slotMat), sx + 0.08, sy, sz, 0, 0, 0, false, true));
      for (let k = 0; k < 2; k++) {
        const color = k === 0 ? "#34d399" : "#fbbf24";
        const material = std("#1e293b", { emissive: color, emissiveIntensity: 0.1, roughness: 0.4 });
        const led = new THREE.Mesh(ledGeo, material);
        led.position.set(sx + 0.36 - k * 0.085, sy, sz + 0.02);
        scene.add(led);
        leds.push({ material, seed: row * 2 + col + k * 0.6, color });
      }
    }
  }
  return leds;
}

function addCenterTable(scene) {
  const tx = 0;
  const tz = 0.5;
  scene.add(put(cyl(0.62, 0.72, 0.07, 28, M.woodDark), tx, 0.035, tz));
  scene.add(put(cyl(0.16, 0.28, 0.66, 20, M.woodMid), tx, 0.4, tz));
  scene.add(put(cyl(1.3, 1.3, 0.1, 48, M.woodLight), tx, 0.73, tz));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.014, 8, 48), std("#f7e2bb", { roughness: 0.5 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(tx, 0.785, tz);
  scene.add(ring);

  // laptop
  const laptop = new THREE.Group();
  laptop.position.set(tx - 0.25, 0.782, tz + 0.08);
  laptop.rotation.y = 0.32;
  laptop.add(put(rbox(0.58, 0.03, 0.38, 0.015, M.slate), 0, 0.015, 0));
  const lid = new THREE.Group();
  lid.position.set(0, 0.02, -0.18);
  lid.rotation.x = -0.28;
  lid.add(put(rbox(0.58, 0.36, 0.025, 0.012, M.dark), 0, 0.17, 0));
  const lapScreenTex = TX.canvasTexture(320, 200, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#0ea5e9");
    grad.addColorStop(1, "#6366f1");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.75)";
    g.fillRect(26, 34, 150, 16);
    g.fillRect(26, 62, 96, 10);
    g.fillStyle = "rgba(255,255,255,.22)";
    g.fillRect(26, 96, 120, 70);
    g.fillRect(162, 96, 132, 34);
    g.fillRect(162, 140, 132, 26);
  });
  const lapScreen = plane(0.52, 0.3, new THREE.MeshBasicMaterial({ map: lapScreenTex, toneMapped: false }));
  lapScreen.position.set(0, 0.185, 0.014);
  lid.add(lapScreen);
  laptop.add(lid);
  scene.add(laptop);

  // papeles
  scene.add(put(box(0.42, 0.014, 0.3, M.white), tx + 0.38, 0.79, tz + 0.22, 0, -0.25, 0, true, true));
  scene.add(put(box(0.38, 0.012, 0.27, M.cream), tx + 0.46, 0.802, tz + 0.26, 0, 0.12, 0, true, true));

  // tablet
  const tablet = new THREE.Group();
  tablet.position.set(tx + 0.58, 0.79, tz - 0.18);
  tablet.rotation.y = 0.5;
  tablet.add(put(box(0.2, 0.016, 0.28, M.dark), 0, 0, 0));
  const tabScreenTex = TX.canvasTexture(128, 180, (g, w, h) => {
    g.fillStyle = "#0b1426";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#38bdf8";
    g.fillRect(12, 16, 72, 10);
    g.fillStyle = "rgba(255,255,255,.25)";
    for (let i = 0; i < 5; i++) g.fillRect(12, 42 + i * 24, 104 - (i % 2) * 30, 8);
  });
  const tabScreen = plane(0.175, 0.25, new THREE.MeshBasicMaterial({ map: tabScreenTex, toneMapped: false }));
  tabScreen.rotation.x = -Math.PI / 2;
  tabScreen.position.set(0, 0.009, 0);
  tablet.add(tabScreen);
  scene.add(tablet);

  // taza
  const mugX = tx - 0.56;
  const mugZ = tz + 0.3;
  scene.add(put(cyl(0.075, 0.065, 0.14, 16, M.white), mugX, 0.852, mugZ));
  scene.add(put(cyl(0.06, 0.06, 0.015, 16, std("#4a2c1a", { roughness: 0.4 })), mugX, 0.862, mugZ, 0, 0, 0, false, false));
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12, Math.PI), M.white);
  mugHandle.position.set(mugX + 0.085, 0.852, mugZ);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.castShadow = true;
  scene.add(mugHandle);

  // suculenta
  scene.add(put(cyl(0.075, 0.06, 0.11, 12, std("#f472b6", { roughness: 0.7 })), tx + 0.08, 0.837, tz + 0.42));
  const leafMat = LEAF_MATS[1];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(LEAF_GEO, i % 2 ? leafMat : LEAF_MATS[0]);
    leaf.scale.set(0.055, 0.026, 0.115);
    leaf.position.set(tx + 0.08 + Math.sin(a) * 0.055, 0.905, tz + 0.42 + Math.cos(a) * 0.055);
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = a;
    leaf.rotation.x = -0.55;
    leaf.castShadow = true;
    scene.add(leaf);
  }
}

function addLounge(scene) {
  // ---------- Sofá (frente al centro, mirando hacia la cámara) ----------
  const sofa = new THREE.Group();
  sofa.position.set(0.2, 0, 9.75);
  const fabric = std("#2b7a8c", { roughness: 0.9 });
  const fabricDark = std("#1f5b6b", { roughness: 0.9 });
  const cushion = std("#3a93a5", { roughness: 0.92 });
  for (const sx of [-1.25, 1.25]) {
    for (const sz of [-0.33, 0.33]) {
      sofa.add(put(cyl(0.04, 0.035, 0.14, 8, M.woodDark), sx, 0.07, sz));
    }
  }
  sofa.add(put(rbox(2.9, 0.25, 0.95, 0.08, fabricDark), 0, 0.265, 0));
  sofa.add(put(rbox(2.9, 0.64, 0.24, 0.09, fabric), 0, 0.73, -0.38));
  for (const x of [-0.94, 0, 0.94]) {
    sofa.add(put(rbox(0.88, 0.16, 0.78, 0.07, cushion), x, 0.47, 0.03));
    sofa.add(put(rbox(0.84, 0.4, 0.13, 0.06, cushion), x, 0.68, -0.22, -0.1, 0, 0));
  }
  sofa.add(put(rbox(0.27, 0.52, 0.98, 0.09, fabricDark), -1.43, 0.51, 0));
  sofa.add(put(rbox(0.27, 0.52, 0.98, 0.09, fabricDark), 1.43, 0.51, 0));
  sofa.add(put(rbox(0.38, 0.38, 0.14, 0.07, std("#ef836c", { roughness: 0.9 })), -0.88, 0.74, -0.06, -0.22, 0.3, 0.12));
  sofa.add(put(rbox(0.36, 0.36, 0.14, 0.07, std("#efb54a", { roughness: 0.9 })), 0.92, 0.74, -0.06, -0.22, -0.3, -0.1));
  scene.add(sofa);

  // ---------- Mesa de café ----------
  const ct = new THREE.Group();
  ct.position.set(0.2, 0, 8.35);
  ct.add(put(rbox(1.55, 0.07, 0.78, 0.06, M.woodLight), 0, 0.4, 0));
  ct.add(put(rbox(1.3, 0.04, 0.58, 0.03, M.woodMid), 0, 0.16, 0));
  for (const sx of [-0.64, 0.64]) for (const sz of [-0.27, 0.27]) ct.add(put(cyl(0.035, 0.03, 0.38, 8, M.woodDark), sx, 0.2, sz));
  ct.add(put(cyl(0.16, 0.11, 0.1, 18, std("#e2725b", { roughness: 0.5 })), -0.32, 0.485, 0.02));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ct.add(put(sph(0.045, std(i % 2 ? "#fbbf24" : "#fb923c", { roughness: 0.6 }), 8, 6), -0.32 + Math.cos(a) * 0.06, 0.55, 0.02 + Math.sin(a) * 0.06));
  }
  ct.add(put(cyl(0.06, 0.052, 0.11, 14, M.white), 0.22, 0.49, 0.1));
  ct.add(put(cyl(0.06, 0.052, 0.11, 14, std("#bfdbfe", { roughness: 0.4 })), 0.42, 0.49, -0.14));
  const mag = put(box(0.4, 0.014, 0.28, M.white), 0.02, 0.445, 0.18, 0, -0.3, 0, true, true);
  mag.material = std("#f8fafc", { roughness: 0.6 });
  ct.add(mag);
  ct.add(put(box(0.3, 0.012, 0.2, std("#fda4af", { roughness: 0.6 })), 0.04, 0.455, 0.17, 0, -0.15, 0, false, true));
  scene.add(ct);

  // ---------- Foosball ----------
  const fb = new THREE.Group();
  fb.position.set(4.9, 0, 9.5);
  fb.add(put(rbox(1.62, 0.3, 0.92, 0.05, M.wood), 0, 0.8, 0));
  const field = plane(1.46, 0.78, std("#1c7a4c", { roughness: 0.8 }));
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, 0.955, 0);
  field.receiveShadow = true;
  fb.add(field);
  const lineMat = std("#e2f7ea", { roughness: 0.8 });
  fb.add(put(box(0.03, 0.008, 0.74, lineMat), 0, 0.96, 0, 0, 0, 0, false, false));
  const circle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 24), lineMat);
  circle.rotation.x = Math.PI / 2;
  circle.position.set(0, 0.962, 0);
  fb.add(circle);
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.34, 0.34]) fb.add(put(rbox(0.1, 0.68, 0.1, 0.02, M.woodDark), sx, 0.34, sz));
  fb.add(put(box(0.05, 0.2, 0.34, M.dark), -0.78, 0.98, 0, 0, 0, 0, false, false));
  fb.add(put(box(0.05, 0.2, 0.34, M.dark), 0.78, 0.98, 0, 0, 0, 0, false, false));
  const rods = [];
  const rodDefs = [
    { x: -0.58, color: "#38bdf8", players: [-0.22, 0, 0.22] },
    { x: -0.38, color: "#38bdf8", players: [-0.11, 0.11] },
    { x: -0.14, color: "#38bdf8", players: [-0.24, -0.08, 0.08, 0.24] },
    { x: 0.14, color: "#fb7185", players: [-0.24, -0.08, 0.08, 0.24] },
    { x: 0.38, color: "#fb7185", players: [-0.11, 0.11] },
    { x: 0.58, color: "#fb7185", players: [-0.22, 0, 0.22] },
  ];
  const rodMat = std("#cbd5e1", { metalness: 0.8, roughness: 0.3 });
  rodDefs.forEach((def, index) => {
    const rod = new THREE.Group();
    rod.position.set(def.x, 1.02, 0);
    const bar = cyl(0.016, 0.016, 1.2, 8, rodMat);
    bar.rotation.x = Math.PI / 2;
    bar.castShadow = true;
    rod.add(bar);
    def.players.forEach((pz) => {
      const player = put(rbox(0.055, 0.17, 0.04, 0.015, std(def.color, { roughness: 0.5 })), 0, -0.06, pz);
      rod.add(player);
    });
    const handle = cyl(0.038, 0.032, 0.12, 10, index % 2 === 0 ? M.dark : std("#b91c1c", { roughness: 0.5 }));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, 0.64);
    handle.castShadow = true;
    rod.add(handle);
    fb.add(rod);
    rods.push({ group: rod, baseZ: 0, phase: index * 1.1, dir: index % 2 === 0 ? 1 : -1 });
  });
  scene.add(fb);

  // ---------- Pufs / bean bags ----------
  const beanMatA = std("#e2725b", { roughness: 0.92 });
  const beanMatB = std("#eab24a", { roughness: 0.92 });
  const beanPositions = [
    [-5.7, 8.95, 0.4, beanMatA],
    [-4.55, 9.5, -0.25, beanMatB],
  ];
  beanPositions.forEach(([x, z, ry, mat]) => {
    const bag = sph(0.44, mat, 14, 10);
    bag.scale.set(1, 0.72, 1);
    bag.position.set(x, 0.29, z);
    bag.rotation.y = ry;
    bag.castShadow = true;
    bag.receiveShadow = true;
    scene.add(bag);
  });

  // ---------- Lámpara de pie ----------
  const lamp = new THREE.Group();
  lamp.position.set(2.65, 0, 10.3);
  lamp.add(put(cyl(0.2, 0.23, 0.045, 20, M.dark), 0, 0.022, 0));
  lamp.add(put(cyl(0.024, 0.024, 1.82, 10, M.brass), 0, 0.93, 0));
  const shadeMat = std("#f6d9ad", { roughness: 0.85, emissive: "#ffb86b", emissiveIntensity: 0.45 });
  lamp.add(put(cyl(0.23, 0.35, 0.38, 22, shadeMat, true), 0, 1.98, 0));
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#fff1cf", toneMapped: false });
  lamp.add(put(sph(0.09, bulbMat, 12, 8), 0, 1.88, 0, 0, 0, 0, false, false));
  const lampLight = new THREE.PointLight("#ffcf9e", 16, 7.5, 2);
  lampLight.position.set(0, 1.78, 0.05);
  lamp.add(lampLight);
  scene.add(lamp);

  return { rods, lampLight };
}

function addArcade(scene) {
  const arcade = new THREE.Group();
  arcade.position.set(13.35, 0, -8.4);
  arcade.rotation.y = -1.15;
  const bodyMat = std("#1c2a52", { roughness: 0.55 });
  arcade.add(put(rbox(1.02, 1.85, 0.74, 0.07, bodyMat), 0, 0.955, 0));
  arcade.add(put(box(0.86, 0.07, 0.66, M.dark), 0, 0.04, 0));
  arcade.add(put(box(0.86, 0.68, 0.04, M.dark), 0, 1.3, 0.36, 0, 0, 0, false, true));
  const screen = plane(0.72, 0.54, new THREE.MeshBasicMaterial({ map: TX.makeArcadeScreenTexture(), toneMapped: false }));
  screen.position.set(0, 1.3, 0.386);
  arcade.add(screen);
  const marquee = plane(0.86, 0.22, new THREE.MeshBasicMaterial({ map: TX.makeArcadeMarqueeTexture(), toneMapped: false }));
  marquee.position.set(0, 1.74, 0.375);
  arcade.add(marquee);
  const deck = rbox(0.9, 0.1, 0.36, 0.03, M.dark);
  deck.position.set(0, 0.94, 0.46);
  deck.rotation.x = 0.2;
  deck.castShadow = true;
  arcade.add(deck);
  arcade.add(put(cyl(0.016, 0.016, 0.16, 8, M.metal), -0.22, 1.05, 0.5, 0.12, 0, 0));
  arcade.add(put(sph(0.055, std("#ef4444", { roughness: 0.45 }), 12, 8), -0.22, 1.14, 0.51));
  const btnColors = ["#fbbf24", "#22d3ee", "#e879f9"];
  btnColors.forEach((c, i) => {
    arcade.add(
      put(cyl(0.04, 0.04, 0.035, 12, std(c, { roughness: 0.45, emissive: c, emissiveIntensity: 0.25 })), 0.06 + i * 0.13, 1.0, 0.49, 0.2, 0, 0),
    );
  });
  const stripeColors = ["#22d3ee", "#a78bfa", "#fb7185"];
  stripeColors.forEach((c, i) => {
    for (const side of [-1, 1]) {
      const stripe = box(0.016, 1.1, 0.5, std(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.5 }));
      stripe.position.set(side * 0.515, 1.1 - i * 0.02, 0);
      stripe.position.z = -0.18 + i * 0.18;
      stripe.scale.z = 0.08;
      arcade.add(stripe);
    }
  });
  const screenLight = new THREE.PointLight("#7c3aed", 4.5, 3.4, 2);
  screenLight.position.set(0, 1.3, 0.72);
  arcade.add(screenLight);
  scene.add(arcade);
}

function addDust(scene) {
  const count = 170;
  const positions = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 29;
    const y = 0.4 + Math.random() * 4.4;
    const z = (Math.random() - 0.5) * 21;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    seeds.push({ x, y, z, speed: 0.2 + Math.random() * 0.5, phase: Math.random() * Math.PI * 2 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: "#ffe6bd",
    size: 0.06,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, geo, seeds };
}

/* ---------- Silla de conferencia ---------- */
function createConferenceChair() {
  const g = new THREE.Group();
  const base = cyl(0.3, 0.33, 0.045, 16, M.metal);
  base.position.y = 0.025;
  g.add(base);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(0.3, 0.03, 0.055, M.metal);
    leg.position.set(Math.cos(a) * 0.17, 0.035, Math.sin(a) * 0.17);
    leg.rotation.y = -a;
    g.add(leg);
  }
  const post = cyl(0.04, 0.05, 0.38, 10, M.metal);
  post.position.y = 0.21;
  g.add(post);
  const seat = rbox(0.58, 0.1, 0.56, 0.06, M.chairFabric);
  seat.position.set(0, 0.5, 0.02);
  g.add(seat);
  const back = rbox(0.56, 0.6, 0.11, 0.06, M.chairFabricDark);
  back.position.set(0, 0.92, -0.27);
  back.rotation.x = -0.09;
  g.add(back);
  const spine = box(0.09, 0.42, 0.05, M.metal);
  spine.position.set(0, 0.66, -0.31);
  g.add(spine);
  // apoyabrazos
  for (const side of [-1, 1]) {
    const arm = box(0.06, 0.05, 0.42, M.dark);
    arm.position.set(side * 0.34, 0.68, -0.08);
    g.add(arm);
    const support = box(0.045, 0.2, 0.05, M.metal);
    support.position.set(side * 0.34, 0.58, -0.16);
    g.add(support);
  }
  g.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

/* ---------- Sala de conferencias ---------- */
function addConferenceRoom(scene, glassMat, addPane, addPost, addRail, glassH) {
  const conf = CONFERENCE;

  // Alfombra
  const rug = plane(8.6, 3.7, std("#ffffff", { map: TX.makeConferenceRugTexture(), roughness: 0.94 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.018, -7.85);
  rug.receiveShadow = true;
  scene.add(rug);

  // Paredes de vidrio: frente con hueco de puerta + laterales
  addPane(conf.x0, conf.z1, -conf.doorHalf, conf.z1);
  addPane(conf.doorHalf, conf.z1, conf.x1, conf.z1);
  addRail(conf.x0, conf.z1, conf.x1, conf.z1, glassH);
  addRail(conf.x0, conf.z1, -conf.doorHalf, conf.z1, 0.045, 0.05);
  addRail(conf.doorHalf, conf.z1, conf.x1, conf.z1, 0.045, 0.05);
  addPost(conf.x0, conf.z1);
  addPost(-conf.doorHalf, conf.z1);
  addPost(conf.doorHalf, conf.z1);
  addPost(conf.x1, conf.z1);

  addPane(conf.x0, conf.z1, conf.x0, conf.z0);
  addPane(conf.x1, conf.z1, conf.x1, conf.z0);
  addRail(conf.x0, conf.z1, conf.x0, conf.z0, glassH);
  addRail(conf.x1, conf.z1, conf.x1, conf.z0, glassH);
  addRail(conf.x0, conf.z1, conf.x0, conf.z0, 0.045, 0.05);
  addRail(conf.x1, conf.z1, conf.x1, conf.z0, 0.045, 0.05);
  addPost(conf.x0, conf.z0 + 0.1);
  addPost(conf.x1, conf.z0 + 0.1);

  // Mesa larga
  const t = conf.table;
  scene.add(put(rbox(t.w, 0.1, t.d, 0.25, M.tableTop), t.x, t.h, t.z));
  scene.add(put(rbox(t.w - 1.2, 0.16, t.d - 0.5, 0.08, M.tableFrame), t.x, t.h - 0.13, t.z, 0, 0, 0, true, true));
  for (const side of [-1, 1]) {
    scene.add(put(rbox(0.62, 0.62, t.d - 0.6, 0.06, M.wood), t.x + side * 2.2, 0.36, t.z));
    scene.add(put(rbox(0.9, 0.09, t.d - 0.35, 0.04, M.woodDark), t.x + side * 2.2, 0.045, t.z));
  }
  // centros de mesa: tablet, botella, tazas y plantitas
  scene.add(put(box(0.420, 0.016, 0.28, M.dark), t.x - 1.1, t.h + 0.06, t.z + 0.1, 0, 0.25, 0, false, false));
  scene.add(put(cyl(0.05, 0.05, 0.26, 12, std("#bfe6ff", { roughness: 0.2, transparent: true, opacity: 0.85 })), t.x + 1.4, t.h + 0.18, t.z - 0.25, 0, 0, 0, false, false));
  scene.add(put(cyl(0.045, 0.045, 0.05, 12, std("#38bdf8", { roughness: 0.3 })), t.x + 1.4, t.h + 0.33, t.z - 0.25, 0, 0, 0, false, false));
  for (const [dx, dz, color] of [
    [-2.25, -0.22, "#ffffff"],
    [0.25, 0.22, "#fde68a"],
    [2.3, 0.16, "#fecdd3"],
  ]) {
    scene.add(put(cyl(0.06, 0.052, 0.11, 14, std(color, { roughness: 0.45 })), t.x + dx, t.h + 0.105, t.z + dz));
  }
  const miniPlantA = createPlant(0.3);
  miniPlantA.position.set(t.x - 0.4, t.h + 0.05, t.z - 0.25);
  scene.add(miniPlantA);
  const miniPlantB = createPlant(0.28);
  miniPlantB.position.set(t.x + 0.8, t.h + 0.05, t.z + 0.22);
  scene.add(miniPlantB);

  // Sillas (10)
  for (const seat of conf.seats) {
    const chair = createConferenceChair();
    chair.position.set(seat.x, 0, seat.z);
    chair.rotation.y = seat.yaw;
    scene.add(chair);
  }

  // Lámparas colgantes sobre la mesa
  const shadeMat = std("#f3ddb8", { roughness: 0.6, emissive: "#ffbe7a", emissiveIntensity: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#fff2d0", toneMapped: false });
  for (const dx of [-2.2, 0, 2.2]) {
    const g = new THREE.Group();
    g.position.set(t.x + dx, 0, t.z);
    const wire = cyl(0.012, 0.012, 2.15, 6, M.dark);
    wire.position.y = 3.85;
    g.add(wire);
    const shade = cyl(0.1, 0.36, 0.3, 22, shadeMat, true);
    shade.position.y = 2.78;
    shade.castShadow = false;
    g.add(shade);
    const bulb = sph(0.08, bulbMat, 12, 8);
    bulb.position.y = 2.68;
    bulb.castShadow = false;
    g.add(bulb);
    scene.add(g);
  }
  const confLight = new THREE.PointLight("#ffd9a8", 13, 10, 2);
  confLight.position.set(0, 2.55, -7.8);
  scene.add(confLight);

  // Pantalla grande en la pared del fondo
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 1024;
  screenCanvas.height = 576;
  const screenCtx = screenCanvas.getContext("2d");
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 4;
  TX.drawConferenceScreen(screenCtx, 1024, 576, {});
  scene.add(put(box(4.42, 2.52, 0.09, M.dark), 0, 2.85, -10.84, 0, 0, 0, false, true));
  const screenMesh = plane(4.2, 2.36, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screenMesh.position.set(0, 2.85, -10.79);
  scene.add(screenMesh);

  // Plantas decorativas dentro de la sala
  const plantL = createPlant(0.55);
  plantL.position.set(-5.05, 0, -10.05);
  scene.add(plantL);
  const plantR = createPlant(0.55);
  plantR.position.set(5.05, 0, -10.05);
  scene.add(plantR);

  return { canvas: screenCanvas, ctx: screenCtx, texture: screenTex, material: screenMesh.material, plane: screenMesh };
}

/* ---------- Oficinas privadas de vidrio (con refs para personalizar) ---------- */
function addOffices(scene, glassMat, addPane, addPost, addRail, glassH) {
  const officeRefs = {};
  // Particiones transversales entre oficinas (por lado)
  const rowBounds = [-4.7, -0.9, 2.9, 6.7, 10.5];
  for (const side of [-1, 1]) {
    const xOuter = side < 0 ? -15.0 : 15.0;
    const xGlass = side < 0 ? -10.4 : 10.4;
    for (const z of rowBounds) {
      addPane(xOuter, z, xGlass, z);
      addRail(xOuter, z, xGlass, z, glassH);
      addRail(xOuter, z, xGlass, z, 0.045, 0.05);
      addPost(xOuter + (side < 0 ? 0.06 : -0.06), z);
    }
  }

  for (const office of OFFICES) {
    const cfg = AGENTS[office.agent];
    const xGlass = office.side === "left" ? office.x1 : office.x0;
    const { z0: zA, z1: zB, doorZ } = office;
    const doorA = doorZ - OFFICE_DOOR_HALF;
    const doorB = doorZ + OFFICE_DOOR_HALF;

    // Pared de vidrio al pasillo: tramo fijo + puerta + tramo corto
    addPane(xGlass, zA, xGlass, doorA);
    addPane(xGlass, doorB, xGlass, zB);
    addRail(xGlass, zA, xGlass, zB, glassH);
    addRail(xGlass, zA, xGlass, doorA, 0.045, 0.05);
    addRail(xGlass, doorB, xGlass, zB, 0.045, 0.05);
    addPost(xGlass, zA);
    addPost(xGlass, doorA);
    addPost(xGlass, doorB);
    addPost(xGlass, zB);

    // Alfombra (canvas redibujable al cambiar el tema)
    const zc = (zA + zB) / 2;
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 512;
    floorCanvas.height = 352;
    const floorCtx = floorCanvas.getContext("2d");
    TX.drawOfficeFloorCanvas(floorCtx, 512, 352, cfg.color);
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.colorSpace = THREE.SRGBColorSpace;
    floorTex.anisotropy = 4;
    const floorMat = std("#ffffff", { map: floorTex, roughness: 0.96, transparent: true });
    const officeFloor = plane(3.9, 2.75, floorMat);
    officeFloor.rotation.x = -Math.PI / 2;
    officeFloor.position.set((office.x0 + office.x1) / 2, 0.016, zc + 0.12);
    officeFloor.receiveShadow = true;
    scene.add(officeFloor);

    // Plantas: todas las variantes listas y se muestra la elegida
    const plantPivot = new THREE.Group();
    plantPivot.position.set(office.side === "left" ? -14.45 : 14.45, 0, zA + 0.6);
    scene.add(plantPivot);
    const plants = {};
    for (const type of Object.keys(OFFICE_PLANTS)) {
      const plant = createPlantVariant(type, 0.52);
      plant.visible = type === "monstera";
      plantPivot.add(plant);
      plants[type] = plant;
    }

    // Cuadro en la pared exterior (canvas redibujable al cambiar tema/variante)
    const artCanvas = document.createElement("canvas");
    artCanvas.width = 256;
    artCanvas.height = 336;
    const artCtx = artCanvas.getContext("2d");
    TX.drawOfficeArtCanvas(artCtx, 256, 336, cfg.label, cfg.role, cfg.color, "rol");
    const artTex = new THREE.CanvasTexture(artCanvas);
    artTex.colorSpace = THREE.SRGBColorSpace;
    artTex.anisotropy = 4;
    const frame = box(0.06, 0.72, 0.56, M.woodDark);
    const art = plane(0.44, 0.58, new THREE.MeshBasicMaterial({ map: artTex, toneMapped: false }));
    const artX = office.side === "left" ? -14.94 : 14.94;
    const dir = office.side === "left" ? 1 : -1;
    scene.add(put(frame, artX, 2.35, zc + 0.55, 0, 0, 0, false, true));
    art.position.set(artX + dir * 0.035, 2.35, zc + 0.55);
    art.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(art);

    // Placa con nombre y rol sobre el vidrio del pasillo (redibujable)
    const plaqueCanvas = document.createElement("canvas");
    plaqueCanvas.width = 512;
    plaqueCanvas.height = 128;
    const plaqueCtx = plaqueCanvas.getContext("2d");
    TX.drawOfficePlaqueCanvas(plaqueCtx, 512, 128, cfg.label, cfg.role, cfg.color);
    const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    plaqueTex.anisotropy = 4;
    const plaque = plane(1.62, 0.405, new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true, toneMapped: false, depthWrite: false }));
    const plaqueZ = (zA + doorA) / 2;
    if (office.side === "left") {
      plaque.position.set(xGlass + 0.03, 2.3, plaqueZ);
      plaque.rotation.y = Math.PI / 2;
    } else {
      plaque.position.set(xGlass - 0.03, 2.3, plaqueZ);
      plaque.rotation.y = -Math.PI / 2;
    }
    plaque.renderOrder = 2;
    scene.add(plaque);

    officeRefs[office.agent] = {
      floor: { ctx: floorCtx, tex: floorTex },
      art: { ctx: artCtx, tex: artTex },
      plaque: { ctx: plaqueCtx, tex: plaqueTex },
      plants,
    };
  }
  return officeRefs;
}

export function buildWorld(scene) {
  const refs = { clock: null, rackLeds: [], steam: [], rods: [], dust: null, conferenceScreen: null };

  // ---------- Luces ----------
  scene.add(new THREE.HemisphereLight("#dbeafe", "#8a6a46", 0.64));
  const sun = new THREE.DirectionalLight("#fff0d4", 2.75);
  sun.position.set(-10.5, 21.0, 14.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -19;
  sun.shadow.camera.right = 19;
  sun.shadow.camera.top = 19;
  sun.shadow.camera.bottom = -19;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  scene.add(sun);
  const fill = new THREE.DirectionalLight("#bfdbfe", 0.4);
  fill.position.set(12, 9, 12);
  scene.add(fill);
  const warm = new THREE.PointLight("#ffd7a3", 11, 22, 2);
  warm.position.set(0, 4.9, 2.0);
  scene.add(warm);

  // ---------- Piso ----------
  const floorTex = TX.makeWoodFloorTexture();
  const floor = plane(ROOM.width, ROOM.depth, std("#ecd8ba", { map: floorTex, roughness: 0.74 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.012;
  floor.receiveShadow = true;
  scene.add(floor);
  const slab = rbox(ROOM.width + 0.5, 0.52, ROOM.depth + 0.5, 0.16, std("#0a1222", { roughness: 0.8 }));
  slab.position.y = -0.272;
  slab.receiveShadow = true;
  scene.add(slab);
  // zócalo perimetral
  const edgeMat = std("#16233f", { roughness: 0.75 });
  scene.add(put(box(ROOM.width + 0.5, 0.05, 0.1, edgeMat), 0, 0.02, ROOM.depth / 2 + 0.22, 0, 0, 0, false, true));
  scene.add(put(box(0.1, 0.05, ROOM.depth + 0.5, edgeMat), -ROOM.width / 2 - 0.22, 0.02, 0, 0, 0, 0, false, true));
  scene.add(put(box(0.1, 0.05, ROOM.depth + 0.5, edgeMat), ROOM.width / 2 + 0.22, 0.02, 0, 0, 0, 0, false, true));

  // ---------- Alfombras ----------
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.8, 64), std("#ffffff", { map: TX.makeRugTexture(), roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.02, 0.5);
  rug.receiveShadow = true;
  scene.add(rug);

  const loungeRug = plane(12.6, 4.1, std("#ffffff", { map: TX.makeLoungeRugTexture(), roughness: 0.96 }));
  loungeRug.rotation.x = -Math.PI / 2;
  loungeRug.position.set(0.3, 0.021, 8.9);
  loungeRug.receiveShadow = true;
  scene.add(loungeRug);

  // ---------- Paredes ----------
  const { wallHeight: WH, wallZ: WZ, width: RW, depth: RD } = ROOM;
  // Pared del fondo
  scene.add(put(box(RW + 0.5, WH, 0.32, M.navy), 0, WH / 2, WZ, 0, 0, 0, false, true));
  scene.add(put(box(RW + 0.5, 0.24, 0.1, M.navyDeep), 0, 0.12, WZ + 0.19, 0, 0, 0, false, true));
  scene.add(put(box(RW + 0.5, 0.14, 0.46, M.navyDeep), 0, WH + 0.07, WZ, 0, 0, 0, true, false));
  scene.add(put(box(RW + 0.2, 0.06, 0.05, std("#2d4368", { roughness: 0.85 })), 0, 1.25, WZ + 0.18, 0, 0, 0, false, true));
  for (const x of [-14.55, -5.72, 5.72, 14.55]) {
    scene.add(put(box(0.16, WH - 0.3, 0.1, std("#2c4269", { roughness: 0.85 })), x, WH / 2, WZ + 0.18, 0, 0, 0, false, true));
  }
  // Paredes laterales (cierran las oficinas)
  for (const side of [-1, 1]) {
    scene.add(put(box(0.32, WH, RD + 0.4, M.navy), side * (RW / 2 + 0.16), WH / 2, 0.02, 0, 0, 0, false, true));
    scene.add(put(box(0.1, 0.24, RD + 0.4, M.navyDeep), side * (RW / 2 - 0.05), 0.12, 0.02, 0, 0, 0, false, true));
    scene.add(put(box(0.46, 0.14, RD + 0.4, M.navyDeep), side * (RW / 2 + 0.16), WH + 0.07, 0.02, 0, 0, 0, false, true));
    scene.add(put(box(0.05, 0.06, RD + 0.4, std("#2d4368", { roughness: 0.85 })), side * (RW / 2 - 0.03), 1.25, 0.02, 0, 0, 0, false, true));
  }

  // Ventanas y decoración de la pared del fondo
  const skyTex = TX.makeSkylineTexture();
  addWindow(scene, skyTex, -10.4, 3.45, -10.9);
  addWindow(scene, skyTex, 10.4, 3.45, -10.9);
  addPoster(scene, TX.makePosterTexture());
  refs.clock = addWallClock(scene);

  // Cartel de la empresa (sobre la sala de conferencias)
  const signMaterial = new THREE.MeshBasicMaterial({ map: TX.makeSignTexture(""), transparent: true, toneMapped: false, depthWrite: false });
  const sign = plane(5.2, 1.06, signMaterial);
  sign.position.set(0, 4.7, -10.84);
  sign.renderOrder = 2;
  scene.add(sign);
  refs.sign = sign;

  // ---------- Vidrio ----------
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#d9efff",
    map: TX.makeGlassTexture(),
    transparent: true,
    opacity: 1.0,
    roughness: 0.06,
    metalness: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  const glassH = GLASS_HEIGHT;

  const addPane = (x1, z1, x2, z2, y0 = 0, y1 = glassH) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) return;
    const h = y1 - y0;
    const pane = plane(len, h, glassMat);
    pane.position.set((x1 + x2) / 2, y0 + h / 2, (z1 + z2) / 2);
    pane.rotation.y = Math.atan2(-dz, dx);
    pane.renderOrder = 1;
    pane.castShadow = false;
    pane.receiveShadow = false;
    scene.add(pane);
  };
  const addPost = (x, z, height = glassH) => {
    scene.add(put(box(0.075, height, 0.075, M.glassFrame), x, height / 2, z, 0, 0, 0, false, false));
  };
  const addRail = (x1, z1, x2, z2, y, thickness = 0.07) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) return;
    const rail = box(len, thickness, 0.08, M.glassFrame);
    rail.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    rail.rotation.y = Math.atan2(-dz, dx);
    rail.castShadow = false;
    rail.receiveShadow = false;
    scene.add(rail);
  };

  // Sala de conferencias, oficinas privadas y sus placas
  refs.conferenceScreen = addConferenceRoom(scene, glassMat, addPane, addPost, addRail, glassH);
  const officeRefs = addOffices(scene, glassMat, addPane, addPost, addRail, glassH);

  // ---------- Rincón del café ----------
  addCredenza(scene, refs.steam);
  addWaterCooler(scene, -7.15, -10.5);

  // ---------- Rincón técnico ----------
  refs.rackLeds = addServerRack(scene);
  addArcade(scene);

  // ---------- Hub central y lounge ----------
  addCenterTable(scene);
  const lounge = addLounge(scene);
  refs.rods = lounge.rods;
  refs.lampLight = lounge.lampLight;

  // ---------- Plantas ----------
  const plants = [
    [-9.65, 10.25, 0.95],
    [9.65, 10.25, 0.95],
    [-6.45, -3.35, 0.78],
    [6.45, -3.35, 0.78],
    [-13.95, -8.7, 0.85],
    [8.35, -9.9, 0.7],
  ];
  plants.forEach(([x, z, s]) => {
    const plant = createPlant(s);
    plant.position.set(x, 0, z);
    scene.add(plant);
  });

  refs.dust = addDust(scene);

  // ---------- Actualización de ambiente ----------
  const tmpColor = new THREE.Color();
  function update(t, dt, activeWorking = 0, foosballPlaying = false) {
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hour = (now.getHours() % 12) + min / 60;
    refs.clock.hour.rotation.z = -(hour / 12) * Math.PI * 2;
    refs.clock.minute.rotation.z = -(min / 60) * Math.PI * 2;
    refs.clock.second.rotation.z = -(sec / 60) * Math.PI * 2;

    const speed = activeWorking > 0 ? 4.2 + activeWorking * 0.7 : 1.6;
    for (const led of refs.rackLeds) {
      const on = Math.sin(t * speed + led.seed * 1.9) > (activeWorking > 0 ? -0.15 : 0.45);
      led.material.emissiveIntensity = on ? 2.2 : 0.05;
      if (on) led.material.color.set(led.color);
      else led.material.color.set("#1e293b");
    }

    for (const puff of refs.steam) {
      const p = (t * 0.24 + puff.offset) % 1;
      puff.mesh.position.set(puff.base.x + Math.sin(p * 5 + puff.index) * 0.05, puff.base.y + p * 0.5, puff.base.z + Math.cos(p * 4 + puff.index) * 0.03);
      const s = 0.55 + p * 1.25;
      puff.mesh.scale.setScalar(s);
      puff.material.opacity = 0.34 * (1 - p);
    }

    for (const rod of refs.rods) {
      const amp = foosballPlaying ? 0.085 : 0.0;
      rod.group.position.z = Math.sin(t * 6.5 + rod.phase) * amp * rod.dir;
    }

    const pos = refs.dust.geo.attributes.position;
    for (let i = 0; i < refs.dust.seeds.length; i++) {
      const s = refs.dust.seeds[i];
      pos.array[i * 3] = s.x + Math.sin(t * 0.16 * s.speed + s.phase) * 0.5;
      pos.array[i * 3 + 1] = s.y + Math.sin(t * 0.35 * s.speed + s.phase * 1.7) * 0.22;
      pos.array[i * 3 + 2] = s.z + Math.cos(t * 0.13 * s.speed + s.phase) * 0.45;
    }
    pos.needsUpdate = true;

    refs.lampLight.intensity = 15 + Math.sin(t * 1.3) * 0.8;
    tmpColor.set("#ffcf9e");
  }

  let signName = "";
  function drawSign(name) {
    const old = refs.sign.material.map;
    refs.sign.material.map = TX.makeSignTexture(name);
    refs.sign.material.needsUpdate = true;
    if (old) old.dispose();
  }
  // cuando termina de cargar el emblema se redibuja el cartel con el logo
  TX.onSignLogoReady(() => drawSign(signName));

  function setProjectName(name) {
    const clean = (name || "").trim();
    if (signName === clean) return;
    signName = clean;
    drawSign(clean);
  }

  function drawConferenceScreen(data) {
    const screen = refs.conferenceScreen;
    if (!screen) return;
    TX.drawConferenceScreen(screen.ctx, screen.canvas.width, screen.canvas.height, data || {});
    screen.texture.needsUpdate = true;
  }

  /** Aplica la personalización de cada oficina (tema, planta, cuadro y placa). */
  function applyOfficeStyles(styles = {}) {
    for (const [agentId, office] of Object.entries(officeRefs)) {
      const cfg = AGENTS[agentId];
      if (!cfg || !office) continue;
      const style = resolveOfficeStyle(styles ? styles[agentId] : null);
      const color = officeStyleColor(style, cfg.color);
      TX.drawOfficeFloorCanvas(office.floor.ctx, 512, 352, color);
      office.floor.tex.needsUpdate = true;
      TX.drawOfficeArtCanvas(office.art.ctx, 256, 336, cfg.label, cfg.role, color, style.art);
      office.art.tex.needsUpdate = true;
      TX.drawOfficePlaqueCanvas(office.plaque.ctx, 512, 128, cfg.label, cfg.role, color);
      office.plaque.tex.needsUpdate = true;
      for (const [type, plant] of Object.entries(office.plants)) {
        plant.visible = type === style.plant;
      }
    }
  }
  applyOfficeStyles({});

  return { ...refs, sun, update, setProjectName, drawConferenceScreen, applyOfficeStyles };
}
