/* Estilos de personalización de las oficinas (compartido por servidor, vista 2D y vista 3D) */

export const OFFICE_THEMES = {
  indigo: { label: "Índigo", color: "#6366f1" },
  azul: { label: "Azul", color: "#3b82f6" },
  cian: { label: "Cian", color: "#06b6d4" },
  turquesa: { label: "Turquesa", color: "#14b8a6" },
  esmeralda: { label: "Esmeralda", color: "#22c55e" },
  ambar: { label: "Ámbar", color: "#f59e0b" },
  coral: { label: "Coral", color: "#fb7185" },
  rosa: { label: "Rosa", color: "#ec4899" },
  violeta: { label: "Violeta", color: "#a855f7" },
  rojo: { label: "Rojo", color: "#ef4444" },
  dorado: { label: "Dorado", color: "#eab308" },
  pizarra: { label: "Pizarra", color: "#64748b" },
};

export const OFFICE_PLANTS = {
  monstera: "Monstera",
  cactus: "Cactus",
  helecho: "Helecho",
  bambu: "Bambú",
  bonsai: "Bonsái",
  ninguna: "Sin planta",
};

export const OFFICE_ARTS = {
  rol: "Rol del agente",
  frase: "Frase motivadora",
  paisaje: "Paisaje",
  codigo: "Código",
  espacio: "Espacio",
  cafe: "Café",
};

export const OFFICE_TOYS = {
  ninguno: "Sin objeto",
  patito: "Patito de goma",
  libros: "Libros",
  cactus: "Cactus mini",
  robot: "Robot",
  trofeo: "Trofeo",
  consola: "Consola",
  cafe: "Taza extra",
};

export const OFFICE_TOY_EMOJI = {
  ninguno: "",
  patito: "🦆",
  libros: "📚",
  cactus: "🌵",
  robot: "🤖",
  trofeo: "🏆",
  consola: "🎮",
  cafe: "☕",
};

export const OFFICE_DEFAULT_STYLE = {
  theme: null,
  plant: "monstera",
  art: "rol",
  toy: "ninguno",
};

/** Normaliza un estilo recibido: descarta valores desconocidos y aplica defaults. */
export function resolveOfficeStyle(style) {
  const raw = style && typeof style === "object" ? style : {};
  const theme = typeof raw.theme === "string" && OFFICE_THEMES[raw.theme] ? raw.theme : null;
  const plant = typeof raw.plant === "string" && OFFICE_PLANTS[raw.plant] ? raw.plant : OFFICE_DEFAULT_STYLE.plant;
  const art = typeof raw.art === "string" && OFFICE_ARTS[raw.art] ? raw.art : OFFICE_DEFAULT_STYLE.art;
  const toy = typeof raw.toy === "string" && OFFICE_TOYS[raw.toy] ? raw.toy : OFFICE_DEFAULT_STYLE.toy;
  return { theme, plant, art, toy };
}

/** Color de acento de la oficina: el del tema elegido o el color propio del agente. */
export function officeStyleColor(style, agentColor) {
  const resolved = resolveOfficeStyle(style);
  return resolved.theme ? OFFICE_THEMES[resolved.theme].color : agentColor;
}

/** Texto corto y legible con la personalización de una oficina. */
export function describeOfficeStyle(style) {
  const resolved = resolveOfficeStyle(style);
  const parts = [];
  if (resolved.theme) parts.push(`tema ${OFFICE_THEMES[resolved.theme].label}`);
  if (resolved.plant !== "monstera") parts.push(`planta ${OFFICE_PLANTS[resolved.plant]}`);
  if (resolved.art !== "rol") parts.push(`cuadro ${OFFICE_ARTS[resolved.art]}`);
  if (resolved.toy !== "ninguno") parts.push(`${OFFICE_TOYS[resolved.toy]} en el escritorio`);
  return parts.length ? parts.join(", ") : "estilo clásico";
}
