/* Agent Office · visualizador 2D (sin dependencias externas) */
import { getAgentProfile, getAgentGender } from "./agents-data.js";
import { resolveOfficeStyle, officeStyleColor, describeOfficeStyle, OFFICE_TOY_EMOJI } from "./office-style.mjs";
import { initVoicePanel, buildVoiceConferenceMeeting } from "./voice-client.mjs";

const W = 1920;
const H = 1200;
const FONT = "ui-sans-serif, system-ui, 'Segoe UI', sans-serif";

const AGENTS = {
  orchestrator: {
    label: "Orchestrator",
    role: "Coordinador",
    color: "#6366f1",
    skin: "#f2c29b",
    hair: "#1f2937",
    look: { hair: "part", glasses: false, headset: true },
    desk: { x: 234, y: 494 },
    screen: "dashboard",
  },
  "module-architect": {
    label: "Module Architect",
    role: "Arquitectura",
    color: "#0ea5e9",
    skin: "#d9a066",
    hair: "#111827",
    look: { hair: "bun", glasses: true },
    desk: { x: 234, y: 694 },
    screen: "blueprint",
  },
  "database-specialist": {
    label: "Database Specialist",
    role: "Base de datos",
    color: "#10b981",
    skin: "#f1c27d",
    hair: "#3f2a1d",
    look: { hair: "curly", glasses: false },
    desk: { x: 234, y: 894 },
    screen: "table",
  },
  "backend-specialist": {
    label: "Backend Specialist",
    role: "Backend CI3",
    color: "#f59e0b",
    skin: "#e0ac69",
    hair: "#111827",
    look: { hair: "short", glasses: true, beard: true },
    desk: { x: 234, y: 1094 },
    screen: "code",
  },
  "frontend-specialist": {
    label: "Frontend Specialist",
    role: "Metronic UI",
    color: "#ec4899",
    skin: "#f6d0b1",
    hair: "#7c2d12",
    look: { hair: "long", glasses: false },
    desk: { x: 1686, y: 494 },
    screen: "ui",
  },
  "security-specialist": {
    label: "Security Specialist",
    role: "Seguridad",
    color: "#ef4444",
    skin: "#c68642",
    hair: "#111827",
    look: { hair: "buzz", glasses: true, beard: true },
    desk: { x: 1686, y: 694 },
    screen: "shield",
  },
  "qa-specialist": {
    label: "QA Specialist",
    role: "Calidad",
    color: "#8b5cf6",
    skin: "#f1c27d",
    hair: "#0f172a",
    look: { hair: "wavy", glasses: true, headset: true },
    desk: { x: 1686, y: 894 },
    screen: "checklist",
  },
  "seo-specialist": {
    label: "SEO Specialist",
    role: "SEO y contenido",
    color: "#14b8a6",
    skin: "#eac086",
    hair: "#1f2937",
    look: { hair: "bob", glasses: false },
    desk: { x: 1686, y: 1094 },
    screen: "chart",
  },
};

const AGENT_ORDER = Object.keys(AGENTS);
const EXTRA_COLORS = ["#f97316", "#84cc16", "#06b6d4", "#a855f7", "#eab308", "#f43f5e"];
const EXTRA_SEATS = [
  { x: 620, y: 540 },
  { x: 1300, y: 540 },
];
const SCREEN_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b"];
const FEED_ICONS = {
  tool: "▶",
  delegation: "→",
  join: "＋",
  done: "✔",
  error: "✖",
  waiting: "⏸",
  skill: "✦",
  leave: "−",
  say: "💬",
  chat: "💬",
  voice: "🎙",
  meeting: "📋",
  proposal: "💡",
  office: "🎨",
  execution: "⚙️",
  "execution-done": "✅",
  "execution-error": "⚠️",
  info: "•",
};

const RACK = { x: 1560, y: 122, w: 120, h: 82 };
const CLOCK = { x: 1270, y: 50, r: 24 };
const CREDENZA = { x: 130, y: 130, w: 260 };

/* ---------- Mapa 2D: oficinas de vidrio y sala de conferencias ---------- */
const CONF_ROOM = { x0: 520, x1: 1400, y0: 122, y1: 448 };
const CONF_SCREEN = { x: 632, y: 128, w: 656, h: 62 };
const CONF_SEATS = [
  // fila inferior (cerca de la cámara)
  { x: 792, y: 352 },
  { x: 892, y: 352 },
  { x: 992, y: 352 },
  { x: 1092, y: 352 },
  // fila superior
  { x: 792, y: 250 },
  { x: 892, y: 250 },
  { x: 992, y: 250 },
  { x: 1092, y: 250 },
  // extremos
  { x: 706, y: 300 },
  { x: 1214, y: 300 },
];

const OFFICE_CELLS = [
  ...["orchestrator", "module-architect", "database-specialist", "backend-specialist"].map((agent, i) => ({
    agent,
    side: "left",
    x0: 24,
    x1: 444,
    y0: 372 + i * 200,
    y1: 572 + i * 200,
  })),
  ...["frontend-specialist", "security-specialist", "qa-specialist", "seo-specialist"].map((agent, i) => ({
    agent,
    side: "right",
    x0: 1476,
    x1: 1896,
    y0: 372 + i * 200,
    y1: 572 + i * 200,
  })),
];

const extraCache = new Map();

const BUBBLE_TONES = {
  tool: { bg: "#0f172a", fg: "#e2e8f0", border: null },
  ok: { bg: "#dcfce7", fg: "#166534", border: "#86efac" },
  error: { bg: "#fee2e2", fg: "#991b1b", border: "#fca5a5" },
  wait: { bg: "#fef3c7", fg: "#92400e", border: "#fcd34d" },
  skill: { bg: "#ede9fe", fg: "#5b21b6", border: "#c4b5fd" },
  speech: { bg: "#eef2ff", fg: "#1e293b", border: null },
  chat: { bg: "#ecfeff", fg: "#155e75", border: "#67e8f9" },
  voice: { bg: "#eff6ff", fg: "#1e3a8a", border: "#93c5fd" },
  meeting: { bg: "#fff7ed", fg: "#7c2d12", border: "#fdba74" },
  office: { bg: "#fdf2f8", fg: "#831843", border: "#f9a8d4" },
  info: { bg: "#ffffff", fg: "#0f172a", border: null },
};

/* ---------- Estado cliente ---------- */
function emptyProject() {
  return {
    id: "",
    project: "Oficina Agentes STC",
    version: "",
    pluginSeenAt: 0,
    pluginAlive: false,
    demoRunning: false,
    chatterMode: "fixed",
    chatter: {},
    now: 0,
    sessions: [],
    feed: [],
    meeting: null,
    lastMeetingAt: 0,
    proposals: [],
    officeStyles: {},
    officeCustomizing: false,
    autonomy: false,
    execution: null,
    voice: {
      active: false,
      pending: null,
      agent: null,
      transcript: [],
      meeting: { active: false, attendees: [], startedAt: 0, lastActivityAt: 0 },
      lastReply: null,
    },
  };
}

function loadStoredProject() {
  try {
    return window.localStorage.getItem("agent-office-project");
  } catch {
    return null;
  }
}

function storeProject(id) {
  try {
    if (id) window.localStorage.setItem("agent-office-project", id);
    else window.localStorage.removeItem("agent-office-project");
  } catch {
    /* ignore */
  }
}

let allProjects = [];
let selectedProjectId = loadStoredProject();
let projectOptionsKey = "";
let serverState = emptyProject();
let serverOffset = 0;
let serverConnected = false;
let pulses = [];
let selectedAgent = null;

/* ---------- DOM ---------- */
const canvas = document.getElementById("office");
const ctx = canvas.getContext("2d");
const projectLabel = document.getElementById("projectLabel");
const projectSelect = document.getElementById("projectSelect");
const connPill = document.getElementById("connPill");
const connText = document.getElementById("connText");
const demoBtn = document.getElementById("demoBtn");
const resetBtn = document.getElementById("resetBtn");
const rosterEl = document.getElementById("roster");
const teamSummary = document.getElementById("teamSummary");
const feedEl = document.getElementById("feed");
const feedCount = document.getElementById("feedCount");
const agentDetailEl = document.getElementById("agentDetail");
const chatterSelect = document.getElementById("chatterSelect");
const meetingBtn = document.getElementById("meetingBtn");
const proposalsEl = document.getElementById("proposals");
const meetingStatusEl = document.getElementById("meetingStatus");
const proposalCountEl = document.getElementById("proposalCount");
const autonomyToggle = document.getElementById("autonomyToggle");
const voiceJumpBtn = document.getElementById("voiceJumpBtn");

const voiceUI = initVoicePanel({
  agents: AGENT_ORDER.map((id) => ({
    id,
    label: AGENTS[id].label,
    role: AGENTS[id].role,
    color: AGENTS[id].color,
    gender: getAgentGender(id),
  })),
});
if (voiceJumpBtn) voiceJumpBtn.addEventListener("click", () => voiceUI.focus());

function isVoiceConference(meeting) {
  return Boolean(meeting && (meeting.kind === "voice" || meeting.voice));
}

/** Reunión visible en la sala: la reunión de equipo activa o, si no hay, la reunión por voz. */
function getConferenceMeeting() {
  const normal = serverState.meeting;
  if (normal && normal.active) return normal;
  const voice = buildVoiceConferenceMeeting(serverState);
  if (voice) return voice;
  return normal && normal.phase === "ended" ? normal : null;
}

function getActiveConferenceMeeting() {
  const meeting = getConferenceMeeting();
  return meeting && meeting.active ? meeting : null;
}

/* ---------- Utilidades ---------- */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

function withAlpha(hex, alpha) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((ch) => ch + ch).join("") : clean;
  const num = parseInt(full, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function shade(hex, amount) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((ch) => ch + ch).join("") : clean;
  const num = parseInt(full, 16);
  const adjust = (channel) => clamp(Math.round(channel + 255 * amount), 0, 255);
  return `rgb(${adjust((num >> 16) & 255)}, ${adjust((num >> 8) & 255)}, ${adjust(num & 255)})`;
}

function rr(c, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + radius, y);
  c.lineTo(x + w - radius, y);
  c.quadraticCurveTo(x + w, y, x + w, y + radius);
  c.lineTo(x + w, y + h - radius);
  c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  c.lineTo(x + radius, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - radius);
  c.lineTo(x, y + radius);
  c.quadraticCurveTo(x, y, x + radius, y);
  c.closePath();
}

function formatTime(t) {
  try {
    return new Date(t).toLocaleTimeString("es-AR", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "";
  }
}

function extraInfo(id) {
  if (extraCache.has(id)) return extraCache.get(id);
  const index = extraCache.size;
  const info = {
    label: id.replace(/[-_]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
    role: "Agente",
    color: EXTRA_COLORS[index % EXTRA_COLORS.length],
    skin: "#f1c27d",
    hair: "#1f2937",
    look: { hair: "short", glasses: false },
    desk: EXTRA_SEATS[index % EXTRA_SEATS.length],
    screen: "code",
  };
  extraCache.set(id, info);
  return info;
}

function agentInfo(id) {
  return AGENTS[id] || extraInfo(id);
}

/* ---------- Fondo estático de la oficina ---------- */
function cloud(c, cx, cy, rx, ry) {
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.ellipse(cx - rx * 0.55, cy + ry * 0.3, rx * 0.55, ry * 0.7, 0, 0, Math.PI * 2);
  c.ellipse(cx + rx * 0.5, cy + ry * 0.25, rx * 0.5, ry * 0.65, 0, 0, Math.PI * 2);
  c.fill();
}

function drawWindow(c, x, y, w, h) {
  c.save();
  c.shadowColor = "rgba(0,0,0,.4)";
  c.shadowBlur = 16;
  c.shadowOffsetY = 5;
  rr(c, x - 8, y - 8, w + 16, h + 16, 12);
  c.fillStyle = "#dbe4ef";
  c.fill();
  c.restore();
  rr(c, x - 8, y - 8, w + 16, h + 16, 12);
  c.strokeStyle = "#94a3b8";
  c.lineWidth = 1.5;
  c.stroke();

  c.save();
  rr(c, x, y, w, h, 5);
  c.clip();

  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#3b82f6");
  sky.addColorStop(0.55, "#7dd3fc");
  sky.addColorStop(1, "#e0f2fe");
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);

  // sol
  const sunX = x + w * 0.74;
  const sunY = y + h * 0.28;
  const glow = c.createRadialGradient(sunX, sunY, 2, sunX, sunY, 34);
  glow.addColorStop(0, "rgba(255,247,214,.95)");
  glow.addColorStop(1, "rgba(255,247,214,0)");
  c.fillStyle = glow;
  c.fillRect(x, y, w, h);
  c.beginPath();
  c.arc(sunX, sunY, 8, 0, Math.PI * 2);
  c.fillStyle = "#fff7d6";
  c.fill();

  // nubes
  c.fillStyle = "rgba(255,255,255,.82)";
  cloud(c, x + w * 0.24, y + h * 0.48, 26, 8);
  cloud(c, x + w * 0.6, y + h * 0.62, 18, 6);

  // skyline lejano
  const base = y + h;
  const buildings = [
    [0.02, 16, 14],
    [0.11, 26, 17],
    [0.22, 13, 12],
    [0.32, 22, 15],
    [0.45, 18, 13],
    [0.56, 28, 16],
    [0.7, 15, 12],
    [0.8, 24, 15],
    [0.9, 16, 13],
  ];
  buildings.forEach(([fx, bh, bw], index) => {
    const bx = x + w * fx;
    const by = base - bh;
    c.fillStyle = index % 2 ? "rgba(96,141,201,.78)" : "rgba(125,166,220,.82)";
    c.fillRect(bx, by, bw, bh);
    c.fillStyle = "rgba(255,255,255,.45)";
    for (let wy = by + 3; wy < base - 3; wy += 5) {
      for (let wx = bx + 2; wx < bx + bw - 3; wx += 4) {
        if ((wx + wy) % 3 !== 0) c.fillRect(wx, wy, 1.5, 2);
      }
    }
  });

  // reflejo del vidrio
  c.fillStyle = "rgba(255,255,255,.14)";
  c.beginPath();
  c.moveTo(x + w * 0.1, y);
  c.lineTo(x + w * 0.32, y);
  c.lineTo(x + w * 0.14, y + h);
  c.lineTo(x, y + h);
  c.lineTo(x, y + h * 0.4);
  c.closePath();
  c.fill();

  // sombra interior superior
  const innerShadow = c.createLinearGradient(0, y, 0, y + 12);
  innerShadow.addColorStop(0, "rgba(15,23,42,.35)");
  innerShadow.addColorStop(1, "rgba(15,23,42,0)");
  c.fillStyle = innerShadow;
  c.fillRect(x, y, w, 12);
  c.restore();

  // crucetas
  c.fillStyle = "#dbe4ef";
  c.fillRect(x + w / 2 - 2.5, y, 5, h);
  c.fillRect(x, y + h / 2 - 2.5, w, 5);
  c.strokeStyle = "rgba(100,116,139,.45)";
  c.lineWidth = 1;
  c.strokeRect(x + w / 2 - 2.5, y, 5, h);
  c.strokeRect(x, y + h / 2 - 2.5, w, 5);

  // alféizar
  rr(c, x - 12, y + h + 6, w + 24, 7, 3);
  c.fillStyle = "#f1f5f9";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.stroke();
}

function drawPlant(c, x, y, scale) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = "rgba(15,23,42,.16)";
  c.beginPath();
  c.ellipse(0, 46, 30, 8, 0, 0, Math.PI * 2);
  c.fill();

  const leaf = (cx, cy, rx, ry, rot, color) => {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    const gradient = c.createLinearGradient(-rx, 0, rx, 0);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, shade(color, 0.14));
    c.fillStyle = gradient;
    c.fill();
    c.strokeStyle = "rgba(20,83,45,.35)";
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  };

  c.strokeStyle = "#166534";
  c.lineWidth = 2.5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, 16);
  c.quadraticCurveTo(-4, -6, 0, -26);
  c.stroke();
  leaf(-19, -6, 10, 20, -0.75, "#15803d");
  leaf(19, -6, 10, 20, 0.75, "#15803d");
  leaf(-11, -22, 9, 18, -0.4, "#16a34a");
  leaf(12, -24, 9, 18, 0.45, "#16a34a");
  leaf(0, -30, 8, 17, 0, "#22c55e");

  const pot = c.createLinearGradient(-20, 14, 20, 48);
  pot.addColorStop(0, "#e08a45");
  pot.addColorStop(1, "#b45309");
  c.beginPath();
  c.moveTo(-20, 16);
  c.lineTo(20, 16);
  c.lineTo(15, 46);
  c.lineTo(-15, 46);
  c.closePath();
  c.fillStyle = pot;
  c.fill();
  c.strokeStyle = "rgba(120,53,15,.4)";
  c.lineWidth = 1.5;
  c.stroke();
  rr(c, -23, 11, 46, 9, 4);
  c.fillStyle = "#f0a35a";
  c.fill();
  c.strokeStyle = "rgba(120,53,15,.35)";
  c.stroke();
  c.restore();
}

const signLogo = new Image();
signLogo.src = new URL("./assets/st-centauro-emblem.png", import.meta.url).href;

function drawSign(c, projectName) {
  const company = "ST Centauro C.A";
  const tagline = "SOLUCIONES TECNOLÓGICAS C.A.";
  const subtitle = `${projectName && projectName.trim() ? projectName.trim() : "ST Centauro"} · OFICINA AGENTES STC`.toUpperCase();
  const x = 710;
  const y = 10;
  const w = 500;
  const h = 82;
  const cy = y + h / 2;

  c.save();
  c.shadowColor = "rgba(0,0,0,.35)";
  c.shadowBlur = 20;
  c.shadowOffsetY = 7;
  rr(c, x, y, w, h, 20);
  const glass = c.createLinearGradient(0, y, 0, y + h);
  glass.addColorStop(0, "rgba(255,255,255,.14)");
  glass.addColorStop(1, "rgba(255,255,255,.04)");
  c.fillStyle = glass;
  c.fill();
  c.restore();
  rr(c, x, y, w, h, 20);
  c.strokeStyle = "rgba(255,255,255,.22)";
  c.lineWidth = 1.6;
  c.stroke();

  c.textAlign = "center";
  c.textBaseline = "middle";

  const logoReady = signLogo.complete && signLogo.naturalWidth > 0;
  if (logoReady) {
    // logo de la empresa: emblema del centauro
    const emblemH = 62;
    const emblemW = (signLogo.naturalWidth / signLogo.naturalHeight) * emblemH;
    const emblemX = x + 22;
    c.save();
    c.shadowColor = "rgba(56,189,248,.55)";
    c.shadowBlur = 16;
    c.drawImage(signLogo, emblemX, cy - emblemH / 2, emblemW, emblemH);
    c.restore();

    const dividerX = emblemX + emblemW + 18;
    c.strokeStyle = "rgba(255,255,255,.14)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(dividerX, y + 16);
    c.lineTo(dividerX, y + h - 16);
    c.stroke();

    const left = dividerX + 12;
    const right = x + w - 16;
    const center = (left + right) / 2;

    // nombre de la empresa
    c.fillStyle = "#f8fafc";
    c.font = `800 22px ${FONT}`;
    c.fillText(fitText(c, company, right - left), center, y + 21);

    // lema de la empresa
    c.fillStyle = "rgba(147,197,253,.95)";
    c.font = `700 9px ${FONT}`;
    c.letterSpacing = "1.3px";
    c.fillText(tagline, center + 0.65, y + 38.5);
    c.letterSpacing = "0px";

    // proyecto activo + subtítulo
    c.fillStyle = "rgba(226,232,240,.94)";
    c.font = `700 11.5px ${FONT}`;
    c.fillText(fitText(c, subtitle, right - left), center, y + 55.5);

    // puntos de colores
    const colors = AGENT_ORDER.map((id) => AGENTS[id].color);
    colors.forEach((color, index) => {
      const dx = center - ((colors.length - 1) * 7.5) + index * 15;
      c.beginPath();
      c.arc(dx, y + 71, 2.6, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    });
    return;
  }

  // respaldo mientras carga el emblema
  const center = x + w / 2;
  c.fillStyle = "#f8fafc";
  c.font = `800 22px ${FONT}`;
  c.fillText(company, center, y + 25);

  c.fillStyle = "rgba(226,232,240,.92)";
  c.font = `700 11.5px ${FONT}`;
  c.fillText(fitText(c, subtitle, w - 44), center, y + 50);

  const colors = AGENT_ORDER.map((id) => AGENTS[id].color);
  colors.forEach((color, index) => {
    const dx = center - ((colors.length - 1) * 7.5) + index * 15;
    c.beginPath();
    c.arc(dx, y + 67, 2.6, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  });
}

function drawClockBase(c) {
  c.beginPath();
  c.arc(CLOCK.x, CLOCK.y + 2, CLOCK.r + 4, 0, Math.PI * 2);
  c.fillStyle = "rgba(0,0,0,.35)";
  c.fill();
  c.beginPath();
  c.arc(CLOCK.x, CLOCK.y, CLOCK.r + 4, 0, Math.PI * 2);
  c.fillStyle = "#0f172a";
  c.fill();
  c.beginPath();
  c.arc(CLOCK.x, CLOCK.y, CLOCK.r, 0, Math.PI * 2);
  c.fillStyle = "#f8fafc";
  c.fill();
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const inner = i % 3 === 0 ? CLOCK.r - 8 : CLOCK.r - 5;
    c.strokeStyle = i % 3 === 0 ? "#0f172a" : "#94a3b8";
    c.lineWidth = i % 3 === 0 ? 2 : 1.2;
    c.beginPath();
    c.moveTo(CLOCK.x + Math.cos(angle) * inner, CLOCK.y + Math.sin(angle) * inner);
    c.lineTo(CLOCK.x + Math.cos(angle) * (CLOCK.r - 2.5), CLOCK.y + Math.sin(angle) * (CLOCK.r - 2.5));
    c.stroke();
  }
}

function drawCredenza(c) {
  const { x, y, w } = CREDENZA;
  c.fillStyle = "rgba(15,23,42,.18)";
  c.beginPath();
  c.ellipse(x + w / 2, y + 62, w / 2 + 12, 10, 0, 0, Math.PI * 2);
  c.fill();

  const body = c.createLinearGradient(0, y + 12, 0, y + 54);
  body.addColorStop(0, "#9a6b45");
  body.addColorStop(1, "#7a5232");
  rr(c, x + 4, y + 14, w - 8, 40, 8);
  c.fillStyle = body;
  c.fill();
  c.strokeStyle = "#5f3f27";
  c.lineWidth = 1.5;
  c.stroke();
  c.strokeStyle = "rgba(40,24,12,.45)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(x + w / 2, y + 18);
  c.lineTo(x + w / 2, y + 50);
  c.stroke();
  c.fillStyle = "#f1d7b0";
  c.beginPath();
  c.arc(x + w / 2 - 12, y + 34, 2.2, 0, Math.PI * 2);
  c.arc(x + w / 2 + 12, y + 34, 2.2, 0, Math.PI * 2);
  c.fill();

  const top = c.createLinearGradient(0, y + 2, 0, y + 18);
  top.addColorStop(0, "#fbf3e6");
  top.addColorStop(1, "#ecdfca");
  rr(c, x, y + 2, w, 16, 7);
  c.fillStyle = top;
  c.fill();
  c.strokeStyle = "#c9b18f";
  c.lineWidth = 1.5;
  c.stroke();

  // cafetera
  c.fillStyle = "rgba(15,23,42,.2)";
  c.beginPath();
  c.ellipse(x + 58, y + 5, 27, 4, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, x + 34, y - 26, 50, 30, 7);
  c.fillStyle = "#1e293b";
  c.fill();
  c.strokeStyle = "#0f172a";
  c.lineWidth = 1.5;
  c.stroke();
  rr(c, x + 39, y - 8, 40, 9, 3);
  c.fillStyle = "#0f172a";
  c.fill();
  c.beginPath();
  c.arc(x + 46, y - 18, 2.4, 0, Math.PI * 2);
  c.fillStyle = "#ef4444";
  c.fill();
  c.beginPath();
  c.arc(x + 54, y - 18, 2.4, 0, Math.PI * 2);
  c.fillStyle = "#22c55e";
  c.fill();
  rr(c, x + 64, y - 21, 14, 8, 2);
  c.fillStyle = "#334155";
  c.fill();
  rr(c, x + 53, y - 2, 12, 7, 2);
  c.fillStyle = "#f8fafc";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1;
  c.stroke();

  // tazas
  for (let i = 0; i < 3; i++) {
    const cx = x + 108 + i * 18;
    rr(c, cx, y - 6, 13, 12, 3);
    c.fillStyle = ["#ffffff", "#fde68a", "#bfdbfe"][i];
    c.fill();
    c.strokeStyle = "#cbd5e1";
    c.stroke();
    c.beginPath();
    c.arc(cx + 14, y + 0, 3.5, -Math.PI / 2, Math.PI / 2);
    c.stroke();
  }

  // plantita
  rr(c, x + 162, y - 10, 18, 16, 3);
  c.fillStyle = "#e08a45";
  c.fill();
  c.fillStyle = "#22c55e";
  c.beginPath();
  c.ellipse(x + 166, y - 16, 4, 8, -0.5, 0, Math.PI * 2);
  c.ellipse(x + 176, y - 16, 4, 8, 0.5, 0, Math.PI * 2);
  c.ellipse(x + 171, y - 22, 4, 9, 0, 0, Math.PI * 2);
  c.fill();
}

function drawRackBase(c) {
  const { x, y, w, h } = RACK;
  c.fillStyle = "rgba(15,23,42,.2)";
  c.beginPath();
  c.ellipse(x + w / 2, y + h + 4, w / 2 + 8, 9, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, x, y, w, h, 10);
  const cabinet = c.createLinearGradient(0, y, 0, y + h);
  cabinet.addColorStop(0, "#243149");
  cabinet.addColorStop(1, "#0f172a");
  c.fillStyle = cabinet;
  c.fill();
  c.strokeStyle = "#0b1220";
  c.lineWidth = 2;
  c.stroke();
  rr(c, x + 4, y + 4, w - 8, h - 8, 7);
  c.strokeStyle = "rgba(148,163,184,.25)";
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = "#93c5fd";
  c.font = `700 9.5px ${FONT}`;
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillText("ST CENTAURO · API", x + 12, y + 15);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      rr(c, x + 12 + col * 50, y + 25 + row * 12, 40, 9, 2);
      c.fillStyle = "rgba(255,255,255,.05)";
      c.fill();
      c.strokeStyle = "rgba(148,163,184,.18)";
      c.lineWidth = 1;
      c.stroke();
    }
  }
}

function drawFloor(c) {
  const top = 104;
  const floor = c.createLinearGradient(0, top, 0, H);
  floor.addColorStop(0, "#f4ebdd");
  floor.addColorStop(1, "#e3d3bc");
  c.fillStyle = floor;
  c.fillRect(0, top, W, H - top);

  c.save();
  c.beginPath();
  c.rect(0, top, W, H - top);
  c.clip();
  const plankH = 52;
  for (let row = 0; row < 22; row++) {
    const y0 = top + row * plankH;
    if (row % 2 === 1) {
      c.fillStyle = "rgba(120,90,58,.035)";
      c.fillRect(0, y0, W, plankH);
    }
    c.fillStyle = "rgba(120,90,58,.05)";
    c.beginPath();
    c.ellipse((row * 271 + 130) % W, y0 + plankH * 0.5, 112, 3.6, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(120,88,55,.18)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(0, y0 + plankH);
    c.lineTo(W, y0 + plankH);
    c.stroke();
    const offset = (row % 2 ? 104 : 0) + ((row * 61) % 82);
    for (let x = offset; x < W + 220; x += 210) {
      c.beginPath();
      c.moveTo(x, y0);
      c.lineTo(x, y0 + plankH);
      c.stroke();
    }
  }

  // luz cálida que entra por las ventanas
  const beam = (x0, x1, tx0, tx1, alpha) => {
    const gradient = c.createLinearGradient(x0, top, tx0, 430);
    gradient.addColorStop(0, `rgba(255,248,220,${alpha})`);
    gradient.addColorStop(1, "rgba(255,248,220,0)");
    c.fillStyle = gradient;
    c.beginPath();
    c.moveTo(x0, top);
    c.lineTo(x1, top);
    c.lineTo(tx1, 430);
    c.lineTo(tx0, 430);
    c.closePath();
    c.fill();
  };
  beam(70, 306, 170, 520, 0.26);
  beam(1614, 1850, 1400, 1760, 0.2);
  c.restore();
}

/* ---------- Piezas del mapa 2D ampliado ---------- */
function drawGlassPanel(c, x, y, w, h) {
  const radius = Math.min(8, Math.min(w, h) / 3);
  c.save();
  rr(c, x, y, w, h, radius);
  const glass = c.createLinearGradient(x, y, x + w, y + h);
  glass.addColorStop(0, "rgba(196,228,255,.34)");
  glass.addColorStop(0.5, "rgba(160,210,250,.18)");
  glass.addColorStop(1, "rgba(196,228,255,.3)");
  c.fillStyle = glass;
  c.fill();
  c.save();
  rr(c, x, y, w, h, radius);
  c.clip();
  if (h >= 60) {
    c.fillStyle = "rgba(255,255,255,.26)";
    c.fillRect(x, y + h * 0.56, w, Math.max(5, h * 0.055));
  }
  c.strokeStyle = "rgba(255,255,255,.32)";
  c.lineWidth = 3;
  const span = w + h;
  for (const off of [0.24, 0.42, 0.66]) {
    c.beginPath();
    c.moveTo(x + span * off - h * 0.55, y + h);
    c.lineTo(x + span * off, y);
    c.stroke();
  }
  c.restore();
  rr(c, x, y, w, h, radius);
  c.strokeStyle = "rgba(255,255,255,.6)";
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

function drawGlassFrame(c, x, y, w, h, r = 5) {
  rr(c, x, y, w, h, r);
  c.fillStyle = "#243656";
  c.fill();
}

function drawWaterCooler2D(c, x, y) {
  c.save();
  c.fillStyle = "rgba(15,23,42,.16)";
  c.beginPath();
  c.ellipse(x, y + 4, 26, 6, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, x - 20, y - 62, 40, 66, 7);
  const body = c.createLinearGradient(x - 20, 0, x + 20, 0);
  body.addColorStop(0, "#f1f5f9");
  body.addColorStop(1, "#cbd5e1");
  c.fillStyle = body;
  c.fill();
  c.strokeStyle = "#94a3b8";
  c.lineWidth = 1.4;
  c.stroke();
  rr(c, x - 12, y - 50, 24, 12, 3);
  c.fillStyle = "#334155";
  c.fill();
  c.beginPath();
  c.arc(x - 7, y - 44, 2.4, 0, Math.PI * 2);
  c.fillStyle = "#38bdf8";
  c.fill();
  c.beginPath();
  c.arc(x + 7, y - 44, 2.4, 0, Math.PI * 2);
  c.fillStyle = "#ef4444";
  c.fill();
  rr(c, x - 15, y - 104, 30, 44, 10);
  const bottle = c.createLinearGradient(x - 15, y - 104, x + 15, y - 60);
  bottle.addColorStop(0, "rgba(186,230,253,.95)");
  bottle.addColorStop(1, "rgba(56,189,248,.7)");
  c.fillStyle = bottle;
  c.fill();
  c.strokeStyle = "rgba(56,189,248,.8)";
  c.lineWidth = 1.4;
  c.stroke();
  rr(c, x - 8, y - 108, 16, 8, 3);
  c.fillStyle = "#38bdf8";
  c.fill();
  c.restore();
}

/* ---------- Variantes de planta y mini cuadros para las oficinas 2D ---------- */
function drawPlant2D(c, x, y, scale, type = "monstera") {
  if (!type || type === "monstera") {
    drawPlant(c, x, y, scale);
    return;
  }
  if (type === "ninguna") return;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const pot = () => {
    c.fillStyle = "rgba(15,23,42,.14)";
    c.beginPath();
    c.ellipse(0, 46, 26, 7, 0, 0, Math.PI * 2);
    c.fill();
    const g = c.createLinearGradient(-20, 14, 20, 48);
    g.addColorStop(0, "#e08a45");
    g.addColorStop(1, "#b45309");
    c.beginPath();
    c.moveTo(-20, 16);
    c.lineTo(20, 16);
    c.lineTo(15, 46);
    c.lineTo(-15, 46);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "rgba(120,53,15,.4)";
    c.lineWidth = 1.5;
    c.stroke();
    rr(c, -23, 11, 46, 9, 4);
    c.fillStyle = "#f0a35a";
    c.fill();
    c.strokeStyle = "rgba(120,53,15,.35)";
    c.stroke();
  };
  if (type === "cactus") {
    pot();
    const g = c.createLinearGradient(-14, 0, 14, 0);
    g.addColorStop(0, "#16a34a");
    g.addColorStop(0.5, "#4ade80");
    g.addColorStop(1, "#15803d");
    rr(c, -14, -48, 28, 62, 14);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "#166534";
    c.lineWidth = 1.5;
    c.stroke();
    rr(c, -30, -28, 16, 10, 5);
    c.fillStyle = "#22c55e";
    c.fill();
    c.stroke();
    rr(c, -30, -48, 10, 26, 5);
    c.fillStyle = "#22c55e";
    c.fill();
    c.stroke();
    rr(c, 14, -22, 16, 10, 5);
    c.fillStyle = "#22c55e";
    c.fill();
    c.stroke();
    rr(c, 20, -40, 10, 24, 5);
    c.fillStyle = "#22c55e";
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -52, 8, 0, Math.PI * 2);
    c.fillStyle = "#f472b6";
    c.fill();
    c.beginPath();
    c.arc(4, -57, 4.5, 0, Math.PI * 2);
    c.fillStyle = "#fbcfe8";
    c.fill();
  } else if (type === "helecho") {
    pot();
    for (let i = 0; i < 9; i++) {
      const a = -1.15 + (i / 8) * 2.3;
      c.save();
      c.translate(Math.sin(a) * 10, 8);
      c.rotate(a * 0.75);
      const len = 62 - Math.abs(a) * 14;
      c.beginPath();
      c.ellipse(0, -len / 2, 7.5, len / 2, 0, 0, Math.PI * 2);
      c.fillStyle = i % 2 ? "#16a34a" : "#22c55e";
      c.fill();
      c.strokeStyle = "rgba(20,83,45,.35)";
      c.lineWidth = 1.2;
      c.stroke();
      c.restore();
    }
  } else if (type === "bambu") {
    pot();
    const stalks = [
      [-10, 118],
      [4, 96],
      [14, 130],
    ];
    stalks.forEach(([sx, h], i) => {
      rr(c, sx - 4, 12 - h, 8, h, 4);
      c.fillStyle = i % 2 ? "#16a34a" : "#22c55e";
      c.fill();
      c.strokeStyle = "#166534";
      c.lineWidth = 1.2;
      c.stroke();
      c.strokeStyle = "rgba(20,83,45,.5)";
      for (let k = 1; k < 4; k++) {
        const yy = 12 - h + (h * k) / 4;
        c.beginPath();
        c.moveTo(sx - 4, yy);
        c.lineTo(sx + 4, yy);
        c.stroke();
      }
      for (let k = 0; k < 2; k++) {
        c.save();
        c.translate(sx, 12 - h + 12 + k * 22);
        c.rotate((i % 2 ? -1 : 1) * (0.7 + k * 0.25));
        c.beginPath();
        c.ellipse(13, 0, 14, 4.5, 0, 0, Math.PI * 2);
        c.fillStyle = k % 2 ? "#4ade80" : "#22c55e";
        c.fill();
        c.restore();
      }
    });
  } else if (type === "bonsai") {
    c.fillStyle = "rgba(15,23,42,.14)";
    c.beginPath();
    c.ellipse(0, 40, 38, 7, 0, 0, Math.PI * 2);
    c.fill();
    rr(c, -34, 8, 68, 22, 7);
    const potG = c.createLinearGradient(0, 8, 0, 30);
    potG.addColorStop(0, "#e08a45");
    potG.addColorStop(1, "#b45309");
    c.fillStyle = potG;
    c.fill();
    c.strokeStyle = "rgba(120,53,15,.4)";
    c.lineWidth = 1.5;
    c.stroke();
    rr(c, -29, 10, 58, 6, 3);
    c.fillStyle = "#5b3a24";
    c.fill();
    c.strokeStyle = "#6b4526";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-6, 10);
    c.quadraticCurveTo(-14, -12, 2, -30);
    c.stroke();
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(0, -22);
    c.quadraticCurveTo(16, -28, 24, -38);
    c.stroke();
    c.beginPath();
    c.moveTo(-2, -16);
    c.quadraticCurveTo(-18, -24, -24, -34);
    c.stroke();
    for (const [cx2, cy2, rx, ry, col] of [
      [-22, -42, 20, 11, "#15803d"],
      [2, -42, 24, 12, "#22c55e"],
      [24, -42, 18, 10, "#16a34a"],
    ]) {
      c.beginPath();
      c.ellipse(cx2, cy2, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
      c.strokeStyle = "rgba(20,83,45,.4)";
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  c.restore();
}

function drawMiniArt2D(c, cx, cy, art, color) {
  const w = 42;
  const h = 48;
  const x = cx - w / 2;
  const y = cy - h / 2;
  c.save();
  c.shadowColor = "rgba(2,6,23,.3)";
  c.shadowBlur = 8;
  c.shadowOffsetY = 3;
  rr(c, x - 3, y - 3, w + 6, h + 6, 6);
  c.fillStyle = "#5e3d22";
  c.fill();
  c.shadowColor = "transparent";
  c.save();
  rr(c, x, y, w, h, 4);
  c.clip();
  if (art === "paisaje") {
    const sky = c.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, "#2563eb");
    sky.addColorStop(0.6, "#7dd3fc");
    sky.addColorStop(1, "#fde68a");
    c.fillStyle = sky;
    c.fillRect(x, y, w, h);
    c.fillStyle = "#fff7d6";
    c.beginPath();
    c.arc(x + w - 11, y + 12, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#0f766e";
    c.beginPath();
    c.moveTo(x, y + h);
    c.lineTo(x + 13, y + 24);
    c.lineTo(x + 27, y + h);
    c.closePath();
    c.fill();
    c.fillStyle = "#115e59";
    c.beginPath();
    c.moveTo(x + 14, y + h);
    c.lineTo(x + 30, y + 20);
    c.lineTo(x + w, y + h);
    c.closePath();
    c.fill();
  } else if (art === "espacio") {
    const bg = c.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, "#0b1030");
    bg.addColorStop(1, "#312e81");
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    c.fillStyle = withAlpha(color, 0.95);
    c.beginPath();
    c.arc(x + w / 2, y + h / 2, 10, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(226,232,240,.8)";
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(x + w / 2, y + h / 2, 17, 5, -0.4, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.85)";
    for (const [sx, sy] of [[8, 9], [32, 12], [12, 38], [33, 36]]) c.fillRect(x + sx, y + sy, 2, 2);
  } else if (art === "codigo") {
    c.fillStyle = "#0b1220";
    c.fillRect(x, y, w, h);
    const tones = [color, "#7dd3fc", "#86efac", "#fbbf24"];
    for (let i = 0; i < 5; i++) {
      rr(c, x + 6 + (i % 2) * 5, y + 10 + i * 7, (w - 18) * (0.75 - (i % 3) * 0.15), 3.5, 1.8);
      c.fillStyle = tones[i % tones.length];
      c.fill();
    }
  } else if (art === "cafe") {
    const bg = c.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, "#faf5ec");
    bg.addColorStop(1, "#ead9c0");
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    c.fillStyle = color;
    rr(c, x + 9, y + 23, 24, 16, 4);
    c.fill();
    c.fillStyle = "#ffffff";
    rr(c, x + 7, y + 20, 28, 5, 2.5);
    c.fill();
    c.strokeStyle = "rgba(120,113,108,.65)";
    c.lineWidth = 2;
    c.lineCap = "round";
    for (const dx of [-5, 0, 5]) {
      c.beginPath();
      c.moveTo(x + 21 + dx, y + 16);
      c.quadraticCurveTo(x + 18 + dx, y + 11, x + 21 + dx, y + 7);
      c.stroke();
    }
  } else if (art === "frase") {
    const bg = c.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, "#101d3a");
    bg.addColorStop(1, withAlpha(color, 0.75));
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    c.fillStyle = color;
    c.font = `900 34px Georgia, serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("“", x + w / 2, y + 14);
    for (const [ly, ratio] of [[30, 0.8], [37, 0.62], [44, 0.7]]) {
      rr(c, x + 7, y + ly - 6, (w - 14) * ratio, 3.2, 1.6);
      c.fillStyle = "rgba(248,250,252,.88)";
      c.fill();
    }
  } else {
    c.fillStyle = "#0e1b36";
    c.fillRect(x, y, w, h);
    const bg = c.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, withAlpha(color, 0.65));
    bg.addColorStop(1, "rgba(14,27,54,.9)");
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    c.fillStyle = color;
    rr(c, x + 7, y + 8, 14, 3, 1.5);
    c.fill();
    c.fillStyle = "#f8fafc";
    rr(c, x + 7, y + 18, 28, 4, 2);
    c.fill();
    rr(c, x + 7, y + 26, 20, 4, 2);
    c.fill();
    c.fillStyle = "rgba(186,214,255,.88)";
    rr(c, x + 7, y + 36, 16, 3, 1.5);
    c.fill();
  }
  c.restore();
  rr(c, x, y, w, h, 4);
  c.strokeStyle = "rgba(255,255,255,.35)";
  c.lineWidth = 1.2;
  c.stroke();
  c.restore();
}

function drawPlaque2D(c, centerX, y, label, color, width = 170) {
  const x = centerX - width / 2;
  c.save();
  c.shadowColor = "rgba(2,6,23,.35)";
  c.shadowBlur = 8;
  c.shadowOffsetY = 2;
  rr(c, x, y, width, 26, 13);
  c.fillStyle = "rgba(7,15,32,.84)";
  c.fill();
  c.restore();
  rr(c, x, y, width, 26, 13);
  c.strokeStyle = "rgba(190,220,255,.42)";
  c.lineWidth = 1.4;
  c.stroke();
  c.beginPath();
  c.arc(x + 17, y + 13, 4.5, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  c.fillStyle = "#f1f5f9";
  c.font = `800 12px ${FONT}`;
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillText(fitText(c, label, width - 38), x + 28, y + 13.5);
}

function drawOfficeChair(c, x, y) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(15,23,42,.14)";
  c.beginPath();
  c.ellipse(0, 22, 26, 6, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, -21, -10, 42, 34, 12);
  c.fillStyle = "#2f4568";
  c.fill();
  rr(c, -17, -7, 34, 22, 9);
  c.fillStyle = "#3c567f";
  c.fill();
  c.restore();
}

function drawOfficesStatic(c) {
  const styles = serverState.officeStyles || {};
  // Fondo de cada oficina (alfombra clara con borde del tema elegido)
  for (const cell of OFFICE_CELLS) {
    const cfg = AGENTS[cell.agent];
    const style = resolveOfficeStyle(styles[cell.agent]);
    const accent = officeStyleColor(style, cfg.color);
    const w = cell.x1 - cell.x0 - 16;
    rr(c, cell.x0 + 8, cell.y0 + 6, w, 188, 16);
    const floor = c.createLinearGradient(0, cell.y0, 0, cell.y1);
    floor.addColorStop(0, "#eef2f8");
    floor.addColorStop(1, "#dbe3ee");
    c.fillStyle = floor;
    c.fill();
    const glow = c.createLinearGradient(cell.x0, 0, cell.x1, 0);
    glow.addColorStop(0, withAlpha(accent, 0.2));
    glow.addColorStop(0.5, withAlpha(accent, 0.03));
    glow.addColorStop(1, withAlpha(accent, 0.2));
    rr(c, cell.x0 + 8, cell.y0 + 6, w, 188, 16);
    c.fillStyle = glow;
    c.fill();
    rr(c, cell.x0 + 8, cell.y0 + 6, w, 188, 16);
    c.strokeStyle = withAlpha(accent, 0.6);
    c.lineWidth = 2.4;
    c.stroke();
    rr(c, cell.x0 + 20, cell.y0 + 18, w - 24, 164, 11);
    c.strokeStyle = "rgba(255,255,255,.65)";
    c.lineWidth = 1.4;
    c.stroke();
    const plantX = cell.side === "left" ? cell.x0 + 42 : cell.x1 - 42;
    drawPlant2D(c, plantX, cell.y1 - 34, 0.4, style.plant);
    const artX = cell.side === "left" ? cell.x1 - 42 : cell.x0 + 42;
    drawMiniArt2D(c, artX, cell.y0 + 46, style.art, accent);
  }

  // Particiones horizontales de vidrio entre oficinas y al frente
  for (const side of ["left", "right"]) {
    const cells = OFFICE_CELLS.filter((cell) => cell.side === side);
    const x0 = cells[0].x0;
    const x1 = cells[0].x1;
    for (const y of [372, 572, 772, 972, 1172]) {
      drawGlassFrame(c, x0 + 4, y - 6, x1 - x0 - 8, 12, 5);
      drawGlassPanel(c, x0 + 8, y - 4, x1 - x0 - 16, 8);
      for (const px of [x0 + 6, (x0 + x1) / 2 - 3, x1 - 12]) {
        rr(c, px, y - 8, 6, 16, 2);
        c.fillStyle = "#243656";
        c.fill();
      }
    }

    // Vidrio al pasillo con hueco de puerta cerca del frente
    const gx = side === "left" ? x1 - 10 : x0 - 2;
    for (const cell of cells) {
      const topY = cell.y0 + 6;
      const doorTop = cell.y1 - 46;
      const bottomY = cell.y1 - 6;
      drawGlassFrame(c, gx - 1, topY - 4, 14, 8, 3);
      drawGlassFrame(c, gx - 1, bottomY - 3, 14, 7, 3);
      drawGlassPanel(c, gx + 1, topY + 3, 10, doorTop - topY - 3);
      for (const py of [cell.y0 + 4, doorTop - 5, bottomY - 6]) {
        rr(c, gx, py, 12, 12, 3);
        c.fillStyle = "#243656";
        c.fill();
      }
      drawGlassPanel(c, gx + 1, doorTop + 6, 10, bottomY - doorTop - 12);
    }
  }

  // Placas con nombre y rol montadas sobre la partición de vidrio superior de cada oficina
  for (const cell of OFFICE_CELLS) {
    const cfg = AGENTS[cell.agent];
    const style = resolveOfficeStyle(styles[cell.agent]);
    const accent = officeStyleColor(style, cfg.color);
    drawPlaque2D(c, (cell.x0 + cell.x1) / 2, cell.y0 - 13, `${cfg.label} · ${cfg.role}`, accent, 286);
  }
}

function drawConferenceStatic(c) {
  const { x0, x1, y0, y1 } = CONF_ROOM;
  c.save();
  c.shadowColor = "rgba(15,23,42,.25)";
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  rr(c, x0, y0, x1 - x0, y1 - y0, 16);
  c.fillStyle = "#e7edf6";
  c.fill();
  c.restore();
  rr(c, x0, y0, x1 - x0, y1 - y0, 16);
  const floor = c.createLinearGradient(0, y0, 0, y1);
  floor.addColorStop(0, "#eef3fa");
  floor.addColorStop(1, "#d6e0ee");
  c.fillStyle = floor;
  c.fill();
  c.save();
  rr(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, 14);
  c.clip();
  c.strokeStyle = "rgba(100,116,139,.09)";
  c.lineWidth = 1.2;
  for (let gx = x0 + 40; gx < x1; gx += 40) {
    c.beginPath();
    c.moveTo(gx, y0);
    c.lineTo(gx, y1);
    c.stroke();
  }
  for (let gy = y0 + 40; gy < y1; gy += 40) {
    c.beginPath();
    c.moveTo(x0, gy);
    c.lineTo(x1, gy);
    c.stroke();
  }
  c.restore();
  rr(c, x0, y0, x1 - x0, y1 - y0, 16);
  c.strokeStyle = "rgba(148,163,184,.4)";
  c.lineWidth = 2;
  c.stroke();

  // Alfombra de la sala
  rr(c, 668, 216, 584, 176, 20);
  const rug = c.createLinearGradient(0, 216, 0, 392);
  rug.addColorStop(0, "#1b3763");
  rug.addColorStop(1, "#10264a");
  c.fillStyle = rug;
  c.fill();
  rr(c, 668, 216, 584, 176, 20);
  c.strokeStyle = "rgba(96,165,250,.55)";
  c.lineWidth = 2.4;
  c.stroke();
  rr(c, 680, 228, 560, 152, 14);
  c.strokeStyle = "rgba(147,197,253,.28)";
  c.lineWidth = 1.4;
  c.setLineDash([9, 8]);
  c.stroke();
  c.setLineDash([]);

  // Pantalla (marco); el contenido se dibuja en cada frame
  const sc = CONF_SCREEN;
  c.save();
  c.shadowColor = "rgba(2,6,23,.45)";
  c.shadowBlur = 16;
  c.shadowOffsetY = 5;
  rr(c, sc.x - 7, sc.y - 7, sc.w + 14, sc.h + 14, 12);
  c.fillStyle = "#0f172a";
  c.fill();
  c.restore();
  rr(c, sc.x - 7, sc.y - 7, sc.w + 14, sc.h + 14, 12);
  c.strokeStyle = "#1e293b";
  c.lineWidth = 2;
  c.stroke();
  rr(c, sc.x, sc.y, sc.w, sc.h, 8);
  c.fillStyle = "#0a1730";
  c.fill();

  // Sillas alrededor de la mesa
  for (const seat of CONF_SEATS) drawOfficeChair(c, seat.x, seat.y);

  // Mesa larga
  c.fillStyle = "rgba(5,10,25,.28)";
  rr(c, 744, 278, 436, 80, 26);
  c.fill();
  rr(c, 738, 262, 444, 82, 26);
  const wood = c.createLinearGradient(0, 262, 0, 344);
  wood.addColorStop(0, "#fbf0da");
  wood.addColorStop(0.6, "#f0d6aa");
  wood.addColorStop(1, "#ddb279");
  c.fillStyle = wood;
  c.fill();
  c.strokeStyle = "#c1935a";
  c.lineWidth = 2.6;
  c.stroke();
  rr(c, 752, 272, 416, 62, 18);
  c.strokeStyle = "rgba(255,255,255,.5)";
  c.lineWidth = 1.6;
  c.stroke();

  // Objetos de la mesa
  c.save();
  c.translate(846, 284);
  c.rotate(-0.06);
  rr(c, 0, 0, 44, 28, 4);
  c.fillStyle = "#1e293b";
  c.fill();
  rr(c, 3, 3, 38, 19, 2);
  const scr = c.createLinearGradient(3, 3, 41, 22);
  scr.addColorStop(0, "#0ea5e9");
  scr.addColorStop(1, "#6366f1");
  c.fillStyle = scr;
  c.fill();
  c.restore();
  c.save();
  c.translate(1046, 290);
  c.rotate(0.12);
  rr(c, 0, 0, 30, 21, 4);
  c.fillStyle = "#0f172a";
  c.fill();
  rr(c, 3, 3, 24, 15, 2);
  c.fillStyle = "#38bdf8";
  c.fill();
  c.restore();
  c.beginPath();
  c.arc(994, 300, 6, 0, Math.PI * 2);
  c.fillStyle = "#bfe6ff";
  c.fill();
  c.strokeStyle = "#38bdf8";
  c.lineWidth = 1.4;
  c.stroke();
  for (const [mx, my, color] of [[922, 318, "#ffffff"], [1010, 322, "#fde68a"], [1100, 306, "#fecdd3"]]) {
    c.beginPath();
    c.arc(mx, my, 6.5, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 1.4;
    c.stroke();
    c.beginPath();
    c.arc(mx + 7, my, 3.2, -Math.PI / 2, Math.PI / 2);
    c.stroke();
    c.beginPath();
    c.arc(mx, my, 3.6, 0, Math.PI * 2);
    c.fillStyle = "#92400e";
    c.fill();
  }
  drawPlant(c, 790, 326, 0.22);
  c.save();
  c.translate(1128, 288);
  c.rotate(0.08);
  rr(c, 0, 0, 34, 22, 3);
  c.fillStyle = "#ffffff";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.2;
  c.stroke();
  c.fillStyle = "rgba(100,116,139,.4)";
  c.fillRect(5, 6, 20, 2);
  c.fillRect(5, 11, 24, 2);
  c.fillRect(5, 16, 12, 2);
  c.restore();

  // Vidrio lateral izquierdo y derecho
  for (const gx of [x0 - 2, x1 - 11]) {
    drawGlassFrame(c, gx - 2, y0 - 4, 15, 8, 3);
    drawGlassFrame(c, gx - 2, y1 - 2, 15, 8, 3);
    drawGlassPanel(c, gx + 1, y0 + 4, 9, y1 - y0 - 8);
    for (const py of [y0 - 2, (y0 + y1) / 2 - 5, y1 - 8]) {
      rr(c, gx, py, 11, 11, 3);
      c.fillStyle = "#243656";
      c.fill();
    }
  }
  // Vidrio frontal con hueco de puerta central
  const doorA = 886;
  const doorB = 1034;
  const frontY = y1 - 12;
  drawGlassFrame(c, x0 - 2, frontY - 3, doorA - x0 + 2, 8, 3);
  drawGlassFrame(c, doorB, frontY - 3, x1 - doorB + 2, 8, 3);
  drawGlassPanel(c, x0 + 4, frontY, doorA - x0 - 8, 10);
  drawGlassPanel(c, doorB + 4, frontY, x1 - doorB - 8, 10);
  for (const px of [x0 - 2, doorA - 5, doorB - 5, x1 - 9]) {
    rr(c, px, frontY - 5, 12, 16, 3);
    c.fillStyle = "#243656";
    c.fill();
  }
  drawGlassFrame(c, x0 - 2, y1 - 18, x1 - x0 + 4, 6, 3);

  // Cartel de la sala
  const plaque = "ST CENTAURO · SALA DE CONFERENCIAS";
  c.font = `800 11.5px ${FONT}`;
  const pw = c.measureText(plaque).width + 34;
  rr(c, 960 - pw / 2, 460, pw, 26, 13);
  c.fillStyle = "rgba(7,15,32,.86)";
  c.fill();
  rr(c, 960 - pw / 2, 460, pw, 26, 13);
  c.strokeStyle = "rgba(190,220,255,.45)";
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = "#93c5fd";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(plaque, 960, 473.5);

  // Plantas en las esquinas internas de la sala
  drawPlant(c, x0 + 38, y1 - 44, 0.42);
  drawPlant(c, x1 - 38, y1 - 44, 0.42);
}

function drawRugAndTable(c) {
  const rugX = 744;
  const rugY = 490;
  const rugW = 432;
  const rugH = 240;
  c.save();
  c.shadowColor = "rgba(15,23,42,.32)";
  c.shadowBlur = 20;
  c.shadowOffsetY = 7;
  rr(c, rugX, rugY, rugW, rugH, 32);
  const rug = c.createLinearGradient(0, rugY, 0, rugY + rugH);
  rug.addColorStop(0, "#273f70");
  rug.addColorStop(1, "#1b2b50");
  c.fillStyle = rug;
  c.fill();
  c.restore();
  rr(c, rugX, rugY, rugW, rugH, 32);
  c.strokeStyle = "rgba(96,165,250,.48)";
  c.lineWidth = 2.5;
  c.stroke();
  rr(c, rugX + 16, rugY + 16, rugW - 32, rugH - 32, 22);
  c.strokeStyle = "rgba(147,197,253,.28)";
  c.lineWidth = 1.5;
  c.setLineDash([8, 7]);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = "rgba(147,197,253,.24)";
  for (const [dx, dy] of [[rugX + 36, rugY + 36], [rugX + rugW - 36, rugY + 36], [rugX + 36, rugY + rugH - 36], [rugX + rugW - 36, rugY + rugH - 36]]) {
    c.save();
    c.translate(dx, dy);
    c.rotate(Math.PI / 4);
    c.fillRect(-4, -4, 8, 8);
    c.restore();
  }

  const cx = 960;
  const cy = rugY + 132;
  c.fillStyle = "rgba(5,10,25,.35)";
  c.beginPath();
  c.ellipse(cx, cy + 26, 154, 62, 0, 0, Math.PI * 2);
  c.fill();
  const wood = c.createLinearGradient(0, cy - 70, 0, cy + 62);
  wood.addColorStop(0, "#fbe3ba");
  wood.addColorStop(0.6, "#efc584");
  wood.addColorStop(1, "#dfa95f");
  c.beginPath();
  c.ellipse(cx, cy, 144, 64, 0, 0, Math.PI * 2);
  c.fillStyle = wood;
  c.fill();
  c.strokeStyle = "#c68a41";
  c.lineWidth = 3;
  c.stroke();
  c.beginPath();
  c.ellipse(cx, cy, 108, 44, 0, 0, Math.PI * 2);
  c.strokeStyle = "rgba(255,255,255,.4)";
  c.lineWidth = 1.8;
  c.stroke();

  c.save();
  c.translate(cx - 56, cy - 30);
  c.rotate(-0.07);
  rr(c, -2, 36, 64, 8, 3);
  c.fillStyle = "#0f172a";
  c.fill();
  rr(c, 0, 0, 58, 36, 5);
  c.fillStyle = "#1e293b";
  c.fill();
  c.strokeStyle = "#0f172a";
  c.lineWidth = 1.5;
  c.stroke();
  rr(c, 4, 4, 50, 25, 2);
  const screen = c.createLinearGradient(4, 4, 54, 29);
  screen.addColorStop(0, "#0ea5e9");
  screen.addColorStop(1, "#6366f1");
  c.fillStyle = screen;
  c.fill();
  c.fillStyle = "rgba(255,255,255,.65)";
  c.fillRect(9, 9, 22, 2.5);
  c.fillRect(9, 15, 14, 2.5);
  c.fillRect(36, 20, 12, 4);
  c.restore();

  c.save();
  c.translate(cx + 72, cy - 22);
  c.rotate(0.22);
  rr(c, 0, 0, 20, 32, 4);
  c.fillStyle = "#0f172a";
  c.fill();
  rr(c, 3, 4, 14, 21, 1.5);
  c.fillStyle = "#38bdf8";
  c.fill();
  c.restore();

  c.save();
  c.translate(cx + 34, cy - 4);
  c.rotate(0.1);
  rr(c, 0, 0, 46, 30, 4);
  c.fillStyle = "#ffffff";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = "rgba(100,116,139,.4)";
  c.fillRect(7, 8, 26, 2.5);
  c.fillRect(7, 15, 32, 2.5);
  c.fillRect(7, 22, 18, 2.5);
  c.restore();

  c.beginPath();
  c.arc(cx - 48, cy + 22, 8, 0, Math.PI * 2);
  c.fillStyle = "#ffffff";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.5;
  c.stroke();
  c.beginPath();
  c.arc(cx - 40, cy + 22, 4.5, -Math.PI / 2, Math.PI / 2);
  c.stroke();
  c.beginPath();
  c.arc(cx - 48, cy + 22, 5, 0, Math.PI * 2);
  c.fillStyle = "#78350f";
  c.fill();

  rr(c, cx + 8, cy + 26, 16, 12, 3);
  c.fillStyle = "#f472b6";
  c.fill();
  c.fillStyle = "#22c55e";
  c.beginPath();
  c.ellipse(cx + 12, cy + 20, 4, 8, -0.4, 0, Math.PI * 2);
  c.ellipse(cx + 20, cy + 20, 4, 8, 0.4, 0, Math.PI * 2);
  c.ellipse(cx + 16, cy + 16, 4, 9, 0, 0, Math.PI * 2);
  c.fill();
}

function drawLoungeStatic(c) {
  c.save();
  c.shadowColor = "rgba(15,23,42,.28)";
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  rr(c, 520, 800, 880, 330, 30);
  const rug = c.createLinearGradient(520, 800, 1400, 1130);
  rug.addColorStop(0, "#b8614a");
  rug.addColorStop(1, "#964530");
  c.fillStyle = rug;
  c.fill();
  c.restore();
  rr(c, 520, 800, 880, 330, 30);
  c.strokeStyle = "rgba(255,236,210,.55)";
  c.lineWidth = 3;
  c.stroke();
  rr(c, 536, 816, 848, 298, 22);
  c.strokeStyle = "rgba(255,236,210,.28)";
  c.lineWidth = 1.6;
  c.setLineDash([12, 10]);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = "rgba(255,236,210,.22)";
  for (const [dx, dy] of [[560, 840], [1360, 840], [560, 1090], [1360, 1090]]) {
    c.save();
    c.translate(dx, dy);
    c.rotate(Math.PI / 4);
    c.fillRect(-6, -6, 12, 12);
    c.restore();
  }

  // sofá
  const sx = 822;
  const sy = 862;
  c.fillStyle = "rgba(15,23,42,.2)";
  c.beginPath();
  c.ellipse(sx, sy + 78, 144, 16, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, sx - 122, sy - 2, 244, 34, 14);
  c.fillStyle = "#1f5b6b";
  c.fill();
  rr(c, sx - 126, sy + 20, 252, 60, 18);
  c.fillStyle = "#2b7a8c";
  c.fill();
  c.strokeStyle = "rgba(15,23,42,.22)";
  c.lineWidth = 1.6;
  c.stroke();
  for (const dx of [-82, 0, 82]) {
    rr(c, sx + dx - 36, sy + 24, 72, 44, 10);
    c.fillStyle = "#3a93a5";
    c.fill();
    c.strokeStyle = "rgba(15,23,42,.16)";
    c.lineWidth = 1.4;
    c.stroke();
    rr(c, sx + dx - 33, sy - 18, 66, 30, 9);
    c.fillStyle = "#3a93a5";
    c.fill();
    c.stroke();
  }
  rr(c, sx - 140, sy + 10, 22, 64, 9);
  c.fillStyle = "#1f5b6b";
  c.fill();
  rr(c, sx + 118, sy + 10, 22, 64, 9);
  c.fillStyle = "#1f5b6b";
  c.fill();
  c.save();
  c.translate(sx - 66, sy + 12);
  c.rotate(-0.22);
  rr(c, -17, -16, 34, 32, 8);
  c.fillStyle = "#ef836c";
  c.fill();
  c.restore();
  c.save();
  c.translate(sx + 66, sy + 12);
  c.rotate(0.18);
  rr(c, -15, -15, 30, 30, 8);
  c.fillStyle = "#efb54a";
  c.fill();
  c.restore();

  // mesa de café
  c.fillStyle = "rgba(15,23,42,.2)";
  c.beginPath();
  c.ellipse(sx, sy + 152, 96, 12, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, sx - 82, sy + 124, 164, 28, 12);
  const ct = c.createLinearGradient(0, sy + 124, 0, sy + 152);
  ct.addColorStop(0, "#f6e2bd");
  ct.addColorStop(1, "#dcb279");
  c.fillStyle = ct;
  c.fill();
  c.strokeStyle = "#b8894e";
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  c.arc(sx - 30, sy + 138, 7, 0, Math.PI * 2);
  c.fillStyle = "#ffffff";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.3;
  c.stroke();
  c.beginPath();
  c.arc(sx - 22, sy + 138, 3.6, -Math.PI / 2, Math.PI / 2);
  c.stroke();
  c.beginPath();
  c.arc(sx - 30, sy + 138, 4, 0, Math.PI * 2);
  c.fillStyle = "#78350f";
  c.fill();
  c.beginPath();
  c.arc(sx + 30, sy + 142, 9, 0, Math.PI * 2);
  c.fillStyle = "#e2725b";
  c.fill();
  c.fillStyle = "#fbbf24";
  c.beginPath();
  c.arc(sx + 26, sy + 139, 2.6, 0, Math.PI * 2);
  c.arc(sx + 34, sy + 141, 2.6, 0, Math.PI * 2);
  c.arc(sx + 30, sy + 145, 2.6, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(sx + 2, sy + 148);
  c.rotate(-0.15);
  rr(c, -24, -10, 48, 20, 3);
  c.fillStyle = "#f8fafc";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.2;
  c.stroke();
  rr(c, -16, -5, 32, 4, 2);
  c.fillStyle = "#fda4af";
  c.fill();
  c.restore();

  // foosball
  const fx = 1130;
  const fy = 922;
  c.fillStyle = "rgba(15,23,42,.22)";
  c.beginPath();
  c.ellipse(fx, fy + 66, 118, 15, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, fx - 108, fy - 42, 216, 92, 16);
  const fbBody = c.createLinearGradient(0, fy - 42, 0, fy + 50);
  fbBody.addColorStop(0, "#a9743f");
  fbBody.addColorStop(1, "#7c4f29");
  c.fillStyle = fbBody;
  c.fill();
  c.strokeStyle = "#5e3d22";
  c.lineWidth = 2.4;
  c.stroke();
  rr(c, fx - 94, fy - 30, 188, 68, 10);
  const field = c.createLinearGradient(0, fy - 30, 0, fy + 38);
  field.addColorStop(0, "#1f8a55");
  field.addColorStop(1, "#176a41");
  c.fillStyle = field;
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.75)";
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(fx, fy - 30);
  c.lineTo(fx, fy + 38);
  c.stroke();
  c.beginPath();
  c.arc(fx, fy + 4, 14, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "rgba(8,25,16,.7)";
  rr(c, fx - 91, fy - 7, 7, 22, 2);
  c.fill();
  rr(c, fx + 84, fy - 7, 7, 22, 2);
  c.fill();
  const rodColors = ["#38bdf8", "#38bdf8", "#38bdf8", "#fb7185", "#fb7185", "#fb7185"];
  rodColors.forEach((color, i) => {
    const rx = fx - 70 + i * 28;
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(rx, fy - 40);
    c.lineTo(rx, fy + 48);
    c.stroke();
    c.fillStyle = color;
    for (const dy of [-14, 0, 14]) {
      c.beginPath();
      c.arc(rx, fy + 4 + dy, 3.2, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = i % 2 === 0 ? "#0f172a" : "#b91c1c";
    rr(c, rx - 3.5, fy + 46, 7, 14, 3);
    c.fill();
  });

  // puffs
  const puff = (x, y, r, colorA, colorB) => {
    c.fillStyle = "rgba(15,23,42,.2)";
    c.beginPath();
    c.ellipse(x, y + r * 0.55, r * 1.05, r * 0.35, 0, 0, Math.PI * 2);
    c.fill();
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, colorA);
    g.addColorStop(1, colorB);
    c.beginPath();
    c.ellipse(x, y, r, r * 0.82, 0, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "rgba(15,23,42,.18)";
    c.lineWidth = 1.6;
    c.stroke();
    c.beginPath();
    c.ellipse(x - r * 0.25, y - r * 0.3, r * 0.36, r * 0.22, -0.4, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,.22)";
    c.fill();
  };
  puff(592, 956, 36, "#ea8a70", "#d2624a");
  puff(654, 1036, 32, "#f2c35c", "#d99a2b");

  // lámpara de pie
  c.fillStyle = "rgba(15,23,42,.2)";
  c.beginPath();
  c.ellipse(982, 962, 22, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#8a7440";
  c.lineWidth = 4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(982, 960);
  c.lineTo(982, 886);
  c.stroke();
  c.fillStyle = "#0f172a";
  c.beginPath();
  c.ellipse(982, 962, 14, 4, 0, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.shadowColor = "rgba(255,190,120,.8)";
  c.shadowBlur = 24;
  c.beginPath();
  c.moveTo(960, 886);
  c.lineTo(1004, 886);
  c.lineTo(1016, 842);
  c.lineTo(948, 842);
  c.closePath();
  const shade = c.createLinearGradient(0, 842, 0, 886);
  shade.addColorStop(0, "#fbe6c0");
  shade.addColorStop(1, "#f0c88f");
  c.fillStyle = shade;
  c.fill();
  c.restore();
  c.strokeStyle = "#c99a5e";
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(948, 842);
  c.lineTo(1016, 842);
  c.stroke();

  // arcade
  const ax = 1344;
  const ay = 880;
  c.fillStyle = "rgba(15,23,42,.22)";
  c.beginPath();
  c.ellipse(ax, ay + 124, 52, 10, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, ax - 42, ay, 84, 122, 11);
  const body = c.createLinearGradient(ax - 42, 0, ax + 42, 0);
  body.addColorStop(0, "#24356a");
  body.addColorStop(1, "#141f40");
  c.fillStyle = body;
  c.fill();
  c.strokeStyle = "#0f172a";
  c.lineWidth = 2;
  c.stroke();
  rr(c, ax - 34, ay + 8, 68, 20, 6);
  const marq = c.createLinearGradient(ax - 34, 0, ax + 34, 0);
  marq.addColorStop(0, "#7c3aed");
  marq.addColorStop(1, "#ec4899");
  c.fillStyle = marq;
  c.fill();
  c.fillStyle = "#fef08a";
  c.font = `800 10px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("ARCADE", ax, ay + 18.5);
  rr(c, ax - 32, ay + 34, 64, 44, 6);
  c.fillStyle = "#0f172a";
  c.fill();
  const arcScr = c.createLinearGradient(ax - 28, ay + 38, ax + 28, ay + 74);
  arcScr.addColorStop(0, "#312e81");
  arcScr.addColorStop(1, "#0ea5e9");
  c.fillStyle = arcScr;
  rr(c, ax - 28, ay + 38, 56, 36, 3);
  c.fill();
  c.fillStyle = "#fde68a";
  for (const [sx2, sy2] of [[-18, 46], [4, 43], [18, 52], [-8, 62]]) {
    c.fillRect(ax + sx2, ay + sy2, 3, 3);
  }
  c.fillStyle = "#38bdf8";
  rr(c, ax - 6, ay + 54, 10, 10, 2);
  c.fill();
  c.fillStyle = "#f2c29b";
  rr(c, ax - 3, ay + 50, 6, 6, 1);
  c.fill();
  c.fillStyle = "#0f172a";
  rr(c, ax - 34, ay + 84, 68, 12, 5);
  c.fill();
  c.beginPath();
  c.arc(ax - 18, ay + 90, 4.5, 0, Math.PI * 2);
  c.fillStyle = "#fbbf24";
  c.fill();
  c.beginPath();
  c.arc(ax - 18, ay + 85, 3.4, 0, Math.PI * 2);
  c.fillStyle = "#ef4444";
  c.fill();
  for (const [bx, col] of [[-2, "#22d3ee"], [10, "#f472b6"], [22, "#e879f9"]]) {
    c.beginPath();
    c.arc(ax + bx, ay + 90, 3.4, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  c.fillStyle = "rgba(34,211,238,.55)";
  rr(c, ax - 40, ay + 102, 5, 16, 2);
  c.fill();
  c.fillStyle = "rgba(244,114,182,.55)";
  rr(c, ax + 35, ay + 102, 5, 16, 2);
  c.fill();
}

function buildBackground() {
  const off = document.createElement("canvas");
  off.width = W;
  off.height = H;
  const c = off.getContext("2d");

  drawFloor(c);

  // pared del fondo
  const wall = c.createLinearGradient(0, 0, 0, 104);
  wall.addColorStop(0, "#14203a");
  wall.addColorStop(1, "#2b3d61");
  c.fillStyle = wall;
  c.fillRect(0, 0, W, 104);
  c.strokeStyle = "rgba(255,255,255,.035)";
  c.lineWidth = 1;
  for (let x = 80; x < W; x += 160) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 99);
    c.stroke();
  }
  c.fillStyle = "rgba(255,255,255,.08)";
  c.fillRect(0, 0, W, 2);
  c.fillStyle = "#0b1322";
  c.fillRect(0, 99, W, 6);
  c.fillStyle = "rgba(255,255,255,.10)";
  c.fillRect(0, 98, W, 1.5);

  drawWindow(c, 64, 18, 252, 58);
  drawWindow(c, 1604, 18, 252, 58);
  drawClockBase(c);
  drawCredenza(c);
  drawWaterCooler2D(c, 452, 204);
  drawRackBase(c);
  drawLoungeStatic(c);
  drawRugAndTable(c);
  drawConferenceStatic(c);
  drawOfficesStatic(c);

  // plantas decorativas
  drawPlant(c, 72, 286, 0.55);
  drawPlant(c, 322, 292, 0.5);
  drawPlant(c, 1866, 252, 0.55);
  drawPlant(c, 498, 488, 0.5);
  drawPlant(c, 1422, 488, 0.5);
  drawPlant(c, 494, 1162, 0.68);
  drawPlant(c, 1430, 1166, 0.68);

  // viñeta suave
  const vignette = c.createRadialGradient(960, 600, 420, 960, 600, 1160);
  vignette.addColorStop(0, "rgba(8,14,28,0)");
  vignette.addColorStop(1, "rgba(8,14,28,.22)");
  c.fillStyle = vignette;
  c.fillRect(0, 0, W, H);

  return off;
}

let bgCanvas = buildBackground();
let officeStyleKey2D = JSON.stringify(serverState.officeStyles || {});

/** Reconstruye el fondo (oficinas personalizadas) solo cuando cambian los estilos. */
function refreshBackgroundIfNeeded() {
  const key = JSON.stringify(serverState.officeStyles || {});
  if (key === officeStyleKey2D) return;
  officeStyleKey2D = key;
  bgCanvas = buildBackground();
}

/* ---------- Datos derivados ---------- */
function rankSession(session) {
  if (session.status === "waiting") return 5;
  if (session.status === "working") return 4;
  return 2;
}

function pickActive(list) {
  if (!list || !list.length) return null;
  return [...list].sort((a, b) => rankSession(b) - rankSession(a) || (b.updatedAt || 0) - (a.updatedAt || 0))[0];
}

function buildStations() {
  const grouped = new Map();
  for (const session of serverState.sessions || []) {
    const agent = session.agent || "build";
    if (!grouped.has(agent)) grouped.set(agent, []);
    grouped.get(agent).push(session);
  }
  const stations = [];
  AGENT_ORDER.forEach((id, index) => {
    const list = grouped.get(id) || [];
    stations.push({
      id,
      cfg: AGENTS[id],
      desk: AGENTS[id].desk,
      screen: AGENTS[id].screen,
      sessions: list,
      session: pickActive(list),
      count: list.length,
      phase: index * 1.37,
    });
  });
  for (const [id, list] of grouped) {
    if (AGENTS[id]) continue;
    const info = extraInfo(id);
    stations.push({
      id,
      cfg: info,
      desk: info.desk,
      screen: info.screen,
      sessions: list,
      session: pickActive(list),
      count: list.length,
      phase: 2.1,
    });
  }
  return stations;
}

/* ---------- Ambiente dinámico ---------- */
function drawClockHands(c) {
  const now = new Date();
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  const hand = (angle, length, width, color) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(CLOCK.x, CLOCK.y);
    c.lineTo(CLOCK.x + Math.cos(angle) * length, CLOCK.y + Math.sin(angle) * length);
    c.stroke();
  };
  hand((hours / 12) * Math.PI * 2 - Math.PI / 2, CLOCK.r * 0.46, 3.2, "#0f172a");
  hand((minutes / 60) * Math.PI * 2 - Math.PI / 2, CLOCK.r * 0.68, 2.4, "#0f172a");
  hand((seconds / 60) * Math.PI * 2 - Math.PI / 2, CLOCK.r * 0.78, 1.1, "#ef4444");
  c.beginPath();
  c.arc(CLOCK.x, CLOCK.y, 2.8, 0, Math.PI * 2);
  c.fillStyle = "#6366f1";
  c.fill();
}

function drawRackLeds(c, t, active) {
  const { x, y } = RACK;
  const speed = active ? 260 : 800;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const seed = row * 2 + col;
      for (let k = 0; k < 2; k++) {
        const on = Math.sin(t / speed + seed * 1.9 + k * 2.7) > (active ? -0.1 : 0.35);
        const px = x + 12 + col * 50 + 34 - (k === 0 ? 10 : 4);
        const py = y + 29 + row * 12;
        c.beginPath();
        c.arc(px, py, 2, 0, Math.PI * 2);
        if (on) {
          c.save();
          c.shadowColor = k === 0 ? "#34d399" : "#fbbf24";
          c.shadowBlur = 6;
          c.fillStyle = k === 0 ? "#34d399" : "#fbbf24";
          c.fill();
          c.restore();
        } else {
          c.fillStyle = "rgba(148,163,184,.25)";
          c.fill();
        }
      }
    }
  }
}

function drawAmbient(c, t, active) {
  drawClockHands(c);
  drawRackLeds(c, t, active);

  // vapor de la cafetera
  const { x, y } = CREDENZA;
  c.save();
  c.strokeStyle = "#f8fafc";
  c.lineWidth = 2;
  c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const phase = (t / 2200 + i * 0.33) % 1;
    const sx = x + 59 + Math.sin(phase * 6 + i) * 3;
    const sy = y - 5 - phase * 20;
    c.globalAlpha = 0.32 * (1 - phase);
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo(sx + 4, sy - 4, sx, sy - 8);
    c.stroke();
  }
  c.restore();
}

/* ---------- Pantallas de los monitores ---------- */
function drawScreen(c, st, t) {
  const sx = st.desk.x + 29;
  const sy = st.desk.y - 57;
  const sw = 72;
  const sh = 40;
  const session = st.session;
  const cfg = st.cfg;
  const working = session && session.status === "working";
  const waiting = session && session.status === "waiting";
  const color = cfg.color;
  const mini = (x, y, w, h, r, fill) => {
    rr(c, sx + x, sy + y, w, h, r);
    c.fillStyle = fill;
    c.fill();
  };

  c.save();
  rr(c, sx, sy, sw, sh, 5);
  c.clip();

  const bg = c.createLinearGradient(sx, sy, sx + sw, sy + sh);
  bg.addColorStop(0, working ? "#0b1730" : "#0b1426");
  bg.addColorStop(1, "#111e3a");
  c.fillStyle = bg;
  c.fillRect(sx, sy, sw, sh);

  if (!working) {
    // Pantalla de marca cuando el agente no está trabajando (sin sesión, en espera o inactivo)
    const off = c.createLinearGradient(sx, sy, sx + sw, sy + sh);
    off.addColorStop(0, "rgba(255,255,255,.07)");
    off.addColorStop(0.5, "rgba(255,255,255,0)");
    off.addColorStop(1, "rgba(255,255,255,.03)");
    c.fillStyle = off;
    c.fillRect(sx, sy, sw, sh);
    c.beginPath();
    c.arc(sx + sw / 2, sy + 11, 5.2, 0, Math.PI * 2);
    c.fillStyle = "rgba(37, 99, 235, 0.25)";
    c.fill();
    c.strokeStyle = "rgba(96, 165, 250, 0.65)";
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = "rgba(147, 197, 253, 0.92)";
    c.font = `800 5.5px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("STC", sx + sw / 2, sy + 11.3);
    c.fillStyle = "rgba(226, 232, 240, 0.78)";
    c.font = `700 7.2px ${FONT}`;
    c.fillText("ST CENTAURO", sx + sw / 2, sy + 25);
    c.fillStyle = "rgba(148, 163, 184, 0.58)";
    c.font = `600 4.6px ${FONT}`;
    c.fillText("OFICINA AGENTES", sx + sw / 2, sy + 33.5);
    c.restore();
    return;
  }

  switch (st.screen) {
    case "dashboard": {
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 17;
        mini(x, 5, 13, 3, 1.2, withAlpha(SCREEN_COLORS[i], 0.9));
        const activeCol = working ? Math.floor((t / 900) % 4) : -1;
        for (let k = 0; k < 2; k++) {
          const isActive = activeCol === i && k === 0;
          mini(
            x,
            11 + k * 9,
            13,
            6,
            1.5,
            isActive ? withAlpha(SCREEN_COLORS[i], 0.55 + 0.35 * Math.sin(t / 180)) : "rgba(255,255,255,.12)",
          );
        }
        mini(x, 29, 13, 6, 1.5, "rgba(255,255,255,.07)");
      }
      break;
    }
    case "blueprint": {
      c.strokeStyle = "rgba(147,197,253,.55)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(sx + 22, sy + 13);
      c.lineTo(sx + 42, sy + 13);
      c.moveTo(sx + 42, sy + 13);
      c.lineTo(sx + 42, sy + 24);
      c.lineTo(sx + 32, sy + 24);
      c.stroke();
      mini(5, 8, 17, 10, 2.5, withAlpha(color, 0.85));
      mini(42, 8, 22, 10, 2.5, "#38bdf8");
      mini(32, 21, 24, 10, 2.5, "#a78bfa");
      c.fillStyle = "rgba(255,255,255,.7)";
      c.fillRect(sx + 9, sy + 12, 9, 2);
      c.fillRect(sx + 47, sy + 12, 12, 2);
      c.fillRect(sx + 38, sy + 25, 12, 2);
      if (working) {
        const u = (t / 1400) % 1;
        const pts = [[22, 13], [42, 13], [42, 24], [32, 24]];
        const seg = Math.min(2, Math.floor(u * 3));
        const local = u * 3 - seg;
        const p0 = pts[seg];
        const p1 = pts[seg + 1];
        c.beginPath();
        c.arc(sx + p0[0] + (p1[0] - p0[0]) * local, sy + p0[1] + (p1[1] - p0[1]) * local, 2, 0, Math.PI * 2);
        c.fillStyle = "#ffffff";
        c.fill();
      }
      break;
    }
    case "table": {
      mini(4, 5, 64, 5, 1.5, withAlpha(color, 0.75));
      const activeRow = working ? Math.floor((t / 650) % 4) : -1;
      for (let r = 0; r < 4; r++) {
        const y = 13 + r * 6.5;
        if (activeRow === r) mini(4, y - 1, 64, 5.5, 1.5, withAlpha(color, 0.35));
        mini(7, y, 16, 3, 1, "rgba(255,255,255,.34)");
        mini(27, y, 12, 3, 1, "rgba(255,255,255,.18)");
        mini(43, y, 21, 3, 1, "rgba(147,197,253,.32)");
      }
      break;
    }
    case "code": {
      const indents = [5, 12, 18, 12, 5];
      const widths = [24, 34, 22, 40, 18];
      const colors = [color, "#93c5fd", "rgba(226,232,240,.55)", "#93c5fd", color];
      for (let i = 0; i < 5; i++) {
        const wobble = working ? Math.sin(t / 500 + i * 1.6) * 4 : 0;
        mini(indents[i], 6 + i * 6, Math.min(widths[i] + wobble, 56 - indents[i]), 2.8, 1.4, colors[i]);
      }
      if (working && Math.floor(t / 420) % 2 === 0) mini(5, 34, 5, 2.6, 1.2, "#e2e8f0");
      break;
    }
    case "ui": {
      mini(4, 4, 64, 32, 3, "rgba(255,255,255,.07)");
      mini(4, 4, 64, 8, 3, "rgba(255,255,255,.13)");
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(sx + 9 + i * 4, sy + 8, 1.3, 0, Math.PI * 2);
        c.fillStyle = ["#f87171", "#fbbf24", "#34d399"][i];
        c.fill();
      }
      const pulse = working ? 0.75 + Math.sin(t / 260) * 0.2 : 0.85;
      mini(8, 16, 24, 13, 2.5, withAlpha(color, pulse));
      mini(35, 16, 14, 6, 1.5, "rgba(255,255,255,.2)");
      mini(51, 16, 13, 6, 1.5, "rgba(255,255,255,.2)");
      mini(35, 25, 29, 4, 2, "rgba(255,255,255,.14)");
      break;
    }
    case "shield": {
      const cx = sx + 36;
      const cy = sy + 19;
      c.save();
      c.beginPath();
      c.moveTo(cx, cy - 14);
      c.quadraticCurveTo(cx + 10, cy - 10, cx + 13, cy - 11);
      c.quadraticCurveTo(cx + 13, cy + 8, cx, cy + 15);
      c.quadraticCurveTo(cx - 13, cy + 8, cx - 13, cy - 11);
      c.quadraticCurveTo(cx - 10, cy - 10, cx, cy - 14);
      c.closePath();
      c.fillStyle = withAlpha(color, 0.22);
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = "#ffffff";
      c.lineWidth = 2.2;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(cx - 5.5, cy);
      c.lineTo(cx - 1.5, cy + 4);
      c.lineTo(cx + 6, cy - 4);
      c.stroke();
      c.strokeStyle = "rgba(147,197,253,.6)";
      c.lineWidth = 1.2;
      for (const [dx, dy, sx2, sy2] of [[-26, -16, 1, 1], [26, -16, -1, 1], [-26, 16, 1, -1], [26, 16, -1, -1]]) {
        c.beginPath();
        c.moveTo(cx + dx + sx2 * 6, cy + dy);
        c.lineTo(cx + dx, cy + dy);
        c.lineTo(cx + dx, cy + dy + sy2 * 5);
        c.stroke();
      }
      if (working) {
        const scanY = sy + 4 + ((t / 1000) % 1) * 32;
        c.strokeStyle = "rgba(248,113,113,.7)";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(sx + 6, scanY);
        c.lineTo(sx + sw - 6, scanY);
        c.stroke();
      }
      c.restore();
      break;
    }
    case "checklist": {
      const done = working ? Math.floor(((t / 700) % 1.25) * 3) : 3;
      for (let i = 0; i < 3; i++) {
        const y = 6 + i * 10;
        const ok = i < done;
        rr(c, sx + 8, sy + y, 6.5, 6.5, 1.5);
        c.fillStyle = ok ? withAlpha(color, 0.85) : "rgba(255,255,255,.06)";
        c.fill();
        c.strokeStyle = ok ? color : "rgba(148,163,184,.6)";
        c.lineWidth = 1.2;
        c.stroke();
        if (ok) {
          c.strokeStyle = "#ffffff";
          c.lineWidth = 1.4;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(sx + 9.4, sy + y + 3.4);
          c.lineTo(sx + 11, sy + y + 5);
          c.lineTo(sx + 13.8, sy + y + 1.6);
          c.stroke();
        }
        mini(19, y + 2, 38 - i * 4, 2.8, 1.4, ok ? "rgba(255,255,255,.42)" : "rgba(255,255,255,.16)");
      }
      break;
    }
    case "chart": {
      c.strokeStyle = "rgba(148,163,184,.3)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(sx + 7, sy + 6);
      c.lineTo(sx + 7, sy + 34);
      c.lineTo(sx + 66, sy + 34);
      c.stroke();
      const heights = [9, 15, 12, 21];
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const bh = heights[i] + (working ? Math.sin(t / 380 + i * 1.3) * 2 : 0);
        const x = 13 + i * 12;
        const gradient = c.createLinearGradient(0, sy + 34 - bh, 0, sy + 34);
        gradient.addColorStop(0, withAlpha(color, 0.95));
        gradient.addColorStop(1, withAlpha(color, 0.35));
        mini(x, 34 - bh, 8, bh, 1.5, gradient);
        pts.push([x + 4, 34 - bh]);
      }
      c.strokeStyle = "#93c5fd";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(sx + pts[0][0], sy + pts[0][1] - 3);
      pts.slice(1).forEach(([px, py]) => c.lineTo(sx + px, sy + py - 3));
      c.stroke();
      c.beginPath();
      c.arc(sx + pts[3][0], sy + pts[3][1] - 3, 2.2, 0, Math.PI * 2);
      c.fillStyle = "#ffffff";
      c.fill();
      break;
    }
    default: {
      for (let i = 0; i < 4; i++) {
        mini(6 + (i % 2) * 8, 7 + i * 7, 30 + (i % 3) * 6, 3, 1.5, i === 0 ? color : "rgba(255,255,255,.25)");
      }
    }
  }
  c.restore();
}

/* ---------- Avatares ---------- */
function drawAvatar(c, st, t) {
  const { x, y } = st.desk;
  const cfg = st.cfg;
  const look = cfg.look || {};
  const session = st.session;
  const ax = x - 34;
  const working = session && session.status === "working";
  const waiting = session && session.status === "waiting";
  const bob = working ? Math.sin(t / 180 + st.phase) * 1.8 : 0;
  const breathe = !session || session.status === "idle" ? Math.sin(t / 1500 + st.phase) * 0.6 : 0;
  const hy = y - 68 + bob + breathe;

  c.save();
  if (!session) c.globalAlpha = 0.62;

  // silla
  rr(c, ax - 38, y - 106, 76, 86, 23);
  c.fillStyle = "#b9c4d4";
  c.fill();
  c.strokeStyle = "#8fa0b8";
  c.lineWidth = 2;
  c.stroke();
  rr(c, ax - 27, y - 97, 54, 56, 17);
  c.fillStyle = "#dbe3ee";
  c.fill();

  // pelo trasero
  if (look.hair === "long") {
    rr(c, ax - 26, hy - 18, 52, 58, 21);
    c.fillStyle = cfg.hair;
    c.fill();
  } else if (look.hair === "bob") {
    rr(c, ax - 25, hy - 18, 50, 42, 21);
    c.fillStyle = cfg.hair;
    c.fill();
  } else if (look.hair === "wavy") {
    c.fillStyle = cfg.hair;
    for (const [dx, dy, r] of [[-20, 8, 8], [20, 8, 8], [-22, -4, 7], [22, -4, 7]]) {
      c.beginPath();
      c.arc(ax + dx, hy + dy, r, 0, Math.PI * 2);
      c.fill();
    }
  }

  // torso
  rr(c, ax - 32, y - 56 + bob, 64, 56, 19);
  c.fillStyle = cfg.color;
  c.fill();
  c.strokeStyle = "rgba(15,23,42,.18)";
  c.lineWidth = 1.5;
  c.stroke();
  rr(c, ax - 32, y - 56 + bob, 64, 16, 13);
  c.fillStyle = "rgba(255,255,255,.16)";
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.35)";
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(ax - 8, y - 54 + bob);
  c.lineTo(ax, y - 45 + bob);
  c.lineTo(ax + 8, y - 54 + bob);
  c.stroke();

  // cuello
  rr(c, ax - 7, y - 59 + bob, 14, 14, 4);
  c.fillStyle = shade(cfg.skin, -0.13);
  c.fill();

  // cabeza
  c.beginPath();
  c.arc(ax, hy, 18.5, 0, Math.PI * 2);
  c.fillStyle = cfg.skin;
  c.fill();
  c.strokeStyle = "rgba(15,23,42,.16)";
  c.lineWidth = 1.5;
  c.stroke();

  // pelo delantero
  c.save();
  c.beginPath();
  c.arc(ax, hy, 18.2, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = cfg.hair;
  if (look.hair === "buzz") {
    c.beginPath();
    c.ellipse(ax, hy - 12, 20.5, 9, 0, 0, Math.PI * 2);
    c.fill();
  } else if (look.hair === "part") {
    c.beginPath();
    c.ellipse(ax, hy - 11, 21, 12.5, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(ax - 8, hy - 7, 11, 6.5, -0.35, 0, Math.PI * 2);
    c.fill();
  } else if (look.hair === "curly") {
    c.beginPath();
    c.ellipse(ax, hy - 11, 21, 12, 0, 0, Math.PI * 2);
    c.fill();
    for (const [dx, dy, r] of [[-13, -5, 5.2], [0, -3, 5.6], [13, -5, 5.2]]) {
      c.beginPath();
      c.arc(ax + dx, hy + dy, r, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    c.beginPath();
    c.ellipse(ax, hy - 11, 21, 12.5, 0, 0, Math.PI * 2);
    c.fill();
    if (look.hair === "bob" || look.hair === "long") {
      c.beginPath();
      c.ellipse(ax - 17, hy + 2, 5.5, 13, 0.08, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(ax + 17, hy + 2, 5.5, 13, -0.08, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();

  // rodete
  if (look.hair === "bun") {
    c.beginPath();
    c.arc(ax, hy - 22, 8, 0, Math.PI * 2);
    c.fillStyle = cfg.hair;
    c.fill();
    c.strokeStyle = "rgba(15,23,42,.2)";
    c.lineWidth = 1.2;
    c.stroke();
  }

  // barba
  if (look.beard) {
    c.save();
    c.beginPath();
    c.arc(ax, hy, 18.2, 0, Math.PI * 2);
    c.clip();
    c.beginPath();
    c.arc(ax, hy + 1, 15.5, 0.14 * Math.PI, 0.86 * Math.PI);
    c.strokeStyle = cfg.hair;
    c.lineWidth = 6.5;
    c.lineCap = "round";
    c.stroke();
    c.restore();
  }

  // ojos
  const blink = (t / 1000 + st.phase * 0.9) % 4.6 < 0.14;
  const eyeY = hy + (working ? 1.5 : 0);
  const eyeRy = waiting ? 2.9 : blink ? 0.5 : 2.1;
  c.fillStyle = "#0f172a";
  c.beginPath();
  c.ellipse(ax - 6, eyeY, waiting ? 2.5 : 2, eyeRy, 0, 0, Math.PI * 2);
  c.ellipse(ax + 6, eyeY, waiting ? 2.5 : 2, eyeRy, 0, 0, Math.PI * 2);
  c.fill();

  // mejillas
  c.fillStyle = "rgba(248,113,113,.22)";
  c.beginPath();
  c.arc(ax - 11.5, hy + 5.5, 3.2, 0, Math.PI * 2);
  c.arc(ax + 11.5, hy + 5.5, 3.2, 0, Math.PI * 2);
  c.fill();

  // boca
  c.strokeStyle = look.beard ? "#f8e3d2" : "#7c2d12";
  c.lineWidth = 1.6;
  c.lineCap = "round";
  c.beginPath();
  if (waiting) {
    c.moveTo(ax - 3, hy + 8.5);
    c.lineTo(ax + 3, hy + 8.5);
  } else if (working) {
    c.moveTo(ax - 4.5, hy + 7.5);
    c.quadraticCurveTo(ax, hy + 10.5, ax + 4.5, hy + 7.5);
  } else {
    c.moveTo(ax - 3.5, hy + 8);
    c.quadraticCurveTo(ax, hy + 9.8, ax + 3.5, hy + 8);
  }
  c.stroke();

  // anteojos
  if (look.glasses) {
    c.strokeStyle = "#1f2937";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(ax - 6.5, eyeY, 5.4, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(ax + 6.5, eyeY, 5.4, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(ax - 1.2, eyeY);
    c.lineTo(ax + 1.2, eyeY);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.14)";
    c.beginPath();
    c.arc(ax - 6.5, eyeY, 4.6, 0, Math.PI * 2);
    c.arc(ax + 6.5, eyeY, 4.6, 0, Math.PI * 2);
    c.fill();
  }

  // auriculares
  if (look.headset) {
    c.strokeStyle = "#334155";
    c.lineWidth = 3.2;
    c.lineCap = "round";
    c.beginPath();
    c.arc(ax, hy - 2, 21.5, Math.PI * 1.12, Math.PI * 1.88);
    c.stroke();
    rr(c, ax - 25.5, hy - 7, 7, 14, 3.5);
    c.fillStyle = "#334155";
    c.fill();
    rr(c, ax + 18.5, hy - 7, 7, 14, 3.5);
    c.fill();
    c.strokeStyle = "#334155";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(ax + 20, hy + 6);
    c.quadraticCurveTo(ax + 15, hy + 14, ax + 7, hy + 11);
    c.stroke();
    c.beginPath();
    c.arc(ax + 6, hy + 11, 2, 0, Math.PI * 2);
    c.fillStyle = "#334155";
    c.fill();
  }

  // credencial
  c.strokeStyle = "rgba(255,255,255,.55)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(ax - 11, y - 54 + bob);
  c.lineTo(ax, y - 36 + bob);
  c.lineTo(ax + 11, y - 54 + bob);
  c.stroke();
  rr(c, ax - 8, y - 38 + bob, 16, 11, 3);
  c.fillStyle = "#f8fafc";
  c.fill();
  c.fillStyle = cfg.color;
  c.fillRect(ax - 5, y - 33 + bob, 10, 2.5);

  c.restore();
}

/* ---------- Escritorios ---------- */
function drawDesk(c, st, t) {
  const { x, y } = st.desk;
  const cfg = st.cfg;
  const session = st.session;
  const officeStyle = resolveOfficeStyle((serverState.officeStyles || {})[st.id]);
  const accent = officeStyleColor(officeStyle, cfg.color);

  // sombras
  c.fillStyle = "rgba(15,23,42,.16)";
  c.beginPath();
  c.ellipse(x, y + 46, 130, 13, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(15,23,42,.10)";
  c.beginPath();
  c.ellipse(x, y + 42, 118, 9, 0, 0, Math.PI * 2);
  c.fill();

  // cajonera de madera
  const cabinet = c.createLinearGradient(0, y + 32, 0, y + 66);
  cabinet.addColorStop(0, "#d2a670");
  cabinet.addColorStop(1, "#a97a45");
  rr(c, x + 56, y + 34, 54, 30, 6);
  c.fillStyle = cabinet;
  c.fill();
  c.strokeStyle = "#8a5f34";
  c.lineWidth = 1.5;
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,.55)";
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x + 76, y + 49);
  c.lineTo(x + 90, y + 49);
  c.stroke();

  // tablero
  const top = c.createLinearGradient(0, y - 24, 0, y + 40);
  top.addColorStop(0, "#fffdf9");
  top.addColorStop(1, "#f1ebe0");
  rr(c, x - 118, y - 24, 236, 64, 14);
  c.fillStyle = top;
  c.fill();
  c.strokeStyle = "#c9b18f";
  c.lineWidth = 2;
  c.stroke();
  c.save();
  rr(c, x - 115, y - 21, 230, 58, 12);
  c.clip();
  c.fillStyle = "rgba(255,255,255,.7)";
  c.fillRect(x - 115, y - 21, 230, 2);
  c.restore();
  rr(c, x - 106, y - 22, 212, 4, 2);
  c.fillStyle = withAlpha(accent, 0.9);
  c.fill();

  // objeto personalizado del escritorio
  const toyEmoji = OFFICE_TOY_EMOJI[officeStyle.toy] || "";
  if (toyEmoji) {
    c.save();
    c.font = `22px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(toyEmoji, x - 72, y - 10);
    c.restore();
  }

  // pie del monitor
  rr(c, x + 55, y - 12, 20, 9, 3);
  c.fillStyle = "#64748b";
  c.fill();
  c.beginPath();
  c.ellipse(x + 65, y - 4, 23, 4.5, 0, 0, Math.PI * 2);
  c.fillStyle = "#64748b";
  c.fill();

  // monitor
  c.save();
  if (session && session.status === "working") {
    c.shadowColor = accent;
    c.shadowBlur = 22;
  } else if (session && session.status === "waiting") {
    c.shadowColor = "#f59e0b";
    c.shadowBlur = 20;
  }
  rr(c, x + 24, y - 62, 82, 52, 9);
  c.fillStyle = "#0f172a";
  c.fill();
  c.restore();
  c.strokeStyle = "#1e293b";
  c.lineWidth = 1.5;
  rr(c, x + 24, y - 62, 82, 52, 9);
  c.stroke();
  drawScreen(c, st, t);
  c.fillStyle = "#334155";
  c.beginPath();
  c.arc(x + 65, y - 60, 1.5, 0, Math.PI * 2);
  c.fill();

  // teclado
  rr(c, x - 99, y + 1, 88, 19, 6);
  c.fillStyle = "#f1f5f9";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.2;
  c.stroke();
  c.strokeStyle = "rgba(100,116,139,.45)";
  c.lineWidth = 1;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      c.beginPath();
      c.moveTo(x - 93 + col * 13, y + 7 + row * 7);
      c.lineTo(x - 87 + col * 13, y + 7 + row * 7);
      c.stroke();
    }
  }

  // mouse
  c.beginPath();
  c.ellipse(x + 1, y + 10, 5.5, 8, 0.15, 0, Math.PI * 2);
  c.fillStyle = "#f1f5f9";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.2;
  c.stroke();

  // taza
  c.beginPath();
  c.arc(x + 22, y + 10, 7.5, 0, Math.PI * 2);
  c.fillStyle = "#ffffff";
  c.fill();
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 1.5;
  c.stroke();
  c.beginPath();
  c.arc(x + 30, y + 10, 4, -Math.PI / 2, Math.PI / 2);
  c.stroke();
  c.beginPath();
  c.arc(x + 22, y + 10, 4.5, 0, Math.PI * 2);
  c.fillStyle = withAlpha(accent, 0.85);
  c.fill();

  // identificador del escritorio
  const plateY = y + 30;
  c.beginPath();
  c.arc(x - 98, plateY, 4, 0, Math.PI * 2);
  c.fillStyle = accent;
  c.fill();
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = `700 14px ${FONT}`;
  c.fillStyle = "#0f172a";
  c.fillText(cfg.label, x - 87, plateY + 0.5, 128);
  c.textAlign = "right";
  c.font = `600 10.5px ${FONT}`;
  c.fillStyle = "#64748b";
  c.fillText(cfg.role, x + 106, plateY + 0.5, 58);
}

/* ---------- Burbujas y adornos ---------- */
function fitText(c, value, maxWidth) {
  if (c.measureText(value).width <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && c.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function wrapBubbleLines(c, text, maxWidth, maxLines = 2) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || c.measureText(candidate).width <= maxWidth) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (!lines.length) return [""];
  if (lines.length <= maxLines) return lines.map((line) => fitText(c, line, maxWidth));
  const head = lines.slice(0, maxLines - 1);
  head.push(lines.slice(maxLines - 1).join(" "));
  return head.map((line) => fitText(c, line, maxWidth));
}

function drawBubble(c, ax, bottomY, text, tone, agentColor) {
  const palette = BUBBLE_TONES[tone] || BUBBLE_TONES.info;
  const border = palette.border || agentColor;
  const font = `600 15px ${FONT}`;

  c.save();
  c.font = font;
  c.textBaseline = "middle";
  const lines = wrapBubbleLines(c, text, 236, 2);
  let maxLineWidth = 0;
  for (const line of lines) maxLineWidth = Math.max(maxLineWidth, c.measureText(line).width);
  const w = Math.min(272, maxLineWidth + 28);
  const lineHeight = 18;
  const h = lines.length === 1 ? 36 : 20 + lines.length * lineHeight;
  const topY = bottomY - h;
  const bx = clamp(ax, 12 + w / 2, W - 12 - w / 2);
  const left = bx - w / 2;
  const tailX = clamp(ax, left + 16, left + w - 16);

  c.shadowColor = "rgba(15,23,42,.22)";
  c.shadowBlur = 12;
  c.shadowOffsetY = 3;

  c.beginPath();
  c.moveTo(tailX - 7, topY + h - 1);
  c.lineTo(tailX + 7, topY + h - 1);
  c.lineTo(ax, bottomY + 12);
  c.closePath();
  c.fillStyle = palette.bg;
  c.fill();

  rr(c, left, topY, w, h, 12);
  c.fill();
  c.shadowColor = "transparent";
  c.strokeStyle = border;
  c.lineWidth = 1.8;
  c.stroke();

  c.fillStyle = palette.fg;
  c.textAlign = "center";
  if (lines.length === 1) {
    c.fillText(lines[0], bx, topY + h / 2 + 0.5);
  } else {
    lines.forEach((line, index) => c.fillText(line, bx, topY + 15 + index * lineHeight));
  }
  c.restore();
}

function drawTypingBubble(c, ax, topY, agentColor, t, phase) {
  const w = 62;
  const h = 30;
  const bx = clamp(ax, 12 + w / 2, W - 12 - w / 2);
  c.save();
  c.shadowColor = "rgba(15,23,42,.16)";
  c.shadowBlur = 8;
  c.shadowOffsetY = 2;
  rr(c, bx - w / 2, topY, w, h, 12);
  c.fillStyle = "#ffffff";
  c.fill();
  c.shadowColor = "transparent";
  c.strokeStyle = agentColor;
  c.lineWidth = 1.6;
  c.stroke();
  for (let i = 0; i < 3; i++) {
    const alpha = 0.3 + 0.7 * (Math.sin(t / 170 + i * 0.9 + phase) * 0.5 + 0.6);
    c.beginPath();
    c.arc(bx - 14 + i * 14, topY + h / 2, 3.6, 0, Math.PI * 2);
    c.fillStyle = withAlpha(agentColor, alpha);
    c.fill();
  }
  c.restore();
}

function drawZzz(c, ax, topY, t, phase, color) {
  const cycle = (t / 1700 + phase * 0.13) % 1;
  c.save();
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.globalAlpha = 0.65 * (1 - cycle);
  c.font = `800 16px ${FONT}`;
  c.fillText("z", ax + 26 + cycle * 7, topY + 4 - cycle * 18);
  c.globalAlpha = 0.4 * (1 - ((cycle + 0.45) % 1));
  c.font = `800 12px ${FONT}`;
  c.fillText("z", ax + 35 + cycle * 4, topY + 10 - ((cycle + 0.45) % 1) * 14);
  c.restore();
}

function drawOverlay(c, st, t, nowEpoch) {
  const { x, y } = st.desk;
  const cfg = st.cfg;
  const session = st.session;

  if (selectedAgent === st.id) {
    c.save();
    c.strokeStyle = withAlpha(cfg.color, 0.95);
    c.lineWidth = 2.5;
    c.setLineDash([7, 6]);
    c.lineDashOffset = -t / 45;
    rr(c, x - 124, y - 29, 248, 75, 19);
    c.stroke();
    c.restore();
  }

  if (st.count > 1) {
    c.save();
    c.beginPath();
    c.arc(x - 106, y - 32, 11, 0, Math.PI * 2);
    c.fillStyle = cfg.color;
    c.fill();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#ffffff";
    c.font = `800 10px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(`+${st.count - 1}`, x - 106, y - 31.5);
    c.restore();
  }

  const ax = x - 34;
  const chatter = serverState.chatter && serverState.chatter[st.id];
  const chatterActive = chatter && chatter.until > nowEpoch && st.mode !== "conference";
  const chatterTone =
    chatter && chatter.context === "meeting"
      ? "meeting"
      : chatter && chatter.context === "office"
        ? "office"
        : chatter && chatter.context === "voice"
          ? "voice"
          : "chat";

  if (session) {
    const bubbleVisible = session.bubble && (session.bubbleUntil === 0 || session.bubbleUntil > nowEpoch);
    if (bubbleVisible) {
      drawBubble(c, ax, y - 102, session.bubble, session.bubbleTone, cfg.color);
    } else if (session.status === "working") {
      drawTypingBubble(c, ax, y - 96 - 30, cfg.color, t, st.phase);
    } else if (chatterActive) {
      drawBubble(c, ax, y - 102, `“${chatter.text}”`, chatterTone, cfg.color);
    } else if (session.status === "idle") {
      drawZzz(c, ax, y - 88, t, st.phase, cfg.color);
    }
  } else if (chatterActive) {
    drawBubble(c, ax, y - 102, `“${chatter.text}”`, chatterTone, cfg.color);
  }
}

function drawPulses(c, t, stations) {
  pulses = pulses.filter((pulse) => t - pulse.start < pulse.dur + 260);
  if (!pulses.length) return;

  const byAgent = new Map();
  for (const st of stations) if (!byAgent.has(st.id)) byAgent.set(st.id, st);

  for (const pulse of pulses) {
    const from = byAgent.get(pulse.from);
    const to = byAgent.get(pulse.to);
    if (!from || !to || pulse.from === pulse.to) continue;

    const x1 = from.desk.x;
    const y1 = from.desk.y - 38;
    const x2 = to.desk.x;
    const y2 = to.desk.y - 38;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(95, len * 0.2);
    const cx = (x1 + x2) / 2 - (dy / len) * bend;
    const cy = (y1 + y2) / 2 + (dx / len) * bend;
    const pointAt = (u) => ({
      x: (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2,
      y: (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2,
    });

    c.save();
    c.strokeStyle = withAlpha(pulse.color, 0.55);
    c.lineWidth = 3;
    c.lineCap = "round";
    c.setLineDash([9, 9]);
    c.lineDashOffset = -t / 32;
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(cx, cy, x2, y2);
    c.stroke();
    c.restore();

    const raw = clamp((t - pulse.start) / pulse.dur, 0, 1);
    const progress = easeInOut(raw);
    for (let i = 3; i >= 0; i--) {
      const u = clamp(progress - i * 0.035, 0, 1);
      const pt = pointAt(u);
      c.beginPath();
      c.arc(pt.x, pt.y, i === 0 ? 6.5 : 4.5 - i * 0.8, 0, Math.PI * 2);
      if (i === 0) {
        c.save();
        c.shadowColor = pulse.color;
        c.shadowBlur = 16;
        c.fillStyle = withAlpha(pulse.color, 1);
        c.fill();
        c.restore();
      } else {
        c.fillStyle = withAlpha(pulse.color, 0.22 - i * 0.04);
        c.fill();
      }
    }

    const mid = pointAt(0.5);
    c.save();
    c.font = `700 11.5px ${FONT}`;
    const label = pulse.label || "task";
    const lw = c.measureText(label).width + 22;
    rr(c, mid.x - lw / 2, mid.y - 26, lw, 20, 10);
    c.fillStyle = pulse.color;
    c.fill();
    c.strokeStyle = "rgba(255,255,255,.7)";
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, mid.x, mid.y - 15.6);
    c.restore();
  }
}

/* ---------- Sala de conferencias 2D: pantalla, mini agentes y burbujas ---------- */
function drawMiniAgent(c, x, y, cfg, t, phase, speaking) {
  const look = cfg.look || {};
  const bob = speaking ? Math.sin(t / 170 + phase) * 1.6 : 0;
  // silla detrás
  rr(c, x - 21, y - 8, 42, 34, 12);
  c.fillStyle = "#2f4568";
  c.fill();
  rr(c, x - 17, y - 5, 34, 22, 9);
  c.fillStyle = "#3c567f";
  c.fill();
  // torso
  rr(c, x - 18, y - 12 + bob, 36, 30, 10);
  c.fillStyle = cfg.color;
  c.fill();
  c.strokeStyle = "rgba(15,23,42,.2)";
  c.lineWidth = 1.3;
  c.stroke();
  // cuello
  rr(c, x - 5, y - 15 + bob, 10, 9, 3);
  c.fillStyle = shade(cfg.skin, -0.13);
  c.fill();
  // cabeza
  const hy = y - 29 + bob;
  c.beginPath();
  c.arc(x, hy, 13, 0, Math.PI * 2);
  c.fillStyle = cfg.skin;
  c.fill();
  c.strokeStyle = "rgba(15,23,42,.16)";
  c.lineWidth = 1.2;
  c.stroke();
  // pelo
  c.save();
  c.beginPath();
  c.arc(x, hy, 12.8, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = cfg.hair;
  if (look.hair === "buzz") {
    c.beginPath();
    c.ellipse(x, hy - 9, 13.8, 6, 0, 0, Math.PI * 2);
    c.fill();
  } else if (look.hair === "long" || look.hair === "bob") {
    c.beginPath();
    c.ellipse(x, hy - 7, 14.2, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(x - 12, hy + 2, 4.2, 10, 0.08, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(x + 12, hy + 2, 4.2, 10, -0.08, 0, Math.PI * 2);
    c.fill();
  } else if (look.hair === "bun") {
    c.beginPath();
    c.ellipse(x, hy - 8, 14, 7.6, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(x, hy - 16, 5.4, 0, Math.PI * 2);
    c.fill();
  } else if (look.hair === "curly") {
    c.beginPath();
    c.ellipse(x, hy - 8, 14, 8, 0, 0, Math.PI * 2);
    c.fill();
    for (const [dx, dy, r] of [[-9, -4, 3.6], [0, -2.5, 3.8], [9, -4, 3.6]]) {
      c.beginPath();
      c.arc(x + dx, hy + dy, r, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    c.beginPath();
    c.ellipse(x, hy - 8, 14, 8, 0, 0, Math.PI * 2);
    c.fill();
    if (look.hair === "part") {
      c.beginPath();
      c.ellipse(x - 5, hy - 5, 7, 4.5, -0.35, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  // barba
  if (look.beard) {
    c.save();
    c.beginPath();
    c.arc(x, hy, 12.8, 0, Math.PI * 2);
    c.clip();
    c.beginPath();
    c.arc(x, hy + 1, 10.6, 0.14 * Math.PI, 0.86 * Math.PI);
    c.strokeStyle = cfg.hair;
    c.lineWidth = 4.6;
    c.stroke();
    c.restore();
  }
  // ojos
  const blink = (t / 1000 + phase * 0.8) % 4.4 < 0.13;
  c.fillStyle = "#0f172a";
  c.beginPath();
  c.ellipse(x - 4.4, hy + 1, 1.5, blink ? 0.4 : 1.8, 0, 0, Math.PI * 2);
  c.ellipse(x + 4.4, hy + 1, 1.5, blink ? 0.4 : 1.8, 0, 0, Math.PI * 2);
  c.fill();
  // boca
  c.strokeStyle = look.beard ? "#f8e3d2" : "#7c2d12";
  c.lineWidth = 1.3;
  c.lineCap = "round";
  c.beginPath();
  if (speaking) {
    c.arc(x, hy + 5.2, 2.8, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    c.moveTo(x - 2.6, hy + 5.6);
    c.quadraticCurveTo(x, hy + 7.4, x + 2.6, hy + 5.6);
  }
  c.stroke();
  // anteojos
  if (look.glasses) {
    c.strokeStyle = "#1f2937";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(x - 4.6, hy + 1, 3.6, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(x + 4.6, hy + 1, 3.6, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(x - 1, hy + 1);
    c.lineTo(x + 1, hy + 1);
    c.stroke();
  }
  // auriculares
  if (look.headset) {
    c.strokeStyle = "#334155";
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(x, hy - 1, 14.6, Math.PI * 1.12, Math.PI * 1.88);
    c.stroke();
    rr(c, x - 18, hy - 5, 4.6, 9, 2);
    c.fillStyle = "#334155";
    c.fill();
    rr(c, x + 13.4, hy - 5, 4.6, 9, 2);
    c.fill();
  }
  // credencial
  c.strokeStyle = "rgba(255,255,255,.55)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x - 6, y - 11 + bob);
  c.lineTo(x, y - 1 + bob);
  c.lineTo(x + 6, y - 11 + bob);
  c.stroke();
  rr(c, x - 4, y - 4 + bob, 8, 6, 1.5);
  c.fillStyle = "#f8fafc";
  c.fill();
  // halo si está hablando
  if (speaking) {
    c.beginPath();
    c.arc(x, hy, 18 + Math.sin(t / 180) * 1.5, 0, Math.PI * 2);
    c.strokeStyle = withAlpha(cfg.color, 0.55);
    c.lineWidth = 2;
    c.stroke();
  }
}

function drawConferenceScreen2D(c, meeting) {
  const { x, y, w, h } = CONF_SCREEN;
  c.save();
  rr(c, x, y, w, h, 8);
  c.clip();
  const bg = c.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, "#0a1730");
  bg.addColorStop(1, "#122a52");
  c.fillStyle = bg;
  c.fillRect(x, y, w, h);
  c.strokeStyle = "rgba(96,165,250,.08)";
  c.lineWidth = 1;
  for (let gx = x + 24; gx < x + w; gx += 32) {
    c.beginPath();
    c.moveTo(gx, y);
    c.lineTo(gx, y + h);
    c.stroke();
  }
  const active = Boolean(meeting && meeting.active);
  const ended = Boolean(meeting && meeting.phase === "ended");
  c.textAlign = "left";
  c.textBaseline = "middle";
  if (active || ended) {
    const phase = meeting.phase;
    const color = phase === "live" ? "#34d399" : phase === "ready" ? "#38bdf8" : phase === "gathering" ? "#f59e0b" : "#94a3b8";
    const stateText = phase === "live" ? "EN CURSO" : phase === "ready" ? "POR COMENZAR" : phase === "gathering" ? "CONVOCANDO" : "FINALIZADA";
    const topic = meeting.topic || "Reunión de equipo";
    c.font = `800 13.5px ${FONT}`;
    c.fillStyle = "#f8fafc";
    c.fillText(fitText(c, topic, w - 170), x + 16, y + 16);
    c.textAlign = "right";
    c.fillStyle = color;
    c.font = `800 10.5px ${FONT}`;
    c.fillText(stateText, x + w - 14, y + 16);
    c.textAlign = "left";
    if (meeting.current && meeting.current.text) {
      const who = agentInfo(meeting.current.speaker).label;
      const speakerCfg = agentInfo(meeting.current.speaker);
      c.fillStyle = speakerCfg.color;
      c.font = `800 11px ${FONT}`;
      c.fillText(`${who}:`, x + 16, y + 35);
      const nw = c.measureText(`${who}:`).width + 7;
      c.fillStyle = "rgba(248,250,252,.95)";
      c.font = `600 11.5px ${FONT}`;
      c.fillText(fitText(c, `“${meeting.current.text}”`, w - 200 - nw), x + 16 + nw, y + 35);
    } else {
      const propCount = (meeting.proposals || []).length;
      c.fillStyle = "rgba(147,197,253,.94)";
      c.font = `600 11.5px ${FONT}`;
      const msg =
        phase === "gathering" && !meeting.ready
          ? "El equipo se reúne e investiga el proyecto para proponer mejoras…"
          : phase === "ended"
            ? `Reunión finalizada · ${propCount} propuesta${propCount === 1 ? "" : "s"} registrada${propCount === 1 ? "" : "s"}`
            : meeting.kind === "voice"
              ? "Reunión por voz: el equipo escucha y responde en la sala…"
              : "Reunión en curso…";
      c.fillText(fitText(c, msg, w - 32), x + 16, y + 35);
    }
    if (meeting.ready && (meeting.proposals || []).length) {
      c.fillStyle = "rgba(148,163,184,.96)";
      c.font = `600 10px ${FONT}`;
      const titles = meeting.proposals.map((p, i) => `${i + 1}. ${p.title}`).join("   ·   ");
      c.fillText(fitText(c, titles, w - 32), x + 16, y + 51);
    }
  } else {
    const proposalsCount = (serverState.proposals || []).length;
    c.fillStyle = "#f8fafc";
    c.font = `800 16px ${FONT}`;
    c.fillText("Sala de Conferencias", x + 18, y + 19);
    c.fillStyle = "rgba(186,214,255,.94)";
    c.font = `600 11.5px ${FONT}`;
    c.fillText("Punto de encuentro del equipo para organizarse y proponer mejoras", x + 18, y + 36);
    c.fillStyle = "rgba(125,211,252,.94)";
    c.font = `700 10px ${FONT}`;
    c.fillText(
      proposalsCount
        ? `${proposalsCount} propuesta${proposalsCount === 1 ? "" : "s"} de mejora registrada${proposalsCount === 1 ? "" : "s"} · pulsa 📋 Reunión para convocar`
        : "Pulsa 📋 Reunión para convocar al equipo",
      x + 18,
      y + 51,
    );
  }
  c.restore();
  rr(c, x, y, w, h, 8);
  c.strokeStyle = "rgba(148,163,184,.35)";
  c.lineWidth = 1.5;
  c.stroke();
}

function isAgentBusy(id) {
  for (const session of serverState.sessions || []) {
    if ((session.agent || "build") === id && (session.status === "working" || session.status === "waiting")) return true;
  }
  return false;
}

function drawConferencePeople(c, t, nowEpoch) {
  const meeting = getConferenceMeeting();
  const active = Boolean(meeting && meeting.active);
  drawConferenceScreen2D(c, meeting);
  if (!active) return;
  const voiceMode = isVoiceConference(meeting);
  const attendees = Array.isArray(meeting.attendees) ? meeting.attendees : [];
  const chatter = serverState.chatter || {};
  attendees.slice(0, CONF_SEATS.length).forEach((id, index) => {
    if (!voiceMode && isAgentBusy(id)) return;
    const seat = CONF_SEATS[index];
    const cfg = agentInfo(id);
    const line = chatter[id];
    const speaking = Boolean(line && line.until > nowEpoch && (line.context === "meeting" || line.context === "voice"));
    drawMiniAgent(c, seat.x, seat.y, cfg, t, index * 1.3, speaking);
  });
}

function drawConferenceBubbles(c, nowEpoch) {
  const meeting = getActiveConferenceMeeting();
  if (!meeting) return;
  const voiceMode = isVoiceConference(meeting);
  const attendees = Array.isArray(meeting.attendees) ? meeting.attendees : [];
  const chatter = serverState.chatter || {};
  const tone = voiceMode ? "voice" : "meeting";
  attendees.slice(0, CONF_SEATS.length).forEach((id, index) => {
    if (!voiceMode && isAgentBusy(id)) return;
    const seat = CONF_SEATS[index];
    const line = chatter[id];
    if (!line || line.until <= nowEpoch) return;
    if (voiceMode ? line.context !== "voice" : line.context !== "meeting") return;
    const cfg = agentInfo(id);
    drawBubble(c, seat.x, seat.y - 38, `“${line.text}”`, tone, cfg.color);
  });
}

/* ---------- Render loop ---------- */
let cssW = 1920;
let cssH = 1200;
let dpr = 1;

function resizeCanvas() {
  const wrap = canvas.parentElement;
  const rect = wrap.getBoundingClientRect();
  cssW = Math.max(300, rect.width);
  cssH = Math.max(180, rect.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.round(cssW * dpr);
  const bh = Math.round(cssH * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
}

function frame(t) {
  const nowEpoch = Date.now() + serverOffset;
  const stations = buildStations();
  const active = stations.filter((st) => st.session && st.session.status === "working").length;
  const meeting = getActiveConferenceMeeting();
  const voiceMeeting = isVoiceConference(meeting);
  const attendees = new Set(
    meeting && Array.isArray(meeting.attendees) ? meeting.attendees.filter((id) => voiceMeeting || !isAgentBusy(id)) : [],
  );
  const c = ctx;

  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, cssW, cssH);
  c.fillStyle = "#080e1a";
  c.fillRect(0, 0, cssW, cssH);

  const scale = Math.min(cssW / W, cssH / H);
  const ox = (cssW - W * scale) / 2;
  const oy = (cssH - H * scale) / 2;
  c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);

  refreshBackgroundIfNeeded();
  if (bgCanvas) c.drawImage(bgCanvas, 0, 0, W, H);
  drawAmbient(c, t, active);
  drawSign(c, serverState.project || "");
  drawConferencePeople(c, t, nowEpoch);

  for (const st of stations) {
    if (!attendees.has(st.id)) drawAvatar(c, st, t);
  }
  const ordered = [...stations].sort((a, b) => a.desk.y - b.desk.y);
  for (const st of ordered) drawDesk(c, st, t);
  drawPulses(c, t, stations);
  for (const st of stations) {
    if (!attendees.has(st.id)) drawOverlay(c, st, t, nowEpoch);
  }
  drawConferenceBubbles(c, nowEpoch);

  requestAnimationFrame(frame);
}

/* ---------- Interfaz lateral ---------- */
function setConnection(kind, label) {
  connPill.className = `pill pill--${kind}`;
  connText.textContent = label;
}

function sessionStatus(session) {
  if (!session) return { text: "Sin sesión", cls: "is-off" };
  if (session.status === "waiting") return { text: "Aprobación", cls: "is-waiting" };
  if (session.status === "working") return { text: "Trabajando", cls: "is-working" };
  return { text: "Inactivo", cls: "is-idle" };
}

function renderRoster() {
  const stations = buildStations();
  rosterEl.textContent = "";
  let working = 0;
  let waiting = 0;
  let inMeeting = 0;
  const meeting = getActiveConferenceMeeting();
  const voiceMeeting = isVoiceConference(meeting);
  const attendees = new Set(meeting && Array.isArray(meeting.attendees) ? meeting.attendees : []);
  const chatter = serverState.chatter || {};
  const voicePending = serverState.voice?.pending || null;
  const nowEpoch = Date.now() + serverOffset;

  for (const st of stations) {
    const session = st.session;
    let status = sessionStatus(session);
    const busy = Boolean(session && (session.status === "working" || session.status === "waiting"));
    const isAttendee = Boolean(meeting && attendees.has(st.id) && (voiceMeeting || !busy));
    const isVoiceAttendee = Boolean(voiceMeeting && isAttendee);
    if (session && session.status === "working" && !isVoiceAttendee) working += 1;
    if (session && session.status === "waiting" && !isVoiceAttendee) waiting += 1;

    let roleText = st.cfg.role;
    if (isAttendee) {
      const line = chatter[st.id];
      const speaking = Boolean(line && line.until > nowEpoch && (line.context === "meeting" || line.context === "voice"));
      const preparing = Boolean(isVoiceAttendee && voicePending && voicePending.agent === st.id);
      status = { text: "Reunión", cls: "is-meeting" };
      roleText = `${st.cfg.role} · 📋 ${speaking ? "hablando en la reunión" : preparing ? "preparando respuesta" : "en la sala de conferencias"}`;
      inMeeting += 1;
    } else if (session && session.status === "working" && session.tool) {
      roleText = `${st.cfg.role} · ${session.tool}`;
    } else if (session && session.status === "waiting") {
      roleText = `${st.cfg.role} · esperando aprobación`;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = `agent-chip ${status.cls}${selectedAgent === st.id ? " is-selected" : ""}`;
    button.dataset.agent = st.id;
    button.style.setProperty("--agent-color", st.cfg.color);

    const dot = document.createElement("span");
    dot.className = "agent-dot";

    const meta = document.createElement("span");
    meta.className = "agent-meta";
    const name = document.createElement("span");
    name.className = "agent-name";
    name.textContent = st.cfg.label;
    const role = document.createElement("span");
    role.className = "agent-role";
    role.textContent = roleText;
    meta.append(name, role);

    const badge = document.createElement("span");
    badge.className = "agent-status";
    badge.textContent = status.text;

    button.append(dot, meta, badge);
    rosterEl.append(button);
  }

  const total = (serverState.sessions || []).length;
  const parts = [];
  if (working) parts.push(`${working} trabajando`);
  if (waiting) parts.push(`${waiting} esperando`);
  if (inMeeting) parts.push(`${inMeeting} en reunión`);
  if (parts.length) teamSummary.textContent = parts.join(" · ");
  else teamSummary.textContent = total ? `${total} ${total === 1 ? "sesión" : "sesiones"}` : "";
}

function renderFeed() {
  const items = (serverState.feed || []).slice(0, 50);
  feedEl.textContent = "";
  feedCount.textContent = items.length ? `${items.length}` : "";

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "feed-empty";
    empty.textContent = "Todavía no hay actividad. Abre OpenCode en este proyecto o prueba la demo para ver a los agentes en acción.";
    feedEl.append(empty);
    return;
  }

  for (const item of items) {
    const info = agentInfo(item.agent || "system");
    const li = document.createElement("li");
    li.className = `feed-item${item.kind ? ` feed-item--${item.kind}` : ""}`;
    li.style.setProperty("--agent-color", info.color);

    const time = document.createElement("span");
    time.className = "feed-time";
    time.textContent = formatTime(item.t);

    const agent = document.createElement("span");
    agent.className = "feed-agent";
    agent.textContent = info.label;

    const text = document.createElement("span");
    text.className = "feed-text";
    const icon = document.createElement("span");
    icon.className = "feed-icon";
    icon.textContent = FEED_ICONS[item.kind] || FEED_ICONS.info;
    text.append(icon, document.createTextNode(item.text || ""));

    li.append(time, agent, text);
    feedEl.append(li);
  }
}

function agentStatusInfo(id) {
  const list = (serverState.sessions || []).filter((session) => (session.agent || "build") === id);
  const score = (session) => (session.status === "waiting" ? 3 : session.status === "working" ? 2 : 1);
  const session = [...list].sort((a, b) => score(b) - score(a) || (b.updatedAt || 0) - (a.updatedAt || 0))[0] || null;
  const meeting = getActiveConferenceMeeting();
  const voiceMeeting = isVoiceConference(meeting);
  if (voiceMeeting && meeting && Array.isArray(meeting.attendees) && meeting.attendees.includes(id)) {
    const line = (serverState.chatter || {})[id];
    const nowEpoch = Date.now() + serverOffset;
    const speaking = Boolean(line && line.until > nowEpoch && (line.context === "meeting" || line.context === "voice"));
    const pending = serverState.voice?.pending;
    const preparing = Boolean(pending && pending.agent === id);
    return {
      cls: "is-meeting",
      text: `En reunión por voz · ${speaking ? "hablando en la sala" : preparing ? "preparando respuesta" : "sala de conferencias"}`,
    };
  }
  if (session && session.status === "working") {
    return {
      cls: "is-working",
      text: session.tool ? `Trabajando · ${session.tool}${session.detail ? ` · ${session.detail}` : ""}` : "Trabajando",
    };
  }
  if (session && session.status === "waiting") return { cls: "is-waiting", text: "Esperando aprobación" };
  if (meeting && Array.isArray(meeting.attendees) && meeting.attendees.includes(id)) {
    return { cls: "is-meeting", text: "En reunión · sala de conferencias" };
  }
  if (session) return { cls: "is-idle", text: "En escritorio · inactivo" };
  return { cls: "is-off", text: "Sin sesión activa" };
}

function adEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderAgentDetail() {
  if (!selectedAgent) {
    agentDetailEl.hidden = true;
    agentDetailEl.textContent = "";
    return;
  }
  const id = selectedAgent;
  const info = agentInfo(id);
  const profile = getAgentProfile(id);
  const status = agentStatusInfo(id);

  agentDetailEl.hidden = false;
  agentDetailEl.textContent = "";
  agentDetailEl.style.setProperty("--agent-color", info.color);

  const head = adEl("div", "ad-head");
  head.append(adEl("div", "ad-icon", profile.icon));
  const title = adEl("div", "ad-title");
  title.append(adEl("h3", "", info.label), adEl("div", "ad-role", profile.role), adEl("div", "ad-id", `${id} · ${profile.phase}`));
  head.append(title);
  const close = adEl("button", "ad-close", "✕");
  close.type = "button";
  close.title = "Cerrar ficha";
  close.setAttribute("aria-label", "Cerrar ficha del agente");
  close.addEventListener("click", () => {
    selectedAgent = null;
    renderRoster();
    renderAgentDetail();
  });
  head.append(close);
  agentDetailEl.append(head);

  const statusEl = adEl("div", `ad-status ${status.cls}`);
  statusEl.append(adEl("span", "dot"), document.createTextNode(status.text));
  agentDetailEl.append(statusEl);

  const section = (heading, content) => {
    const sec = adEl("div", "ad-section");
    sec.append(adEl("h4", "", heading), content);
    agentDetailEl.append(sec);
  };
  section("Misión", adEl("p", "", profile.mission));
  const tasks = adEl("ul", "");
  profile.tasks.forEach((task) => tasks.append(adEl("li", "", task)));
  section("Tareas principales", tasks);
  const chips = adEl("div", "ad-chips");
  profile.skills.forEach((skill) => chips.append(adEl("span", "ad-chip", skill)));
  section("Skills", chips);
  section("Alcance", adEl("p", "", profile.scope));
  const limits = adEl("ul", "");
  profile.limits.forEach((limit) => limits.append(adEl("li", "", limit)));
  section("Restricciones", limits);
  const officeStyle = resolveOfficeStyle((serverState.officeStyles || {})[id]);
  const officeBox = adEl("div", "ad-office");
  officeBox.append(adEl("p", "", `🎨 ${describeOfficeStyle(officeStyle)}`));
  const customizeBtn = adEl(
    "button",
    "ad-action-btn",
    serverState.officeCustomizing || customizingAgent === id ? "⏳ Personalizando…" : "🎨 Personalizar oficina",
  );
  customizeBtn.type = "button";
  customizeBtn.disabled = Boolean(serverState.officeCustomizing) || customizingAgent === id || !serverState.id;
  customizeBtn.title =
    "El agente elige un nuevo tema, planta, cuadro y objeto para su oficina (con IA en modo IA; preset local sin costo en modo Fijas)";
  customizeBtn.addEventListener("click", () => customizeOffice(id));
  officeBox.append(customizeBtn);
  section("Su oficina", officeBox);
  section("Entregable", adEl("p", "", profile.deliverable));
}

let customizingAgent = null;

async function customizeOffice(agent) {
  if (!selectedProjectId || customizingAgent) return;
  customizingAgent = agent;
  renderAgentDetail();
  try {
    await fetch("/office/customize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: selectedProjectId, agent }),
    });
  } catch {
    /* ignore */
  } finally {
    customizingAgent = null;
    renderAgentDetail();
  }
}

async function executeProposal(proposalId) {
  if (!selectedProjectId) return;
  try {
    const response = await fetch("/proposals/execute", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: selectedProjectId, proposalId }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      console.warn("No se pudo ejecutar la mejora:", data.error || response.status);
    }
  } catch {
    /* ignore */
  }
}

async function cancelExecution() {
  if (!selectedProjectId) return;
  try {
    await fetch("/proposals/cancel", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: selectedProjectId }),
    });
  } catch {
    /* ignore */
  }
}

function renderChatterControl() {
  if (!chatterSelect) return;
  chatterSelect.disabled = !serverState.id;
  const mode = serverState.chatterMode || "fixed";
  if (chatterSelect.value !== mode) chatterSelect.value = mode;
}

function renderMeetingUI() {
  if (meetingBtn) {
    const hasProject = Boolean(serverState.id);
    const meeting = serverState.meeting;
    const active = Boolean(meeting && meeting.active);
    const voiceMeetingActive = Boolean(serverState.voice?.meeting?.active);
    meetingBtn.disabled = !hasProject || (!active && voiceMeetingActive);
    meetingBtn.classList.toggle("is-meeting-live", active);
    meetingBtn.textContent = active ? "■ Terminar reunión" : "📋 Reunión";
    meetingBtn.title = active
      ? "Terminar la reunión en curso"
      : voiceMeetingActive
        ? "Hay una reunión por voz en curso; termínala desde el panel Reunión por voz"
        : "Convocar al equipo a la sala de conferencias para organizarse y proponer mejoras (con IA en modo IA; investigación local sin costo en modo Fijas)";
  }
  if (autonomyToggle) {
    autonomyToggle.disabled = !serverState.id;
    autonomyToggle.checked = Boolean(serverState.autonomy);
    const row = autonomyToggle.closest(".autonomy-row");
    if (row) row.classList.toggle("is-on", Boolean(serverState.autonomy));
  }
  renderProposals();
}

function renderProposals() {
  if (!proposalsEl) return;
  const meeting = serverState.meeting;
  const proposals = Array.isArray(serverState.proposals) ? serverState.proposals : [];
  proposalsEl.textContent = "";
  if (proposalCountEl) proposalCountEl.textContent = proposals.length ? `${proposals.length}` : "";

  if (meetingStatusEl) {
    if (meeting && meeting.active) {
      const phase = meeting.phase === "live" ? "en curso" : meeting.ready ? "por comenzar" : "convocando";
      meetingStatusEl.hidden = false;
      meetingStatusEl.className = `meeting-status is-live${meeting.phase === "live" ? " is-speaking" : ""}`;
      meetingStatusEl.textContent = "";
      const title = document.createElement("div");
      title.className = "meeting-status-title";
      title.textContent = `📋 Reunión ${phase}${meeting.topic ? `: ${meeting.topic}` : ""}`;
      const sub = document.createElement("div");
      sub.className = "meeting-status-sub";
      const count = (meeting.attendees || []).length;
      const current = meeting.current ? ` · habla ${agentInfo(meeting.current.speaker).label}` : "";
      sub.textContent = `${count} agente${count === 1 ? "" : "s"} en la sala de conferencias${
        meeting.mode === "ai" ? " · investigando con IA" : " · investigación local"
      }${current}`;
      meetingStatusEl.append(title, sub);
    } else if (serverState.execution) {
      const execution = serverState.execution;
      meetingStatusEl.hidden = false;
      meetingStatusEl.className = "meeting-status is-execution";
      meetingStatusEl.textContent = "";
      const title = document.createElement("div");
      title.className = "meeting-status-title";
      title.textContent = `⚙️ Ejecutando mejora: ${execution.proposalTitle || "propuesta"}`;
      const sub = document.createElement("div");
      sub.className = "meeting-status-sub";
      sub.textContent = `${agentInfo(execution.agent).label} trabajando en el proyecto · ${
        execution.auto ? "autonomía" : "orden manual"
      } · los cambios se aplican en el proyecto`;
      meetingStatusEl.append(title, sub);
    } else if (meeting && meeting.phase === "ended" && meeting.topic) {
      meetingStatusEl.hidden = false;
      meetingStatusEl.className = "meeting-status is-done";
      const count = (meeting.proposals || []).length;
      meetingStatusEl.textContent = `📋 Última reunión: ${meeting.topic} · ${count} propuesta${count === 1 ? "" : "s"}`;
    } else {
      meetingStatusEl.hidden = true;
      meetingStatusEl.textContent = "";
    }
  }

  if (!proposals.length) {
    const empty = document.createElement("li");
    empty.className = "proposal-empty";
    empty.textContent =
      "Aún no hay propuestas. Los agentes investigan el proyecto y las generan cuando se reúnen en la sala de conferencias.";
    proposalsEl.append(empty);
    return;
  }

  const liveMeetingId = meeting && meeting.active && meeting.phase !== "ended" ? meeting.id : null;
  for (const proposal of proposals.slice(0, 8)) {
    const owner = agentInfo(proposal.owner || "system");
    const li = document.createElement("li");
    li.className = "proposal-card";
    li.style.setProperty("--agent-color", owner.color);

    const head = document.createElement("div");
    head.className = "proposal-head";
    const dot = document.createElement("span");
    dot.className = "proposal-dot";
    const title = document.createElement("span");
    title.className = "proposal-title";
    title.textContent = proposal.title;
    head.append(dot, title);

    const meta = document.createElement("div");
    meta.className = "proposal-meta";
    const area = document.createElement("span");
    area.className = "proposal-chip";
    area.textContent = proposal.area || "General";
    const prio = document.createElement("span");
    prio.className = `proposal-chip proposal-prio proposal-prio--${proposal.priority || "media"}`;
    prio.textContent = `Prioridad ${proposal.priority || "media"}`;
    const ownerEl = document.createElement("span");
    ownerEl.className = "proposal-owner";
    ownerEl.style.color = owner.color;
    ownerEl.textContent = `👤 ${owner.label}`;
    meta.append(area, prio, ownerEl);

    li.append(head, meta);
    if (proposal.problem) {
      const problem = document.createElement("p");
      problem.className = "proposal-problem";
      problem.textContent = proposal.problem;
      li.append(problem);
    }
    if (Array.isArray(proposal.actions) && proposal.actions.length) {
      const list = document.createElement("ul");
      list.className = "proposal-actions";
      proposal.actions.slice(0, 3).forEach((action) => {
        const item = document.createElement("li");
        item.textContent = action;
        list.append(item);
      });
      li.append(list);
    }
    if (proposal.impact) {
      const impact = document.createElement("p");
      impact.className = "proposal-impact";
      impact.textContent = `Impacto: ${proposal.impact}`;
      li.append(impact);
    }
    if (liveMeetingId && proposal.meetingId === liveMeetingId) {
      const tag = document.createElement("span");
      tag.className = "proposal-tag";
      tag.textContent = "Propuesta de la reunión actual";
      li.append(tag);
    }

    const status = proposal.status || "propuesta";
    const isRunning = status === "en_curso";
    const isDone = status === "ejecutada";
    const isError = status === "error";
    if (isDone || isError || isRunning) {
      const statusRow = document.createElement("div");
      statusRow.className = "proposal-status-row";
      const statusTag = document.createElement("span");
      statusTag.className = `proposal-status ${isDone ? "is-done" : isError ? "is-error" : "is-running"}`;
      statusTag.textContent = isDone ? "✅ Ejecutada" : isError ? "⚠ No se pudo ejecutar" : "⏳ Ejecutando…";
      statusRow.append(statusTag);
      li.append(statusRow);
    }
    if (isDone && proposal.executionSummary) {
      const summary = document.createElement("p");
      summary.className = "proposal-summary";
      summary.textContent = proposal.executionSummary;
      li.append(summary);
    }
    if (isError && proposal.executionError) {
      const errorEl = document.createElement("p");
      errorEl.className = "proposal-error";
      errorEl.textContent = proposal.executionError;
      li.append(errorEl);
    }
    const actionsRow = document.createElement("div");
    actionsRow.className = "proposal-actions-row";
    if (isRunning) {
      const stopBtn = document.createElement("button");
      stopBtn.type = "button";
      stopBtn.className = "proposal-btn proposal-btn--stop";
      stopBtn.textContent = "■ Detener";
      stopBtn.title = "Interrumpir la ejecución de esta mejora";
      stopBtn.addEventListener("click", () => cancelExecution());
      actionsRow.append(stopBtn);
    } else if (!isDone) {
      const execBtn = document.createElement("button");
      execBtn.type = "button";
      execBtn.className = "proposal-btn proposal-btn--run";
      execBtn.textContent = isError ? "↻ Reintentar ejecución" : "▶ Ejecutar mejora";
      execBtn.title =
        "El agente responsable implementa esta mejora en el proyecto con OpenCode (consume tokens y modifica archivos; no hace commit)";
      if (serverState.execution) {
        execBtn.disabled = true;
        execBtn.title = "Ya hay una mejora en ejecución en este proyecto";
      }
      execBtn.addEventListener("click", () => executeProposal(proposal.id));
      actionsRow.append(execBtn);
    }
    if (actionsRow.children.length) li.append(actionsRow);

    proposalsEl.append(li);
  }
  if (proposals.length > 8) {
    const more = document.createElement("li");
    more.className = "proposal-more";
    more.textContent = `+ ${proposals.length - 8} propuestas anteriores`;
    proposalsEl.append(more);
  }
}

function selectAgent2D(id) {
  selectedAgent = selectedAgent === id ? null : id;
  renderRoster();
  renderAgentDetail();
}

function updateConnection() {
  if (!serverConnected) {
    setConnection("err", "Servidor no disponible");
    return;
  }
  const alive = serverState.pluginAlive && Date.now() - serverState.pluginSeenAt < 40_000;
  if (alive) {
    setConnection("on", "OpenCode conectado");
    return;
  }
  if ((serverState.sessions || []).length) {
    setConnection("warn", "OpenCode inactivo");
    return;
  }
  setConnection("off", "Esperando a OpenCode");
}

function pickDefaultProject(list) {
  let best = null;
  let bestTime = 0;
  for (const project of list) {
    const t = (project.feed && project.feed[0] && project.feed[0].t) || 0;
    if (t > bestTime) {
      bestTime = t;
      best = project;
    }
  }
  if (best) return best;
  return (
    list.find((project) => /verifycode2\.0$/i.test(project.id)) ||
    list.find((project) => /verifycode/i.test(project.id)) ||
    [...list].sort((a, b) => a.project.localeCompare(b.project))[0]
  );
}

function renderProjectOptions() {
  const key =
    allProjects.map((project) => `${project.id}|${project.project}|${project.pluginAlive ? 1 : 0}`).join("||") +
    "#" +
    (selectedProjectId || "");
  if (key === projectOptionsKey) return;
  projectOptionsKey = key;
  projectSelect.textContent = "";
  if (!allProjects.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Sin proyectos";
    projectSelect.append(option);
    projectSelect.disabled = true;
    return;
  }
  projectSelect.disabled = false;
  for (const project of allProjects) {
    const option = document.createElement("option");
    option.value = project.id;
    option.textContent = project.pluginAlive ? project.project : `${project.project} (sin conexión)`;
    projectSelect.append(option);
  }
  projectSelect.value = selectedProjectId || allProjects[0].id;
}

function applyServerState(next) {
  allProjects = (next && Array.isArray(next.projects) ? next.projects : [])
    .slice()
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  let chosen = selectedProjectId ? allProjects.find((project) => project.id === selectedProjectId) : null;
  if (!chosen && allProjects.length) {
    chosen = pickDefaultProject(allProjects);
  }
  if (chosen) {
    selectedProjectId = chosen.id;
    storeProject(selectedProjectId);
    serverState = chosen;
  } else {
    selectedProjectId = null;
    serverState = emptyProject();
  }
  serverOffset = ((next && next.now) || Date.now()) - Date.now();
  renderProjectOptions();
}

function selectProject(id) {
  selectedProjectId = id || null;
  storeProject(selectedProjectId);
  serverState = allProjects.find((project) => project.id === selectedProjectId) || emptyProject();
  pulses = [];
  selectedAgent = null;
  renderUI();
}

function renderUI() {
  const project = serverState.project || "Oficina Agentes STC";
  projectLabel.textContent = serverState.version ? `${project} · OpenCode v${serverState.version}` : project;
  const hasProject = Boolean(serverState.id);
  demoBtn.disabled = !hasProject || Boolean(serverState.demoRunning);
  demoBtn.textContent = serverState.demoRunning ? "⏳ Demo en curso" : "▶ Ver demo";
  resetBtn.disabled = !hasProject;
  renderRoster();
  renderFeed();
  renderAgentDetail();
  renderChatterControl();
  renderMeetingUI();
  voiceUI.update(serverState);
  updateConnection();
}

/* ---------- Eventos en vivo ---------- */
function onLiveEvent(ev) {
  if (!ev || !ev.kind) return;
  voiceUI.handleEvent(ev);

  if (ev.kind === "reset") {
    pulses = [];
    return;
  }

  const nowPerf = performance.now();

  if (ev.kind === "session" && ev.parentID && ev.parentAgent && ev.parentAgent !== ev.agent) {
    pulses.push({
      from: ev.parentAgent,
      to: ev.agent,
      color: agentInfo(ev.agent).color,
      label: "delegación",
      start: nowPerf,
      dur: 1700,
    });
  }

  if (ev.kind === "status" && ev.status === "idle" && ev.outcome === "succeeded" && ev.parentAgent && ev.parentAgent !== ev.agent) {
    pulses.push({
      from: ev.agent,
      to: ev.parentAgent,
      color: "#10b981",
      label: "listo",
      start: nowPerf,
      dur: 1500,
    });
  }
}

/* ---------- Conexión SSE ---------- */
function connect() {
  const source = new EventSource("/events");

  source.onopen = () => {
    serverConnected = true;
    updateConnection();
  };

  source.onerror = () => {
    serverConnected = false;
    updateConnection();
  };

  source.addEventListener("state", (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.state) applyServerState(message.state);
    if (message.event && (!message.event.projectId || message.event.projectId === selectedProjectId)) onLiveEvent(message.event);
    renderUI();
  });
}

/* ---------- Acciones ---------- */
rosterEl.addEventListener("click", (event) => {
  const button = event.target.closest(".agent-chip");
  if (!button) return;
  selectAgent2D(button.dataset.agent);
});

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  const px = (event.clientX - rect.left - ox) / scale;
  const py = (event.clientY - rect.top - oy) / scale;
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  const stations = buildStations();
  for (const st of stations) {
    const { x, y } = st.desk;
    if (Math.abs(px - x) <= 120 && py >= y - 105 && py <= y + 50) {
      selectAgent2D(st.id);
      break;
    }
  }
});

chatterSelect.addEventListener("change", () => {
  if (!selectedProjectId) return;
  const mode = chatterSelect.value;
  serverState = { ...serverState, chatterMode: mode };
  renderChatterControl();
  fetch("/settings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ projectId: selectedProjectId, chatter: mode }),
  }).catch(() => {});
});

projectSelect.addEventListener("change", () => {
  selectProject(projectSelect.value);
});

if (autonomyToggle) {
  autonomyToggle.addEventListener("change", () => {
    if (!selectedProjectId) return;
    const enabled = autonomyToggle.checked;
    if (enabled) {
      const ok = window.confirm(
        "Autonomía: los agentes van a ejecutar las propuestas pendientes en el proyecto usando OpenCode.\n\nEsto consume tokens y modifica archivos del proyecto (sin hacer commit). ¿Activar?",
      );
      if (!ok) {
        autonomyToggle.checked = false;
        return;
      }
    }
    serverState = { ...serverState, autonomy: enabled };
    renderMeetingUI();
    fetch("/settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: selectedProjectId, autonomy: enabled }),
    }).catch(() => {});
  });
}

if (meetingBtn) {
  meetingBtn.addEventListener("click", async () => {
    if (!selectedProjectId || meetingBtn.disabled) return;
    const active = Boolean(serverState.meeting && serverState.meeting.active);
    meetingBtn.disabled = true;
    try {
      if (active) {
        await fetch("/meeting/stop", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ projectId: selectedProjectId }),
        });
      } else {
        const response = await fetch("/meeting", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ projectId: selectedProjectId }),
        });
        if (!response.ok) meetingBtn.disabled = false;
      }
    } catch {
      meetingBtn.disabled = false;
    }
  });
}

/* ---------- Reuniones automáticas (cada ~4 min si hay equipo libre y la vista está visible) ---------- */
const PAGE_STARTED_AT = Date.now();
let lastAutoMeetingAttempt = Date.now();

function maybeAutoMeeting() {
  if (!selectedProjectId || !serverState.id) return;
  if (!serverConnected) return;
  if (document.visibilityState !== "visible") return;
  if ((serverState.chatterMode || "fixed") === "off") return;
  const meeting = serverState.meeting;
  if (meeting && meeting.active) return;
  if (serverState.voice?.meeting?.active) return;
  const nowMs = Date.now();
  if (nowMs - PAGE_STARTED_AT < 90_000) return;
  if (nowMs - lastAutoMeetingAttempt < 45_000) return;
  const lastAt = Math.max(serverState.lastMeetingAt || 0, meeting?.endedAt || 0, meeting?.startedAt || 0, serverState.createdAt || 0);
  if (nowMs - lastAt < 4 * 60_000) return;
  lastAutoMeetingAttempt = nowMs;
  fetch("/meeting", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ projectId: selectedProjectId, auto: true }),
  }).catch(() => {});
}

/* ---------- Personalización automática inicial de las oficinas ---------- */
let lastAutoOfficeAttempt = 0;

function maybeAutoOffice() {
  if (!selectedProjectId || !serverState.id) return;
  if (!serverConnected) return;
  if (document.visibilityState !== "visible") return;
  if ((serverState.chatterMode || "fixed") === "off") return;
  if (serverState.officeCustomizing) return;
  const nowMs = Date.now();
  if (nowMs - PAGE_STARTED_AT < 25_000) return;
  if (nowMs - lastAutoOfficeAttempt < 60_000) return;
  const styles = serverState.officeStyles || {};
  const missing = AGENT_ORDER.some((id) => !styles[id]);
  if (!missing) return;
  lastAutoOfficeAttempt = nowMs;
  fetch("/office/customize", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ projectId: selectedProjectId, all: true, auto: true }),
  }).catch(() => {});
}

demoBtn.addEventListener("click", async () => {
  demoBtn.disabled = true;
  try {
    const query = selectedProjectId ? `?project=${encodeURIComponent(selectedProjectId)}` : "";
    const response = await fetch(`/demo${query}`, { method: "POST" });
    if (!response.ok && response.status !== 409) demoBtn.disabled = false;
  } catch {
    demoBtn.disabled = false;
  }
});

resetBtn.addEventListener("click", async () => {
  try {
    const query = selectedProjectId ? `?project=${encodeURIComponent(selectedProjectId)}` : "";
    await fetch(`/reset${query}`, { method: "POST" });
  } catch {
    /* ignore */
  }
});

/* ---------- Arranque ---------- */
new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
resizeCanvas();
setInterval(() => {
  updateConnection();
  renderRoster();
  renderMeetingUI();
  maybeAutoMeeting();
  maybeAutoOffice();
}, 1000);
renderProjectOptions();
renderUI();
connect();
requestAnimationFrame(frame);
