/* Escritorios, avatares y etiquetas CSS2D */
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { std, rbox, box, cyl, sph, put, createPlant } from "./world.js";
import { drawMonitorScreen } from "./textures.js";

const deskMats = {
  top: std("#fbf8f2", { roughness: 0.5 }),
  trim: std("#d2a163", { roughness: 0.62 }),
  wood: std("#a9743f", { roughness: 0.68 }),
  woodLight: std("#c7955c", { roughness: 0.66 }),
  woodDark: std("#6b4526", { roughness: 0.78 }),
  dark: std("#0f172a", { roughness: 0.5 }),
  bezel: std("#1e293b", { roughness: 0.45, metalness: 0.25 }),
  metal: std("#64748b", { metalness: 0.75, roughness: 0.35 }),
  white: std("#f8fafc", { roughness: 0.4 }),
  keys: std("#f1f5f9", { roughness: 0.6 }),
  pants: std("#2f3d57", { roughness: 0.82 }),
  darkFace: std("#1f2937", { roughness: 0.35 }),
  shoe: std("#111827", { roughness: 0.6 }),
};
let keysMaterialCache = null;

function makeKeysMaterial() {
  if (keysMaterialCache) return keysMaterialCache;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 168;
  const g = canvas.getContext("2d");
  g.fillStyle = "#e7ecf3";
  g.fillRect(0, 0, 512, 168);
  const rows = [14, 12, 11, 8];
  const keyW = 36;
  const gap = 6;
  rows.forEach((count, r) => {
    const y = 12 + r * 37;
    const total = count * keyW + (count - 1) * gap;
    let x = (512 - total) / 2;
    for (let i = 0; i < count; i++) {
      g.beginPath();
      g.roundRect(x, y, keyW, 30, 6);
      g.fillStyle = "#fbfcfe";
      g.fill();
      g.fillStyle = "rgba(148,163,184,.4)";
      g.fillRect(x + 5, y + 24, keyW - 10, 3);
      x += keyW + gap;
    }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  keysMaterialCache = std("#ffffff", { map: tex, roughness: 0.6 });
  return keysMaterialCache;
}

function capsuleBetween(a, b, radius, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.01, len - radius * 2), 5, 10), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  return mesh;
}

function buildDesk(id, cfg, desk) {
  // patas / cajonera
  const leftLeg = rbox(0.08, 0.72, 0.92, 0.025, deskMats.wood);
  desk.add(put(leftLeg, -1.1, 0.36, 0));
  const cabinet = rbox(0.62, 0.66, 0.92, 0.04, deskMats.wood);
  desk.add(put(cabinet, 0.74, 0.36, 0));
  for (let i = 0; i < 2; i++) {
    const y = 0.52 - i * 0.3;
    desk.add(put(rbox(0.52, 0.25, 0.03, 0.02, deskMats.woodLight), 0.74, y, 0.465, 0, 0, 0, false, true));
    desk.add(put(sph(0.032, std("#e8c07a", { metalness: 0.8, roughness: 0.3 }), 10, 8), 0.74, y, 0.5));
  }
  // tablero
  desk.add(put(rbox(2.5, 0.07, 1.08, 0.035, deskMats.top), 0, 0.785, 0));
  desk.add(put(rbox(2.42, 0.05, 1.0, 0.025, deskMats.trim), 0, 0.742, 0));
  // tira luminosa frontal
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 1.15, roughness: 0.4 });
  desk.add(put(box(2.3, 0.024, 0.022, accentMat), 0, 0.826, 0.534, 0, 0, 0, false, false));

  // teclado
  desk.add(put(rbox(0.76, 0.032, 0.25, 0.015, makeKeysMaterial()), -0.45, 0.84, 0.11));
  // mouse
  const mouse = sph(0.07, deskMats.white, 12, 8);
  mouse.scale.set(0.95, 0.5, 1.35);
  desk.add(put(mouse, 0.02, 0.855, 0.16));
  // taza
  desk.add(put(cyl(0.07, 0.06, 0.15, 14, deskMats.white), -1.0, 0.9, 0.12));
  desk.add(put(cyl(0.055, 0.055, 0.012, 14, std("#4a2c1a", { roughness: 0.4 })), -1.0, 0.972, 0.12, 0, 0, 0, false, false));
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.013, 6, 12, Math.PI), deskMats.white);
  mugHandle.position.set(-0.928, 0.9, 0.12);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.castShadow = true;
  desk.add(mugHandle);
  // plantita
  const miniPlant = createPlant(0.2);
  miniPlant.position.set(1.02, 0.82, 0.34);
  desk.add(miniPlant);

  // rincón para el objeto personalizado del escritorio
  const toyPivot = new THREE.Group();
  toyPivot.position.set(-0.7, 0.82, 0.3);
  desk.add(toyPivot);

  // monitor
  const monitor = new THREE.Group();
  monitor.position.set(0.62, 0.835, -0.16);
  monitor.rotation.y = -0.24;
  desk.add(monitor);
  monitor.add(put(rbox(0.46, 0.028, 0.26, 0.012, deskMats.bezel), 0, 0.014, 0.02));
  monitor.add(put(box(0.075, 0.3, 0.055, deskMats.bezel), 0, 0.16, -0.04));
  monitor.add(put(rbox(1.08, 0.65, 0.06, 0.035, deskMats.dark), 0, 0.48, 0));
  monitor.add(put(sph(0.013, deskMats.metal, 8, 6), 0, 0.79, 0.01, 0, 0, 0, false, false));

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  drawMonitorScreen(ctx, 320, 180, cfg, null, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.99, 0.557), material);
  screen.position.set(0, 0.48, 0.032);
  monitor.add(screen);

  // luz del monitor sobre el escritorio
  const light = new THREE.PointLight(cfg.color, 0, 3.4, 2);
  light.position.set(0.62, 1.3, 0.42);
  desk.add(light);

  // marco de selección
  const selection = new THREE.Group();
  selection.visible = false;
  const selMat = new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.9, toneMapped: false });
  selection.add(put(box(2.78, 0.035, 0.06, selMat), 0, 0.03, 0.68, 0, 0, 0, false, false));
  selection.add(put(box(2.78, 0.035, 0.06, selMat), 0, 0.03, -0.68, 0, 0, 0, false, false));
  selection.add(put(box(0.06, 0.035, 1.42, selMat), 1.36, 0.03, 0, 0, 0, 0, false, false));
  selection.add(put(box(0.06, 0.035, 1.42, selMat), -1.36, 0.03, 0, 0, 0, 0, false, false));
  desk.add(selection);

  // silla de oficina
  const chair = new THREE.Group();
  chair.position.set(-0.45, 0, -0.62);
  const chairMat = std("#3b4c68", { roughness: 0.86 });
  const chairBase = cyl(0.3, 0.33, 0.045, 18, deskMats.bezel);
  chairBase.position.y = 0.025;
  chair.add(chairBase);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(0.3, 0.03, 0.055, deskMats.bezel);
    leg.position.set(Math.cos(a) * 0.17, 0.035, Math.sin(a) * 0.17);
    leg.rotation.y = -a;
    chair.add(leg);
  }
  const chairPost = cyl(0.036, 0.05, 0.36, 10, deskMats.metal);
  chairPost.position.y = 0.21;
  chair.add(chairPost);
  const seat = rbox(0.62, 0.1, 0.58, 0.055, chairMat);
  seat.position.set(0, 0.5, 0.03);
  chair.add(seat);
  const backrest = rbox(0.6, 0.68, 0.12, 0.06, chairMat);
  backrest.position.set(0, 1.0, -0.3);
  backrest.rotation.x = -0.08;
  chair.add(backrest);
  const backSpine = box(0.1, 0.5, 0.05, deskMats.bezel);
  backSpine.position.set(0, 0.72, -0.33);
  chair.add(backSpine);
  chair.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  desk.add(chair);

  return { monitor: { canvas, ctx, texture, material }, light, selection, accentMat, toyPivot };
}

/* ---------- Objetos de escritorio personalizables ---------- */
export function buildDeskToy(type) {
  if (!type || type === "ninguno") return null;
  const g = new THREE.Group();
  const mat = (color, opts = {}) => std(color, { roughness: 0.5, ...opts });
  const black = mat("#0f172a", { roughness: 0.35 });
  const white = mat("#f8fafc", { roughness: 0.4 });

  if (type === "patito") {
    const yellow = mat("#facc15");
    const body = sph(0.085, yellow, 14, 10);
    body.scale.set(1.15, 0.85, 0.95);
    body.position.set(0, 0.07, 0);
    g.add(body);
    const head = sph(0.058, yellow, 14, 10);
    head.position.set(0.055, 0.16, 0.01);
    g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 8), mat("#f97316"));
    beak.position.set(0.115, 0.15, 0.01);
    beak.rotation.z = -Math.PI / 2;
    g.add(beak);
    for (const side of [-1, 1]) {
      const eye = sph(0.011, black, 8, 6);
      eye.position.set(0.085, 0.178, 0.01 + side * 0.032);
      g.add(eye);
      const wing = sph(0.045, mat("#fde047"), 10, 8);
      wing.scale.set(1.1, 0.6, 0.5);
      wing.position.set(-0.02, 0.085, side * 0.075);
      g.add(wing);
    }
  } else if (type === "libros") {
    ["#6366f1", "#f59e0b", "#ec4899"].forEach((color, i) => {
      const bookMat = mat(color, { roughness: 0.6 });
      const book = rbox(0.26, 0.045, 0.19, 0.012, bookMat);
      book.position.set(i * 0.012, 0.024 + i * 0.046, 0);
      book.rotation.y = (i - 1) * 0.18;
      g.add(book);
      const pages = box(0.21, 0.03, 0.165, white);
      pages.position.set(book.position.x + 0.012, book.position.y, 0);
      pages.rotation.y = book.rotation.y;
      g.add(pages);
    });
  } else if (type === "cactus") {
    const green = mat("#22c55e", { roughness: 0.65 });
    g.add(put(cyl(0.06, 0.045, 0.08, 10, mat("#d9824a", { roughness: 0.8 })), 0, 0.04, 0));
    g.add(put(cyl(0.048, 0.052, 0.15, 9, green), 0, 0.145, 0));
    g.add(put(cyl(0.026, 0.03, 0.07, 8, green), -0.055, 0.16, 0, 0, 0, 0.5));
    g.add(put(cyl(0.024, 0.028, 0.06, 8, green), 0.052, 0.14, 0, 0, 0, -0.55));
    g.add(put(sph(0.022, mat("#f472b6"), 8, 6), 0, 0.232, 0));
  } else if (type === "robot") {
    g.add(put(rbox(0.13, 0.14, 0.11, 0.03, mat("#60a5fa", { roughness: 0.45, metalness: 0.3 })), 0, 0.07, 0));
    g.add(put(rbox(0.11, 0.09, 0.095, 0.025, mat("#e2e8f0", { roughness: 0.4, metalness: 0.25 })), 0, 0.18, 0));
    const eyeMat = new THREE.MeshBasicMaterial({ color: "#22d3ee", toneMapped: false });
    for (const side of [-1, 1]) {
      const eye = sph(0.016, eyeMat, 8, 6);
      eye.position.set(side * 0.03, 0.185, 0.05);
      g.add(eye);
      g.add(put(box(0.03, 0.09, 0.03, mat("#f59e0b")), side * 0.085, 0.075, 0, 0, 0, side * 0.3));
    }
    g.add(put(cyl(0.008, 0.008, 0.05, 6, mat("#94a3b8", { metalness: 0.6, roughness: 0.35 })), 0, 0.25, 0));
    g.add(put(sph(0.018, mat("#ef4444", { emissive: "#ef4444", emissiveIntensity: 0.9, roughness: 0.4 }), 8, 6), 0, 0.28, 0));
  } else if (type === "trofeo") {
    const gold = mat("#eab308", { roughness: 0.3, metalness: 0.65 });
    g.add(put(cyl(0.055, 0.065, 0.04, 14, black), 0, 0.02, 0));
    g.add(put(cyl(0.018, 0.024, 0.05, 10, gold), 0, 0.065, 0));
    g.add(put(cyl(0.07, 0.032, 0.1, 16, gold), 0, 0.14, 0));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 18), gold);
    rim.position.set(0, 0.19, 0);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 6, 12, Math.PI * 1.25), gold);
      handle.position.set(side * 0.07, 0.135, 0);
      handle.rotation.z = side > 0 ? -Math.PI * 0.62 : Math.PI * 0.38;
      g.add(handle);
    }
  } else if (type === "consola") {
    g.add(put(rbox(0.2, 0.025, 0.1, 0.025, mat("#1e293b", { roughness: 0.45 })), 0, 0.022, 0, 0.12, 0, 0));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.06), new THREE.MeshBasicMaterial({ color: "#22d3ee", toneMapped: false }));
    screen.position.set(-0.03, 0.041, 0.004);
    screen.rotation.x = -Math.PI / 2 + 0.12;
    g.add(screen);
    g.add(put(sph(0.017, mat("#ef4444"), 8, 6), 0.07, 0.047, 0.02));
    g.add(put(sph(0.017, mat("#facc15"), 8, 6), 0.045, 0.047, -0.005));
  } else if (type === "cafe") {
    g.add(put(cyl(0.012, 0.07, 0.015, 18, white), 0, 0.008, 0));
    g.add(put(cyl(0.058, 0.05, 0.12, 16, white), 0, 0.075, 0));
    g.add(put(cyl(0.059, 0.056, 0.032, 16, mat("#38bdf8")), 0, 0.08, 0));
    g.add(put(cyl(0.05, 0.05, 0.012, 14, mat("#4a2c1a", { roughness: 0.4 })), 0, 0.139, 0, 0, 0, 0, false, false));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 6, 12, Math.PI), white);
    handle.position.set(0.062, 0.075, 0);
    handle.rotation.z = -Math.PI / 2;
    g.add(handle);
  } else {
    return null;
  }

  g.traverse((obj) => {
    if (obj.isMesh && obj.material && !obj.material.isMeshBasicMaterial) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

/** Cambia el objeto de escritorio de un agente (sin tocar el resto del escritorio). */
export function setDeskToy(rig, type) {
  const pivot = rig.toyPivot;
  if (!pivot) return;
  const toy = type || "ninguno";
  if (rig.currentToy === toy) return;
  rig.currentToy = toy;
  while (pivot.children.length) {
    const child = pivot.children.pop();
    child.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.geometry?.dispose?.();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) m?.dispose?.();
    });
  }
  const group = buildDeskToy(toy);
  if (group) pivot.add(group);
}

function buildAvatar(cfg) {
  const look = cfg.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.82;
  root.add(body);

  const skinMat = std(cfg.skin, { roughness: 0.62, envMapIntensity: 0.3 });
  const hairMat = std(cfg.hair, { roughness: 0.82 });
  const shirtMat = std(cfg.color, { roughness: 0.72 });
  const shoeMat = deskMats.shoe;
  const whiteMat = deskMats.white;

  // torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.205, 0.28, 6, 14), shirtMat);
  torso.position.set(0, 0.3, 0);
  torso.scale.z = 0.74;
  torso.castShadow = true;
  body.add(torso);
  // cuello de la camiseta
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16), std(cfg.color, { roughness: 0.65 }));
  collar.position.set(0, 0.62, 0.015);
  collar.rotation.x = Math.PI / 2;
  collar.castShadow = false;
  body.add(collar);
  // credencial
  body.add(capsuleBetween(new THREE.Vector3(-0.11, 0.52, 0.13), new THREE.Vector3(-0.02, 0.42, 0.168), 0.013, whiteMat));
  body.add(capsuleBetween(new THREE.Vector3(0.11, 0.52, 0.13), new THREE.Vector3(0.02, 0.42, 0.168), 0.013, whiteMat));
  const badge = put(rbox(0.14, 0.17, 0.03, 0.015, whiteMat), 0, 0.35, 0.162);
  body.add(badge);
  body.add(put(box(0.11, 0.035, 0.012, std(cfg.color, { roughness: 0.5 })), 0, 0.385, 0.18, 0, 0, 0, false, false));

  // cuello
  body.add(put(cyl(0.075, 0.08, 0.14, 12, std(cfg.skin, { roughness: 0.65 })), 0, 0.69, 0.01));

  // brazos
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.255, 0.49, 0.02);
    body.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.16, 5, 10), shirtMat);
    upper.position.y = -0.152;
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.304;
    shoulder.add(elbow);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.16, 5, 10), skinMat);
    forearm.position.y = -0.142;
    forearm.castShadow = true;
    elbow.add(forearm);
    const hand = sph(0.072, skinMat, 12, 10);
    hand.position.y = -0.3;
    hand.scale.set(1, 0.9, 1);
    hand.castShadow = true;
    elbow.add(hand);
    shoulder.rotation.set(0, 0, side * 0.08);
    return { side, shoulder, elbow, hand };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // piernas
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, 0.8, 0);
    root.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.19, 5, 10), deskMats.pants);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.36;
    hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.25, 5, 10), deskMats.pants);
    shin.position.y = -0.2;
    shin.castShadow = true;
    knee.add(shin);
    const shoe = rbox(0.16, 0.09, 0.28, 0.04, shoeMat);
    shoe.position.set(0, -0.4, 0.07);
    shoe.castShadow = true;
    knee.add(shoe);
    hip.rotation.z = side * 0.04;
    return { side, hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // cabeza
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0.02);
  body.add(head);
  const skull = sph(0.2, skinMat, 24, 18);
  skull.scale.set(0.95, 1.04, 0.96);
  skull.castShadow = true;
  head.add(skull);
  for (const s of [-1, 1]) {
    const ear = sph(0.045, skinMat, 8, 6);
    ear.position.set(s * 0.185, -0.005, 0);
    ear.castShadow = true;
    head.add(ear);
  }

  // ojos
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = sph(0.027, deskMats.darkFace, 10, 8);
    eye.scale.set(1, 1.15, 0.6);
    eye.position.set(s * 0.068, 0.025, 0.178);
    head.add(eye);
    eyes.push(eye);
    const spark = sph(0.008, new THREE.MeshBasicMaterial({ color: "#ffffff" }), 6, 6);
    spark.position.set(s * 0.06 + 0.008, 0.035, 0.192);
    head.add(spark);
    const brow = box(0.062, 0.016, 0.02, hairMat);
    brow.position.set(s * 0.068, 0.072, 0.176);
    brow.rotation.z = -s * 0.12;
    brow.castShadow = false;
    head.add(brow);
  }

  // mejillas
  for (const s of [-1, 1]) {
    const blush = sph(0.04, new THREE.MeshBasicMaterial({ color: "#fb7185", transparent: true, opacity: 0.28, depthWrite: false }), 10, 8);
    blush.scale.set(1, 0.6, 0.25);
    blush.position.set(s * 0.112, -0.028, 0.164);
    head.add(blush);
  }

  // boca
  const mouthMat = std(look.beard ? "#fbe7d8" : "#7c2d12", { roughness: 0.6 });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI * 0.85), mouthMat);
  mouth.position.set(0, -0.052, 0.186);
  mouth.rotation.z = Math.PI + 0.24;
  head.add(mouth);

  // anteojos
  if (look.glasses) {
    const frameMat = std("#1f2937", { metalness: 0.35, roughness: 0.35 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.008, 6, 18), frameMat);
      ring.position.set(s * 0.068, 0.025, 0.199);
      head.add(ring);
      const temple = box(0.17, 0.012, 0.012, frameMat);
      temple.position.set(s * 0.145, 0.03, 0.115);
      temple.rotation.x = 0.08;
      temple.castShadow = false;
      head.add(temple);
    }
    const bridge = box(0.03, 0.012, 0.014, frameMat);
    bridge.position.set(0, 0.028, 0.202);
    head.add(bridge);
  }

  // barba
  if (look.beard) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.204, 22, 14, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), hairMat);
    beard.scale.set(0.97, 1.06, 0.98);
    beard.castShadow = false;
    head.add(beard);
    const stache = box(0.115, 0.026, 0.03, hairMat);
    stache.position.set(0, -0.02, 0.19);
    stache.castShadow = false;
    head.add(stache);
  }

  // pelo
  const blob = (rx, ry, rz, x, y, z) => {
    const m = sph(1, hairMat, 16, 12);
    m.scale.set(rx, ry, rz);
    m.position.set(x, y, z);
    m.castShadow = true;
    head.add(m);
    return m;
  };
  const style = look.hair || "short";
  blob(0.212, 0.2, 0.205, 0, 0.05, -0.035);
  if (style === "short") {
    blob(0.15, 0.075, 0.11, 0, 0.165, 0.075);
  } else if (style === "part") {
    blob(0.165, 0.07, 0.11, -0.035, 0.165, 0.075);
    blob(0.08, 0.09, 0.09, 0.115, 0.12, 0.045);
  } else if (style === "bun") {
    blob(0.1, 0.095, 0.1, 0, 0.255, -0.11);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 14), std("#f472b6", { roughness: 0.5 }));
    tie.position.set(0, 0.222, -0.085);
    tie.rotation.x = 0.55;
    head.add(tie);
  } else if (style === "curly") {
    [
      [-0.14, 0.13, 0.04, 0.08],
      [0.0, 0.185, 0.05, 0.085],
      [0.14, 0.13, 0.04, 0.08],
      [-0.155, 0.02, -0.06, 0.075],
      [0.155, 0.02, -0.06, 0.075],
      [0.0, 0.11, -0.15, 0.085],
    ].forEach(([x, y, z, r]) => blob(r, r, r, x, y, z));
  } else if (style === "long") {
    const back = rbox(0.42, 0.62, 0.18, 0.09, hairMat);
    back.position.set(0, -0.22, -0.13);
    back.castShadow = true;
    head.add(back);
    blob(0.07, 0.19, 0.085, -0.185, -0.1, 0.0);
    blob(0.07, 0.19, 0.085, 0.185, -0.1, 0.0);
    blob(0.16, 0.08, 0.1, 0, 0.17, 0.065);
  } else if (style === "bob") {
    const back = rbox(0.44, 0.34, 0.22, 0.1, hairMat);
    back.position.set(0, -0.06, -0.08);
    back.castShadow = true;
    head.add(back);
    blob(0.16, 0.075, 0.1, 0, 0.17, 0.065);
  } else if (style === "wavy") {
    [
      [-0.175, 0.02, -0.01, 0.075],
      [0.175, 0.02, -0.01, 0.075],
      [-0.195, -0.08, -0.05, 0.07],
      [0.195, -0.08, -0.05, 0.07],
    ].forEach(([x, y, z, r]) => blob(r, r, r, x, y, z));
    blob(0.16, 0.075, 0.1, 0, 0.17, 0.06);
  }

  // auriculares
  if (look.headset) {
    const hsMat = std("#334155", { roughness: 0.45, metalness: 0.25 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 8, 24, Math.PI), hsMat);
    band.position.set(0, 0.02, 0);
    band.castShadow = true;
    head.add(band);
    for (const s of [-1, 1]) {
      const cup = cyl(0.07, 0.07, 0.06, 14, hsMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.205, 0.0, 0.0);
      cup.castShadow = true;
      head.add(cup);
    }
    const boom = capsuleBetween(new THREE.Vector3(0.205, -0.02, 0.05), new THREE.Vector3(0.1, -0.11, 0.165), 0.012, hsMat);
    head.add(boom);
    head.add(put(sph(0.026, hsMat, 8, 6), 0.092, -0.112, 0.172, 0, 0, 0, false, false));
  }

  // vaso de café (se muestra en descansos)
  const cup = new THREE.Group();
  const cupBody = cyl(0.052, 0.042, 0.115, 14, whiteMat);
  cupBody.position.y = 0.0575;
  cupBody.castShadow = true;
  cup.add(cupBody);
  const cupBand = cyl(0.055, 0.053, 0.04, 14, std(cfg.color, { roughness: 0.5 }));
  cupBand.position.y = 0.06;
  cup.add(cupBand);
  const coffee = cyl(0.044, 0.044, 0.01, 12, std("#4a2c1a", { roughness: 0.4 }));
  coffee.position.y = 0.112;
  cup.add(coffee);
  const cupHandle2 = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 6, 12, Math.PI), whiteMat);
  cupHandle2.position.set(0.055, 0.06, 0);
  cupHandle2.rotation.z = -Math.PI / 2;
  cupHandle2.castShadow = true;
  cup.add(cupHandle2);
  cup.position.set(0.26, 0.1, 0.33);
  cup.visible = false;
  body.add(cup);

  root.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });

  return { root, body, head, armL, armR, legL, legR, eyes, mouth, cup };
}

export function createAgentRig({ id, cfg, scene, seat, extra = false }) {
  const desk = new THREE.Group();
  desk.position.set(cfg.desk.x, 0, cfg.desk.z);
  scene.add(desk);
  const deskParts = buildDesk(id, cfg, desk);
  const avatar = buildAvatar(cfg);
  scene.add(avatar.root);

  // etiqueta CSS2D con nombre + actividad
  const labelRoot = document.createElement("div");
  labelRoot.className = "c2d-label";
  const labelBox = document.createElement("div");
  labelBox.className = "desk-label";
  labelBox.style.setProperty("--agent-color", cfg.color);
  const dot = document.createElement("span");
  dot.className = "dot";
  const nameEl = document.createElement("span");
  nameEl.className = "name";
  nameEl.textContent = cfg.label;
  const activityEl = document.createElement("span");
  activityEl.className = "activity";
  labelBox.append(dot, nameEl, activityEl);
  labelRoot.append(labelBox);
  const labelObj = new CSS2DObject(labelRoot);
  labelObj.position.set(0, 2.05, 0);
  avatar.root.add(labelObj);

  // burbuja CSS2D
  const bubbleRoot = document.createElement("div");
  bubbleRoot.className = "c2d-bubble";
  const bubbleBox = document.createElement("div");
  bubbleBox.className = "bubble is-hidden";
  bubbleBox.style.setProperty("--agent-color", cfg.color);
  bubbleRoot.append(bubbleBox);
  const bubbleObj = new CSS2DObject(bubbleRoot);
  bubbleObj.position.set(0, 2.62, 0);
  avatar.root.add(bubbleObj);

  avatar.root.position.set(seat.x, -0.24, seat.z);

  return {
    id,
    cfg,
    extra,
    desk,
    avatar,
    ...deskParts,
    seat,
    phase: Math.random() * Math.PI * 2,
    // estado de simulación
    mode: "desk",
    atDesk: true,
    mustWork: false,
    returning: false,
    seatOffset: -0.24,
    targetYaw: 0,
    walkPhase: 0,
    breakTimer: 3 + Math.random() * 8,
    activity: null,
    activityInfo: null,
    slot: null,
    pending: null,
    inMeeting: false,
    meetingSeat: null,
    meetingTarget: null,
    speaking: false,
    nav: { path: [], index: 0, speed: 1.5, active: false, onArrive: null },
    selected: false,
    sip: 0,
    hasCup: false,
    currentToy: "",
    // DOM
    label: { root: labelRoot, box: labelBox, nameEl, activityEl, obj: labelObj },
    bubble: { root: bubbleRoot, box: bubbleBox, obj: bubbleObj, lastKey: "" },
  };
}

export function setRigCup(rig, visible) {
  rig.hasCup = visible;
  rig.avatar.cup.visible = visible;
  if (!visible) rig.sip = 0;
}
