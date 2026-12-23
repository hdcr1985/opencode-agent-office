/* Configuración compartida de la oficina 3D */

export const AGENTS = {
  orchestrator: {
    label: "Orchestrator",
    role: "Coordinador",
    color: "#6366f1",
    skin: "#f2c29b",
    hair: "#1f2937",
    look: { hair: "part", glasses: false, headset: true },
    desk: { x: -12.55, z: -2.65 },
    screen: "dashboard",
  },
  "module-architect": {
    label: "Module Architect",
    role: "Arquitectura",
    color: "#0ea5e9",
    skin: "#d9a066",
    hair: "#111827",
    look: { hair: "bun", glasses: true },
    desk: { x: -12.55, z: 1.15 },
    screen: "blueprint",
  },
  "database-specialist": {
    label: "Database Specialist",
    role: "Base de datos",
    color: "#10b981",
    skin: "#f1c27d",
    hair: "#3f2a1d",
    look: { hair: "curly", glasses: false },
    desk: { x: -12.55, z: 4.95 },
    screen: "table",
  },
  "backend-specialist": {
    label: "Backend Specialist",
    role: "Backend CI3",
    color: "#f59e0b",
    skin: "#e0ac69",
    hair: "#111827",
    look: { hair: "short", glasses: true, beard: true },
    desk: { x: -12.55, z: 8.75 },
    screen: "code",
  },
  "seo-specialist": {
    label: "SEO Specialist",
    role: "SEO y contenido",
    color: "#14b8a6",
    skin: "#eac086",
    hair: "#1f2937",
    look: { hair: "bob", glasses: false },
    desk: { x: 12.55, z: 8.75 },
    screen: "chart",
  },
  "frontend-specialist": {
    label: "Frontend Specialist",
    role: "Metronic UI",
    color: "#ec4899",
    skin: "#f6d0b1",
    hair: "#7c2d12",
    look: { hair: "long", glasses: false },
    desk: { x: 12.55, z: -2.65 },
    screen: "ui",
  },
  "security-specialist": {
    label: "Security Specialist",
    role: "Seguridad",
    color: "#ef4444",
    skin: "#c68642",
    hair: "#111827",
    look: { hair: "buzz", glasses: true, beard: true },
    desk: { x: 12.55, z: 1.15 },
    screen: "shield",
  },
  "qa-specialist": {
    label: "QA Specialist",
    role: "Calidad",
    color: "#8b5cf6",
    skin: "#f1c27d",
    hair: "#0f172a",
    look: { hair: "wavy", glasses: true, headset: true },
    desk: { x: 12.55, z: 4.95 },
    screen: "checklist",
  },
};

export const AGENT_ORDER = Object.keys(AGENTS);

export const EXTRA_COLORS = ["#f97316", "#84cc16", "#06b6d4", "#a855f7"];
export const EXTRA_SEATS = [
  { x: -4.4, z: -3.4, linkNode: "EXL" },
  { x: 4.4, z: -3.4, linkNode: "EXR" },
];

/** Desplazamiento del asiento del avatar respecto del centro del escritorio. */
export const AVATAR_OFFSET = { x: -0.45, z: -0.62 };
export const DESK_SEAT_Y = -0.24;
export const DESK_WIDTH = 2.5;
export const DESK_DEPTH = 1.08;

/** Oficina ampliada: 30 × 22 m con oficinas privadas de vidrio y sala de conferencias. */
export const ROOM = { width: 30, depth: 22, wallHeight: 5.4, wallZ: -11.05 };

export const GLASS_HEIGHT = 3.0;
export const OFFICE_DOOR_HALF = 0.55;

const OFFICE_ROWS = [
  { z0: -4.7, z1: -0.9, doorZ: -1.7 },
  { z0: -0.9, z1: 2.9, doorZ: 2.1 },
  { z0: 2.9, z1: 6.7, doorZ: 5.9 },
  { z0: 6.7, z1: 10.5, doorZ: 9.7 },
];
const LEFT_AGENTS = ["orchestrator", "module-architect", "database-specialist", "backend-specialist"];
const RIGHT_AGENTS = ["frontend-specialist", "security-specialist", "qa-specialist", "seo-specialist"];

/** Oficinas privadas: 4 a la izquierda y 4 a la derecha, con paredes de vidrio al pasillo. */
export const OFFICES = [
  ...LEFT_AGENTS.map((agent, index) => ({ agent, side: "left", x0: -15.0, x1: -10.4, ...OFFICE_ROWS[index] })),
  ...RIGHT_AGENTS.map((agent, index) => ({ agent, side: "right", x0: 10.4, x1: 15.0, ...OFFICE_ROWS[index] })),
];

/** Sala de conferencias con mesa para 10 y pantalla en la pared del fondo. */
export const CONFERENCE = {
  x0: -5.6,
  x1: 5.6,
  z0: -10.86,
  z1: -5.2,
  doorHalf: 1.25,
  table: { x: 0, z: -7.8, w: 6.4, d: 1.9, h: 0.78 },
  seats: [
    { x: -2.4, z: -6.5, yaw: Math.PI, node: "CONF_SW" },
    { x: -0.8, z: -6.5, yaw: Math.PI, node: "CONF_S" },
    { x: 0.8, z: -6.5, yaw: Math.PI, node: "CONF_S" },
    { x: 2.4, z: -6.5, yaw: Math.PI, node: "CONF_SE" },
    { x: -2.4, z: -9.1, yaw: 0, node: "CONF_NW" },
    { x: -0.8, z: -9.1, yaw: 0, node: "CONF_N" },
    { x: 0.8, z: -9.1, yaw: 0, node: "CONF_N" },
    { x: 2.4, z: -9.1, yaw: 0, node: "CONF_NE" },
    { x: -3.95, z: -7.8, yaw: Math.PI / 2, node: "CONF_W" },
    { x: 3.95, z: -7.8, yaw: -Math.PI / 2, node: "CONF_E" },
  ],
};

/** Nodos de navegación (x, z). */
export const NODES = {
  // Pasillo izquierdo y puertas/interiores de oficinas
  LC0: [-8.9, -4.4],
  LC1: [-8.9, -1.7],
  LC2: [-8.9, 2.1],
  LC3: [-8.9, 5.9],
  LC4: [-8.9, 9.7],
  L_D1: [-10.4, -1.7],
  L_O1: [-11.55, -1.7],
  L_D2: [-10.4, 2.1],
  L_O2: [-11.55, 2.1],
  L_D3: [-10.4, 5.9],
  L_O3: [-11.55, 5.9],
  L_D4: [-10.4, 9.7],
  L_O4: [-11.55, 9.7],

  // Pasillo derecho y puertas/interiores de oficinas
  RC0: [8.9, -4.4],
  RC1: [8.9, -1.7],
  RC2: [8.9, 2.1],
  RC3: [8.9, 5.9],
  RC4: [8.9, 9.7],
  R_D1: [10.4, -1.7],
  R_O1: [11.55, -1.7],
  R_D2: [10.4, 2.1],
  R_O2: [11.55, 2.1],
  R_D3: [10.4, 5.9],
  R_O3: [11.55, 5.9],
  R_D4: [10.4, 9.7],
  R_O4: [11.55, 9.7],

  // Rincón del café (fondo izquierda) y del rack/arcade (fondo derecha)
  C_L: [-8.9, -6.6],
  COFFEE_J: [-10.4, -7.6],
  COFFEE1: [-11.0, -9.3],
  COFFEE2: [-9.8, -9.3],
  C_R: [8.9, -6.6],
  RACK_J: [10.4, -7.6],
  RACK: [10.4, -9.3],
  ARCADE: [12.25, -7.91],

  // Hub central (mesa redonda y escritorios de apoyo)
  HUB_N: [0, -4.4],
  N: [0, -1.6],
  NE: [1.6, -1.0],
  E: [2.1, 0.5],
  SE: [1.6, 2.0],
  S: [0, 2.6],
  SW: [-1.6, 2.0],
  W: [-2.1, 0.5],
  NW: [-1.6, -1.0],
  EXL: [-4.8, -4.9],
  EXR: [4.8, -4.9],

  // Sala de conferencias
  CONF_DOOR: [0, -5.2],
  CONF_S: [0, -5.85],
  CONF_SW: [-4.55, -5.95],
  CONF_SE: [4.55, -5.95],
  CONF_W: [-4.8, -7.8],
  CONF_E: [4.8, -7.8],
  CONF_NW: [-4.55, -9.72],
  CONF_N: [0, -9.72],
  CONF_NE: [4.55, -9.72],

  // Lounge / recreación (frente)
  LC: [0.4, 5.3],
  L_L: [-2.7, 6.9],
  L_R: [3.5, 6.9],
  L_PUF: [-5.0, 8.1],
  L_SW: [-1.9, 9.0],
  L_SE: [2.1, 9.0],
  FBL: [3.82, 9.5],
  FBR: [5.98, 9.5],
};

export const EDGES = [
  // Pasillo izquierdo + puertas de oficinas
  ["LC0", "LC1"],
  ["LC1", "LC2"],
  ["LC2", "LC3"],
  ["LC3", "LC4"],
  ["LC1", "L_D1"],
  ["L_D1", "L_O1"],
  ["LC2", "L_D2"],
  ["L_D2", "L_O2"],
  ["LC3", "L_D3"],
  ["L_D3", "L_O3"],
  ["LC4", "L_D4"],
  ["L_D4", "L_O4"],

  // Pasillo derecho + puertas de oficinas
  ["RC0", "RC1"],
  ["RC1", "RC2"],
  ["RC2", "RC3"],
  ["RC3", "RC4"],
  ["RC1", "R_D1"],
  ["R_D1", "R_O1"],
  ["RC2", "R_D2"],
  ["R_D2", "R_O2"],
  ["RC3", "R_D3"],
  ["R_D3", "R_O3"],
  ["RC4", "R_D4"],
  ["R_D4", "R_O4"],

  // Café y rack/arcade
  ["LC0", "C_L"],
  ["C_L", "COFFEE_J"],
  ["COFFEE_J", "COFFEE1"],
  ["COFFEE_J", "COFFEE2"],
  ["RC0", "C_R"],
  ["C_R", "RACK_J"],
  ["RACK_J", "RACK"],
  ["RACK_J", "ARCADE"],

  // Hub central
  ["LC0", "HUB_N"],
  ["RC0", "HUB_N"],
  ["HUB_N", "CONF_DOOR"],
  ["CONF_DOOR", "CONF_S"],
  ["HUB_N", "N"],
  ["N", "NE"],
  ["NE", "E"],
  ["E", "SE"],
  ["SE", "S"],
  ["S", "SW"],
  ["SW", "W"],
  ["W", "NW"],
  ["NW", "N"],
  ["NW", "LC1"],
  ["W", "LC2"],
  ["SW", "LC3"],
  ["NE", "RC1"],
  ["E", "RC2"],
  ["SE", "RC3"],
  ["EXL", "HUB_N"],
  ["EXL", "LC0"],
  ["EXR", "HUB_N"],
  ["EXR", "RC0"],

  // Sala de conferencias (recorrido interior)
  ["CONF_S", "CONF_SW"],
  ["CONF_S", "CONF_SE"],
  ["CONF_SW", "CONF_W"],
  ["CONF_SE", "CONF_E"],
  ["CONF_W", "CONF_NW"],
  ["CONF_E", "CONF_NE"],
  ["CONF_NW", "CONF_N"],
  ["CONF_N", "CONF_NE"],

  // Lounge / recreación
  ["S", "LC"],
  ["LC", "L_L"],
  ["LC", "L_R"],
  ["LC3", "L_L"],
  ["RC3", "L_R"],
  ["L_L", "L_PUF"],
  ["LC4", "L_PUF"],
  ["L_L", "L_SW"],
  ["L_R", "L_SE"],
  ["L_R", "FBL"],
  ["L_SE", "FBL"],
  ["RC4", "FBR"],
];

/** Actividades de descanso y sus plazas. */
export const ACTIVITIES = {
  coffee: {
    icon: "☕",
    label: "café",
    slots: [
      { x: -11.0, z: -9.3, yaw: Math.PI, node: "COFFEE1" },
      { x: -9.8, z: -9.3, yaw: Math.PI, node: "COFFEE2" },
    ],
  },
  sofa: {
    icon: "🛋",
    label: "recreo",
    slots: [
      { x: -0.75, z: 9.76, yaw: 0, seat: -0.24, node: "L_SW" },
      { x: 0.2, z: 9.76, yaw: 0, seat: -0.24, node: "L_SE" },
      { x: 1.15, z: 9.76, yaw: 0, seat: -0.24, node: "L_SE" },
    ],
  },
  beanbag: {
    icon: "🛋",
    label: "recreo",
    slots: [
      { x: -5.7, z: 8.95, yaw: 1.12, seat: -0.28, node: "L_PUF" },
      { x: -4.55, z: 9.5, yaw: 0.55, seat: -0.28, node: "L_PUF" },
    ],
  },
  foosball: {
    icon: "⚽",
    label: "foosball",
    slots: [
      { x: 3.82, z: 9.5, yaw: Math.PI / 2, node: "FBL" },
      { x: 5.98, z: 9.5, yaw: -Math.PI / 2, node: "FBR" },
    ],
  },
  arcade: {
    icon: "🕹",
    label: "arcade",
    slots: [{ x: 12.25, z: -7.91, yaw: 1.99, node: "ARCADE" }],
  },
  rack: {
    icon: "🖥",
    label: "rack",
    slots: [{ x: 10.4, z: -9.3, yaw: Math.PI, node: "RACK" }],
  },
};

/** Peso relativo de cada actividad al elegir un descanso. */
export const ACTIVITY_WEIGHTS = {
  coffee: 22,
  sofa: 22,
  beanbag: 14,
  foosball: 16,
  arcade: 8,
  rack: 6,
};

const OFFICE_LINK = {
  orchestrator: "L_O1",
  "module-architect": "L_O2",
  "database-specialist": "L_O3",
  "backend-specialist": "L_O4",
  "frontend-specialist": "R_O1",
  "security-specialist": "R_O2",
  "qa-specialist": "R_O3",
  "seo-specialist": "R_O4",
};

/** Configuración de cada escritorio: asiento y nodo de salida. */
export function seatForAgent(id) {
  const cfg = AGENTS[id];
  const desk = cfg.desk;
  return {
    x: desk.x + AVATAR_OFFSET.x,
    z: desk.z + AVATAR_OFFSET.z,
    yaw: 0,
    linkNode: OFFICE_LINK[id] || "NW",
  };
}
