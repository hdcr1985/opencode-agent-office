/* Texturas procedurales (canvas) y pantallas de monitores */
import * as THREE from "three";

export function canvasTexture(width, height, draw, opts = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  draw(g, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy ?? 4;
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function rr(g, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + radius, y);
  g.lineTo(x + w - radius, y);
  g.quadraticCurveTo(x + w, y, x + w, y + radius);
  g.lineTo(x + w, y + h - radius);
  g.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  g.lineTo(x + radius, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - radius);
  g.lineTo(x, y + radius);
  g.quadraticCurveTo(x, y, x + radius, y);
  g.closePath();
}

function hexA(hex, alpha) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function cloud(g, cx, cy, rx, ry) {
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  g.ellipse(cx - rx * 0.55, cy + ry * 0.3, rx * 0.55, ry * 0.7, 0, 0, Math.PI * 2);
  g.ellipse(cx + rx * 0.5, cy + ry * 0.25, rx * 0.5, ry * 0.65, 0, 0, Math.PI * 2);
  g.fill();
}

/* ---------- Piso de madera (mapa ampliado 30 × 22 m) ---------- */
export function makeWoodFloorTexture() {
  return canvasTexture(
    1600,
    1200,
    (g, w, h) => {
      const rows = 20;
      const rowH = h / rows;
      const palette = ["#d7bc94", "#ceaf83", "#dcc29b", "#d2b489", "#c8a97c", "#d9be97"];
      g.fillStyle = "#d5b88f";
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        const boardLen = 255;
        const start = -((r * 137) % boardLen) - boardLen;
        let idx = r * 3 + 1;
        for (let x = start; x < w + boardLen; x += boardLen) {
          g.fillStyle = palette[idx % palette.length];
          g.fillRect(x, y, boardLen, rowH);
          // veta suave
          g.strokeStyle = "rgba(120, 84, 48, 0.07)";
          g.lineWidth = 1.4;
          for (let k = 0; k < 3; k++) {
            const gy = y + rowH * (0.22 + k * 0.28) + Math.sin((x + k * 40 + r * 19) * 0.02) * 2;
            g.beginPath();
            g.moveTo(x + 8, gy);
            g.bezierCurveTo(x + boardLen * 0.3, gy + 3, x + boardLen * 0.6, gy - 3, x + boardLen - 8, gy + 1);
            g.stroke();
          }
          // brillo y sombra del canto
          g.fillStyle = "rgba(255,255,255,0.14)";
          g.fillRect(x, y, boardLen, 1.6);
          g.fillStyle = "rgba(92, 62, 34, 0.28)";
          g.fillRect(x + boardLen - 1.6, y, 1.8, rowH);
          idx++;
        }
        g.fillStyle = "rgba(92, 62, 34, 0.24)";
        g.fillRect(0, y + rowH - 1.4, w, 1.8);
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(0, y, w, 1);
      }
      const grad = g.createRadialGradient(w * 0.5, h * 0.45, 100, w * 0.5, h * 0.5, w * 0.7);
      grad.addColorStop(0, "rgba(255,244,220,0.10)");
      grad.addColorStop(1, "rgba(60,35,10,0.22)");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    },
    { anisotropy: 8 },
  );
}

/* ---------- Vidrio de las divisiones ---------- */
export function makeGlassTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const base = g.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, "rgba(190,225,255,0.30)");
    base.addColorStop(0.5, "rgba(150,205,250,0.17)");
    base.addColorStop(1, "rgba(190,225,255,0.26)");
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    // franja esmerilada
    g.fillStyle = "rgba(255,255,255,0.34)";
    g.fillRect(0, h * 0.42, w, h * 0.09);
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.fillRect(0, h * 0.42, w, 2.5);
    // reflejos diagonales
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 5);
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.fillRect(-w, -h * 0.24, w * 2, h * 0.07);
    g.fillRect(-w, -h * 0.06, w * 2, h * 0.025);
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(-w, h * 0.2, w * 2, h * 0.05);
    g.restore();
    // borde interior
    g.strokeStyle = "rgba(255,255,255,0.24)";
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
  });
}

/* ---------- Placa con nombre de la oficina (se puede redibujar al personalizar) ---------- */
export function drawOfficePlaqueCanvas(g, w, h, label, role, color) {
  g.clearRect(0, 0, w, h);
  rr(g, 6, 8, w - 12, h - 16, 24);
  g.fillStyle = "rgba(7, 15, 32, 0.78)";
  g.fill();
  g.strokeStyle = "rgba(190, 220, 255, 0.4)";
  g.lineWidth = 3;
  g.stroke();
  rr(g, 18, 24, 10, h - 48, 5);
  g.fillStyle = color;
  g.fill();
  g.beginPath();
  g.arc(64, h / 2, 13, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  g.fillStyle = "#f8fafc";
  g.font = "800 36px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText(label, 92, h / 2 - 16, 392);
  g.fillStyle = "rgba(186, 214, 255, 0.94)";
  g.font = "600 21px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
  g.fillText(role, 92, h / 2 + 24, 392);
}

export function makeOfficePlaqueTexture(label, role, color) {
  return canvasTexture(512, 128, (g, w, h) => drawOfficePlaqueCanvas(g, w, h, label, role, color));
}

/* ---------- Alfombra de cada oficina (redibujable al cambiar el tema) ---------- */
export function drawOfficeFloorCanvas(g, w, h, color) {
  g.clearRect(0, 0, w, h);
  g.save();
  rr(g, 4, 4, w - 8, h - 8, 26);
  g.clip();
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#e9eef6");
  bg.addColorStop(1, "#d5deeb");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(100,116,139,0.10)";
  g.lineWidth = 1.5;
  for (let x = 0; x < w; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  const glow = g.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.55);
  glow.addColorStop(0, hexA(color, 0.2));
  glow.addColorStop(1, hexA(color, 0));
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);
  g.restore();
  rr(g, 8, 8, w - 16, h - 16, 24);
  g.strokeStyle = hexA(color, 0.7);
  g.lineWidth = 5;
  g.stroke();
  rr(g, 20, 20, w - 40, h - 40, 16);
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 2;
  g.stroke();
}

export function makeOfficeFloorTexture(color) {
  return canvasTexture(512, 352, (g, w, h) => drawOfficeFloorCanvas(g, w, h, color));
}

/* ---------- Cuadro de la oficina: variantes personalizables ---------- */
export function drawOfficeArtCanvas(g, w, h, label, role, color, variant = "rol") {
  const font = "ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
  g.clearRect(0, 0, w, h);
  if (variant === "frase") {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#101d3a");
    bg.addColorStop(1, hexA(color, 0.55));
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = hexA(color, 0.9);
    g.font = `900 150px Georgia, 'Times New Roman', serif`;
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    g.fillText("“", 18, 150);
    g.fillStyle = hexA(color, 0.9);
    rr(g, 146, 58, 86, 8, 4);
    g.fill();
    const lines = [0.94, 0.82, 0.9, 0.64];
    lines.forEach((ratio, i) => {
      rr(g, 30, 186 + i * 28, (w - 60) * ratio, 11, 5.5);
      g.fillStyle = i === lines.length - 1 ? hexA(color, 0.85) : "rgba(248,250,252,0.88)";
      g.fill();
    });
    g.fillStyle = "rgba(186,214,255,0.85)";
    g.font = `700 16px ${font}`;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("ST CENTAURO", 30, h - 34, w - 60);
    return;
  }
  if (variant === "paisaje") {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#2563eb");
    sky.addColorStop(0.55, "#7dd3fc");
    sky.addColorStop(1, "#fde68a");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff7d6";
    g.beginPath();
    g.arc(w * 0.7, h * 0.26, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath();
    g.ellipse(w * 0.28, h * 0.24, 34, 10, 0, 0, Math.PI * 2);
    g.ellipse(w * 0.38, h * 0.2, 22, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#0f766e";
    g.beginPath();
    g.moveTo(0, h * 0.72);
    g.lineTo(w * 0.3, h * 0.4);
    g.lineTo(w * 0.58, h * 0.72);
    g.closePath();
    g.fill();
    g.fillStyle = "#115e59";
    g.beginPath();
    g.moveTo(w * 0.32, h * 0.72);
    g.lineTo(w * 0.68, h * 0.34);
    g.lineTo(w, h * 0.72);
    g.closePath();
    g.fill();
    g.fillStyle = "#0b3b3a";
    g.fillRect(0, h * 0.7, w, h * 0.3);
    g.fillStyle = hexA(color, 0.85);
    rr(g, 24, h - 36, 70, 7, 3.5);
    g.fill();
    return;
  }
  if (variant === "codigo") {
    g.fillStyle = "#0b1220";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#111c33";
    g.fillRect(0, 0, w, 34);
    ["#ef4444", "#f59e0b", "#22c55e"].forEach((dot, i) => {
      g.beginPath();
      g.arc(22 + i * 18, 17, 5, 0, Math.PI * 2);
      g.fillStyle = dot;
      g.fill();
    });
    const rows = [
      [0.5, color],
      [0.72, "#7dd3fc"],
      [0.4, "#86efac"],
      [0.86, "#e2e8f0"],
      [0.6, "#fbbf24"],
      [0.34, "#7dd3fc"],
      [0.76, color],
      [0.48, "#86efac"],
    ];
    rows.forEach(([ratio, tone], i) => {
      const indent = [0, 16, 32, 16, 0, 16, 32, 16][i];
      const y = 62 + i * 31;
      g.fillStyle = "rgba(148,163,184,0.45)";
      g.font = `600 18px ui-monospace, Consolas, monospace`;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillText(String(i + 1).padStart(2, " "), 12, y);
      rr(g, 48 + indent, y - 6, (w - 84 - indent) * ratio, 11, 5.5);
      g.fillStyle = tone;
      g.fill();
    });
    g.fillStyle = hexA(color, 0.85);
    rr(g, 24, h - 34, 72, 7, 3.5);
    g.fill();
    return;
  }
  if (variant === "espacio") {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0b1030");
    bg.addColorStop(1, "#1e1b4b");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) {
      const x = (i * 97 + 23) % w;
      const y = (i * 53 + 17) % h;
      const r = 1 + (i % 3) * 0.7;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = i % 4 === 0 ? hexA(color, 0.9) : "rgba(255,255,255,0.75)";
      g.fill();
    }
    const planet = g.createRadialGradient(w * 0.44, h * 0.46, 6, w * 0.5, h * 0.5, 64);
    planet.addColorStop(0, "#ffffff");
    planet.addColorStop(0.25, color);
    planet.addColorStop(1, "#172554");
    g.beginPath();
    g.arc(w * 0.5, h * 0.5, 58, 0, Math.PI * 2);
    g.fillStyle = planet;
    g.fill();
    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.rotate(-0.42);
    g.strokeStyle = hexA("#e2e8f0", 0.78);
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(0, 0, 92, 22, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    g.beginPath();
    g.arc(w * 0.78, h * 0.26, 14, 0, Math.PI * 2);
    g.fillStyle = "#fde68a";
    g.fill();
    g.fillStyle = hexA(color, 0.85);
    rr(g, 24, h - 34, 72, 7, 3.5);
    g.fill();
    return;
  }
  if (variant === "cafe") {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#faf5ec");
    bg.addColorStop(1, "#ead9c0");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = hexA(color, 0.22);
    g.beginPath();
    g.arc(w * 0.8, h * 0.18, 74, 0, Math.PI * 2);
    g.fill();
    // vapor
    g.strokeStyle = "rgba(120,113,108,0.6)";
    g.lineWidth = 7;
    g.lineCap = "round";
    for (const dx of [-26, 0, 26]) {
      g.beginPath();
      g.moveTo(w / 2 + dx, 116);
      g.bezierCurveTo(w / 2 + dx - 12, 96, w / 2 + dx + 12, 82, w / 2 + dx, 62);
      g.stroke();
    }
    // taza
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(w / 2 - 62, 150);
    g.lineTo(w / 2 + 62, 150);
    g.quadraticCurveTo(w / 2 + 56, 252, w / 2, 252);
    g.quadraticCurveTo(w / 2 - 56, 252, w / 2 - 62, 150);
    g.closePath();
    g.fill();
    g.strokeStyle = "#cbd5e1";
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = "#4a2c1a";
    g.beginPath();
    g.ellipse(w / 2, 152, 58, 15, 0, 0, Math.PI * 2);
    g.fill();
    rr(g, w / 2 - 62, 184, 124, 20, 6);
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 13;
    g.beginPath();
    g.arc(w / 2 + 60, 196, 30, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    g.fillStyle = "rgba(120,113,108,0.85)";
    g.beginPath();
    g.ellipse(w / 2, 284, 92, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#4a2c1a";
    g.font = `800 22px ${font}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("CAFÉ", w / 2, 310);
    return;
  }
  // Variante por defecto: el rol del agente
  g.fillStyle = "#0e1b36";
  g.fillRect(0, 0, w, h);
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, hexA(color, 0.5));
  bg.addColorStop(1, "rgba(14,27,54,0.9)");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,0.08)";
  g.beginPath();
  g.arc(w * 0.78, h * 0.2, 70, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = color;
  rr(g, 24, 26, 54, 8, 4);
  g.fill();
  g.fillStyle = "#f8fafc";
  g.font = `800 26px ${font}`;
  g.textAlign = "left";
  g.textBaseline = "middle";
  const words = String(label).split(" ");
  let y = h * 0.48;
  for (const word of words) {
    g.fillText(word, 24, y, w - 48);
    y += 32;
  }
  g.fillStyle = "rgba(186, 214, 255, 0.92)";
  g.font = `600 17px ${font}`;
  g.fillText(role, 24, h - 42, w - 48);
}

export function makeOfficeArtTexture(label, role, color, variant = "rol") {
  return canvasTexture(256, 336, (g, w, h) => drawOfficeArtCanvas(g, w, h, label, role, color, variant));
}

/* ---------- Alfombra de la sala de conferencias ---------- */
export function makeConferenceRugTexture() {
  return canvasTexture(768, 352, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    rr(g, 4, 4, w - 8, h - 8, 30);
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#17325c");
    bg.addColorStop(1, "#0e2142");
    g.fillStyle = bg;
    g.fill();
    rr(g, 16, 16, w - 32, h - 32, 24);
    g.strokeStyle = "rgba(96,165,250,.6)";
    g.lineWidth = 4;
    g.stroke();
    rr(g, 30, 30, w - 60, h - 60, 18);
    g.strokeStyle = "rgba(147,197,253,.3)";
    g.lineWidth = 2;
    g.setLineDash([12, 10]);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = "rgba(147,197,253,.16)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(w / 2, 44);
    g.lineTo(w / 2, h - 44);
    g.stroke();
    for (const [dx, dy] of [
      [58, 58],
      [w - 58, 58],
      [58, h - 58],
      [w - 58, h - 58],
    ]) {
      g.save();
      g.translate(dx, dy);
      g.rotate(Math.PI / 4);
      g.fillStyle = "rgba(147,197,253,.34)";
      g.fillRect(-8, -8, 16, 16);
      g.restore();
    }
  });
}

/* ---------- Pantalla grande de la sala de conferencias ---------- */
const SCREEN_AGENT_COLORS = {
  orchestrator: "#818cf8",
  "module-architect": "#38bdf8",
  "database-specialist": "#34d399",
  "backend-specialist": "#fbbf24",
  "frontend-specialist": "#f472b6",
  "security-specialist": "#f87171",
  "qa-specialist": "#a78bfa",
  "seo-specialist": "#2dd4bf",
};

const SCREEN_AGENT_LABELS = {
  orchestrator: "Orchestrator",
  "module-architect": "Module Architect",
  "database-specialist": "Database",
  "backend-specialist": "Backend",
  "frontend-specialist": "Frontend",
  "security-specialist": "Security",
  "qa-specialist": "QA Specialist",
  "seo-specialist": "SEO Specialist",
};

function screenAgentColor(id) {
  return SCREEN_AGENT_COLORS[id] || "#94a3b8";
}

function screenAgentLabel(id) {
  return SCREEN_AGENT_LABELS[id] || String(id || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function truncateToWidth(g, value, maxWidth) {
  let label = String(value || "");
  if (g.measureText(label).width <= maxWidth) return label;
  while (label.length > 4 && g.measureText(`${label}…`).width > maxWidth) label = label.slice(0, -1);
  return `${label.trimEnd()}…`;
}

/** Dibuja la pantalla de la sala: en espera, convocando, reunión en vivo o finalizada. */
export function drawConferenceScreen(g, w, h, data = {}) {
  const project = data.project || "Oficina Agentes STC";
  const meeting = data.meeting || null;
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0a1730");
  bg.addColorStop(1, "#122a52");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(96,165,250,.07)";
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 48) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y < h; y += 48) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }

  const font = "ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(56,189,248,.92)";
  g.font = `700 20px ${font}`;
  g.fillText("ST CENTAURO · SALA DE CONFERENCIAS", 36, 38);
  g.textAlign = "right";
  g.fillStyle = "rgba(186,214,255,.78)";
  g.font = `600 18px ${font}`;
  g.fillText(String(project).toUpperCase(), w - 36, 38, w * 0.4);
  g.strokeStyle = "rgba(147,197,253,.25)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(36, 62);
  g.lineTo(w - 36, 62);
  g.stroke();

  const canDrawLogo = signLogoReady && signLogo && signLogo.naturalWidth > 0;

  if (!meeting || (!meeting.active && meeting.phase !== "ended")) {
    if (canDrawLogo) {
      const eh = 180;
      const ew = (signLogo.naturalWidth / signLogo.naturalHeight) * eh;
      g.save();
      g.shadowColor = "rgba(56,189,248,.5)";
      g.shadowBlur = 24;
      g.drawImage(signLogo, 56, 106, ew, eh);
      g.restore();
    }
    const x0 = canDrawLogo ? 320 : 56;
    const maxW = w - x0 - 48;
    g.textAlign = "left";
    g.fillStyle = "#f8fafc";
    g.font = `800 56px ${font}`;
    g.fillText(truncateToWidth(g, "Sala de Conferencias", maxW), x0, 158);
    g.fillStyle = "rgba(186,214,255,.92)";
    g.font = `600 25px ${font}`;
    g.fillText(truncateToWidth(g, "Punto de encuentro del equipo para organizarse", maxW), x0, 214);
    g.fillStyle = "rgba(148,163,184,.96)";
    g.font = `600 21px ${font}`;
    g.fillText(truncateToWidth(g, "Pulsa  📋 Reunión  para convocar al equipo", maxW), x0, 258);
    const saved = Array.isArray(data.proposals) ? data.proposals.length : 0;
    g.fillStyle = "rgba(125,211,252,.92)";
    g.font = `700 22px ${font}`;
    g.fillText(
      saved ? `${saved} propuesta${saved === 1 ? "" : "s"} de mejora registrada${saved === 1 ? "" : "s"}` : "Aún no hay propuestas registradas",
      56,
      h - 42,
      w - 112,
    );
    return;
  }

  const topic = meeting.topic || (meeting.active ? "Convocando reunión de equipo…" : "Reunión de equipo");
  const phaseLabel =
    meeting.phase === "gathering"
      ? "CONVOCANDO"
      : meeting.phase === "ready"
        ? "POR COMENZAR"
        : meeting.phase === "live"
          ? "EN CURSO"
          : "FINALIZADA";
  const phaseColors = { gathering: "#f59e0b", ready: "#38bdf8", live: "#34d399", ended: "#94a3b8" };
  const phaseColor = phaseColors[meeting.phase] || "#94a3b8";

  g.textAlign = "left";
  g.fillStyle = "#f8fafc";
  g.font = `800 40px ${font}`;
  g.fillText(truncateToWidth(g, topic, w - 330), 36, 104);

  g.font = `800 18px ${font}`;
  const chipW = g.measureText(phaseLabel).width + 28;
  rr(g, w - 36 - chipW, 84, chipW, 34, 17);
  g.save();
  g.globalAlpha = 0.22;
  g.fillStyle = phaseColor;
  g.fill();
  g.restore();
  g.strokeStyle = phaseColor;
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = phaseColor;
  g.textAlign = "center";
  g.fillText(phaseLabel, w - 36 - chipW / 2, 102);

  const proposals = Array.isArray(meeting.proposals) ? meeting.proposals : [];
  const attendees = Array.isArray(meeting.attendees) ? meeting.attendees : [];
  const listX = 36;
  const listY = 140;
  const listW = Math.round(w * 0.63);

  if (meeting.phase === "gathering" && !meeting.ready) {
    g.textAlign = "left";
    g.fillStyle = "rgba(226,232,240,.94)";
    g.font = `600 27px ${font}`;
    g.fillText("El equipo se está reuniendo en la sala…", listX, listY + 54, listW);
    g.fillStyle = "rgba(147,197,253,.92)";
    g.font = `600 21px ${font}`;
    g.fillText("Investigando el proyecto y preparando propuestas de mejora.", listX, listY + 98, listW);
    g.fillStyle = "rgba(148,163,184,.85)";
    g.font = `600 18px ${font}`;
    g.fillText("Revisando archivos, documentación, git y actividad reciente.", listX, listY + 136, listW);
  } else if (meeting.kind === "voice") {
    g.textAlign = "left";
    g.fillStyle = "rgba(226,232,240,.94)";
    g.font = `600 27px ${font}`;
    g.fillText("Reunión por voz con el dueño del proyecto.", listX, listY + 54, listW);
    g.fillStyle = "rgba(147,197,253,.92)";
    g.font = `600 21px ${font}`;
    g.fillText("El equipo está en la sala de conferencias; cualquier agente puede responder.", listX, listY + 98, listW);
    g.fillStyle = "rgba(148,163,184,.85)";
    g.font = `600 18px ${font}`;
    const pending = meeting.current && meeting.current.text === "Preparando respuesta…" ? meeting.current : null;
    g.fillText(
      pending
        ? `${screenAgentLabel(pending.speaker)} está preparando su respuesta…`
        : "Habla por micrófono o escribe en el panel Reunión por voz.",
      listX,
      listY + 136,
      listW,
    );
  } else if (!proposals.length) {
    g.textAlign = "left";
    g.fillStyle = "rgba(226,232,240,.88)";
    g.font = `600 26px ${font}`;
    g.fillText("Preparando propuestas…", listX, listY + 40);
  } else {
    const maxRows = 4;
    g.textAlign = "left";
    proposals.slice(0, maxRows).forEach((proposal, index) => {
      const y = listY + index * 58;
      rr(g, listX, y, listW, 50, 12);
      g.fillStyle = "rgba(15, 32, 64, 0.74)";
      g.fill();
      g.strokeStyle = "rgba(147,197,253,.24)";
      g.lineWidth = 1.5;
      g.stroke();
      g.beginPath();
      g.arc(listX + 22, y + 25, 6.5, 0, Math.PI * 2);
      g.fillStyle = screenAgentColor(proposal.owner);
      g.fill();
      g.fillStyle = "#f1f5f9";
      g.font = `700 21px ${font}`;
      const title = truncateToWidth(g, proposal.title, listW - 200);
      g.fillText(title, listX + 38, y + 26);
      g.textAlign = "right";
      g.fillStyle = "rgba(125,211,252,.94)";
      g.font = `700 15px ${font}`;
      const prio = proposal.priority === "alta" ? "ALTA" : proposal.priority === "baja" ? "BAJA" : "MEDIA";
      g.fillText(`${String(proposal.area || "General").toUpperCase()} · ${prio}`, listX + listW - 14, y + 26);
      g.textAlign = "left";
    });
    if (proposals.length > maxRows) {
      g.fillStyle = "rgba(148,163,184,.92)";
      g.font = `600 17px ${font}`;
      g.fillText(`+ ${proposals.length - maxRows} propuesta(s) más en el panel`, listX + 4, listY + maxRows * 58 + 12);
    }
  }

  const sideX = Math.round(w * 0.68);
  g.textAlign = "left";
  g.fillStyle = "rgba(147,197,253,.92)";
  g.font = `700 18px ${font}`;
  g.fillText("PARTICIPANTES", sideX, listY + 4);
  attendees.slice(0, 8).forEach((id, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = sideX + col * 158;
    const y = listY + 34 + row * 34;
    g.beginPath();
    g.arc(x + 8, y + 12, 7, 0, Math.PI * 2);
    g.fillStyle = screenAgentColor(id);
    g.fill();
    g.fillStyle = "rgba(226,232,240,.96)";
    g.font = `600 17px ${font}`;
    g.fillText(truncateToWidth(g, screenAgentLabel(id), 122), x + 22, y + 13);
  });

  const footY = h - 66;
  g.fillStyle = "rgba(6, 13, 28, 0.82)";
  g.fillRect(0, footY - 22, w, 94);
  g.strokeStyle = "rgba(147,197,253,.22)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, footY - 22);
  g.lineTo(w, footY - 22);
  g.stroke();
  const current = meeting.current;
  if (current && current.text) {
    g.textAlign = "left";
    const name = `${screenAgentLabel(current.speaker)}:`;
    g.fillStyle = screenAgentColor(current.speaker);
    g.font = `800 20px ${font}`;
    g.fillText(name, 36, footY + 18);
    const nameW = g.measureText(name).width + 12;
    g.fillStyle = "#f8fafc";
    g.font = `600 22px ${font}`;
    g.fillText(truncateToWidth(g, `“${current.text}”`, w - 80 - nameW), 36 + nameW, footY + 18);
  } else {
    g.textAlign = "left";
    g.fillStyle = "rgba(148,163,184,.92)";
    g.font = `600 20px ${font}`;
    const msg =
      meeting.phase === "ended"
        ? `Reunión finalizada · ${proposals.length} propuesta${proposals.length === 1 ? "" : "s"} registrada${proposals.length === 1 ? "" : "s"}`
        : meeting.phase === "ready" || meeting.phase === "live"
          ? "Reunión en curso…"
          : "Esperando a que lleguen los participantes…";
    g.fillText(msg, 36, footY + 18);
  }
}

/* ---------- Alfombra central ---------- */
export function makeRugTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#2a4278");
    bg.addColorStop(1, "#1a2a52");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(96,165,250,.65)";
    g.lineWidth = 9;
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 14, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "rgba(147,197,253,.35)";
    g.lineWidth = 3;
    g.setLineDash([14, 12]);
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 36, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "rgba(147,197,253,.28)";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      g.save();
      g.translate(w / 2 + Math.cos(a) * (w / 2 - 70), h / 2 + Math.sin(a) * (w / 2 - 70));
      g.rotate(Math.PI / 4 + a);
      g.fillRect(-7, -7, 14, 14);
      g.restore();
    }
    g.strokeStyle = "rgba(255,255,255,.08)";
    g.lineWidth = 2;
    for (let r = 90; r < 240; r += 34) {
      g.beginPath();
      g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

/* ---------- Alfombra del área de recreación ---------- */
export function makeLoungeRugTexture() {
  return canvasTexture(1024, 384, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#b5604a");
    bg.addColorStop(1, "#964530");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,236,210,.55)";
    g.lineWidth = 6;
    rr(g, 18, 18, w - 36, h - 36, 26);
    g.stroke();
    g.strokeStyle = "rgba(255,236,210,.28)";
    g.lineWidth = 2.5;
    rr(g, 34, 34, w - 68, h - 68, 18);
    g.stroke();
    // patrón de rombos
    g.fillStyle = "rgba(255,236,210,.14)";
    for (let x = 80; x < w - 40; x += 86) {
      for (let y = 84; y < h - 40; y += 86) {
        g.save();
        g.translate(x + ((y / 86) % 2) * 43, y);
        g.rotate(Math.PI / 4);
        g.fillRect(-13, -13, 26, 26);
        g.restore();
      }
    }
    g.strokeStyle = "rgba(40,16,10,.20)";
    g.lineWidth = 2;
    for (let x = 128; x < w - 40; x += 86) {
      g.beginPath();
      g.moveTo(x, 50);
      g.lineTo(x, h - 50);
      g.stroke();
    }
    const vign = g.createLinearGradient(0, 0, 0, h);
    vign.addColorStop(0, "rgba(255,255,255,.10)");
    vign.addColorStop(1, "rgba(30,10,5,.16)");
    g.fillStyle = vign;
    g.fillRect(0, 0, w, h);
  });
}

/* ---------- Ventanas con skyline ---------- */
export function makeSkylineTexture() {
  return canvasTexture(640, 360, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#2563eb");
    sky.addColorStop(0.45, "#38bdf8");
    sky.addColorStop(0.8, "#fde68a");
    sky.addColorStop(1, "#fb923c");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // sol
    const sx = w * 0.72;
    const sy = h * 0.58;
    const glow = g.createRadialGradient(sx, sy, 6, sx, sy, 150);
    glow.addColorStop(0, "rgba(255,250,220,.95)");
    glow.addColorStop(0.35, "rgba(255,220,150,.5)");
    glow.addColorStop(1, "rgba(255,220,150,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff7d6";
    g.beginPath();
    g.arc(sx, sy, 34, 0, Math.PI * 2);
    g.fill();
    // nubes
    g.fillStyle = "rgba(255,255,255,.85)";
    cloud(g, w * 0.2, h * 0.26, 62, 16);
    cloud(g, w * 0.48, h * 0.18, 46, 12);
    cloud(g, w * 0.84, h * 0.3, 40, 11);
    // skyline en capas
    const layer = (baseY, color, minH, maxH, step, seed) => {
      g.fillStyle = color;
      let s = seed;
      for (let x = -10; x < w + 20; x += step) {
        s = (s * 9301 + 49297) % 233280;
        const rnd = s / 233280;
        const bh = minH + rnd * (maxH - minH);
        const bw = step - 6;
        g.fillRect(x, baseY - bh, bw, bh + 4);
        g.fillStyle = "rgba(255,255,255,.32)";
        for (let wy = baseY - bh + 10; wy < baseY - 6; wy += 14) {
          for (let wx = x + 6; wx < x + bw - 8; wx += 12) {
            if ((Math.floor(wx / 12) + Math.floor(wy / 14) + seed) % 3 !== 0) g.fillRect(wx, wy, 4, 6);
          }
        }
        g.fillStyle = color;
        x += Math.floor(rnd * 6);
      }
    };
    layer(h - 26, "rgba(96,138,200,.75)", 70, 160, 52, 11);
    layer(h - 8, "rgba(46,78,130,.92)", 50, 130, 64, 29);
    // reflejo
    g.fillStyle = "rgba(255,255,255,.10)";
    g.beginPath();
    g.moveTo(w * 0.12, 0);
    g.lineTo(w * 0.3, 0);
    g.lineTo(w * 0.08, h);
    g.lineTo(0, h);
    g.lineTo(0, h * 0.35);
    g.closePath();
    g.fill();
  });
}

/* ---------- Logo de la empresa (emblema del centauro) ---------- */
let signLogo = null;
let signLogoReady = false;
const signLogoCallbacks = new Set();

function initSignLogo() {
  if (signLogo || typeof Image === "undefined") return;
  signLogo = new Image();
  signLogo.decoding = "async";
  signLogo.onload = () => {
    signLogoReady = true;
    for (const callback of [...signLogoCallbacks]) {
      try {
        callback();
      } catch {
        /* ignore */
      }
    }
    signLogoCallbacks.clear();
  };
  signLogo.src = new URL("../assets/st-centauro-emblem.png", import.meta.url).href;
}

/** Ejecuta el callback cuando el emblema termina de cargar (o de inmediato si ya está listo). */
export function onSignLogoReady(callback) {
  initSignLogo();
  if (signLogoReady) callback();
  else signLogoCallbacks.add(callback);
}

/* ---------- Cartel de pared (logo + empresa + proyecto activo) ---------- */
export function makeSignTexture(projectName = "") {
  initSignLogo();
  const company = "ST Centauro C.A";
  const tagline = "SOLUCIONES TECNOLÓGICAS C.A.";
  const project = (projectName || "").trim();
  const subtitle = `${project || "ST Centauro"} · OFICINA AGENTES STC`.toUpperCase();
  return canvasTexture(1024, 212, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    rr(g, 8, 8, w - 16, h - 16, 46);
    const glass = g.createLinearGradient(0, 0, 0, h);
    glass.addColorStop(0, "rgba(186,214,255,.20)");
    glass.addColorStop(1, "rgba(120,160,230,.07)");
    g.fillStyle = glass;
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.34)";
    g.lineWidth = 5;
    g.stroke();

    const logoOk = signLogoReady && signLogo && signLogo.naturalWidth > 0;
    let cx = w / 2;
    let textW = w - 90;
    if (logoOk) {
      // emblema del centauro a la izquierda, con un brillo suave
      const emblemH = 176;
      const emblemW = (signLogo.naturalWidth / signLogo.naturalHeight) * emblemH;
      const emblemX = 46;
      const emblemY = (h - emblemH) / 2;
      g.save();
      g.shadowColor = "rgba(56,189,248,.6)";
      g.shadowBlur = 28;
      g.drawImage(signLogo, emblemX, emblemY, emblemW, emblemH);
      g.restore();

      const dividerX = emblemX + emblemW + 26;
      g.fillStyle = "rgba(255,255,255,.14)";
      g.fillRect(dividerX, 38, 2.5, h - 76);
      const left = dividerX + 26;
      const right = w - 34;
      cx = (left + right) / 2;
      textW = right - left;
    }

    g.textAlign = "center";
    g.textBaseline = "middle";

    // Nombre de la empresa
    g.fillStyle = "#f8fafc";
    g.font = "800 66px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
    g.fillText(company, cx, logoOk ? 54 : 66);

    // Lema de la empresa
    if (logoOk) {
      g.fillStyle = "rgba(147,197,253,.96)";
      g.font = "700 21px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
      g.letterSpacing = "5px";
      g.fillText(tagline, cx + 2.5, 102);
      g.letterSpacing = "0px";
    }

    // Proyecto activo
    g.fillStyle = "rgba(226,232,240,.95)";
    g.font = "700 30px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
    let label = subtitle;
    while (g.measureText(label).width > textW && label.length > 4) label = label.slice(0, -2);
    if (label !== subtitle) label = label.trimEnd() + "…";
    g.fillText(label, cx, logoOk ? 140 : 120);

    // Puntos de colores
    const colors = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#14b8a6", "#ec4899", "#ef4444", "#8b5cf6"];
    colors.forEach((c, i) => {
      g.beginPath();
      g.arc(cx - ((colors.length - 1) * 26) / 2 + i * 26, logoOk ? 180 : 170, 8, 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    });
  });
}

/* ---------- Póster decorativo ---------- */
export function makePosterTexture() {
  return canvasTexture(480, 600, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#f6efe2");
    bg.addColorStop(1, "#eadfcc");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1e2f5c";
    g.beginPath();
    g.arc(w * 0.32, h * 0.38, 128, Math.PI * 0.15, Math.PI * 1.25);
    g.arc(w * 0.32, h * 0.38, 70, Math.PI * 1.25, Math.PI * 0.15, true);
    g.closePath();
    g.fill();
    g.fillStyle = "#6366f1";
    g.beginPath();
    g.arc(w * 0.68, h * 0.3, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#14b8a6";
    g.save();
    g.translate(w * 0.64, h * 0.52);
    g.rotate(-0.2);
    g.fillRect(-80, -26, 160, 52);
    g.restore();
    g.strokeStyle = "#e06b4a";
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(48, h * 0.72);
    g.lineTo(w - 48, h * 0.66);
    g.stroke();
    g.fillStyle = "#1e2f5c";
    g.font = "800 40px ui-sans-serif, system-ui, sans-serif";
    g.textAlign = "left";
    g.fillText("STC OPS", 46, h - 84);
    g.font = "600 20px ui-sans-serif, system-ui, sans-serif";
    g.fillStyle = "#5b6b8c";
    g.fillText("ST CENTAURO · SPRINT 14", 46, h - 48);
  });
}

/* ---------- Teclado ---------- */
export function makeKeysTexture() {
  return canvasTexture(512, 168, (g, w, h) => {
    g.fillStyle = "#e7ecf3";
    g.fillRect(0, 0, w, h);
    const rows = [14, 12, 11, 8];
    const keyW = 36;
    const gap = 6;
    rows.forEach((count, r) => {
      const y = 12 + r * 37;
      const total = count * keyW + (count - 1) * gap;
      let x = (w - total) / 2;
      for (let i = 0; i < count; i++) {
        rr(g, x, y, keyW, 30, 6);
        g.fillStyle = "#fbfcfe";
        g.fill();
        g.fillStyle = "rgba(148,163,184,.35)";
        g.fillRect(x + 5, y + 24, keyW - 10, 3);
        x += keyW + gap;
      }
    });
  });
}

/* ---------- Etiqueta del rack ---------- */
export function makeRackLabelTexture() {
  return canvasTexture(320, 64, (g, w, h) => {
    g.fillStyle = "#0b1424";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#7dd3fc";
    g.font = "700 28px ui-monospace, Consolas, monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("ST CENTAURO · API", w / 2, h / 2 + 1);
  });
}

/* ---------- Arcade ---------- */
export function makeArcadeScreenTexture() {
  return canvasTexture(256, 192, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1b1045");
    bg.addColorStop(0.6, "#3b1d7a");
    bg.addColorStop(1, "#0ea5e9");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // estrellas pixeladas
    const stars = [[18, 22], [52, 14], [88, 30], [140, 16], [188, 26], [226, 44], [34, 54], [110, 48], [204, 66], [66, 72]];
    stars.forEach(([x, y], i) => {
      g.fillStyle = i % 3 === 0 ? "#fde68a" : "#e0f2fe";
      g.fillRect(x, y, 4, 4);
    });
    // luna
    g.fillStyle = "#fef3c7";
    g.beginPath();
    g.arc(206, 46, 16, 0, Math.PI * 2);
    g.fill();
    // suelo
    g.fillStyle = "#111827";
    g.fillRect(0, 142, w, 50);
    g.fillStyle = "#22d3ee";
    g.fillRect(0, 140, w, 4);
    for (let x = 0; x < w; x += 24) {
      g.fillStyle = "rgba(34,211,238,.35)";
      g.fillRect(x + 8, 152, 10, 3);
    }
    // título pixel
    g.font = "800 26px ui-monospace, Consolas, monospace";
    g.textAlign = "center";
    g.fillStyle = "#fbbf24";
    g.fillText("AGENT QUEST", w / 2 + 2, 42);
    g.fillStyle = "#fef08a";
    g.fillText("AGENT QUEST", w / 2, 40);
    // héroe pixel (bloques)
    const px = 72;
    const py = 92;
    g.fillStyle = "#38bdf8";
    g.fillRect(px, py, 28, 30);
    g.fillStyle = "#f2c29b";
    g.fillRect(px + 4, py - 20, 20, 20);
    g.fillStyle = "#1f2937";
    g.fillRect(px + 4, py - 24, 20, 8);
    g.fillRect(px + 8, py - 12, 4, 4);
    g.fillRect(px + 18, py - 12, 4, 4);
    g.fillStyle = "#f59e0b";
    g.fillRect(px - 10, py + 6, 10, 8);
    g.fillRect(px + 28, py + 6, 10, 8);
    g.fillStyle = "#f87171";
    g.fillRect(px + 4, py + 30, 8, 14);
    g.fillRect(px + 18, py + 30, 8, 14);
    // enemigos
    g.fillStyle = "#a855f7";
    g.fillRect(160, 116, 22, 22);
    g.fillRect(196, 108, 18, 18);
    g.fillStyle = "#fef08a";
    g.fillRect(165, 122, 4, 4);
    g.fillRect(173, 122, 4, 4);
    g.fillRect(200, 114, 4, 4);
    // texto inferior
    g.font = "700 12px ui-monospace, Consolas, monospace";
    g.fillStyle = "#e0f2fe";
    g.fillText("INSERT COIN", w / 2, 130);
    g.fillStyle = "#0f172a";
    g.font = "700 13px ui-monospace, Consolas, monospace";
    g.fillText("1UP · 004200", w / 2, 172);
  });
}

export function makeArcadeMarqueeTexture() {
  return canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = "#150c33";
    g.fillRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#22d3ee");
    grad.addColorStop(0.5, "#a78bfa");
    grad.addColorStop(1, "#fb7185");
    g.fillStyle = grad;
    g.font = "900 76px ui-sans-serif, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("ARCADE", w / 2, h / 2 + 4);
    g.strokeStyle = "rgba(255,255,255,.45)";
    g.lineWidth = 4;
    rr(g, 8, 8, w - 16, h - 16, 18);
    g.stroke();
  });
}

/* ---------- Pantallas de monitores (dinámicas) ---------- */
const SCREEN_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b"];

export function drawMonitorScreen(g, w, h, cfg, session, tMs, projectName = "") {
  const t = tMs;
  const projectLabel = String(projectName || "").trim() || "ST Centauro";
  const shortProject = projectLabel.length > 16 ? `${projectLabel.slice(0, 15).trimEnd()}…` : projectLabel;
  g.clearRect(0, 0, w, h);

  // fondo base
  const bg = g.createLinearGradient(0, 0, w, h);
  const working = Boolean(session && session.status === "working");
  bg.addColorStop(0, working ? "#0a1832" : "#09090b");
  bg.addColorStop(1, working ? "#101d38" : "#101014");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  if (!working) {
    // Pantalla de marca "ST Centauro" cuando el agente no está trabajando
    const off = g.createLinearGradient(0, 0, w, h);
    off.addColorStop(0, "rgba(255,255,255,.065)");
    off.addColorStop(0.45, "rgba(255,255,255,0)");
    off.addColorStop(1, "rgba(37, 99, 235, .16)");
    g.fillStyle = off;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = "rgba(148, 163, 184, 0.055)";
    g.lineWidth = 1;
    for (let x = 0; x <= w; x += 40) {
      g.beginPath();
      g.moveTo(x + 0.5, 0);
      g.lineTo(x + 0.5, h);
      g.stroke();
    }
    for (let y = 0; y <= h; y += 40) {
      g.beginPath();
      g.moveTo(0, y + 0.5);
      g.lineTo(w, y + 0.5);
      g.stroke();
    }

    const glow = g.createRadialGradient(w / 2, 64, 4, w / 2, 64, 92);
    glow.addColorStop(0, "rgba(37, 99, 235, 0.3)");
    glow.addColorStop(1, "rgba(37, 99, 235, 0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);

    // monograma STC
    g.beginPath();
    g.arc(w / 2, 62, 27, 0, Math.PI * 2);
    g.fillStyle = "rgba(24, 24, 27, 0.82)";
    g.fill();
    g.strokeStyle = "rgba(96, 165, 250, 0.8)";
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = "#93c5fd";
    g.font = "800 19px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("STC", w / 2, 63);

    // marca
    g.fillStyle = "rgba(250, 250, 250, 0.95)";
    g.font = "800 21px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
    g.letterSpacing = "4px";
    g.fillText("ST CENTAURO", w / 2 + 2, 112);
    g.letterSpacing = "0px";
    g.fillStyle = "rgba(161, 161, 170, 0.88)";
    g.font = "600 10.5px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
    g.letterSpacing = "2px";
    g.fillText("OFICINA AGENTES STC", w / 2 + 1, 135);
    g.letterSpacing = "0px";

    g.strokeStyle = "rgba(255, 255, 255, 0.14)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(w / 2 - 42, 151);
    g.lineTo(w / 2 + 42, 151);
    g.stroke();
    return;
  }

  const color = cfg.color;

  // barra superior (agente trabajando)
  g.fillStyle = "rgba(255,255,255,.055)";
  g.fillRect(0, 0, w, 26);
  ["#f87171", "#fbbf24", "#34d399"].forEach((c, i) => {
    g.beginPath();
    g.arc(14 + i * 12, 13, 3.4, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  });
  g.fillStyle = "rgba(226,232,240,.82)";
  g.font = "600 10.5px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "left";
  g.textBaseline = "middle";
  const titles = {
    dashboard: `Sprint · ${shortProject}`,
    blueprint: "arquitectura.flow",
    table: "reportes · SQL",
    code: "Reportes.php",
    ui: "vista · Metronic",
    shield: "security · audit",
    checklist: "QA · qa-module",
    chart: "SEO · rendimiento",
  };
  g.fillText(titles[cfg.screen] || shortProject, 52, 13);

  // pill de estado
  const pillText = "● EN VIVO";
  g.font = "700 9px ui-sans-serif, system-ui, sans-serif";
  const pw = g.measureText(pillText).width + 14;
  rr(g, w - pw - 10, 6, pw, 15, 7);
  g.fillStyle = "rgba(52,211,153,.16)";
  g.fill();
  g.fillStyle = "#34d399";
  g.textAlign = "center";
  g.fillText(pillText, w - pw / 2 - 10, 14);

  g.textAlign = "left";
  g.textBaseline = "middle";

  switch (cfg.screen) {
    case "dashboard": {
      const labels = ["Backlog", "En curso", "Revisión", "Listo"];
      const cards = [
        ["UI", "Landing"],
        ["API", "Reportes"],
        ["SQL", "Migración"],
        ["QA", "Tests"],
      ];
      const activeCol = working ? Math.floor(t / 850) % 4 : -1;
      for (let i = 0; i < 4; i++) {
        const x = 12 + i * 75;
        rr(g, x, 36, 68, 19, 6);
        g.fillStyle = hexA(SCREEN_COLORS[i], i === activeCol ? 0.95 : 0.72);
        g.fill();
        g.fillStyle = "#08111f";
        g.font = "700 9.5px ui-sans-serif, system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText(labels[i], x + 34, 46);
        for (let k = 0; k < 2; k++) {
          const cardActive = i === activeCol && k === 0;
          rr(g, x, 61 + k * 36, 68, 30, 7);
          g.fillStyle = cardActive ? hexA(SCREEN_COLORS[i], 0.36 + 0.2 * Math.sin(t / 170)) : "rgba(255,255,255,.08)";
          g.fill();
          g.strokeStyle = cardActive ? hexA(SCREEN_COLORS[i], 0.9) : "rgba(255,255,255,.10)";
          g.lineWidth = 1.3;
          g.stroke();
          g.fillStyle = hexA(SCREEN_COLORS[i], 0.95);
          g.fillRect(x + 7, 67 + k * 36, 22, 4);
          g.fillStyle = "rgba(226,232,240,.75)";
          g.font = "700 9.5px ui-sans-serif, system-ui, sans-serif";
          g.textAlign = "left";
          g.fillText(cards[(i + k) % 4][0], x + 7, 81 + k * 36);
          g.fillStyle = "rgba(148,163,184,.65)";
          g.font = "600 8px ui-sans-serif, system-ui, sans-serif";
          g.fillText(cards[(i + k) % 4][1], x + 28, 81 + k * 36);
        }
        rr(g, x, 133, 68, 28, 7);
        g.fillStyle = "rgba(255,255,255,.045)";
        g.fill();
        g.strokeStyle = "rgba(255,255,255,.08)";
        g.lineWidth = 1;
        g.stroke();
      }
      break;
    }
    case "blueprint": {
      g.strokeStyle = "rgba(96,165,250,.12)";
      g.lineWidth = 1;
      for (let x = 0; x <= w; x += 24) {
        g.beginPath();
        g.moveTo(x, 26);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 26; y <= h; y += 24) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      const nodes = [
        { x: 22, y: 54, w: 84, h: 46, color, title: "FRONT", sub: "Metronic" },
        { x: 204, y: 40, w: 96, h: 46, color: "#38bdf8", title: "API", sub: "CodeIgniter" },
        { x: 190, y: 118, w: 106, h: 44, color: "#a78bfa", title: "DB", sub: "MySQL · RBAC" },
        { x: 28, y: 126, w: 80, h: 38, color: "#2dd4bf", title: "SEO", sub: "público" },
      ];
      const links = [
        [0, 1],
        [1, 2],
        [0, 3],
        [3, 2],
      ];
      g.strokeStyle = "rgba(147,197,253,.55)";
      g.lineWidth = 1.6;
      g.setLineDash([5, 4]);
      links.forEach(([a, b]) => {
        const na = nodes[a];
        const nb = nodes[b];
        g.beginPath();
        g.moveTo(na.x + na.w / 2, na.y + na.h / 2);
        g.lineTo(nb.x + nb.w / 2, nb.y + nb.h / 2);
        g.stroke();
      });
      g.setLineDash([]);
      nodes.forEach((n) => {
        rr(g, n.x, n.y, n.w, n.h, 8);
        g.fillStyle = hexA(n.color, 0.22);
        g.fill();
        g.strokeStyle = hexA(n.color, 0.9);
        g.lineWidth = 1.8;
        g.stroke();
        g.fillStyle = "#f1f5f9";
        g.font = "800 12px ui-sans-serif, system-ui, sans-serif";
        g.textAlign = "left";
        g.fillText(n.title, n.x + 10, n.y + 17);
        g.fillStyle = "rgba(203,213,225,.75)";
        g.font = "600 8.5px ui-sans-serif, system-ui, sans-serif";
        g.fillText(n.sub, n.x + 10, n.y + 31);
      });
      if (working) {
        const a = nodes[0];
        const b = nodes[1];
        const u = (t / 1100) % 1;
        g.beginPath();
        g.arc(a.x + a.w / 2 + (b.x + b.w / 2 - a.x - a.w / 2) * u, a.y + a.h / 2 + (b.y + b.h / 2 - a.y - a.h / 2) * u, 4, 0, Math.PI * 2);
        g.fillStyle = "#ffffff";
        g.fill();
      }
      break;
    }
    case "table": {
      const cols = [
        { x: 14, w: 34, label: "id" },
        { x: 54, w: 128, label: "nombre" },
        { x: 188, w: 118, label: "estado" },
      ];
      rr(g, 12, 36, 296, 22, 6);
      g.fillStyle = hexA("#10b981", 0.82);
      g.fill();
      g.fillStyle = "#052e1f";
      g.font = "700 10px ui-sans-serif, system-ui, sans-serif";
      cols.forEach((c) => g.fillText(c.label, c.x, 47));
      const rows = [
        ["1", "Reportes", "activo", "#34d399"],
        ["2", "Usuarios", "activo", "#34d399"],
        ["3", "Pagos", "revisión", "#fbbf24"],
        ["4", "Envíos", "activo", "#34d399"],
        ["5", "Bitácora", "ok", "#34d399"],
      ];
      const activeRow = working ? Math.floor(t / 620) % rows.length : -1;
      rows.forEach((row, i) => {
        const y = 62 + i * 21;
        if (i === activeRow) {
          rr(g, 12, y, 296, 19, 5);
          g.fillStyle = hexA("#10b981", 0.28);
          g.fill();
        } else if (i % 2 === 0) {
          g.fillStyle = "rgba(255,255,255,.035)";
          g.fillRect(12, y, 296, 19);
        }
        g.fillStyle = "rgba(226,232,240,.85)";
        g.font = "600 10.5px ui-monospace, Consolas, monospace";
        g.fillText(row[0], 18, y + 10);
        g.fillText(row[1], 54, y + 10);
        g.fillStyle = row[3];
        g.fillText("● " + row[2], 188, y + 10);
      });
      break;
    }
    case "code": {
      const lines = [
        [["<?php", "#fbbf24"]],
        [["class ", "#f472b6"], ["Reportes", "#e2e8f0"], [" extends ", "#f472b6"], ["MY_Controller", "#93c5fd"], [" {", "#e2e8f0"]],
        [["  public function ", "#f472b6"], ["tabla", "#f0abfc"], ["() {", "#e2e8f0"]],
        [["    $this->autorizar_accion(", "#e2e8f0"], ["$men_id", "#93c5fd"], [", 'consultar');", "#86efac"]],
        [["    $datos = $this->Reportes_model", "#e2e8f0"]],
        [["      ->get_datatable(", "#e2e8f0"], ["$this", "#93c5fd"], [");", "#e2e8f0"]],
        [["    // bitácora + respuesta JSON", "#64748b"]],
        [["    return $this->json([", "#e2e8f0"], ["'ok'", "#86efac"], [" => ", "#f472b6"], ["true", "#fbbf24"], ["]);", "#e2e8f0"]],
        [["  }", "#e2e8f0"]],
        [["}", "#e2e8f0"]],
      ];
      g.font = "500 11px ui-monospace, Consolas, monospace";
      lines.forEach((line, i) => {
        const y = 42 + i * 13.6;
        g.fillStyle = "rgba(100,116,139,.65)";
        g.font = "500 9.5px ui-monospace, Consolas, monospace";
        g.fillText(String(i + 1).padStart(2, " "), 8, y);
        let x = 32;
        g.font = "500 11px ui-monospace, Consolas, monospace";
        line.forEach(([text, col]) => {
          g.fillStyle = col;
          g.fillText(text, x, y);
          x += g.measureText(text).width;
        });
        if (working && i === 5) {
          const blink = Math.floor(t / 380) % 2 === 0;
          if (blink) {
            g.fillStyle = "#fbbf24";
            g.fillRect(x + 2, y - 6, 6, 12);
          }
        }
      });
      break;
    }
    case "ui": {
      rr(g, 12, 36, 296, 132, 10);
      g.fillStyle = "rgba(255,255,255,.055)";
      g.fill();
      g.strokeStyle = "rgba(255,255,255,.16)";
      g.lineWidth = 1.3;
      g.stroke();
      rr(g, 12, 36, 296, 20, 10);
      g.fillStyle = "rgba(255,255,255,.09)";
      g.fill();
      ["#f87171", "#fbbf24", "#34d399"].forEach((c, i) => {
        g.beginPath();
        g.arc(24 + i * 10, 46, 2.6, 0, Math.PI * 2);
        g.fillStyle = c;
        g.fill();
      });
      rr(g, 68, 40, 150, 12, 6);
      g.fillStyle = "rgba(15,23,42,.55)";
      g.fill();
      g.fillStyle = "rgba(203,213,225,.8)";
      g.font = "600 8.5px ui-sans-serif, system-ui, sans-serif";
      g.fillText("stcentauro.app/reportes", 78, 46);
      // hero
      const hg = g.createLinearGradient(26, 66, 146, 126);
      hg.addColorStop(0, color);
      hg.addColorStop(1, "#6366f1");
      rr(g, 26, 66, 122, 62, 9);
      g.fillStyle = hg;
      g.fill();
      g.fillStyle = "#ffffff";
      g.font = "800 16px ui-sans-serif, system-ui, sans-serif";
      g.fillText("Reportes", 38, 86);
      g.fillStyle = "rgba(255,255,255,.75)";
      g.font = "600 8px ui-sans-serif, system-ui, sans-serif";
      g.fillText(`Resumen operativo · ${shortProject}`, 38, 100);
      rr(g, 38, 108, 48, 12, 6);
      g.fillStyle = "rgba(255,255,255,.92)";
      g.fill();
      g.fillStyle = "#312e81";
      g.font = "700 7.5px ui-sans-serif, system-ui, sans-serif";
      g.fillText("Ver detalle", 46, 114.5);
      if (working) {
        const sx = 26 + ((t / 14) % 130);
        g.save();
        rr(g, 26, 66, 122, 62, 9);
        g.clip();
        const sh = g.createLinearGradient(sx - 20, 0, sx + 20, 0);
        sh.addColorStop(0, "rgba(255,255,255,0)");
        sh.addColorStop(0.5, "rgba(255,255,255,.28)");
        sh.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = sh;
        g.fillRect(sx - 22, 66, 44, 62);
        g.restore();
      }
      // tarjetas derecha
      const card = (x, y, cw, ch) => {
        rr(g, x, y, cw, ch, 7);
        g.fillStyle = "rgba(255,255,255,.09)";
        g.fill();
        g.strokeStyle = "rgba(255,255,255,.1)";
        g.lineWidth = 1;
        g.stroke();
      };
      card(160, 66, 64, 28);
      card(232, 66, 62, 28);
      g.fillStyle = hexA(color, 0.9);
      g.fillRect(168, 77, 22, 4);
      g.fillStyle = "rgba(226,232,240,.6)";
      g.fillRect(168, 84, 36, 3);
      g.fillStyle = "#34d399";
      g.fillRect(240, 77, 26, 4);
      g.fillStyle = "rgba(226,232,240,.6)";
      g.fillRect(240, 84, 34, 3);
      card(160, 102, 134, 56);
      for (let i = 0; i < 4; i++) {
        const y = 111 + i * 11;
        g.fillStyle = hexA(SCREEN_COLORS[i % 4], 0.85);
        g.beginPath();
        g.arc(170, y + 2, 2.6, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(226,232,240,.62)";
        g.fillRect(178, y, 62 - i * 7, 3.4);
        g.fillStyle = "rgba(148,163,184,.42)";
        g.fillRect(252, y, 28, 3.4);
      }
      break;
    }
    case "shield": {
      g.strokeStyle = "rgba(248,113,113,.35)";
      g.lineWidth = 1.6;
      const corners = [
        [16, 38, 1, 1],
        [296, 38, -1, 1],
        [16, 168, 1, -1],
        [296, 168, -1, -1],
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        g.beginPath();
        g.moveTo(cx + sx * 16, cy);
        g.lineTo(cx, cy);
        g.lineTo(cx, cy + sy * 16);
        g.stroke();
      });
      const cx = w / 2;
      const cy = 100;
      g.save();
      g.beginPath();
      g.moveTo(cx, cy - 50);
      g.quadraticCurveTo(cx + 34, cy - 36, cx + 46, cy - 40);
      g.quadraticCurveTo(cx + 46, cy + 26, cx, cy + 50);
      g.quadraticCurveTo(cx - 46, cy + 26, cx - 46, cy - 40);
      g.quadraticCurveTo(cx - 34, cy - 36, cx, cy - 50);
      g.closePath();
      g.fillStyle = hexA("#ef4444", 0.20);
      g.fill();
      g.strokeStyle = "#ef4444";
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 5;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(cx - 18, cy + 1);
      g.lineTo(cx - 5, cy + 14);
      g.lineTo(cx + 21, cy - 14);
      g.stroke();
      if (working) {
        const sy = 48 + ((t / 11) % 104);
        g.strokeStyle = "rgba(255,150,150,.8)";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(24, sy);
        g.lineTo(w - 24, sy);
        g.stroke();
      }
      g.restore();
      g.font = "700 10px ui-monospace, Consolas, monospace";
      g.fillStyle = "#fca5a5";
      g.textAlign = "left";
      g.fillText("RBAC  ✓", 24, 56);
      g.fillText("CSRF  ✓", 24, 72);
      g.fillStyle = working ? "#fbbf24" : "#86efac";
      g.textAlign = "center";
      g.font = "800 11px ui-sans-serif, system-ui, sans-serif";
      g.fillText(working ? "ESCANEANDO…" : "SIN AMENAZAS", w / 2, 162);
      break;
    }
    case "checklist": {
      const items = ["Sintaxis PHP", "Endpoints 200·403·422", "Regresión de módulos", "Bitácora y permisos"];
      const done = working ? Math.floor(((t / 600) % 1.3) * 4) : 4;
      items.forEach((label, i) => {
        const y = 42 + i * 27;
        const ok = i < done;
        rr(g, 18, y, 18, 18, 5);
        g.fillStyle = ok ? hexA("#8b5cf6", 0.9) : "rgba(255,255,255,.06)";
        g.fill();
        g.strokeStyle = ok ? "#a78bfa" : "rgba(148,163,184,.6)";
        g.lineWidth = 1.6;
        g.stroke();
        if (ok) {
          g.strokeStyle = "#ffffff";
          g.lineWidth = 2.6;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(22, y + 9);
          g.lineTo(26, y + 13);
          g.lineTo(33, y + 5);
          g.stroke();
        }
        g.fillStyle = ok ? "rgba(241,245,249,.92)" : "rgba(203,213,225,.5)";
        g.font = "600 12px ui-sans-serif, system-ui, sans-serif";
        g.fillText(label, 46, y + 9);
        rr(g, 228, y + 8, 68, 3, 1.5);
        g.fillStyle = "rgba(255,255,255,.10)";
        g.fill();
        g.fillStyle = ok ? "#a78bfa" : "rgba(148,163,184,.35)";
        rr(g, 228, y + 8, ok ? 68 : 24, 3, 1.5);
        g.fill();
      });
      // barra de progreso
      rr(g, 18, 154, 278, 8, 4);
      g.fillStyle = "rgba(255,255,255,.08)";
      g.fill();
      rr(g, 18, 154, Math.max(12, (278 * done) / 4), 8, 4);
      g.fillStyle = "#8b5cf6";
      g.fill();
      g.fillStyle = "rgba(226,232,240,.8)";
      g.font = "700 10px ui-monospace, Consolas, monospace";
      g.textAlign = "right";
      g.fillText(`${done}/4`, 296, 148);
      break;
    }
    case "chart": {
      g.fillStyle = "#5eead4";
      g.font = "800 24px ui-sans-serif, system-ui, sans-serif";
      g.textAlign = "left";
      g.fillText("98", 18, 52);
      g.fillStyle = "rgba(203,213,225,.75)";
      g.font = "600 9.5px ui-sans-serif, system-ui, sans-serif";
      g.fillText("Core Web Vitals", 18, 70);
      rr(g, 244, 38, 58, 18, 9);
      g.fillStyle = "rgba(20,184,166,.25)";
      g.fill();
      g.fillStyle = "#5eead4";
      g.font = "700 9.5px ui-sans-serif, system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("▲ +24%", 273, 48);
      g.strokeStyle = "rgba(148,163,184,.35)";
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(28, 86);
      g.lineTo(28, 158);
      g.lineTo(300, 158);
      g.stroke();
      const labels = ["LCP", "CLS", "INP", "SEO", "CTR"];
      const heights = [38, 52, 44, 68, 58];
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const bh = heights[i] + (working ? Math.sin(t / 340 + i * 1.2) * 5 : 0);
        const x = 42 + i * 50;
        const grad = g.createLinearGradient(0, 158 - bh, 0, 158);
        grad.addColorStop(0, "#2dd4bf");
        grad.addColorStop(1, "rgba(45,212,191,.28)");
        rr(g, x, 158 - bh, 24, bh, 5);
        g.fillStyle = grad;
        g.fill();
        pts.push([x + 12, 158 - bh]);
        g.fillStyle = "rgba(203,213,225,.7)";
        g.font = "600 9px ui-sans-serif, system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText(labels[i], x + 12, 168);
      }
      g.strokeStyle = "#99f6e4";
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1] - 10);
      pts.slice(1).forEach(([px, py]) => g.lineTo(px, py - 10));
      g.stroke();
      pts.forEach(([px, py]) => {
        g.beginPath();
        g.arc(px, py - 10, 3.4, 0, Math.PI * 2);
        g.fillStyle = "#ffffff";
        g.fill();
      });
      break;
    }
    default:
      break;
  }

  g.globalAlpha = 1;

  if (waiting) {
    g.strokeStyle = "rgba(251,191,36,.9)";
    g.lineWidth = 3;
    g.setLineDash([8, 6]);
    rr(g, 3, 3, w - 6, h - 6, 5);
    g.stroke();
    g.setLineDash([]);
  }
}
