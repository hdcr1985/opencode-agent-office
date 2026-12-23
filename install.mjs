#!/usr/bin/env node
/**
 * Instala el plugin de Agent Office en uno o más proyectos de OpenCode.
 *
 * Uso:
 *   node install.mjs <ruta-proyecto> [<ruta-proyecto> ...]
 *   node install.mjs --here          (instala en el directorio actual)
 *
 * Copia index.ts a <proyecto>/.opencode/plugins/agent-office/index.ts,
 * actualiza <proyecto>/.opencode/package.json (ignorado por git) y ejecuta
 * `npm install` dentro de .opencode si falta @opencode/plugin.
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
for (const arg of args) {
  if (arg === "--here") targets.push(process.cwd());
  else targets.push(path.resolve(arg));
}

if (!fs.existsSync(SOURCE_PLUGIN)) {
  console.error("No se encontró index.ts junto a install.mjs");
  process.exit(1);
}

if (!targets.length) {
  console.log("Uso: node install.mjs <ruta-proyecto> [...] | --here");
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

  // 1) copiar el plugin
  const destDir = path.join(opencodeDir, "plugins", "agent-office");
  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(SOURCE_PLUGIN, path.join(destDir, "index.ts"));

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

  console.log(`✓ ${name}: plugin instalado en .opencode/plugins/agent-office/index.ts`);
  return true;
}

let ok = 0;
for (const target of targets) {
  if (install(target)) ok += 1;
}
console.log(`\n${ok}/${targets.length} proyecto(s) actualizados.`);
console.log("Abrí OpenCode en cada proyecto (o ejecutá /reload) para que el plugin empiece a reportar.");
