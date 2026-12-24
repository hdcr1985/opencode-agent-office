/* Agent Office 3D · cliente principal */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { AGENTS, AGENT_ORDER, EXTRA_COLORS, EXTRA_SEATS, AVATAR_OFFSET, seatForAgent } from "./config.js";
import { buildWorld } from "./world.js";
import { createAgentRig, setDeskToy } from "./avatars.js";
import { createSimulation } from "./sim.js";
import { drawMonitorScreen } from "./textures.js";
import { getAgentProfile, getAgentGender } from "../agents-data.js";
import { resolveOfficeStyle, officeStyleColor, describeOfficeStyle, OFFICE_THEMES, OFFICE_PLANTS, OFFICE_ARTS, OFFICE_TOYS } from "../office-style.mjs";
import { initVoicePanel, buildVoiceConferenceMeeting } from "../voice-client.mjs";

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

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

/* ---------- DOM ---------- */
const canvas = document.getElementById("office3d");
const canvasWrap = document.getElementById("canvasWrap");
const projectLabel = document.getElementById("projectLabel");
const projectSelect = document.getElementById("projectSelect");
const connPill = document.getElementById("connPill");
const connText = document.getElementById("connText");
const demoBtn = document.getElementById("demoBtn");
const resetBtn = document.getElementById("resetBtn");
const homeBtn = document.getElementById("homeBtn");
const rotateBtn = document.getElementById("rotateBtn");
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

function voiceMeetingActive() {
  return Boolean(serverState.voice?.meeting?.active);
}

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

/** Para la simulación: las sesiones de voz no sacan al agente de la sala mientras dura la reunión por voz. */
function simSessions() {
  const sessions = serverState.sessions || [];
  if (!voiceMeetingActive()) return sessions;
  return sessions.filter((session) => !session.voice);
}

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
let selectedAgent = null;
let autoRotate = false;
let camTween = null;

/* ---------- Renderer, escena, cámara ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = "label-layer";
canvasWrap.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();
} catch (error) {
  console.warn("No se pudo crear el entorno PMREM", error);
}

const camera = new THREE.PerspectiveCamera(35, 1.6, 0.1, 140);
const HOME = { pos: new THREE.Vector3(5.2, 20.6, 31.8), target: new THREE.Vector3(0.0, 0.2, -0.2) };
camera.position.copy(HOME.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.75;
controls.minDistance = 6.0;
controls.maxDistance = 58;
controls.minPolarAngle = 0.22;
controls.maxPolarAngle = 1.43;
controls.minAzimuthAngle = -1.15;
controls.maxAzimuthAngle = 1.15;
controls.enablePan = false;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.55;
controls.update();
controls.addEventListener("start", () => {
  camTween = null;
});

/* ---------- Mundo, agentes y simulación ---------- */
const world = buildWorld(scene);
const rigs = new Map();
const hitMeshes = [];

function registerHitMeshes(rig) {
  rig.selection.traverse((obj) => {
    obj.userData.noPick = true;
  });
  const collect = (root) => {
    root.traverse((obj) => {
      if (obj.isMesh && !obj.userData.noPick) {
        obj.userData.agentId = rig.id;
        hitMeshes.push(obj);
      }
    });
  };
  collect(rig.desk);
  collect(rig.avatar.root);
}

for (const id of AGENT_ORDER) {
  const rig = createAgentRig({ id, cfg: AGENTS[id], scene, seat: seatForAgent(id) });
  rigs.set(id, rig);
  registerHitMeshes(rig);
}
const sim = createSimulation({ rigs });

function prettyId(id) {
  return id.replace(/[-_]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function ensureRigs(sessions) {
  let extras = [...rigs.values()].filter((rig) => rig.extra).length;
  for (const session of sessions || []) {
    const id = session.agent || "build";
    if (rigs.has(id) || AGENTS[id]) continue;
    const index = extras % EXTRA_SEATS.length;
    const def = EXTRA_SEATS[index];
    const cfg = {
      label: prettyId(id),
      role: "Agente",
      color: EXTRA_COLORS[index % EXTRA_COLORS.length],
      skin: "#f1c27d",
      hair: "#1f2937",
      look: { hair: "short", glasses: false },
      desk: { x: def.x, z: def.z },
      screen: "code",
    };
    const seat = { x: def.x + AVATAR_OFFSET.x, z: def.z + AVATAR_OFFSET.z, yaw: 0, linkNode: def.linkNode };
    const rig = createAgentRig({ id, cfg, scene, seat, extra: true });
    rigs.set(id, rig);
    registerHitMeshes(rig);
    extras += 1;
  }
}

function colorForAgent(id) {
  if (AGENTS[id]) return AGENTS[id].color;
  const rig = rigs.get(id);
  if (rig) return rig.cfg.color;
  return "#94a3b8";
}

function agentLabel(id) {
  if (AGENTS[id]) return AGENTS[id].label;
  const rig = rigs.get(id);
  if (rig) return rig.cfg.label;
  return prettyId(id || "system");
}

/* ---------- Cámara y selección ---------- */
function startCamTween(pos, target, dur = 950) {
  camTween = {
    t0: performance.now(),
    dur,
    fromPos: camera.position.clone(),
    toPos: pos.clone(),
    fromTarget: controls.target.clone(),
    toTarget: target.clone(),
  };
}

function focusCameraOn(rig) {
  const desk = rig.cfg.desk;
  const target = new THREE.Vector3(desk.x - 0.15, 1.15, desk.z - 0.15);
  const towardCenter = desk.x < 0 ? 4.6 : -4.6;
  const pos = new THREE.Vector3(target.x + towardCenter, 4.6, target.z + 6.4);
  startCamTween(pos, target, 900);
}

function setAutoRotate(on) {
  autoRotate = on;
  controls.autoRotate = on;
  rotateBtn.classList.toggle("is-active", on);
  rotateBtn.textContent = on ? "⏸ Detener giro" : "↻ Auto-rotar";
}

function selectAgent(id) {
  selectedAgent = selectedAgent === id ? null : id;
  for (const rig of rigs.values()) {
    rig.selected = selectedAgent === rig.id;
    rig.selection.visible = rig.selected;
  }
  if (selectedAgent) {
    setAutoRotate(false);
    const rig = rigs.get(selectedAgent);
    if (rig) focusCameraOn(rig);
  } else {
    startCamTween(HOME.pos.clone(), HOME.target.clone());
  }
  renderRoster();
  renderAgentDetail();
}

function deselectAgent() {
  selectedAgent = null;
  for (const rig of rigs.values()) {
    rig.selected = false;
    rig.selection.visible = false;
  }
  renderRoster();
  renderAgentDetail();
}

function goHome() {
  selectedAgent = null;
  for (const rig of rigs.values()) {
    rig.selected = false;
    rig.selection.visible = false;
  }
  startCamTween(HOME.pos.clone(), HOME.target.clone());
  renderRoster();
  renderAgentDetail();
}

/* ---------- Selección con clic en el 3D ---------- */
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let pointerDown = null;
canvas.addEventListener("pointerdown", (event) => {
  pointerDown = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener("pointerup", (event) => {
  if (!pointerDown) return;
  const dx = event.clientX - pointerDown.x;
  const dy = event.clientY - pointerDown.y;
  pointerDown = null;
  if (Math.hypot(dx, dy) > 6) return;
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(hitMeshes, false);
  if (hits.length) {
    const id = hits[0].object.userData.agentId;
    if (id) selectAgent(id);
  }
});

/* ---------- Sesiones ---------- */
function rankSession(session) {
  if (session.status === "waiting") return 5;
  if (session.status === "working") return 4;
  return 2;
}

function activeSession(list) {
  if (!list || !list.length) return null;
  return [...list].sort((a, b) => rankSession(b) - rankSession(a) || (b.updatedAt || 0) - (a.updatedAt || 0))[0];
}

function groupSessions(sessions) {
  const grouped = new Map();
  for (const session of sessions || []) {
    const agent = session.agent || "build";
    if (!grouped.has(agent)) grouped.set(agent, []);
    grouped.get(agent).push(session);
  }
  return grouped;
}

/* ---------- Pantallas y burbujas ---------- */
const tmpColor = new THREE.Color();

function updateRigVisuals(tSec, tMs, nowPerf, dt, grouped) {
  const nowEpoch = Date.now() + serverOffset;
  for (const rig of rigs.values()) {
    const session = activeSession(grouped.get(rig.id));
    const status = session ? session.status : "none";
    rig.lastStatus = status;
    const projectName = serverState.project || "";
    const key = `${session?.sessionID || "none"}:${status}:${session?.updatedAt || 0}:${projectName}`;
    const animated = status === "working";

    if (rig.screenKey !== key || (animated && nowPerf - rig.lastScreenDraw > 110)) {
      rig.screenKey = key;
      rig.lastScreenDraw = nowPerf;
      drawMonitorScreen(rig.monitor.ctx, 320, 180, rig.cfg, session, tMs, projectName);
      rig.monitor.texture.needsUpdate = true;
    }

    let targetIntensity = 0;
    let lightHex = rig.cfg.color;
    if (session) {
      if (status === "working") targetIntensity = 2.4 + Math.sin(tSec * 3 + rig.phase) * 0.3;
      else if (status === "waiting") {
        targetIntensity = 1.9 + Math.sin(tSec * 4 + rig.phase) * 0.25;
        lightHex = "#f59e0b";
      } else targetIntensity = 0.55;
    }
    rig.light.intensity += (targetIntensity - rig.light.intensity) * (1 - Math.exp(-dt * 6));
    rig.light.color.lerp(tmpColor.set(lightHex), 1 - Math.exp(-dt * 4));

    // burbuja
    const chatter = serverState.chatter && serverState.chatter[rig.id];
    const chatterActive = chatter && chatter.until > nowEpoch;
    const chatterTone =
      chatter && chatter.context === "meeting"
        ? "meeting"
        : chatter && chatter.context === "office"
          ? "office"
          : chatter && chatter.context === "voice"
            ? "voice"
            : "chat";
    const chatterKey = `chat:${chatterTone}:${chatter ? chatter.text : ""}`;
    let mode = "hidden";
    let text = "";
    let tone = "info";
    let bubbleKey = "hidden";
    if (session) {
      const visible = session.bubble && (session.bubbleUntil === 0 || session.bubbleUntil > nowEpoch);
      if (visible) {
        mode = "text";
        text = session.bubble;
        tone = session.bubbleTone || "info";
        bubbleKey = `t:${tone}:${text}`;
      } else if (status === "working") {
        mode = "typing";
        bubbleKey = "typing";
      } else if (status === "waiting") {
        mode = "text";
        text = "⏸ Esperando aprobación";
        tone = "wait";
        bubbleKey = "wait";
      } else if (chatterActive) {
        mode = "text";
        text = `“${chatter.text}”`;
        tone = chatterTone;
        bubbleKey = chatterKey;
      } else if (status === "idle") {
        mode = "zzz";
        bubbleKey = "zzz";
      }
    } else if (chatterActive) {
      mode = "text";
      text = `“${chatter.text}”`;
      tone = chatterTone;
      bubbleKey = chatterKey;
    }

    if (rig.bubble.lastKey !== bubbleKey) {
      rig.bubble.lastKey = bubbleKey;
      const box = rig.bubble.box;
      if (mode === "hidden") {
        box.className = "bubble is-hidden";
      } else if (mode === "typing") {
        box.className = "bubble is-typing";
        box.innerHTML = "<span></span><span></span><span></span>";
      } else if (mode === "zzz") {
        box.className = "bubble is-zzz";
        box.textContent = "z z";
      } else {
        box.className = `bubble tone-${tone}`;
        box.textContent = text;
      }
    }
  }
}

/* ---------- Evitar que las etiquetas se pisen entre sí ---------- */
const labelWorldPos = new THREE.Vector3();

function declutterLabels() {
  const width = canvasWrap.clientWidth;
  const height = canvasWrap.clientHeight;
  if (!width || !height) return;
  const items = [];
  for (const rig of rigs.values()) {
    labelWorldPos.set(0, 2.05, 0);
    rig.avatar.root.localToWorld(labelWorldPos);
    labelWorldPos.project(camera);
    let priority = 1;
    if (rig.id === selectedAgent) priority = 6;
    else if (rig.lastStatus === "working") priority = 5;
    else if (rig.lastStatus === "waiting") priority = 4.5;
    else if (rig.atDesk) priority = 3;
    else if (rig.activityInfo) priority = 2;
    items.push({
      rig,
      priority,
      sx: (labelWorldPos.x * 0.5 + 0.5) * width,
      sy: (-labelWorldPos.y * 0.5 + 0.5) * height,
      behind: labelWorldPos.z > 1,
    });
  }
  items.sort((a, b) => b.priority - a.priority);
  const shown = [];
  for (const item of items) {
    if (item.behind) {
      item.rig.label.box.style.visibility = "hidden";
      continue;
    }
    const clash = shown.some((other) => Math.abs(other.sx - item.sx) < 108 && Math.abs(other.sy - item.sy) < 22);
    item.rig.label.box.style.visibility = clash ? "hidden" : "visible";
    if (!clash) shown.push(item);
  }
}

/* ---------- Pulsos de delegación ---------- */
const pulses = [];

function spawnPulse(fromId, toId, color, label, dur = 1.6) {
  const fromRig = rigs.get(fromId);
  const toRig = rigs.get(toId);
  if (!fromRig || !toRig || fromId === toId) return;

  const p0 = new THREE.Vector3(fromRig.desk.position.x, 1.65, fromRig.desk.position.z - 0.1);
  const p2 = new THREE.Vector3(toRig.desk.position.x, 1.55, toRig.desk.position.z - 0.1);
  const p1 = p0.clone().add(p2).multiplyScalar(0.5);
  p1.y += 1.7 + p0.distanceTo(p2) * 0.12;
  const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
  const points = curve.getPoints(44);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineDashedMaterial({ color, dashSize: 0.24, gapSize: 0.15, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(geometry, material);
  line.computeLineDistances();
  geometry.setDrawRange(0, 0);
  scene.add(line);

  const orb = new THREE.Group();
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })));
  orb.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 14, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }),
    ),
  );
  orb.position.copy(p0);
  scene.add(orb);

  const rootEl = document.createElement("div");
  rootEl.className = "c2d-pulse";
  const boxEl = document.createElement("div");
  boxEl.className = "pulse-label";
  boxEl.textContent = label;
  boxEl.style.background = color;
  rootEl.append(boxEl);
  const labelObj = new CSS2DObject(rootEl);
  labelObj.position.copy(curve.getPoint(0.5));
  scene.add(labelObj);

  pulses.push({ start: performance.now() / 1000, dur, curve, line, geometry, orb, material, labelObj, rootEl, boxEl, total: 44 });
}

function removePulse(index) {
  const pulse = pulses[index];
  scene.remove(pulse.line);
  scene.remove(pulse.orb);
  scene.remove(pulse.labelObj);
  pulse.geometry.dispose();
  pulse.material.dispose();
  pulse.orb.children.forEach((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
  });
  pulse.rootEl.remove();
  pulses.splice(index, 1);
}

function clearPulses() {
  for (let i = pulses.length - 1; i >= 0; i--) removePulse(i);
}

function updatePulses(t) {
  for (let i = pulses.length - 1; i >= 0; i--) {
    const pulse = pulses[i];
    const age = t - pulse.start;
    const u = clamp(age / pulse.dur, 0, 1);
    const eased = easeInOut(u);
    pulse.geometry.setDrawRange(0, Math.floor(eased * pulse.total) + 1);
    pulse.orb.position.copy(pulse.curve.getPoint(eased));
    const fade = age > pulse.dur ? clamp(1 - (age - pulse.dur) / 0.38, 0, 1) : 1;
    pulse.material.opacity = 0.95 * fade;
    pulse.boxEl.style.opacity = String(fade);
    pulse.orb.scale.setScalar(fade * (1 + Math.sin(t * 10) * 0.12));
    if (age > pulse.dur + 0.38) removePulse(i);
  }
}

/* ---------- Selección de proyecto ---------- */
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
  const previous = selectedProjectId || null;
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
    world.setProjectName(chosen.project);
  } else {
    selectedProjectId = null;
    serverState = emptyProject();
    world.setProjectName("");
  }
  serverOffset = ((next && next.now) || Date.now()) - Date.now();
  renderProjectOptions();
  return (chosen ? chosen.id : null) !== previous;
}

function resetSceneForProject() {
  clearPulses();
  selectedAgent = null;
  for (const rig of rigs.values()) {
    rig.selected = false;
    rig.selection.visible = false;
  }
  chatterGroups.clear();
  chatterSpeakerIndex.clear();
  lastChatterTick = 0;
  conferenceScreenKey = "";
  officeStylesKey = "";
  sim.resetAll();
  ensureRigs(serverState.sessions || []);
  sim.setSessions(simSessions());
  sim.setMeeting(getConferenceMeeting());
  applyOfficeStylesToScene(true);
  renderRoster();
}

/* ---------- Pantalla de la sala de conferencias ---------- */
let conferenceScreenKey = "";

function updateConferenceScreen() {
  const meeting = getConferenceMeeting();
  const proposals = serverState.proposals || [];
  const current = meeting && meeting.current ? `${meeting.current.speaker}:${meeting.current.t}:${meeting.current.text}` : "";
  const key = [
    serverState.id || "",
    serverState.project || "",
    meeting
      ? `${meeting.kind || "normal"}:${meeting.id}:${meeting.phase}:${meeting.active ? 1 : 0}:${meeting.ready ? 1 : 0}:${meeting.topic}:${(meeting.proposals || []).length}:${(meeting.attendees || []).join(",")}:${meeting.lineIndex}`
      : "none",
    current,
    proposals.length,
  ].join("|");
  if (key === conferenceScreenKey) return;
  conferenceScreenKey = key;
  world.drawConferenceScreen({ project: serverState.project || "", meeting, proposals });
}

/* ---------- Personalización de oficinas (tema, planta, cuadro y objeto) ---------- */
let officeStylesKey = "";
function applyOfficeStylesToScene(force = false) {
  const styles = serverState.officeStyles || {};
  const key = `${serverState.id || ""}|${JSON.stringify(styles)}`;
  if (!force && key === officeStylesKey) return;
  officeStylesKey = key;
  if (typeof world.applyOfficeStyles === "function") world.applyOfficeStyles(styles);
  for (const rig of rigs.values()) {
    const cfg = AGENTS[rig.id] || rig.cfg;
    const style = resolveOfficeStyle(styles[rig.id]);
    const color = officeStyleColor(style, cfg.color);
    if (rig.accentMat) {
      rig.accentMat.color.set(color);
      if (rig.accentMat.emissive) rig.accentMat.emissive.set(color);
    }
    setDeskToy(rig, style.toy);
  }
}

/* ---------- Charlas de descanso (fijas o por IA) ---------- */
const chatterGroups = new Map();
const chatterSpeakerIndex = new Map();
let lastChatterTick = 0;

function postChatter(groupKey, group) {
  const mode = serverState.chatterMode || "fixed";
  if (mode === "off" || !selectedProjectId) return;
  const members = group.members;
  const index = (chatterSpeakerIndex.get(groupKey) || 0) % members.length;
  const speaker = members[index];
  chatterSpeakerIndex.set(groupKey, index + 1);
  const listeners = members.filter((rig) => rig.id !== speaker.id).map((rig) => rig.id);
  fetch("/chatter", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ projectId: selectedProjectId, speaker: speaker.id, listeners, context: group.context }),
  }).catch(() => {});
}

function updateChatterDirector(nowMs) {
  if (nowMs - lastChatterTick < 1000) return;
  lastChatterTick = nowMs;
  const mode = serverState.chatterMode || "fixed";
  if (mode === "off" || !selectedProjectId) {
    chatterGroups.clear();
    return;
  }
  const groups = new Map();
  const add = (key, context, rig) => {
    if (!groups.has(key)) groups.set(key, { context, members: [] });
    groups.get(key).members.push(rig);
  };
  for (const rig of rigs.values()) {
    if (rig.mustWork || rig.mode === "walk" || rig.mode === "desk" || rig.mode === "coffee-brew" || rig.mode === "rack" || rig.mode === "arcade") continue;
    if (rig.mode === "coffee") add("coffee", "coffee", rig);
    else if (rig.mode === "foosball") add("foosball", "foosball", rig);
    else if (rig.mode === "sofa" || rig.mode === "beanbag") add("lounge", "lounge", rig);
  }
  const activeKeys = new Set();
  for (const [baseKey, group] of groups) {
    if (group.members.length < 2) continue;
    const key = `${baseKey}:${group.members.map((rig) => rig.id).sort().join(",")}`;
    activeKeys.add(key);
    let state = chatterGroups.get(key);
    if (!state) {
      const delay = mode === "ai" ? 5500 + Math.random() * 3500 : 4500 + Math.random() * 3500;
      chatterGroups.set(key, { nextAt: nowMs + delay, members: group.members, context: group.context });
      continue;
    }
    state.members = group.members;
    if (nowMs >= state.nextAt) {
      postChatter(key, { context: group.context, members: group.members });
      state.nextAt = nowMs + (mode === "ai" ? 11000 + Math.random() * 4000 : 8000 + Math.random() * 4500);
    }
  }
  for (const key of [...chatterGroups.keys()]) {
    if (!activeKeys.has(key)) {
      chatterGroups.delete(key);
      chatterSpeakerIndex.delete(key);
    }
  }
}

function selectProject(id) {
  selectedProjectId = id || null;
  storeProject(selectedProjectId);
  serverState = allProjects.find((project) => project.id === selectedProjectId) || emptyProject();
  world.setProjectName(serverState.project || "");
  resetSceneForProject();
  renderUI();
}

/* ---------- Interfaz lateral ---------- */
function setConnection(kind, label) {
  connPill.className = `pill pill--${kind}`;
  connText.textContent = label;
}

function formatTime(t) {
  try {
    return new Date(t).toLocaleTimeString("es-AR", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "";
  }
}

function renderRoster() {
  const grouped = groupSessions(serverState.sessions || []);
  rosterEl.textContent = "";
  let working = 0;
  let waiting = 0;
  let onBreak = 0;
  let inMeeting = 0;

  const voiceState = serverState.voice || {};
  const voiceAttendees =
    voiceState.meeting?.active && Array.isArray(voiceState.meeting.attendees) ? new Set(voiceState.meeting.attendees) : null;
  const voicePendingAgent = voiceState.pending?.agent || null;

  const ids = [...AGENT_ORDER, ...[...rigs.keys()].filter((id) => !AGENT_ORDER.includes(id))];
  for (const id of ids) {
    const rig = rigs.get(id);
    if (!rig) continue;
    const cfg = rig.cfg;
    const session = activeSession(grouped.get(id));
    let cls = "is-off";
    let statusText = "Sin sesión";
    let roleText = cfg.role;

    if (voiceAttendees && voiceAttendees.has(id)) {
      cls = "is-meeting";
      statusText = "Reunión";
      inMeeting += 1;
      const seated = rig.inMeeting || (rig.mode === "conference" && rig.meetingSeat !== null);
      if (seated) {
        roleText = `${cfg.role} · 📋 ${rig.speaking ? "hablando en la reunión" : voicePendingAgent === id ? "preparando respuesta" : "en la sala de conferencias"}`;
      } else {
        roleText = `${cfg.role} · 📋 yendo a la sala de conferencias`;
      }
    } else if (session && session.status === "working") {
      cls = "is-working";
      statusText = "Trabajando";
      working += 1;
      if (session.tool) roleText = `${cfg.role} · ${session.tool}`;
    } else if (session && session.status === "waiting") {
      cls = "is-waiting";
      statusText = "Aprobación";
      waiting += 1;
      roleText = `${cfg.role} · esperando aprobación`;
    } else if (rig.inMeeting || rig.meetingTarget !== null) {
      cls = "is-meeting";
      statusText = "Reunión";
      inMeeting += 1;
      roleText = rig.inMeeting
        ? `${cfg.role} · 📋 ${rig.speaking ? "hablando en la reunión" : "en la sala de conferencias"}`
        : `${cfg.role} · 📋 yendo a la sala de conferencias`;
    } else if (rig.activityInfo) {
      cls = "is-break";
      statusText = "Descanso";
      onBreak += 1;
      roleText = `${cfg.role} · ${rig.activityInfo.icon} ${rig.activityInfo.label}`;
    } else if (rig.mode !== "desk" || !rig.atDesk) {
      cls = "is-break";
      statusText = "Descanso";
      onBreak += 1;
      roleText = `${cfg.role} · volviendo`;
    } else if (session) {
      cls = "is-idle";
      statusText = "En escritorio";
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = `agent-chip ${cls}${selectedAgent === id ? " is-selected" : ""}`;
    button.dataset.agent = id;
    button.style.setProperty("--agent-color", cfg.color);
    button.title = `Enfocar a ${cfg.label}`;

    const dot = document.createElement("span");
    dot.className = "agent-dot";

    const meta = document.createElement("span");
    meta.className = "agent-meta";
    const name = document.createElement("span");
    name.className = "agent-name";
    name.textContent = cfg.label;
    const role = document.createElement("span");
    role.className = "agent-role";
    role.textContent = roleText;
    meta.append(name, role);

    const badge = document.createElement("span");
    badge.className = "agent-status";
    badge.textContent = statusText;

    button.append(dot, meta, badge);
    rosterEl.append(button);
  }

  const parts = [];
  if (working) parts.push(`${working} trabajando`);
  if (waiting) parts.push(`${waiting} esperando`);
  if (inMeeting) parts.push(`${inMeeting} en reunión`);
  if (onBreak) parts.push(`${onBreak} en descanso`);
  const total = (serverState.sessions || []).length;
  teamSummary.textContent = parts.length ? parts.join(" · ") : total ? `${total} ${total === 1 ? "sesión" : "sesiones"}` : "";
}

function renderFeed() {
  const items = (serverState.feed || []).slice(0, 50);
  feedEl.textContent = "";
  feedCount.textContent = items.length ? `${items.length}` : "";

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "feed-empty";
    empty.textContent = "Todavía no hay actividad. Trabaja con OpenCode en este proyecto o prueba la demo para ver a los agentes en acción.";
    feedEl.append(empty);
    return;
  }

  for (const item of items) {
    const agent = item.agent || "system";
    const li = document.createElement("li");
    li.className = `feed-item${item.kind ? ` feed-item--${item.kind}` : ""}`;
    li.style.setProperty("--agent-color", colorForAgent(agent));

    const time = document.createElement("span");
    time.className = "feed-time";
    time.textContent = formatTime(item.t);

    const agentEl = document.createElement("span");
    agentEl.className = "feed-agent";
    agentEl.textContent = agentLabel(agent);

    const text = document.createElement("span");
    text.className = "feed-text";
    const icon = document.createElement("span");
    icon.className = "feed-icon";
    icon.textContent = FEED_ICONS[item.kind] || FEED_ICONS.info;
    text.append(icon, document.createTextNode(item.text || ""));

    li.append(time, agentEl, text);
    feedEl.append(li);
  }
}

function adEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function agentRuntimeInfo(id) {
  const rig = rigs.get(id);
  const grouped = groupSessions(serverState.sessions || []);
  const session = activeSession(grouped.get(id));
  const voiceState = serverState.voice || {};
  const voiceAttendees =
    voiceState.meeting?.active && Array.isArray(voiceState.meeting.attendees) ? voiceState.meeting.attendees : [];
  if (voiceAttendees.includes(id)) {
    const speaking = Boolean(rig && rig.speaking);
    const preparing = voiceState.pending?.agent === id;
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
  if (rig && rig.inMeeting) {
    return { cls: "is-meeting", text: rig.speaking ? "En reunión · hablando en la sala de conferencias" : "En reunión · sala de conferencias" };
  }
  if (rig && rig.meetingTarget !== null) return { cls: "is-meeting", text: "Yendo a la reunión en la sala de conferencias" };
  if (rig && rig.activityInfo) return { cls: "is-break", text: `Descanso · ${rig.activityInfo.icon} ${rig.activityInfo.label}` };
  if (rig && (rig.mode !== "desk" || !rig.atDesk)) return { cls: "is-break", text: "Descanso · volviendo a su escritorio" };
  if (session) return { cls: "is-idle", text: "En escritorio · inactivo" };
  return { cls: "is-off", text: "En su escritorio" };
}

function renderAgentDetail() {
  if (!selectedAgent) {
    agentDetailEl.hidden = true;
    agentDetailEl.textContent = "";
    return;
  }
  const id = selectedAgent;
  const rig = rigs.get(id);
  const cfg = (rig && rig.cfg) || AGENTS[id] || { label: prettyId(id), color: "#94a3b8" };
  const profile = getAgentProfile(id);
  const status = agentRuntimeInfo(id);

  agentDetailEl.hidden = false;
  agentDetailEl.textContent = "";
  agentDetailEl.style.setProperty("--agent-color", cfg.color);

  const head = adEl("div", "ad-head");
  head.append(adEl("div", "ad-icon", profile.icon));
  const title = adEl("div", "ad-title");
  title.append(adEl("h3", "", cfg.label), adEl("div", "ad-role", profile.role), adEl("div", "ad-id", `${id} · ${profile.phase}`));
  head.append(title);
  const close = adEl("button", "ad-close", "✕");
  close.type = "button";
  close.title = "Cerrar ficha";
  close.setAttribute("aria-label", "Cerrar ficha del agente");
  close.addEventListener("click", deselectAgent);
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
    const voiceActive = voiceMeetingActive();
    meetingBtn.disabled = !hasProject || (!active && voiceActive);
    meetingBtn.classList.toggle("is-meeting-live", active);
    meetingBtn.textContent = active ? "■ Terminar reunión" : "📋 Reunión";
    meetingBtn.title = active
      ? "Terminar la reunión en curso y enviar a los agentes de vuelta a sus oficinas"
      : voiceActive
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
      const phase =
        meeting.phase === "live" ? "en curso" : meeting.ready ? "por comenzar" : "convocando";
      meetingStatusEl.hidden = false;
      meetingStatusEl.className = `meeting-status is-live${meeting.phase === "live" ? " is-speaking" : ""}`;
      meetingStatusEl.textContent = "";
      const title = document.createElement("div");
      title.className = "meeting-status-title";
      title.textContent = `📋 Reunión ${phase}${meeting.topic ? `: ${meeting.topic}` : ""}`;
      const sub = document.createElement("div");
      sub.className = "meeting-status-sub";
      const count = (meeting.attendees || []).length;
      sub.textContent = `${count} agente${count === 1 ? "" : "s"} en la sala de conferencias${
        meeting.mode === "ai" ? " · investigando con IA" : " · investigación local"
      }${meeting.current ? ` · habla ${agentLabel(meeting.current.speaker)}` : ""}`;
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
      sub.textContent = `${agentLabel(execution.agent)} trabajando en el proyecto · ${
        execution.auto ? "autonomía" : "orden manual"
      } · los cambios se aplican en el proyecto`;
      meetingStatusEl.append(title, sub);
    } else if (meeting && meeting.phase === "ended" && meeting.topic) {
      meetingStatusEl.hidden = false;
      meetingStatusEl.className = "meeting-status is-done";
      meetingStatusEl.textContent = `📋 Última reunión: ${meeting.topic} · ${(meeting.proposals || []).length} propuesta${
        (meeting.proposals || []).length === 1 ? "" : "s"
      }`;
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
    const li = document.createElement("li");
    li.className = "proposal-card";
    li.style.setProperty("--agent-color", colorForAgent(proposal.owner));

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
    const owner = document.createElement("span");
    owner.className = "proposal-owner";
    owner.style.color = colorForAgent(proposal.owner);
    owner.textContent = `👤 ${agentLabel(proposal.owner)}`;
    meta.append(area, prio, owner);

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
    clearPulses();
    return;
  }
  if (ev.kind === "session" && ev.parentID && ev.parentAgent && ev.parentAgent !== ev.agent) {
    spawnPulse(ev.parentAgent, ev.agent, colorForAgent(ev.agent), "delegación", 1.75);
  }
  if (ev.kind === "status" && ev.status === "idle" && ev.outcome === "succeeded" && ev.parentAgent && ev.parentAgent !== ev.agent) {
    spawnPulse(ev.agent, ev.parentAgent, "#10b981", "listo", 1.55);
  }
}

/* ---------- SSE ---------- */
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
    if (message.state) {
      const changed = applyServerState(message.state);
      if (changed) resetSceneForProject();
      ensureRigs(serverState.sessions || []);
      sim.setSessions(simSessions());
      sim.setMeeting(getConferenceMeeting());
    }
    if (message.event && (!message.event.projectId || message.event.projectId === selectedProjectId)) onLiveEvent(message.event);
    renderUI();
  });
}

/* ---------- Controles ---------- */
rosterEl.addEventListener("click", (event) => {
  const button = event.target.closest(".agent-chip");
  if (!button) return;
  selectAgent(button.dataset.agent);
});

projectSelect.addEventListener("change", () => {
  selectProject(projectSelect.value);
});

chatterSelect.addEventListener("change", () => {
  if (!selectedProjectId) return;
  const mode = chatterSelect.value;
  serverState = { ...serverState, chatterMode: mode };
  chatterGroups.clear();
  chatterSpeakerIndex.clear();
  renderChatterControl();
  fetch("/settings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ projectId: selectedProjectId, chatter: mode }),
  }).catch(() => {});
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

homeBtn.addEventListener("click", () => {
  setAutoRotate(false);
  goHome();
});

rotateBtn.addEventListener("click", () => {
  setAutoRotate(!autoRotate);
});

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

/* ---------- Resize ---------- */
function resize() {
  const rect = canvasWrap.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(200, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  labelRenderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

new ResizeObserver(resize).observe(canvasWrap);
resize();

/* ---------- Bucle principal ---------- */
let lastFrame = performance.now();

function loop(nowPerf) {
  requestAnimationFrame(loop);
  const tSec = nowPerf / 1000;
  const dt = Math.min(0.08, Math.max(0.001, (nowPerf - lastFrame) / 1000));
  lastFrame = nowPerf;

  if (camTween) {
    const u = Math.min(1, (nowPerf - camTween.t0) / camTween.dur);
    const k = easeInOut(u);
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, k);
    controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, k);
    if (u >= 1) camTween = null;
  }
  controls.update();

  // ¿quién está hablando en la reunión? (para animar el gesto)
  const nowEpoch = Date.now() + serverOffset;
  const chatterNow = serverState.chatter || {};
  for (const rig of rigs.values()) {
    const line = chatterNow[rig.id];
    rig.speaking = Boolean(line && (line.context === "meeting" || line.context === "voice") && line.until > nowEpoch);
  }
  sim.setMeeting(getConferenceMeeting());

  const { foosballPlaying } = sim.update(tSec, dt);
  const grouped = groupSessions(simSessions());
  updateRigVisuals(tSec, nowPerf, nowPerf, dt, grouped);
  updatePulses(tSec);
  updateChatterDirector(nowPerf);
  updateConferenceScreen();
  applyOfficeStylesToScene();

  const selOpacity = 0.7 + Math.sin(tSec * 4.5) * 0.22;
  for (const rig of rigs.values()) {
    if (rig.selection.visible) {
      const material = rig.selection.children[0].material;
      material.opacity = selOpacity;
    }
  }

  const activeWorking = (serverState.sessions || []).filter((session) => session.status === "working").length;
  world.update(tSec, dt, activeWorking, foosballPlaying);
  declutterLabels();

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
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
  if (voiceMeetingActive()) return;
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

setInterval(() => {
  renderRoster();
  renderAgentDetail();
  renderChatterControl();
  renderMeetingUI();
  updateConnection();
  maybeAutoMeeting();
  maybeAutoOffice();
}, 800);

renderProjectOptions();
renderUI();
connect();
requestAnimationFrame(loop);

// utilidades de depuración / pruebas
window.__agentOffice3d = { rigs, sim, selectAgent, goHome, setAutoRotate, camera, controls, world, scene, renderer };
