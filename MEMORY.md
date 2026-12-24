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
- **Versión actual**: `0.8.0`.
- **Stack**:
  - Plugin OpenCode V2 en TypeScript (`index.ts`, dependencia `@opencode/plugin ^2.5.1`).
  - Servidor local en Node.js ESM (`server.mjs`, Node 18+). Dependencias:
    `@opencode/plugin` (plugin) y `@andresaya/edge-tts` (voz neuronal; importada de forma
    dinámica, el servidor arranca igual si falta y el cliente cae a la voz del
    navegador).
  - Oficina 2D en canvas 2D puro (`public/`, 1920 × 1200 lógicos).
  - Oficina 3D con Three.js r188 servido localmente (`public3d/`, vendor propio, sin CDN).
  - Sin build step ni framework de frontend.
- **Idioma**: interfaz, README, memoria y diálogos en español (Venezuela para
  charlas, reuniones, personalización y respuestas por voz).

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
- **Reunión por voz** (v0.5.0, ampliada en v0.6.0): panel en 2D/3D con
  micrófono (Web Speech API del navegador) + agente real de OpenCode + respuesta
  hablada (`speechSynthesis`). En v0.6.0 los agentes libres se sientan en la
  sala de conferencias al iniciar la reunión por voz (botón 🎙 Hablar o primer
  mensaje), el selector por defecto es **Equipo · cualquiera responde** (modo
  `auto`: elige al agente más afín por nombre/rol/tema o `orchestrator`), hay
  botón **Terminar** (vuelven a sus escritorios, conserva la conversación),
  **Nueva** borra y termina, y la sala se cierra sola tras 4 min de
  inactividad. La conversación y la reunión viven en memoria del servidor (se
  borran con `Limpiar`, `Nueva` o reinicio); en VerifyCode2.0 se probó con
  `orchestrator`, `security-specialist` y `backend-specialist` y se dejó la
  conversación reiniciada. En VerifyCode2.0 puede haber una reunión de equipo
  normal automática en curso (la dispara el navegador del usuario).
- **Voz neuronal y género** (v0.7.0): el servidor sintetiza las respuestas con
  `@andresaya/edge-tts` (Edge Read Aloud) a MP3 y el cliente lo reproduce; voces `es-VE`
  (Sebastián/Paola) y latinoamericanas por agente, respetando el género de
  `AGENT_GENDERS` (nunca voz de mujer para agente hombre ni al revés), con
  respaldo a `speechSynthesis` del navegador también filtrado por género. El
  audio solo se genera si el cliente envía `tts: true`; `AGENT_OFFICE_TTS=0`
  lo desactiva.
- **Interfaz Metronic y marca STC** (v0.8.0): la web se llama **Oficina
  Agentes STC** (marca STC, título y fallbacks); `public/metronic-theme.css`
  aplica el tema oscuro de Metronic v9.4.10 extraído de
  `proyecto_base_metronic` (zinc-950/800, blue-600, Inter) sobre topbar,
  tarjetas, roster y los paneles Reunión por voz (tabla Hablante/Mensaje/Hora),
  Propuestas de mejora y Actividad (tabla Hora/Agente/Actividad). Los monitores
  muestran la pantalla de marca **ST CENTAURO** cuando el agente no trabaja y el
  proyecto activo cuando trabaja; el cartel de pared dice «<proyecto> ·
  OFICINA AGENTES STC» y el rack/póster usan ST Centauro.
- Último commit subido: `447ad18` y `9bb4dc6` (v0.7.0); la v0.8.0 se sube en
  el commit de esta versión.

## Arquitectura

```text
OpenCode V2 (proyecto X)
  └─ .opencode/plugins/agent-office/index.ts   (copia de index.ts de este repo)
        · tool.execute.before / after
        · ctx.event.subscribe(): session.*, permission.*, skill.*, session.text.ended
        · heartbeat "hello" cada 15 s
        └─ POST http://127.0.0.1:4599/event

opencode-agent-office/server.mjs
  ├─ estado en memoria por proyecto (sesiones, feed, reunión, ejecución, voz)
  ├─ persistencia en data/*.json (ignorado por git)
  ├─ SSE /events → 2D y 3D
  ├─ estáticos: / → public/, /3d → public3d/
  ├─ API local de OpenCode (según `opencode service status` + service.json):
  │     · /api/session, /api/session/{id}/generate  → charlas, reuniones, estilos
  │     · /api/session + /prompt + GET /api/session/{id} + /message → ejecución real y voz
  │     · /api/session/{id}/interrupt → detener ejecución o respuesta por voz
  ├─ @andresaya/edge-tts (Edge Read Aloud) → voz neuronal MP3 por agente (caché en memoria,
  │     solo si el mensaje de voz pidió tts; respaldo: voz del navegador)
  └─ investigación read-only del directorio del proyecto (archivos, README,
        package.json, git, TODO/FIXME, actividad reciente)

public/    (2D)  app.js, agents-data.js, office-style.mjs, voice-client.mjs, assets/, index.html, style.css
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
  charlas, reuniones, personalización de oficinas, ejecución, autonomía y
  reunión por voz (`POST /voice/message`, `/voice/cancel`, `/voice/reset`,
  `/voice/meeting/start`, `/voice/meeting/end`, `GET /voice/audio/<token>`).
  Mantiene sesiones internas de IA en un workspace temporal
  (`os.tmpdir()/opencode-agent-office-chatter`) para no crear proyectos
  fantasma. Importa `AGENT_GENDERS` de `public/agents-data.js` y sintetiza voz
  neuronal con `@andresaya/edge-tts` (import dinámico) usando `VOICE_NEURAL_CATALOG` /
  `VOICE_NEURAL_BY_AGENT`; `neuralVoiceForAgent` valida que la voz coincida con
  el género del agente (si no, usa la voz `es-VE` de su género). El audio se
  cachea en `voiceAudioCache` (memoria, TTL 10 min, máx. 60) y solo se genera
  si `pending.audio !== false` y hay clientes SSE conectados.
- **`public/voice-client.mjs`**: panel de **Reunión por voz** compartido por 2D
  y 3D. Dictado con `SpeechRecognition`/`webkitSpeechRecognition` (Chrome/Edge,
  `es-VE` → `es-419` → `es-ES`), selector con opción **Equipo · cualquiera
  responde** (`auto`, por defecto) y los 8 agentes (con su género), leer
  respuestas on/off, botones Hablar/Detener/Terminar/Nueva, transcripción con
  scroll y envío por texto como respaldo. Reproducción: al recibir
  `voice/reply` programa la espera de `voice/audio` (3.2 s máx.) y reproduce el
  MP3 neuronal con `new Audio(url)`; si el audio falla/no llega usa
  `speechSynthesis` del navegador. `pickSpanishVoice(agent)` filtra las voces
  españolas por el género del agente (`detectVoiceGender` por nombre:
  Pablo/Sebastián/Alonso… hombres; Helena/Laura/Paola/Dalia… mujeres) y reparte
  entre las del mismo nivel. Exporta `buildVoiceConferenceMeeting(project)`
  para construir la reunión sintética de la sala (`kind: "voice"`) que
  consumen 2D/3D. Al pulsar Hablar llama `POST /voice/meeting/start`; escucha
  SSE (`voice` fases `thinking`/`reply`/`audio`/`error`/`cancelled`/
  `meeting-started`/`meeting-ended`/`reset`) y lee el snapshot `voice`; envía
  `tts: ttsEnabled` en `/voice/message`. El estado del dictado/TTS y el agente
  elegido se guardan en `localStorage`.
- **`public/agents-data.js`**: fichas de agentes y `AGENT_GENDERS` /
  `getAgentGender(id)` (orchestrator, database-specialist, backend-specialist
  y security-specialist hombres; module-architect, frontend-specialist,
  qa-specialist y seo-specialist mujeres), compartido por servidor, 2D y 3D.
- **`public/metronic-theme.css`**: capa visual compartida por 2D y 3D cargada
  después de `style.css`/`3d/style.css`. Define tokens Metronic v9.4.10 en modo
  oscuro (`--kt-*`: background/card `#09090b`, border `#27272a`, primary
  `#2563eb`, muted `#18181b`, radios 8/12 px, Inter) y reemplaza/armoniza
  topbar (`kt-header`), botones (`kt-btn`), badges, selects/inputs, tarjetas
  (`kt-card`), roster, ficha del agente y los tres paneles pedidos: Reunión por
  voz (tabla `kt-table` con thead sticky), Propuestas de mejora (lista con
  chips/badges y botones) y Actividad (tabla Hora/Agente/Actividad). Sidebar de
  432 px en escritorio (media query ≥1181 px) y ajustes responsive.
- **HTML 2D/3D** (`public/index.html`, `public3d/index.html`): `<html
  class="dark">`, Inter desde Google Fonts (respaldo system-ui), marca **STC** y
  título **Oficina Agentes STC**, paneles con `.panel-body`, iconos SVG, tabla
  de voz `<table><tbody id="voiceTranscript">`, cabecera de columnas de
  Actividad y IDs existentes conservados. `voice-client.mjs` renderiza ahora
  filas `<tr>` (Hablante/Mensaje/Hora) con estados user/agent/pending/empty en
  `renderTranscript`.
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
de líneas de reunión, ejecución activa (`activeExecution`), timer de autonomía y
la conversación/reunión por voz (`project.voice`: `transcript`, `sessions` por
agente, `pending`, `meeting` con `active`/`attendees`/`startedAt`/
`lastActivityAt`, `lastReply`) y los audios neuronales temporales
(`voiceAudioCache`: token → buffer MP3, TTL 10 min, máx. 60). El snapshot expone
`voice` con las últimas 30 líneas, `meeting` y `lastReply`; las sesiones de
OpenCode que pertenecen a `voice.sessions` se marcan con `session.voice = true`
en el snapshot.
Al arrancar: proyectos y propuestas se hidratan; propuestas `en_curso` vuelven a
`propuesta` con nota de interrupción; las sesiones se repueblan con los eventos
del plugin.

`Limpiar`/reset vacía sesiones, feed, reunión, charla, conversación por voz y
ejecución activa, pero **conserva** propuestas, estilos de oficina y ajustes;
fija `lastMeetingAt` y el próximo auto-inicio de autonomía con un enfriamiento
(4 min / 15 s).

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
- **Reunión por voz**:
  1. En 2D/3D, el panel **Reunión por voz** (o el botón **🎙 Voz** de la barra
     superior) permite pulsar **🎙 Hablar** (el cliente llama
     `POST /voice/meeting/start` y luego dicta) o escribir el mensaje y pulsar
     **Enviar** (`POST /voice/message`). El selector trae por defecto
     `agent: "auto"` (**Equipo · cualquiera responde**) y también los 8 agentes.
  2. **Sala de conferencias**: `startVoiceMeeting(project)` convoca a los
     agentes libres (`pickMeetingAttendees`, sin sesión `working`/`waiting`,
     máx. 8) en `voice.meeting = { active, attendees, startedAt, lastActivityAt }`,
     agrega feed «Convocó una reunión por voz…» y emite SSE
     `voice/meeting-started`. Si hay una reunión de equipo normal activa se
     omite (la conversación por voz funciona igual, sin moverlos). Mientras la
     reunión por voz está activa: `startMeeting` rechaza reuniones normales
     (auto se omite; manual 409), los clientes deshabilitan **📋 Reunión** y no
     disparan auto-reuniones, y `maybeAutoExecute`/intervalo de autonomía no
     lanzan propuestas. `endVoiceMeeting` (botón **Terminar**,
     `POST /voice/meeting/end`) interrumpe la respuesta pendiente, limpia
     `voice.meeting`/`lastReply` y burbujas `voice`, conserva el `transcript`,
     avisa en feed y emite `voice/meeting-ended`. Un intervalo cada 20 s cierra
     sola la reunión tras `VOICE_MEETING_IDLE_MS` (4 min) sin actividad.
     `POST /voice/reset` (**Nueva**) y `Limpiar` reemplazan `project.voice` por
     uno nuevo (terminan la sala y borran la conversación).
  3. **Vista 2D/3D**: `public/voice-client.mjs` exporta
     `buildVoiceConferenceMeeting(project)` que, si `voice.meeting.active`,
     devuelve una reunión sintética (`kind: "voice"`, `phase: "live"`,
     `topic: "Reunión por voz con el equipo"`, attendees, `current` desde
     `pending`/`lastReply`, `proposals: []`). En 2D `getConferenceMeeting()` /
     `getActiveConferenceMeeting()` la usan `frame`, `drawConferencePeople`,
     `drawConferenceBubbles`, `renderRoster`, `agentStatusInfo` y la pantalla
     de la sala; los asistentes de voz no se filtran por `isAgentBusy` y los
     bocadillos usan `context: "voice"`/tono `voice`. En 3D se pasa a
     `sim.setMeeting(...)` (los rigs caminan y se sientan con el mismo código
     que las reuniones normales), `simSessions()` filtra las sesiones marcadas
     `session.voice` mientras la sala de voz está activa para que el plugin no
     los devuelva al escritorio como `mustWork`, `updateConferenceScreen` usa
     la reunión sintética (pantalla con rama `meeting.kind === "voice"` en
     `textures.js`), `rig.speaking` acepta `context: "voice"`, y roster/ficha
     muestran «Reunión»/«preparando respuesta»/«hablando en la reunión» a los
     asistentes de voz (el resumen del equipo cuenta «N en reunión»).
  4. **Enrutamiento automático**: en `/voice/message` con `agent: "auto"` (o
     vacío), `pickVoiceAgent(project, text)` normaliza el texto (minúsculas,
     sin acentos), busca palabras clave en `VOICE_ROUTING` (`names` pesa 5/10
     por nombre o rol explícito como «seguridad», «QA», «backend», «base de
     datos», «frontend», «arquitectura», «SEO», «coordinador»; `topics` pesa
     1/2 por tema como «endpoints», «migración», «pruebas», «RBAC») y elige el
     mayor puntaje; si no hay coincidencias usa `orchestrator`. El agente
     resultante se resuelve con `resolveExecutionAgent` (dueño si existe
     `.opencode/agents/<id>.md`, si no `orchestrator`, si no `build`).
  5. El servidor valida proyecto/directorio/OpenCode, rechaza si ya hay una
     respuesta pendiente (409), agrega el mensaje del usuario al `transcript`
     y emite SSE `voice/thinking` (el snapshot ya trae `pending` y `meeting`).
     `runVoiceTurn` crea o reutiliza una sesión real de OpenCode por agente
     (`title: "Reunión por voz · <proyecto>"`, `agent`, `location.directory`,
     `metadata.agentOfficeVoice`, permisos `allow`) y envía el prompt de
     `buildVoicePrompt` (contexto de reunión activa, propuestas pendientes y,
     si la sesión es nueva para ese agente, el historial previo de la voz). Las
     respuestas deben ser breves (≤ 70 palabras), en español de Venezuela, sin
     markdown/emojis y con guardrails (sin commit/push, sin secretos, sin
     cambios no pedidos).
  6. Polling cada 1.5 s a `GET /api/session/{id}`; como `outcome` puede ser el
     del turno anterior, se espera a que `outcome` sea terminal **y**
     `time.idle` haya avanzado respecto al valor previo al prompt. Al terminar
     se lee el último texto `assistant` de `/message` (máx. 700 caracteres).
     La respuesta se guarda en `transcript` y `lastReply`, se publica en feed
     (🎙) y burbuja (`context: "voice"`, 15 s, texto recortado a 160) y se emite
     SSE `voice/reply` con el texto completo. Si `pending.audio !== false` y hay
     clientes, `attachVoiceAudio` sintetiza la respuesta con `@andresaya/edge-tts` a MP3
     (voz neuronal del agente según `neuralVoiceForAgent`, respetando
     `AGENT_GENDERS`), la guarda en `voiceAudioCache` y emite
     `voice/audio { ok, replyT, url, voice, mime }`; el cliente reproduce el MP3
     y, si falla o no llega en 3.2 s, cae a `speechSynthesis` filtrado por
     género. `GET /voice/audio/<token>` sirve el MP3. `voice/error` guarda el
     error, lo muestra en panel/feed y olvida la sesión de ese agente para
     reintentar con una nueva.
  7. `POST /voice/cancel` interrumpe la sesión pendiente y emite
     `voice/cancelled` (la sala sigue activa). `POST /voice/reset` (**Nueva**)
     interrumpe, borra `transcript`/sesiones de voz y termina la sala, y emite
     `voice/reset`. `Limpiar` hace lo mismo.
  8. El dictado es del navegador y la lectura de respaldo usa `speechSynthesis`;
     el servidor sintetiza la voz neuronal con `@andresaya/edge-tts` y no
     transcribe audio. Los modelos de voz nativos de OpenCode
     (`/api/experimental/voice/models`) estaban todos `available: false`.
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
    distribuible completa (plugin + servidor + oficina). El plugin se propaga a
    los proyectos con `node install.mjs --all` y en VerifyCode2.0 debe ser
    idéntico a `.opencode/plugins/agent-office/index.ts`. El servidor y las
    vistas se ejecutan desde este repositorio; la copia antigua en
    `VerifyCode2.0/tools/agent-office/` está obsoleta y no se usa. Los datos
    (`data/`) son propios de cada entorno.
14. **Memoria del desarrollo**: este `MEMORY.md` + `README.md` + historial de
    git. No existe memoria semántica de conversaciones en la app: las reuniones
    usan investigación actual + títulos previos, no transcripciones viejas; la
    conversación por voz vive en memoria del servidor solo mientras dura la
    reunión.
15. **Reunión por voz**: se usan las APIs del navegador (dictado con
    `SpeechRecognition`/`webkitSpeechRecognition` y lectura con
    `speechSynthesis`) en vez de exigir credenciales de un proveedor de voz
    externo. La API experimental de voz de OpenCode
    (`/api/experimental/voice/models`) devolvió todos los modelos
    `available: false` en este entorno. El mensaje se envía a una sesión real de
    OpenCode en el proyecto, con un agente por turno y sesión reutilizada por
    agente para mantener contexto y abaratar; al cambiar de agente se incluye el
    historial de voz como contexto en la sesión nueva. Se detecta el fin del
    turno con `time.idle` nuevo (no solo con `outcome`, que puede ser el del
    turno anterior) y se pide respuesta corta sin markdown/emojis para que suene
    natural en voz alta. El dictado de Chrome/Edge puede usar internet; la voz
    de respuesta es local. No se lee automáticamente cada evento `say` de otros
    agentes para evitar voces duplicadas; solo se lee la respuesta del agente
    que responde en cada turno. Si hay varias voces españolas del mismo nivel
    en el navegador, se reparten entre agentes (hash del id) y se varía el tono.
16. **Voz neuronal natural y coherente con el género**: se añadió
    `@andresaya/edge-tts` (servicio Edge Read Aloud de Microsoft) para sintetizar las
    respuestas a MP3 neuronal en el servidor; es una dependencia importada de
    forma dinámica (si falta/no hay internet/falla, el servidor emite
    `audio ok:false` y el cliente usa la voz del navegador). El navegador Chrome
    de este equipo solo exponía voces locales `es-ES`; Edges sí exponía 48
    voces españolas neuronales `Online (Natural)` incluidas `es-VE` Paola y
    Sebastián, por eso se optó por sintetizar en el servidor y no depender de
    que el usuario abra Edge. Voces por agente: orchestrator
    `es-VE-SebastianNeural` (hombre), module-architect `es-VE-PaolaNeural`
    (mujer), database `es-MX-JorgeNeural` (hombre), backend
    `es-CO-GonzaloNeural` (hombre), frontend `es-MX-DaliaNeural` (mujer),
    security `es-US-AlonsoNeural` (hombre), QA `es-CO-SalomeNeural` (mujer),
    SEO `es-US-PalomaNeural` (mujer). El género vive en `AGENT_GENDERS`
    (`public/agents-data.js`) y se pasa al panel de voz; el servidor valida
    `VOICE_NEURAL_CATALOG` contra ese género y el cliente filtra las voces del
    navegador por nombre (`detectVoiceGender`), de modo que un agente hombre
    nunca recibe voz de mujer (ni al revés). El prompt de voz pide concordancia
    de género al hablar de sí mismos. El audio solo se genera si el cliente
    envía `tts: true` (casilla **🔊 Leer respuestas**); `AGENT_OFFICE_TTS=0`
    desactiva la voz neuronal. Privacidad: con voz neuronal activa el texto de
    la respuesta se envía a Microsoft Edge Read Aloud; sin TTS no se envía.
17. **Reunión por voz sentada en la sala**: se modela con un estado propio
    (`voice.meeting`) y una reunión sintética en el cliente (`kind: "voice"`,
    construida por `buildVoiceConferenceMeeting`) en vez de reutilizar
    `project.meeting`, para no mezclar la generación de propuestas/guiones con
    la conversación por voz ni pisar una reunión normal activa. Al estar activa
    se bloquean reuniones normales y la autonomía; al terminar (botón, `Nueva`,
    `Limpiar` o 4 min de inactividad) los clientes vuelven a pasar `null`/la
    reunión normal a `sim.setMeeting`, y los agentes regresan a sus escritorios.
    Las sesiones de voz se marcan `voice: true` en el snapshot y `simSessions()`
    las excluye de `sim.setSessions` durante la sala de voz para que el estado
    `working` que emite el plugin no saque al agente de la conferencia; en 2D
    los asistentes de voz tampoco se filtran por `isAgentBusy`. El modo `auto`
    enruta por nombre/rol (peso alto) y tema (peso bajo) con
    `pickVoiceAgent`; un solo agente responde por turno (el que hable queda
    resaltado, con burbuja y voz propia), lo que evita 8 llamadas simultáneas
    por mensaje.
18. **Interfaz Metronic y marca STC**: se tomó el tema oscuro y los componentes
    de Metronic v9.4.10 de `proyecto_base_metronic/dist/assets/css/styles.css`
    (tokens zinc-950/900/800, blue-600, radios y tipografía Inter) y se aplicaron
    en una capa CSS propia (`public/metronic-theme.css`) en vez de incrustar el
    bundle Tailwind completo de 479 KB, porque la oficina usa clases propias y
    canvases; así ambas vistas comparten tokens y componentes (`kt-card`,
    `kt-table`, `kt-btn`, `kt-badge`) sin romper el layout existente. La tabla
    de voz pasó de `<ol>` a `<table>` real con `tbody#voiceTranscript`; Actividad
    tiene cabecera Hora/Agente/Actividad y filas grid alineadas. La marca visible
    es **Oficina Agentes STC** / **STC**; el cartel de pared conserva el
    proyecto activo + OFICINA AGENTES STC. Los monitores muestran ST CENTAURO
    cuando el agente no está trabajando (`!working`, incluidos sin sesión, en
    espera o inactivo) y el proyecto activo cuando trabaja; se eliminaron los
    textos fijos «VerifyCode» de monitores, rack y póster (solo queda la regex de
    selección por defecto de proyecto). Inter se carga desde Google Fonts con
    respaldo a la fuente del sistema si no hay internet.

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

### v0.5.0 — `aff97d1` (2026-12-23) — Reunión por voz
- **Panel «Reunión por voz»** en 2D y 3D (y botón **🎙 Voz** en la barra
  superior): selector de agente, botón **🎙 Hablar** (dictado del navegador),
  **■ Detener**, **Nueva**, casilla **🔊 Leer respuestas**, transcripción con
  scroll y formulario de texto como respaldo. Lógica compartida en
  `public/voice-client.mjs`; estilos en ambos CSS; tono visual `voice` para
  burbujas 2D/3D y entrada de feed 🎙.
- **Servidor**: `POST /voice/message`, `/voice/cancel`, `/voice/reset`; estado
  `project.voice` en memoria; prompt con contexto de reunión/propuestas e
  historial; sesión real de OpenCode por agente con permisos `allow` y
  guardrails; polling con `time.idle` para evitar el `outcome` obsoleto al
  reutilizar sesión; timeout 3 min; sesión descartada al fallar; integración
  con snapshot (`voice`), SSE (`kind: "voice"`), feed, burbuja `context:
  "voice"` de 15 s y bloqueo de la autonomía mientras hay una respuesta
  pendiente. `Limpiar` interrumpe y borra la conversación.
- **API de voz de OpenCode**: se comprobó que
  `/api/experimental/voice/models` existe pero todos los modelos están
  `available: false`; se usó dictado + TTS del navegador.
- README actualizado (sección de uso, API, privacidad, estructura, problemas y
  sincronización con VerifyCode2.0) y versión `0.5.0`.

### v0.6.0 — `a692367` (2026-12-23) — Reunión por voz en la sala
- **Agentes a la sala**: `POST /voice/meeting/start` y `/voice/meeting/end`;
  `voice.meeting` (attendees libres, startedAt, lastActivityAt), botón
  **Terminar**, cierre automático tras 4 min de inactividad, bloqueo de
  reuniones normales y de autonomía mientras dura, `Nueva`/`Limpiar` terminan la
  sala. En 2D/3D los asistentes se sientan en la sala de conferencias; las
  sesiones de voz no los devuelven al escritorio; la pantalla de la sala, el
  roster y la ficha muestran la reunión por voz y quién prepara/habla.
- **Cualquiera responde**: opción por defecto **Equipo · cualquiera responde**
  (`agent: "auto"`) con enrutamiento por palabras clave (`VOICE_ROUTING`:
  nombres/roles con peso alto y temas con peso bajo; fallback `orchestrator`);
  sigue disponible elegir cualquier agente en el selector. Reparto de voces
  españolas por agente cuando hay varias instaladas.
- **UI**: cuarta acción **Terminar**, estados/hints de sala, avisos
  `meeting-started`/`meeting-ended`, `buildVoiceConferenceMeeting` exportado
  desde `voice-client.mjs`, botón **📋 Reunión** deshabilitado durante la
  reunión por voz y guardas de auto-reunión en ambos clientes y en el servidor.
- **Snapshots/SSE**: `voice.meeting`, `voice.lastReply`, `session.voice`;
  eventos `voice/meeting-started` y `voice/meeting-ended`; pantalla 3D con rama
  de voz en `textures.js` y pantalla 2D con mensaje de voz.
- README actualizado (sección de uso, API, privacidad, problemas) y versión
  `0.6.0`.

### v0.7.0 — `447ad18` (2026-12-23) — Voces neuronales y género
- **Voz neuronal**: dependencia `@andresaya/edge-tts` (`^1.9.2`, sin scripts de instalación); `attachVoiceAudio` /
  `synthesizeVoiceAudio` generan MP3 con Edge Read Aloud; SSE
  `voice/audio` con `replyT`/`url`/`voice`; `GET /voice/audio/<token>` con
  caché en memoria (10 min, 60 audios); `tts` en `/voice/message` y casilla
  **🔊 Leer respuestas** controlan si se sintetiza; `AGENT_OFFICE_TTS=0` y
  `AGENT_OFFICE_TTS_TIMEOUT_MS` como variables de entorno.
- **Voces por agente**: voces `es-VE` (Sebastián/Paola) y latinoamericanas
  (`es-MX`, `es-CO`, `es-US`) con catálogo y validación de género en el
  servidor; `AGENT_GENDERS`/`getAgentGender` en `public/agents-data.js`
  (4 hombres / 4 mujeres) usado por 2D, 3D y servidor; filtro de género en las
  voces del navegador (`detectVoiceGender`/`pickSpanishVoice`); prompt de voz
  con concordancia de género.
- **Cliente**: `queueReplySpeech`/`handleReplyAudio`/`playAudioReply` reproducen
  el MP3 neuronal y caen a `speechSynthesis` si falla o no llega en 3.2 s;
  `cancelSpeech` detiene audio, temporizador y voz del navegador.
- README actualizado (voces, género, `npm install`, privacidad, API,
  variables, problemas) y versión `0.7.0`; `package.json`/`package-lock.json`
  con `@andresaya/edge-tts`.

### v0.8.0 — (2026-12-24, commit de esta versión) — Interfaz Metronic y marca STC
- **Marca**: títulos y topbar «Oficina Agentes STC» (marca STC); fallbacks de
  proyecto y signo de pared «<proyecto> · OFICINA AGENTES STC»; monitor 2D/3D
  con pantalla de marca ST CENTAURO cuando el agente no trabaja; monitor en
  marcha con el proyecto activo (sin «VerifyCode» fijo); rack/póster con
  ST CENTAURO/STC OPS.
- **Metronic**: nuevo `public/metronic-theme.css` (tokens oscuros y componentes
  de Metronic v9.4.10 de `proyecto_base_metronic`), Inter en ambas vistas,
  topbar/botones/inputs/badges/roster/ficha armonizados, sidebar 432 px.
- **Paneles**: Reunión por voz como tabla real Hablante/Mensaje/Hora (nuevo
  `renderTranscript` con `<tr>`, cabecera sticky, scroll), Propuestas de mejora
  como lista Metronic con chips/badges/botones, Actividad como tabla compacta
  Hora/Agente/Actividad con cabecera y filas alineadas.
- README (sección «Interfaz Metronic y marca STC», estructura, vida en la
  oficina), `package.json` versión `0.8.0` y esta memoria actualizados.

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
- Reunión por voz probada por API contra VerifyCode2.0 con OpenCode real:
  primer turno con `orchestrator` ~20 s (respuesta en español de Venezuela),
  segundo turno reutilizando sesión ~4 s (sin falso positivo por `outcome`
  previo), cambio a `security-specialist` con sesión nueva e historial previo
  ~8 s, `POST /voice/cancel` interrumpió sin agregar respuesta y
  `POST /voice/reset` dejó `voice` vacío. `node --check` sobre `server.mjs`,
  `public/voice-client.mjs`, `public/app.js` y `public3d/app.js`.
- UI 2D probada en Chrome headless vía CDP: panel visible con los 8 agentes,
  envío por texto, estado «Pensando…» con botones/entrada deshabilitados,
  respuesta real en la conversación, «Nueva» limpia el historial; sin errores
  de consola ni excepciones. La vista 3D carga el panel y el cliente de voz sin
  errores de consola. En ese Chrome `SpeechRecognition` está disponible y las
  voces españolas instaladas eran `es-ES` (Helena, Laura, Pablo). La
  conversación de prueba se reinició al final (quedan respuestas en el feed).
- v0.6.0:
  - API: `POST /voice/meeting/start` devolvió 8 asistentes y el snapshot
    `voice.meeting.active=true`; `POST /meeting` normal respondió 409 mientras
    la sala de voz estaba activa; `/voice/meeting/end` desactivó la sala
    conservando las 2 líneas del transcript; `/voice/reset` dejó `voice` vacío.
  - Enrutamiento real con `agent: "auto"`: «Equipo, ¿qué opina seguridad sobre
    los endpoints de mutación?…» respondió `security-specialist` (se corrigió
    el empate inicial con `backend-specialist` dando peso alto a nombres/roles);
    un mensaje genérico respondió `orchestrator`. Primer turno ~12–27 s
    (el agente revisó el proyecto); respuestas breves en español de Venezuela.
  - CDP 2D: por defecto el selector es `auto` (**Equipo · cualquiera
    responde**); pulsar 🎙 Hablar convocó a los 8 agentes y el roster mostró
    «8 en reunión», **📋 Reunión** deshabilitado y **Terminar** habilitado;
    cancelar micrófono y pulsar **Terminar** devolvió a los agentes y mostró
    «Terminaste la reunión por voz…»; enviar un mensaje en `auto` sentó a los 8,
    marcó al `orchestrator` como «preparando respuesta» y luego «hablando en la
    reunión», respondió «VOZ AUTO OK.»; **Terminar** conservó el transcript y
    **Nueva** lo limpió. Sin errores de consola ni excepciones.
  - CDP 3D: al cambiar al proyecto `pushmasters_v1.0` con una reunión por voz
    activa (8 asistentes), el roster mostró «8 en reunión» y los 8 «yendo a la
    sala de conferencias» (el headless con SwiftShader avanza lento), con
    **Terminar** habilitado y **📋 Reunión** deshabilitado, sin errores de
    consola. `node --check` OK en `server.mjs`, `voice-client.mjs`,
    `public/app.js`, `public3d/app.js` y `public3d/textures.js`.
- v0.7.0:
  - Primero se probó `msedge-tts` (MP3 en ~0.5-1.8 s con `es-VE-PaolaNeural`
    y `es-VE-SebastianNeural`), pero su `preinstall` (`npx only-allow pnpm`)
    falla con npm 10 (aquí npm 11 lo bloquea y avisa); se cambió a
    `@andresaya/edge-tts` (`^1.9.2`, sin scripts de instalación, solo `ws` y
    `commander`), que sintetizó en ~1.2 s y escapa el XML internamente.
    `getVoices()` (de msedge-tts) confirmó los géneros del catálogo
    (Sebastián/Jorge/Gonzalo/Alonso hombres; Paola/Dalia/Salomé/Paloma
    mujeres). Edge headless expuso 48 voces españolas `Online (Natural)`
    (incluidas es-VE Paola/Sebastián); Chrome headless solo 3 locales es-ES.
  - API: `POST /voice/message` con `orchestrator` (hombre) emitió
    `voice/audio` con `voice: "es-VE-SebastianNeural"` y
    `GET /voice/audio/<token>` respondió 200 `audio/mpeg` (11808 bytes);
    `qa-specialist` (mujer) emitió `voice: "es-CO-SalomeNeural"`; el agente
    respondió con el prompt de concordancia.
  - Revalidación con `@andresaya/edge-tts` en el servidor: `orchestrator`
    respondió en ~4.8 s totales, `voice/audio` con
    `voice: "es-VE-SebastianNeural"`, `GET /voice/audio/<token>` 200
    `audio/mpeg` de 49824 bytes.
  - CDP 2D con audio natural: `window.__playedAudio` registró la URL
    `/voice/audio/...`, `play()` resolvió ok, el MP3 pesó 64800 bytes y
    `speechSynthesis.speak` no se llamó; sin errores de consola.
  - CDP 2D con `HTMLMediaElement.play` forzado a fallar (fallback): el agente
    `orchestrator` (hombre) habló con `Microsoft Pablo - Spanish (Spain)`
    (voz masculina local) y no con Helena/Laura; sin excepciones.
  - `POST /voice/meeting/start` / `end` y la sala de voz siguen funcionando
    con los cambios (probado con Pushmasters y en el flujo 2D).
- v0.8.0:
  - `node --check` OK en `public/app.js`, `public3d/app.js`,
    `public3d/textures.js`, `public/voice-client.mjs`, `server.mjs`.
  - CDP Chrome headless (1600×1100) en 2D y 3D: títulos «Oficina Agentes STC» /
    «Oficina Agentes STC · 3D», marca STC, hojas `style.css` +
    `metronic-theme.css` + Inter cargadas, panel `rgb(9, 9, 11)` con borde
    `rgb(39, 39, 42)` y radio 12 px, sidebar/grid 432 px, sin overflow
    horizontal (`overflowX = -15` por scrollbar), 8 propuestas y 50 filas de
    feed renderizadas, cabecera de Actividad «Hora Agente Actividad» con
    columnas 52/100/194 px, sin errores de consola ni excepciones. Se inyectaron
    filas de muestra en la tabla de voz para revisar visualmente el layout
    (Hablante/Mensaje/Hora) y se guardaron capturas en el temp del entorno.
  - Se verificó que no quedan textos visibles fijos «VerifyCode»/«Agent Office»
    en HTML, CSS, `public/app.js`, `public3d/app.js` ni `textures.js` (solo la
    regex de selección por defecto de proyecto en los clientes).

## Limitaciones conocidas y próximos pasos posibles

- **Sin memoria semántica**: no se guardan transcripciones de reuniones ni
  decisiones para futuras charlas/reuniones; solo propuestas, estilos y
  ajustes. La conversación por voz también vive solo en memoria del servidor.
  Se podría agregar `data/memory.json` o un `MEMORY.md` de la oficina que se
  actualice al cerrar reuniones/ejecuciones y se use como contexto.
- **Reunión por voz**: el dictado necesita Chrome o Edge (Web Speech API) y,
  en esos navegadores, internet; en otros navegadores solo queda el texto. La
  voz natural usa `@andresaya/edge-tts` (servicio Edge Read Aloud de Microsoft, no es
  una API oficial con SLA): necesita `npm install` e internet para la síntesis,
  y el texto de la respuesta se envía a Microsoft si **🔊 Leer respuestas** está
  activo; sin TTS o con `AGENT_OFFICE_TTS=0` no se envía. El respaldo del
  navegador depende de las voces instaladas (en Chrome de este equipo solo
  había `es-ES` locales: Pablo hombre, Helena/Laura mujeres; el filtro de
  género evita mezclar voces, y si no existiera ninguna voz española del género
  del agente se usa la mejor voz española disponible). Es push-to-talk de un
  turno a la vez (no full-duplex ni wake word) y responde un solo agente por
  mensaje (el más afín en modo `auto` o el elegido); cada turno consume tokens
  de OpenCode y crea/reutiliza sesiones reales en el proyecto; los modelos de
  voz nativos de OpenCode no estaban disponibles en este entorno; el historial,
  la reunión por voz y los MP3 temporales no se persisten en `data/`. Los
  agentes ocupados (sesión `working`/`waiting`) no asisten a la sala; la
  reunión por voz se cierra sola tras 4 min sin actividad.
- **Tipografía Metronic**: Inter se carga desde Google Fonts (como en
  `proyecto_base_metronic`); si no hay internet, el CSS cae a `ui-sans-serif` /
  `system-ui` sin romper el layout. El bundle Tailwind completo de Metronic no
  se copió: solo sus tokens y componentes en `public/metronic-theme.css`.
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
