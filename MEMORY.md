# MEMORY · OpenCode Agent Office

Memoria viva del proyecto: qué es, cómo está construido, qué se ha desarrollado
y por qué se tomaron las decisiones. Es la fuente de verdad para retomar el
trabajo sin perder contexto. El uso diario está en `README.md`; este documento
registra arquitectura, decisiones, estado e historial.

> Regla: cada cambio relevante (nueva función, cambio de arquitectura,
> decisión de diseño o versión) se anota en **Decisiones** y **Historial** al
> final de este archivo, y se actualiza `package.json` si corresponde.

## Identidad

- **Nombre**: OpenCode Agent Office (`opencode-agent-office`).
- **Repositorio**: <https://github.com/hdcr1985/opencode-agent-office> (rama `main`).
- **Ruta local**: `C:\xampp\htdocs\opencode-agent-office`.
- **Versión actual**: `0.4.0`.
- **Stack**:
  - Plugin OpenCode V2 en TypeScript (`index.ts`, dependencia `@opencode/plugin ^2.5.1`).
  - Servidor local en Node.js ESM sin dependencias externas (`server.mjs`, Node 18+).
  - Oficina 2D en canvas 2D puro (`public/`, 1920 × 1200 lógicos).
  - Oficina 3D con Three.js r188 servido localmente (`public3d/`, vendor propio, sin CDN).
  - Sin build step ni framework de frontend.
- **Idioma**: interfaz, README, memoria y diálogos en español (Venezuela para
  charlas/reuniones/personalización).

## Estado actual (resumen)

- El servidor corre desde este repositorio con `node server.mjs` en
  `http://127.0.0.1:4599` (2D en `/`, 3D en `/3d`).
- El plugin se instala en los proyectos OpenCode con `node install.mjs <ruta>`,
  `--here` o `--all` (todos los proyectos hermanos de la carpeta padre).
- 5 proyectos OpenCode registrados en `data/projects.json` (VerifyCode2.0,
  proyecto_base, CryptoCheckout_v1.0, Sortea2_1.0, pushmasters_v1.0).
- `data/settings.json`: VerifyCode2.0 y pushmasters_v1.0 en modo `ai`; el resto
  en `fixed`; autonomía desactivada.
- `data/offices.json`: las 8 oficinas de VerifyCode2.0 personalizadas por IA.
- `data/proposals.json`: ~40 propuestas reales de VerifyCode2.0 (se muestran
  hasta 24 en `/api/state` y 8 tarjetas en el panel).
- Último commit subido: `550a52b` (v0.4.0).

## Arquitectura

```text
OpenCode V2 (proyecto X)
  └─ .opencode/plugins/agent-office/index.ts   (copia de index.ts de este repo)
        · tool.execute.before / after
        · ctx.event.subscribe(): session.*, permission.*, skill.*, session.text.ended
        · heartbeat "hello" cada 15 s
        └─ POST http://127.0.0.1:4599/event

opencode-agent-office/server.mjs
  ├─ estado en memoria por proyecto (sesiones, feed, reunión, ejecución)
  ├─ persistencia en data/*.json (ignorado por git)
  ├─ SSE /events → 2D y 3D
  ├─ estáticos: / → public/, /3d → public3d/
  ├─ API local de OpenCode (según `opencode service status` + service.json):
  │     · /api/session, /api/session/{id}/generate  → charlas, reuniones, estilos
  │     · /api/session + /prompt + GET /api/session/{id} + /message → ejecución real
  │     · /api/session/{id}/interrupt → detener ejecución
  └─ investigación read-only del directorio del proyecto (archivos, README,
        package.json, git, TODO/FIXME, actividad reciente)

public/    (2D)  app.js, agents-data.js, office-style.mjs, assets/, index.html, style.css
public3d/  (3D)  app.js, world.js, textures.js, avatars.js, sim.js, config.js, vendor/
```

### Piezas clave

- **`index.ts` (plugin)**: observa hooks de herramientas y eventos de OpenCode.
  Envía `hello`, `session`, `status`, `tool`, `say`, `skill`, `removed`.
  Etiqueta todo con `projectId` (ruta normalizada en minúsculas), `project` y
  `directory`. Resume entradas de herramientas sin datos sensibles. Extrae
  diálogo limpio (`say`) de mensajes/respuestas y de delegaciones (`task`/
  `subagent`). Recuerda sesiones (`knownSessions`) para aceptar eventos de
  cierre sin `location` y no mezclar proyectos. `AGENT_OFFICE_SPEECH=0`
  desactiva el diálogo.
- **`server.mjs`**: estado multi-proyecto; feed (máx. 80), sesiones (máx. 120),
  propuestas (máx. 40 por proyecto, snapshot expone 24), demo, reset, ajustes,
  charlas, reuniones, personalización de oficinas, ejecución y autonomía.
  Mantiene sesiones internas de IA en un workspace temporal
  (`os.tmpdir()/opencode-agent-office-chatter`) para no crear proyectos
  fantasma.
- **`public/office-style.mjs`**: catálogo compartido (servidor y ambas vistas)
  de temas (12), plantas (6), cuadros (6) y objetos (8), con
  `resolveOfficeStyle`, `officeStyleColor`, `describeOfficeStyle` y emojis.
- **`public/app.js` (2D)**: fondo en canvas (pared, ventanas, logo, reloj,
  credenza, rack, lounge, hub, sala de conferencias, oficinas de vidrio con
  placa, planta y mini cuadro); rebuild del fondo cuando cambian los estilos;
  mini avatares en la sala; pantalla de la sala; burbujas; ficha; paneles de
  propuestas/autonomía; auto-reunión y auto-personalización; modalidad de
  ejecución visible en tarjetas.
- **`public3d/world.js`**: mapa 30 × 22 m: pared del fondo con logo/reloj/
  ventanas, paredes laterales, 8 oficinas privadas de vidrio (4+4) con puertas,
  placas redibujables, cuadros y plantas por variante, sala de conferencias de
  vidrio con mesa para 10, sillas, lámparas y pantalla animada; rincón del café,
  rincón técnico, hub central, lounge, plantas, polvo, luces y sombras.
  Expone `applyOfficeStyles`, `drawConferenceScreen` y `setProjectName`.
- **`public3d/textures.js`**: texturas procedurales (piso 1600 × 1200, vidrio,
  alfombras, placas, cuadros con 6 variantes, pantalla de conferencias, cartel
  con logo, monitores, etc.).
- **`public3d/avatars.js`**: escritorios (monitor, luz, tira de acento
  personalizable, silla, `toyPivot`), avatares low-poly con peinados/anteojos/
  auriculares/barba, etiquetas y burbujas CSS2D, y `setDeskToy`/`buildDeskToy`.
- **`public3d/sim.js`**: grafo de navegación por nodos/aristas con puertas,
  descansos (café, sofá, pufs, foosball, arcade, rack), reuniones (caminar y
  sentarse en la sala), animación de poses, gestos al hablar y reset.
- **`public3d/config.js`**: agentes y escritorios, `OFFICES`, `CONFERENCE`
  (10 plazas), `NODES`/`EDGES`, `ACTIVITIES`, `seatForAgent`.
- **`install.mjs`**: copia `index.ts` a `.opencode/plugins/agent-office/index.ts`
  (solo si cambió), ajusta `.opencode/package.json` e instala
  `@opencode/plugin` si falta. `--all [carpeta]` detecta proyectos con
  `.agents` + `.opencode/agents` en la carpeta padre (o la indicada).

## Datos y persistencia

Todo lo persistente vive en `data/` (en `.gitignore`):

| Archivo | Contenido | Claves / notas |
| --- | --- | --- |
| `projects.json` | Proyectos vistos y cooldown de reuniones | `id`, `project`, `directory`, `version`, `createdAt`, `lastMeetingAt` |
| `settings.json` | Preferencias por proyecto | `chatter[projectId]` (`fixed`/`ai`/`off`), `autonomy[projectId]`, `chatterSessionId`, `meetingSessionId`, `officeSessionId` |
| `proposals.json` | Propuestas por proyecto | `id`, `title`, `area`, `priority`, `owner`, `problem`, `actions[]`, `impact`, `createdAt`, `meetingId`, `topic`, `source` (`ai`/`local`); al ejecutarse: `status` (`propuesta`/`en_curso`/`ejecutada`/`error`), `startedAt`, `finishedAt`, `executionSummary`, `executionError`, `sessionID`, `attempts`, `lastAgent` |
| `offices.json` | Estilos de oficina por proyecto/agente | `theme`, `plant`, `art`, `toy`, `source` (`ai`/`local`), `updatedAt`, `rerolls` |

En memoria (se pierde al reiniciar el servidor): feed, sesiones activas, mapa
de sesiones, reunión en curso, cola de guiones de charla (`chatterState`), cola
de líneas de reunión, ejecución activa (`activeExecution`), timer de autonomía.
Al arrancar: proyectos y propuestas se hidratan; propuestas `en_curso` vuelven a
`propuesta` con nota de interrupción; las sesiones se repueblan con los eventos
del plugin.

`Limpiar`/reset vacía sesiones, feed, reunión, charla y ejecución activa, pero
**conserva** propuestas, estilos de oficina y ajustes; fija `lastMeetingAt` y el
próximo auto-inicio de autonomía con un enfriamiento (4 min / 15 s).

## Flujos

- **Eventos → oficina**: plugin → `POST /event` → `applyEvent` actualiza
  sesión/feed/burbuja → `broadcast` (SSE con snapshot completo + evento) →
  clientes 2D/3D. El 3D mueve al agente a su escritorio si tiene sesión
  `working`/`waiting`.
- **Demo**: `POST /demo` simula el flujo completo (arquitectura, BD, backend,
  frontend, SEO, seguridad, QA y cierre) con sesiones `demo-*` que se archivan
  al final.
- **Reuniones**:
  1. `POST /meeting {projectId, auto?}` (o auto desde el cliente cada ~4 min si
     la vista está visible, el modo no es `off` y hay ≥ 2 agentes libres).
  2. Asistentes = agentes sin sesión `working`/`waiting` (máx. 8).
  3. `gathering`: se avisa por SSE; en 3D caminan a la sala y se sientan.
  4. Generación del plan (asíncrona): investigación real del proyecto +
     actividad reciente + títulos de propuestas previas. En modo `ai` vía
     `/api/session/{id}/generate` (sesión `Agent Office · reuniones IA`, timeout
     120 s, reintento con sesión nueva); si falla o modo `fixed`/`off`, plan
     local (`buildLocalMeetingPlan`). El plan trae `topic`, 3–5 propuestas y
     guion de 8–12 intervenciones (si la IA no da guion, se arma local).
  5. `ready` y luego `live` (a los 9 s del inicio como mínimo): se registran las
     propuestas (dedupe por título, `proposalsByProject`), se emiten las líneas
     del guion cada 6.5 s como `chatter` con `context: "meeting"` y feed; la
     pantalla de la sala y el panel se actualizan.
  6. `ended`: se limpian burbujas de reunión; en 3D vuelven a sus oficinas; si
     la autonomía está activa se programa la ejecución de propuestas.
  7. `POST /meeting/stop` cancela la reunión (no guarda propuestas si aún no
     estaba en `live`).
- **Charlas de descanso**: el cliente 3D detecta grupos en café/sillón/pufs/
  foosball y llama `POST /chatter`. En `fixed` usa frases venezolanas por
  contexto; en `ai` genera un guion de 8 líneas con la actividad real (sesión
  `Agent Office · charlas IA`); en `off` no hace nada.
- **Personalización de oficinas**: `POST /office/customize {projectId, agent?,
  all?, auto?}`. `auto` completa solo agentes sin estilo; `all` manual
  re-personaliza a todos; `agent` sortea uno. En modo `ai` una sola llamada a
  OpenCode (sesión `Agent Office · personalización IA`, prompt con roles y
  estilos actuales) devuelve `{styles:{agentId:{theme,plant,art,toy}}}`; si
  falla o modo `fixed`/`off`, se usan presets locales por agente rotando según
  `rerolls`. Se guarda en `offices.json`, se anuncia en feed (🎨) y burbuja
  (`context: "office"`) y se aplica en 2D (rebuild de fondo) y 3D
  (`world.applyOfficeStyles`, tira de acento del escritorio y `setDeskToy`).
  Auto desde el cliente a los ~25 s de abrir la vista si faltan estilos y el
  modo no es `off`.
- **Ejecución de propuestas**:
  1. `POST /proposals/execute {projectId, proposalId}` (botón **▶ Ejecutar
     mejora**) o autonomía.
  2. Valida: una sola ejecución por proyecto, propuesta existente, directorio
     existente, OpenCode disponible.
  3. Agente: dueño de la propuesta si existe `.opencode/agents/<owner>.md` en el
     proyecto; si no, `orchestrator` si existe; si no, `build`. (En el proyecto
     actual se usa el agente correspondiente.)
  4. Crea sesión real: `POST /api/session` con `title: "Mejora: <título>"`,
     `location: { directory }`, `agent`, `permissions: [{action:"*",
     resource:"*", effect:"allow"}]`; luego `POST /api/session/{id}/prompt` con
     `buildExecutionPrompt`.
  5. Polling cada 3 s a `GET /api/session/{id}` hasta `outcome` ∈
     `succeeded|failed|interrupted` (timeout 25 min → interrumpe y marca error).
  6. Resumen: último bloque de texto del último mensaje `assistant` de
     `GET /api/session/{id}/message`.
  7. Actualiza propuesta (`ejecutada`/`error`), feed, estado y, si la autonomía
     está activa, programa la siguiente a los 15 s.
  8. `POST /proposals/cancel` (botón **■ Detener**) interrumpe la sesión
     (`/interrupt`) y devuelve la propuesta a `propuesta`.
  9. Autonomía: `POST /settings {projectId, autonomy:true|false}` (el cliente
     pide confirmación al activar). `maybeAutoExecute` elige propuestas
     `propuesta` con prioridad alta→baja, responsable libre (sin sesión
     `working`/`waiting`), una a la vez y sin ejecutar durante una reunión. Se
     dispara al cerrar reunión, al terminar una ejecución, al activar la
     autonomía y por intervalo de 25 s.

## Decisiones de diseño (ADR)

1. **Multi-proyecto por `projectId`**: se usa la ruta normalizada del
   directorio en minúsculas; el plugin etiqueta cada evento. El estado y la UI
   filtran por proyecto.
2. **Persistencia simple en JSON**: sin base de datos; `data/*.json` ignorado
   por git. `projects.json` incluye `lastMeetingAt` persistido para respetar
   enfriamientos tras reinicios. Al limpiar se fija `lastMeetingAt = now()` y
   `nextAutoExecuteAt = now() + 15 s` para evitar disparos inmediatos.
3. **Español de Venezuela**: las charlas, guiones de reunión, propuestas y
   personalización usan tono venezolano (maracucho/larense: «¿qué hubo?»,
   «epale», «chévere», «fino», «burda», «vaina», «pana», «a la orden»,
   «cuadrar»), tuteo y se evita el voseo rioplatense. También se corrigieron
   textos visibles de la UI y README.
4. **IA solo a través de sesiones internas de OpenCode** (`/api/session` +
   `/generate`), separadas por propósito (`chatterSessionId`,
   `meetingSessionId`, `officeSessionId`) y en un workspace temporal. Modo
   `fixed`/`local` = sin costo; modo `ai` = consume tokens del proveedor; si
   OpenCode falla se cae al modo local. El mural de la oficina y los textos no
   dependen de que la IA esté disponible.
5. **Reuniones con investigación real**: se lee el directorio del proyecto
   (sin modificarlo): top-level, extensiones, README (1.2 KB), scripts de
   `package.json`, git (rama, últimos 6 commits, cambios sin commitear), hasta
   10 TODO/FIXME/HACK (regex con lookahead para no matchear la propia regex) y
   actividad reciente. Se pasa como datos, no como instrucciones.
6. **Propuestas persistentes y no repetidas**: se guardan por proyecto (máx.
   40), dedupe por título sin distinguir mayúsculas; el prompt incluye títulos
   previos para no repetir. Sobreviven a reinicios y `Limpiar`.
7. **Mapa ampliado y oficinas de vidrio**: 30 × 22 m en 3D (antes 18 × 12) y
   1920 × 1200 en 2D. Oficinas privadas 4+4 con vidrio (`MeshPhysicalMaterial`
   transparente con textura de reflejos/esmerilado y marcos), puertas con hueco
   real en el grafo de navegación, placas con nombre/rol, cuadros y plantas.
   Sala de conferencias al fondo con mesa para 10 y pantalla animada.
8. **Personalización por 4 rasgos**: `theme`, `plant`, `art`, `toy`; defaults:
   color del agente, monstera, rol, sin objeto. Todo se resuelve con
   `resolveOfficeStyle` (compartido servidor/vistas) para descartar valores
   inválidos. Las plantas y cuadros se dibujan por canvas (2D/3D) o se modelan
   proceduralmente (3D), sin assets externos nuevos.
9. **Ejecución real con OpenCode**: se prefirió la API HTTP local a lanzar
   procesos: las sesiones creadas por API disparan los eventos del plugin y por
   tanto se ven en la oficina (agente trabajando, herramientas, diálogo). Se
   usa `permissions allow` para autonomía; el prompt fija guardrails (leer
   `AGENTS.md`/`.agents`, cambios mínimos, verificar, sin commit/push, sin
   secretos ni comandos destructivos). El resumen se extrae del último mensaje
   `assistant`. No se hacen commits: los cambios quedan en el working tree.
10. **Autonomía desactivada por defecto**: por costo y porque modifica
    archivos; requiere confirmación en UI. Una ejecución a la vez por proyecto.
11. **Logo de la empresa**: a partir de la imagen del usuario se recortaron
    `public/assets/st-centauro-emblem.png` (emblema, transparente) y
    `st-centauro-logo.png` (logo completo). En el cartel de pared se usa el
    emblema + «ST Centauro C.A» + «SOLUCIONES TECNOLÓGICAS C.A.» + proyecto
    activo, porque el texto azul oscuro del logo original no se lee sobre el
    vidrio oscuro. El logo original decía «ST CENTURO»; se usa «ST Centauro».
12. **3D sin CDN**: Three.js r188 y addons viven en `public3d/vendor/`.
    `package.json` usa `"type": "module"` para que Node importe
    `public/office-style.mjs`.
13. **Sincronización con VerifyCode2.0**: este repositorio es la copia
    distribuible completa (plugin + servidor + oficina) y se mantiene al día
    con VerifyCode2.0: `index.ts` ↔ `.opencode/plugins/agent-office/index.ts`;
    `server.mjs` ↔ `tools/agent-office/server.mjs`; `public/` y `public3d/` ↔
    `tools/agent-office/public*/`. Los datos (`data/`) e `install-plugin.mjs`
    (instalador `--all` específico de VerifyCode) son propios de cada entorno.
    El plugin se propaga a los proyectos con `node install.mjs --all`; el
    servidor activo corre desde este repositorio.
14. **Memoria del desarrollo**: este `MEMORY.md` + `README.md` + historial de
    git. No existe memoria semántica de conversaciones en la app: las reuniones
    usan investigación actual + títulos previos, no transcripciones viejas.

## Historial de versiones

### v0.1.0 — `7df126f` (2026-12-22 21:02) — Plugin base
- Plugin de OpenCode V2 (`index.ts`): hooks de herramientas, eventos de sesión,
  permisos, skills y cierres; heartbeat `hello`; envío HTTP a
  `http://127.0.0.1:4599/event`; etiquetas por proyecto.
- `install.mjs`, `package.json`, README inicial.

### v0.2.0 — `dd472a3` (2026-12-23 09:06) — Diálogo de agentes
- Evento `say` con fragmentos limpios de mensajes/respuestas de agentes.
- `speech` en delegaciones (`task`/`subagent`) para mostrar la descripción.
- `AGENT_OFFICE_SPEECH=0` para desactivar diálogo.
- `knownSessions` para procesar eventos de cierre sin `location` sin mezclar
  proyectos.

### v0.3.0 — `76d75bb` (2026-12-23 17:50) — Oficina completa
- Se incorpora todo el paquete: `server.mjs`, `public/` (2D) y `public3d/` (3D
  con Three.js local), README completo y versión 0.3.0.
- Multi-proyecto con selector, proyectos persistentes (`projects.json`) y
  `(sin conexión)`.
- Mapa ampliado 30 × 22 m / 1920 × 1200; una oficina de vidrio por agente con
  puertas, placas, cuadros, alfombras y plantas; sala de conferencias de vidrio
  con mesa para 10, lámparas y pantalla; café, rack, arcade, hub y lounge.
- Logo de la empresa en el cartel de pared (2D y 3D).
- Charlas de descanso en español de Venezuela (fijas o IA) y guion coherente
  con actividad real.
- Reuniones de equipo (manuales y automáticas) con investigación real del
  proyecto, propuestas persistentes, guion, pantalla y panel de propuestas.
- Panel de propuestas, estados de agente «Reunión», chat IA con sesiones
  internas separadas, `data/`.

### v0.3.1 — `4f64057` (2026-12-23 21:19) — Instalador `--all`
- `install.mjs --all [carpeta]`: detecta proyectos hermanos (`.agents` +
  `.opencode/agents`), copia `index.ts` solo si cambió e informa estado por
  proyecto.
- README con sección para actualizar el plugin en todos los proyectos.

### v0.4.0 — `550a52b` (2026-12-23 21:47) — Personalización y ejecución
- **Personalización de oficinas**: `public/office-style.mjs`, `offices.json`,
  ítem «Su oficina» en la ficha con botón 🎨, personalización automática
  inicial, variantes 2D/3D de plantas (monstera, cactus, helecho, bambú,
  bonsái, ninguna), cuadros (rol, frase, paisaje, código, espacio, café),
  objetos de escritorio (patito, libros, cactus, robot, trofeo, consola, taza,
  ninguno) y tema de color en alfombra/placa/monitor/escritorio.
- **Ejecución de propuestas** con OpenCode real: `POST /proposals/execute`,
  `POST /proposals/cancel`, estados y resumen en tarjetas/feed, botón detener,
  sección de estado de ejecución y poll de sesión.
- **Autonomía** por proyecto: `POST /settings {autonomy}`, planificador
  `maybeAutoExecute`/`scheduleAutoExecution`, confirmación en UI, desactivada
  por defecto.
- Endpoints nuevos `/office/customize`, `/proposals/execute`,
  `/proposals/cancel`; snapshot con `officeStyles`, `officeCustomizing`,
  `autonomy`, `execution`; normalización de propuestas `en_curso` al reiniciar.
- README actualizado y versión 0.4.0.

### Documentación — memoria del proyecto
- Se agrega `MEMORY.md` (este archivo) con arquitectura, datos, flujos,
  decisiones e historial.

## Verificaciones realizadas

- `node --check` sobre `server.mjs`, `public/office-style.mjs`, `public/app.js`
  y todos los módulos de `public3d/`.
- APIs probadas por HTTP: `/api/state`, `/settings` (chatter y autonomy),
  `/meeting` y `/meeting/stop`, `/office/customize` (IA y local; rerolls),
  `/proposals/execute`, `/proposals/cancel`, `/reset`.
- Ejecución real en un proyecto temporal (`build`): creó `SALUDO.md` con el
  texto pedido en ~21 s, estado `ejecutada` con resumen; cancelación y
  autonomía verificadas (arranque con `auto:true` y vuelta a `propuesta`).
- Capturas en Chrome headless (2D y 3D) sin errores de consola: oficinas
  personalizadas, sala, reunión, panel de propuestas con botón Ejecutar,
  autonomía, ficha con «Su oficina».

## Limitaciones conocidas y próximos pasos posibles

- **Sin memoria semántica**: no se guardan transcripciones de reuniones ni
  decisiones para futuras charlas/reuniones; solo propuestas, estilos y
  ajustes. Se podría agregar `data/memory.json` o un `MEMORY.md` de la oficina
  que se actualice al cerrar reuniones/ejecuciones y se use como contexto.
- **Feed y sesiones en memoria**: se pierden al reiniciar el servidor.
- **Ejecución**: requiere el servicio de OpenCode activo y consume tokens;
  permisos `allow` implican riesgo si el proyecto no tiene buenos contratos;
  los cambios quedan sin commitear (no crea ramas/worktrees automáticamente).
- **Propuestas**: el panel muestra 8 y `/api/state` hasta 24; el archivo admite
  40 por proyecto y no hay UI de archivado/borrado individual.
- **Rendimiento 3D**: ~1600 mallas y 12 luces puntuales; en GPU integradas puede
  ir lento (el render headless con SwiftShader es muy lento, no representativo).
- **Sin tests automatizados** en el repositorio; la verificación es manual/API/
  capturas.
- **Copia antigua en VerifyCode2.0**: `tools/agent-office/` quedó
  desactualizado desde la migración a este repositorio; el plugin que usa
  VerifyCode2.0 sigue en `.opencode/plugins/agent-office/index.ts` y está
  sincronizado con `index.ts`.
- **Datos locales**: `data/` no se versiona; para reproducir el entorno de
  VerifyCode2.0 hay que correr reuniones/personalización o copiar `data/`.

## Cómo mantener la memoria

1. Al cerrar un cambio, agregar la entrada en **Historial de versiones** y, si
   aplica, la decisión en **Decisiones de diseño**.
2. Actualizar `package.json` (versión) y `README.md` si cambia el uso o la API.
3. Verificar con `node --check` y, si se puede, probar el flujo por API/pantalla.
4. Mantener sincronizados con VerifyCode2.0 los archivos indicados en
   «Sincronización con VerifyCode2.0» (y ejecutar `node install.mjs --all`
   cuando cambie `index.ts`).
