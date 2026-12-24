#!/usr/bin/env node
/**
 * Instala o actualiza el plugin de Agent Office en uno o más proyectos de OpenCode.
 *
 * Uso:
 *   node install.mjs <ruta-proyecto> [<ruta-proyecto> ...]
 *   node install.mjs --here              (instala en el directorio actual)
 *   node install.mjs --all [carpeta]     (todos los proyectos hermanos)
 *
 * --all busca proyectos en la carpeta indicada (por defecto la carpeta padre de
 * este repositorio, por ejemplo C:\xampp\htdocs) que tengan la estructura de
 * proyectos OpenCode multi-agente (.agents + .opencode/agents).
 *
 * Copia index.ts a <proyecto>/.opencode/plugins/agent-office/index.ts,
 * actualiza <proyecto>/.opencode/package.json (ignorado por git en los
 * proyectos) y ejecuta `npm install` dentro de .opencode si falta @opencode/plugin.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_PLUGIN = path.join(__dirname, "index.ts");
const PLUGIN_DEP = "^2.5.1";

const args = process.argv.slice(2);
const targets = [];
let all = false;
let allDir = null;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--here") {
    targets.push(process.cwd());
  } else if (arg === "--all") {
    all = true;
    if (args[i + 1] && !args[i + 1].startsWith("-")) {
      allDir = path.resolve(args[++i]);
    }
  } else {
    targets.push(path.resolve(arg));
  }
}

if (!fs.existsSync(SOURCE_PLUGIN)) {
  console.error("No se encontró index.ts junto a install.mjs");
  process.exit(1);
}

if (all) {
  const scanDir = allDir || path.dirname(__dirname);
  let entries = [];
  try {
    entries = fs.readdirSync(scanDir, { withFileTypes: true });
  } catch {
    console.error(`No se pudo leer la carpeta ${scanDir}`);
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(scanDir, entry.name);
    if (dir.toLowerCase() === __dirname.toLowerCase()) continue;
    const isProject =
      fs.existsSync(path.join(dir, ".agents")) && fs.existsSync(path.join(dir, ".opencode", "agents"));
    if (isProject && !targets.some((target) => target.toLowerCase() === dir.toLowerCase())) {
      targets.push(dir);
    }
  }
  if (!entries.length) {
    console.error(`No se encontraron proyectos en ${scanDir}`);
  }
}

if (!targets.length) {
  console.log("Uso: node install.mjs <ruta-proyecto> [...] | --here | --all [carpeta]");
  process.exit(0);
}

function install(target) {
  const name = path.basename(target);
  if (!fs.existsSync(target)) {
    console.log(`✗ ${name}: la ruta no existe (${target})`);
    return false;
  }
  const opencodeDir = path.join(target, ".opencode");
  if (!fs.existsSync(opencodeDir)) {
    if (!fs.existsSync(path.join(target, ".agents"))) {
      console.log(`✗ ${name}: no parece un proyecto OpenCode (falta .opencode y .agents)`);
      return false;
    }
    fs.mkdirSync(opencodeDir, { recursive: true });
  }

  // 1) copiar el plugin si cambió
  const destDir = path.join(opencodeDir, "plugins", "agent-office");
  fs.mkdirSync(destDir, { recursive: true });
  const destPlugin = path.join(destDir, "index.ts");
  let changed = true;
  if (fs.existsSync(destPlugin)) {
    try {
      changed = !fs.readFileSync(destPlugin).equals(fs.readFileSync(SOURCE_PLUGIN));
    } catch {
      changed = true;
    }
  }
  fs.copyFileSync(SOURCE_PLUGIN, destPlugin);

  // 2) actualizar .opencode/package.json (ignorado por git en los proyectos)
  const pkgPath = path.join(opencodeDir, "package.json");
  let pkg = {};
  if (fs.existsSync(pkgPath)) {
    try {
      pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    } catch {
      pkg = {};
    }
  }
  if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) pkg = {};
  pkg.type = "module";
  pkg.dependencies = { ...(pkg.dependencies || {}), "@opencode/plugin": PLUGIN_DEP };
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

  // 3) instalar la dependencia si falta
  const depMarker = path.join(opencodeDir, "node_modules", "@opencode", "plugin", "package.json");
  if (!fs.existsSync(depMarker)) {
    console.log(`→ ${name}: instalando @opencode/plugin en .opencode ...`);
    const result = spawnSync("npm install --no-audit --no-fund", {
      cwd: opencodeDir,
      stdio: "inherit",
      shell: true,
    });
    if (result.status !== 0) {
      console.log(`✗ ${name}: falló npm install en .opencode`);
      return false;
    }
  }

  console.log(
    changed
      ? `✓ ${name}: plugin actualizado en .opencode/plugins/agent-office/index.ts`
      : `✓ ${name}: el plugin ya estaba actualizado (.opencode/plugins/agent-office/index.ts)`,
  );
  return true;
}

let ok = 0;
for (const target of targets) {
  if (install(target)) ok += 1;
}
console.log(`\n${ok}/${targets.length} proyecto(s) actualizados.`);
console.log("Abrí OpenCode en cada proyecto (o ejecutá /reload) para que tome el plugin actualizado.");
