# OpenCode Agent Office

Plugin para **OpenCode V2** + **oficina virtual 2D/3D** que muestra en tiempo
real lo que hacen los agentes de un proyecto (herramientas, delegaciones a
subagentes, skills, permisos, diálogo y cierres de sesión), los reúne en una
**sala de conferencias** para investigar el proyecto y proponer mejoras, deja
que cada agente **personalice su oficina**, permite **reunirte con ellos por voz
en la sala de conferencias** (micrófono + respuesta hablada de cualquiera de los
agentes) y permite **ejecutar esas mejoras** de verdad en el proyecto con
OpenCode.

Este repositorio es el paquete completo de Agent Office:

- **Plugin** (`index.ts` + `install.mjs`) para instalar en cada proyecto de
  OpenCode. Es lo único que se copia a los proyectos.
- **Servidor local** (`server.mjs`, Node.js + `@andresaya/edge-tts` para la voz neuronal)
  que recibe los eventos del plugin, mantiene el estado por proyecto, sirve las
  vistas 2D/3D, genera las charlas y reuniones, personaliza oficinas, sintetiza
  las voces de la reunión por voz y ejecuta las propuestas.
- **Oficina 2D** (`public/`) y **oficina 3D** (`public3d/`, Three.js servido
  localmente) con mapa ampliado, una oficina de vidrio personalizable por
  agente, sala de conferencias, rincones de descanso, panel de propuestas con
  ejecución y autonomía y **reunión por voz** con los agentes.
- **Memoria del desarrollo** (`MEMORY.md`): arquitectura, decisiones de diseño,
  datos persistidos, flujos, historial de versiones y próximos pasos.

## Inicio rápido

Requisitos: Node.js 18+, OpenCode V2 en el proyecto y conexión a internet para
la voz neuronal (si no hay internet, la voz del navegador actúa de respaldo).

```powershell
# 0) Dependencias del servidor (incluye @andresaya/edge-tts para la voz neuronal)
npm install

# 1) Levantar la oficina (desde este repositorio)
node server.mjs

# 2) Instalar el plugin en el proyecto de OpenCode
node install.mjs C:\ruta\al\proyecto
#    o, si ya estás dentro del proyecto:
node C:\ruta\a\opencode-agent-office\install.mjs --here
```

Luego abre en el navegador:

- **Vista 2D**: <http://127.0.0.1:4599/>
- **Vista 3D**: <http://127.0.0.1:4599/3d> (requiere un navegador con WebGL)

Si OpenCode ya estaba abierto antes de instalar el plugin, ejecuta `/reload` en
la TUI o `opencode reload`. El plugin se carga automáticamente desde
`.opencode/plugins/agent-office/index.ts`.

### Instalar o actualizar el plugin en un proyecto

El instalador `install.mjs`:

1. Copia `index.ts` a `<proyecto>/.opencode/plugins/agent-office/index.ts`
   (solo si cambió).
2. Agrega `@opencode/plugin` a `<proyecto>/.opencode/package.json` (archivo
   ignorado por git en el proyecto) y `"type": "module"`.
3. Ejecuta `npm install` dentro de `.opencode` si falta la dependencia.

### Actualizar el plugin en todos los proyectos

Cada vez que se modifique `index.ts` en este repositorio hay que pasarlo a los
proyectos para que todos tengan el plugin actualizado:

```powershell
# Todos los proyectos hermanos (carpeta padre de este repositorio)
node install.mjs --all

# O indicando la carpeta que contiene los proyectos
node install.mjs --all C:\xampp\htdocs
```

`--all` busca las carpetas de la carpeta indicada que tengan estructura de
proyecto OpenCode multi-agente (`.agents` + `.opencode/agents`), copia el
`index.ts` a cada una si cambió, actualiza su `.opencode/package.json` y avisa
cuáles quedaron actualizados. Después ejecuta `/reload` en OpenCode (o abre el
proyecto) para que tome el plugin actualizado.

Alternativa manual: copia `index.ts` a `.opencode/plugins/agent-office/index.ts`
y agrega `"@opencode/plugin": "^2.5.1"` y `"type": "module"` en
`.opencode/package.json`; ejecuta `npm install` dentro de `.opencode`.

También se puede cargar este repositorio directamente como plugin local en
`opencode.json`:

```jsonc
{
  "plugins": ["C:/ruta/a/opencode-agent-office"]
}
```

En ese caso ejecuta `npm install` dentro de este repositorio.

## Qué incluye la oficina

### Mapa ampliado: oficinas de vidrio y sala de conferencias

Las vistas 2D y 3D comparten el mismo mapa conceptual: **30 × 22 m** en 3D y un
lienzo de 1920 × 1200 en 2D.

- **Una oficina por agente**: los 8 agentes tienen su oficina privada (4 en el
  ala izquierda y 4 en el ala derecha), con escritorio, monitor, silla, planta,
  alfombra del color del agente, cuadro con su rol y una **placa con nombre y
  rol** sobre el vidrio del pasillo. En 3D hay puertas (huecos en el vidrio) por
  donde entran y salen.
- **Divisiones de vidrio**: paneles translúcidos con reflejos diagonales,
  franja esmerilada y marcos metálicos entre oficinas, pasillos y la sala.
- **Sala de conferencias**: mesa larga para 10 personas, sillas, lámparas
  colgantes, plantas y una **pantalla grande** que muestra el estado de la
  reunión (tema, propuestas, participantes y la frase en curso).
- **Zonas comunes**: rincón del café (credenza, cafetera con vapor, dispensador
  de agua), rincón técnico (rack de API con LEDs, arcade), hub central con mesa
  redonda y dos escritorios de apoyo, y lounge al frente (sofá, mesa de café,
  pufs, foosball, lámpara y arcade).
- En 2D las oficinas, la sala y el lounge se dibujan en canvas; durante una
  reunión los agentes aparecen como mini avatares alrededor de la mesa con sus
  burbujas. En 3D caminan hasta la sala, se sientan, gesticulan al hablar y
  vuelven a su oficina.

### Interfaz Metronic y marca STC

La web usa la identidad **Oficina Agentes STC** (marca **STC** en la barra
superior, título de la página y fallback de proyecto) y un tema oscuro basado en
**Metronic v9.4.10**, tomado de `proyecto_base_metronic`:

- **Tokens y tipografía**: fondo `zinc-950`, tarjetas con borde `zinc-800`,
  primario `blue-600`, radios de 8/12 px y tipografía **Inter** (Google Fonts,
  con respaldo a la fuente del sistema si no hay internet). Los estilos viven en
  `public/metronic-theme.css`, cargado después de `style.css` y `3d/style.css`
  para que ambas vistas compartan el mismo lenguaje visual (`kt-card`,
  `kt-table`, `kt-btn`, `kt-badge`, `kt-input`).
- **Panel Reunión por voz**: tabla Metronic con columnas **Hablante · Mensaje ·
  Hora**, cabecera fija, filas con hover, estados de escucha/pensando/error en
  badges y controles (`select`, casilla y botones) con el estilo de Metronic.
- **Panel Propuestas de mejora**: lista tipo tarjeta Metronic con chips de área,
  prioridad y responsable, estados de ejecución como badges y botones
  primario/secundario compactos; el panel de reunión/autonomía se integra en la
  misma tarjeta.
- **Panel Actividad**: tabla Metronic compacta con columnas **Hora · Agente ·
  Actividad**, iconos de tipo de evento, filas con separadores y scroll propio;
  el selector de charlas/reuniones queda como barra de herramientas del panel.
- **Resto de la interfaz**: barra superior tipo `kt-header`, botones, selects,
  roster de agentes, ficha del agente y barra lateral de 432 px (en escritorio)
  usan los mismos tokens y radios; en pantallas angostas se apilan como antes.
- **Marca en la oficina**: el cartel de pared muestra el proyecto activo seguido
  de **OFICINA AGENTES STC**; cuando un agente **no está trabajando** (sin
  sesión, en espera o inactivo) su monitor muestra la pantalla de marca
  **ST CENTAURO** (monograma STC) en 2D y 3D; cuando trabaja muestra el proyecto
  activo en la pantalla. El rack de API y el póster usan **ST CENTAURO**.

### Varios proyectos

El plugin etiqueta cada evento con `projectId` (ruta normalizada), `project`
(nombre de la carpeta) y `directory`. El servidor mantiene estado separado por
proyecto y ambas vistas tienen un **selector de proyecto** arriba a la derecha
(la elección queda en `localStorage`).

- Los proyectos vistos se guardan en `data/projects.json`: tras reiniciar el
  servidor siguen en el selector aunque su plugin no esté conectado (se muestran
  como `(sin conexión)` hasta que vuelva el heartbeat cada 15 s).
- **Demo**, **Limpiar**, el roster, el feed, las burbujas y los pulsos aplican
  solo al proyecto seleccionado.
- Si un proyecto no tiene algún agente (por ejemplo `seo-specialist`), su
  oficina simplemente queda vacía.

### Vida en la oficina (3D)

- Escritorios con monitor animado según el rol (dashboard, blueprint, tabla SQL,
  código, UI, escudo, checklist o gráfico SEO), teclado, taza y credencial; cada
  avatar tiene peinado, anteojos, auriculares, barba y parpadeo propios. Cuando
  el agente no está trabajando, su monitor muestra la pantalla de marca
  **ST CENTAURO** (no el nombre de otro proyecto); al trabajar muestra el
  proyecto activo.
- Cuando un agente está inactivo camina por pasillos y puertas para tomar café,
  descansar en el sillón o los pufs, jugar al foosball, usar el arcade o revisar
  el rack. Si empieza una tarea o una aprobación, vuelve rápido a su escritorio.
  Como máximo 5 de los 8 agentes salen a la vez.
- Cuando hay una reunión activa, los asistentes caminan a la sala de
  conferencias y se sientan alrededor de la mesa (hasta 10 plazas).
- **Interacción en vivo**: burbujas con la herramienta en curso, líneas
  punteadas 3D con orbe para delegaciones y retornos, reloj con hora real, LEDs
  del rack que aceleran según la actividad y polvo suspendido.
- **Cámara**: orbitar arrastrando, zoom con rueda, **Vista general**,
  **Auto-rotar** y clic en un agente (o en el panel Equipo) para enfocarlo.
- **Cartel de pared**: logo de la empresa (emblema del centauro), nombre
  **ST Centauro C.A**, lema «Soluciones Tecnológicas C.A.» y el proyecto activo
  (`<PROYECTO> · AGENT OFFICE`), que cambia con el selector.
- **Ficha del agente**: al hacer clic en un agente se muestra su icono, rol,
  fase, estado actual, misión, tareas, skills, alcance, restricciones y
  entregable (datos en `public/agents-data.js`, compartidos por 2D y 3D).

### Charlas y reuniones

Selector en el panel Actividad: `Fijas / locales (sin costo)`,
`IA (consume tokens)` o `Apagadas`. La preferencia se guarda por proyecto en
`data/settings.json` y aplica a las charlas de descanso y a las reuniones.

- **Charlas de descanso**: en 3D, cuando dos o más agentes comparten café,
  sillón/pufs o foosball, se alternan frases como burbujas y entradas de feed.
  - **Fijas**: frases precargadas por contexto, sin costo.
  - **IA**: el servidor arma un guion de 8 intervenciones con la actividad real
    reciente y se lo pide a OpenCode (`session.generate`, sesión interna
    `Agent Office · charlas IA`). Español de Venezuela con expresiones
    maracuchas y larenses; se cachean las líneas. Consume tokens del proveedor
    configurado en OpenCode. Si la IA no está disponible, usa frases fijas.
  - **Apagadas**: no se generan charlas ni reuniones automáticas (el botón
    **📋 Reunión** sigue disponible y usa la investigación local).
- **Reuniones de equipo y propuestas de mejora**:
  - Se convocan con el botón **📋 Reunión** (pasa a **■ Terminar reunión**
    mientras hay una en curso) o automáticamente cada ~4 minutos si la vista
    está abierta y visible, hay al menos 2 agentes libres y el modo no es
    `Apagadas`. Los agentes con sesión `working`/`waiting` no asisten.
  - El servidor investiga el proyecto y genera un **tema**, de **3 a 5
    propuestas** (título, área, prioridad, responsable, problema, acciones e
    impacto) y un **guion** de 8 a 12 intervenciones para discutirlas y
    repartir responsables. Se muestran en el panel **Propuestas de mejora**, en
    el feed (💡/💬/📋), en la pantalla de la sala y como burbujas.
  - **Investigación real del proyecto** (solo lectura): estructura y
    extensiones de archivos, README, scripts de `package.json`, rama, últimos
    commits y cambios sin commitear de git, marcas `TODO`/`FIXME`/`HACK` en el
    código y la actividad reciente del equipo. Ese contenido se trata como
    datos, no como instrucciones.
  - **Modo IA**: pide el plan a OpenCode (`session.generate`, sesión interna
    `Agent Office · reuniones IA`, hasta 2 minutos por intento). Puede tardar
    ~1 minuto; mientras tanto la sala muestra «El equipo se está reuniendo…
    investigando el proyecto».
  - **Modo Fijas / locales**: genera el plan sin costo ni llamadas a IA a partir
    de la investigación local (pruebas si no hay carpeta de tests, cerrar
    TODO/FIXME, revisar cambios sin commitear, documentar si falta README,
    consolidar la última sesión, etc.) y un guion precargado.
  - Si la IA falla, cae automáticamente al plan local.
  - Las propuestas se guardan por proyecto en `data/proposals.json` (se
    conservan al reiniciar y al pulsar Limpiar; se evita repetir títulos).

### Reunión por voz con los agentes

En 2D y 3D hay un panel **Reunión por voz** (el botón **🎙 Voz** de la barra
superior lleva directo a él). Sirve para reunirte con el equipo en la sala de
conferencias, hablarles por micrófono y escuchar la respuesta de cualquiera de
los agentes:

- **Los agentes van a la sala de conferencias**: al pulsar **🎙 Hablar** (o al
  enviar el primer mensaje) el servidor convoca la **reunión por voz** y todos
  los agentes libres se levantan de sus escritorios y se sientan en la sala, en
  2D y 3D. Mientras dura, el botón **📋 Reunión** de reuniones normales queda
  deshabilitado y las reuniones automáticas no se disparan. La reunión termina
  con **Terminar** (los agentes vuelven a sus escritorios y se conserva la
  conversación), con **Nueva** (borra la conversación y termina), con
  `Limpiar`, o sola tras **4 minutos de inactividad**. Si ya hay una reunión de
  equipo normal en curso, la reunión por voz no la interrumpe: responde igual
  pero sin mover a los agentes.
- **Cualquiera de ellos puede responder**: el selector de agente trae por
  defecto **Equipo · cualquiera responde** (modo automático). En ese modo el
  servidor elige al agente más afín según tu mensaje: si nombras a alguien o su
  rol («seguridad», «QA», «backend», «base de datos», «frontend»,
  «arquitectura», «SEO», «coordinador») responde ese; si no, responde
  `orchestrator`. También puedes elegir un agente concreto en el selector
  (`Security Specialist`, `QA Specialist`, etc.): todos están sentados en la
  sala y el que responde habla desde su asiento, con su burbuja, su nombre y su
  voz (cuando el navegador tiene varias voces españolas, cada agente usa una y
  se le da un tono ligeramente distinto).
- **Micrófono o texto**: pulsa **🎙 Hablar**, habla y vuelve a pulsar el botón
  si quieres cancelar antes de que termine. El dictado usa la **Web Speech
  API** del navegador: funciona en Chrome y Edge, necesita permiso de micrófono
  y, en esos navegadores, conexión a internet (el audio lo transcribe el
  servicio del navegador). En otros navegadores, o si prefieres no usar
  micrófono, escribe el mensaje en el campo inferior y pulsa **Enviar**.
- **El agente responde de verdad**: el servidor crea (o reutiliza) una sesión
  real de OpenCode en el proyecto con el agente elegido (`Reunión por voz ·
  <proyecto>`, permisos `allow` como en la ejecución de propuestas) y le manda
  tu mensaje con contexto de la reunión (tema de reunión activa, propuestas
  pendientes y, si el agente se suma después, la conversación previa). El prompt
  pide una respuesta breve (máx. ~70 palabras) en español de Venezuela, sin
  markdown ni emojis, y los mismos guardrails: sin commit/push ni cambios que
  no hayas pedido.
- **La respuesta se ve y se escucha**: aparece en la conversación del panel, en
  el feed (🎙), en la pantalla de la sala y como burbuja en el asiento del
  agente; el resto del equipo queda marcado «En reunión» en la lista. Si
  **🔊 Leer respuestas** está activo, el servidor sintetiza la respuesta con
  **voz neuronal** (`@andresaya/edge-tts`, servicio Edge Read Aloud de Microsoft) y el
  navegador reproduce el audio MP3; si la voz neuronal falla o tarda más de
  ~3 s, se usa automáticamente la voz del navegador (`speechSynthesis`).
- **Voces naturales y coherentes con el género**: cada agente tiene su voz y
  **nunca se le asigna una voz de mujer a un agente hombre ni al revés**
  (tampoco en el respaldo del navegador). `orchestrator` (hombre) usa
  `es-VE-SebastianNeural` y `module-architect` (mujer) `es-VE-PaolaNeural`, las
  dos voces venezolanas; el resto usa voces latinoamericanas neuronales
  (`es-MX-JorgeNeural`, `es-CO-GonzaloNeural`, `es-MX-DaliaNeural`,
  `es-US-AlonsoNeural`, `es-CO-SalomeNeural`, `es-US-PalomaNeural`). El género
  de cada agente está en `AGENT_GENDERS` (`public/agents-data.js`) y el mapa de
  voces neuronales en `VOICE_NEURAL_CATALOG` / `VOICE_NEURAL_BY_AGENT`
  (`server.mjs`); el servidor valida que la voz coincida con el género y, si no,
  usa la voz `es-VE` de ese género. El prompt de voz también pide concordancia
  de género al hablar de sí mismos. Puedes desactivar **🔊 Leer respuestas**
  cuando quieras (entonces no se sintetiza audio ni se envía el texto al
  servicio de voz).
- **Conversación con memoria y controles**: mientras hablas con el mismo agente
  se reutiliza su sesión de OpenCode (más rápido y con contexto). Si cambia el
  agente que responde, se abre una sesión nueva para ese agente con la
  conversación previa como contexto. **■ Detener** interrumpe la respuesta en
  curso; **Terminar** cierra la reunión por voz y devuelve a los agentes a sus
  escritorios; **Nueva** borra la conversación y empieza de cero. Si OpenCode
  falla o tarda más de 3 minutos, se muestra el error y el siguiente intento
  arranca una sesión nueva.
- **Costo y límites**: cada turno consume tokens del proveedor configurado en
  OpenCode. La conversación y la reunión por voz viven en la memoria del
  servidor (no se guardan en `data/`); `Limpiar` las borra y reiniciar el
  servidor también. Mientras dura la reunión por voz (o hay una respuesta en
  curso), la autonomía no lanza propuestas. Las sesiones de voz no sacan al
  agente de la sala aunque el plugin marque que está trabajando.
- **Voz nativa experimental de OpenCode**: OpenCode expone
  `/api/experimental/voice/models`, pero en este entorno los modelos de voz
  disponibles están `available: false` (no hay credenciales de proveedor de voz
  configuradas), por eso la oficina usa dictado + síntesis neuronal con
  `@andresaya/edge-tts` y respaldo de voz del navegador. Si no quieres usar el servicio
  online de voz, arranca el servidor con `AGENT_OFFICE_TTS=0` (o desmarca
  **🔊 Leer respuestas**).

### Personalización de las oficinas

Cada agente puede personalizar su propia oficina de vidrio. El estilo se aplica
en 2D y en 3D y se guarda por proyecto en `data/offices.json`:

- **Tema**: color de acento de la oficina (alfombra, borde, placa, tira del
  escritorio y monitor). 12 opciones: índigo, azul, cian, turquesa, esmeralda,
  ámbar, coral, rosa, violeta, rojo, dorado y pizarra.
- **Planta**: monstera, cactus, helecho, bambú, bonsái o sin planta (cada una
  con su modelo 3D y su dibujo 2D).
- **Cuadro**: rol del agente, frase motivadora, paisaje, código, espacio o café
  (redibujado en la pared).
- **Objeto de escritorio**: patito de goma, libros, cactus mini, robot, trofeo,
  consola, taza extra o ninguno.

Cómo se personalizan:

- **Automático (primera vez)**: al abrir la oficina, si el proyecto tiene
  agentes sin estilo, se pide una personalización para todos. En modo **IA** se
  hace con una sola llamada a OpenCode (sesión interna
  `Agent Office · personalización IA`) que elige un estilo acorde al rol y la
  personalidad de cada agente; en modo **Fijas / locales** se usan presets
  curados sin costo. Con `Apagadas` no se hace automáticamente.
- **Manual**: en la ficha de cada agente (sección **Su oficina**) el botón
  **🎨 Personalizar oficina** vuelve a sortear el estilo del agente (rota entre
  presets locales o pide una nueva propuesta a la IA según el modo).
- Cada cambio se anuncia en el feed (🎨), como burbuja del agente y en su
  ficha.

### Ejecución de propuestas y autonomía

Las propuestas de mejora no quedan solo en el panel: los agentes pueden
**ejecutarlas de verdad** en el proyecto usando OpenCode (crea una sesión real
con el agente responsable, herramientas habilitadas y el directorio del
proyecto como ubicación).

- **Ejecutar una propuesta**: botón **▶ Ejecutar mejora** en cada tarjeta de
  propuesta. El servidor crea la sesión con el agente dueño de la propuesta
  (p. ej. `qa-specialist`) en el proyecto y le envía un prompt con el título,
  problema, acciones e impacto de la propuesta, indicaciones para leer
  `AGENTS.md`, `.agents/` y el código real, hacer cambios mínimos y
  verificarlos, sin hacer commit/push ni tocar secretos. La sesión aparece en
  la oficina: el agente se sienta a trabajar con burbujas de herramientas y
  diálogo reales.
- **Estado de cada propuesta**: `propuesta` → `en_curso` → `ejecutada` o
  `error`. Al terminar se guarda un resumen de lo que hizo (extraído de la
  respuesta del agente) y se muestra en la tarjeta y en el feed (⚙️/✅/⚠️). Las
  propuestas ejecutadas se pueden volver a lanzar manualmente.
- **Detener**: botón **■ Detener** mientras está en curso (interrumpe la sesión
  de OpenCode y la propuesta vuelve a quedar pendiente).
- **Autonomía**: casilla **🤖 Autonomía: los agentes ejecutan las propuestas
  por su cuenta** en el panel Propuestas. Cuando está activa, el servidor toma
  las propuestas pendientes (prioridad alta primero, responsable libre) y las
  ejecuta solo, de a una por proyecto, con una pausa entre ellas. Se puede
  activar/desactivar por proyecto (`POST /settings { autonomy }`), viene
  **desactivada** por defecto y pide confirmación al activarla porque consume
  tokens y modifica archivos del proyecto.
- **Guardrails**: la ejecución usa permisos `allow` para que el agente pueda
  trabajar sin intervención; el prompt prohíbe commits, push, borrar archivos
  sin justificar y tocar secretos. Los cambios quedan en el working tree del
  proyecto para que los revises con `git diff` antes de commitear. Si el
  servidor se reinicia con una ejecución en curso, la propuesta vuelve a
  `propuesta` automáticamente. `Limpiar` interrumpe la ejecución activa.
- **Costo**: cada ejecución es una sesión real de OpenCode; consume los tokens
  del proveedor configurado (entrada típica de ~13k tokens solo del prompt de
  sistema/agentes, más los pasos de herramientas).

### Otros

- **Delegaciones**: una línea luminosa viaja del escritorio origen al destino
  cuando el coordinador crea una sesión hija (`task`), y vuelve en verde al
  terminar.
- **Diálogo real**: el plugin envía fragmentos recortados de lo que dicen los
  agentes (sin bloques de código, máx. ~150 caracteres) como evento `say`.
  Se puede desactivar con `AGENT_OFFICE_SPEECH=0`.
- **Botón "Ver demo"**: simula el flujo completo del proyecto (arquitectura,
  base de datos + backend, frontend, SEO, seguridad, QA y cierre).
- **Botón "Limpiar"**: vacía sesiones, feed y reunión en curso del proyecto.

## Variables de entorno

| Variable | Default | Uso |
| --- | --- | --- |
| `AGENT_OFFICE_PORT` | `4599` | Puerto del servidor de la oficina. |
| `AGENT_OFFICE_HOST` | `127.0.0.1` | Interfaz de escucha (no exponer a redes públicas). |
| `AGENT_OFFICE_URL` | `http://127.0.0.1:4599` | URL que usa el plugin para enviar eventos. |
| `AGENT_OFFICE_SPEECH` | `1` | Con `0` el plugin no envía textos de diálogo (solo herramientas y estados). |
| `AGENT_OFFICE_TTS` | `1` | Con `0` desactiva la voz neuronal (no se envía texto a Edge TTS) y la reunión por voz usa solo la voz del navegador. |
| `AGENT_OFFICE_TTS_TIMEOUT_MS` | `12000` | Tiempo máximo de la síntesis neuronal antes de caer a la voz del navegador. |

## API del servidor

- `GET /api/state` — estado de todos los proyectos (sesiones, feed, `meeting`,
  `proposals`, `chatter`, etc.).
- `GET /health` — resumen liviano.
- `GET /events` — stream SSE que consumen las vistas.
- `POST /event` — eventos del plugin (`hello`, `session`, `status`, `tool`,
  `say`, `skill`, `removed`).
- `POST /demo?project=<id>` — ejecuta la demo del proyecto.
- `POST /reset?project=<id>` — limpia el proyecto (sin `project`, todos).
- `POST /settings` — `{ projectId, chatter?: "fixed" | "ai" | "off", autonomy?: boolean }`.
- `POST /chatter` — `{ projectId, speaker, listeners, context }` (charla de
  descanso, disparada por la vista 3D).
- `POST /voice/meeting/start` — `{ projectId }` convoca la reunión por voz:
  envía a los agentes libres a la sala de conferencias (se omite si ya hay una
  reunión de equipo normal en curso).
- `POST /voice/meeting/end` — `{ projectId }` termina la reunión por voz y
  devuelve a los agentes a sus escritorios (conserva la conversación).
- `POST /voice/message` — `{ projectId, text, agent?, tts? }` envía un mensaje
  de la reunión por voz al agente real de OpenCode (`agent: "auto"` o vacío
  elige al agente más afín; `tts: false` evita sintetizar audio neuronal; 202
  inmediato; la respuesta llega por SSE como evento `voice` fases
  `thinking`/`reply`/`error` y, si hay voz neuronal, `audio` con `url`, `voice`
  y `replyT`, además del snapshot `voice`).
- `GET /voice/audio/<token>` — audio MP3 neuronal de una respuesta reciente
  (caché en memoria de 10 minutos, máx. 60 audios).
- `POST /voice/cancel` — `{ projectId }` interrumpe la respuesta por voz en
  curso.
- `POST /voice/reset` — `{ projectId }` borra la conversación por voz, termina
  la reunión por voz y olvida las sesiones de voz del proyecto.
- `POST /meeting` — `{ projectId, auto? }` convoca la reunión de equipo.
- `POST /meeting/stop` — `{ projectId }` termina la reunión en curso.
- `POST /office/customize` — `{ projectId, agent? , all?: boolean, auto?: boolean }`
  personaliza la oficina de un agente o de todos (IA o preset local según el
  modo; `auto` solo completa agentes sin estilo).
- `POST /proposals/execute` — `{ projectId, proposalId }` ejecuta la propuesta
  con OpenCode en el proyecto.
- `POST /proposals/cancel` — `{ projectId }` interrumpe la ejecución en curso
  (la propuesta vuelve a `propuesta`).

## Privacidad

El plugin envía el nombre de la herramienta y una etiqueta corta y segura
(nombre de archivo, patrón de búsqueda, primer token de un comando o
descripción), además de fragmentos recortados de los mensajes de los agentes
para las burbujas (sin bloques de código). **No** envía prompts del usuario,
contenido de archivos, resultados de herramientas ni secretos.

Las reuniones investigan el directorio local del proyecto de forma read-only
(nombres de archivos/carpetas, README, `package.json`, git local, marcas
TODO/FIXME y actividad reciente). En modo **IA** ese resumen se envía al
proveedor configurado en OpenCode para generar las propuestas (sin enviar el
contenido completo de los archivos); en modo **Fijas / locales** no sale nada
del equipo. La personalización de oficinas en modo IA envía solo los roles y
estilos actuales de los agentes.

La **reunión por voz** envía tus mensajes (escritos o dictados) al agente real
de OpenCode en el proyecto, que puede usar sus herramientas (lectura y, si se
lo pides, cambios) con permisos `allow`; solo ocurre cuando pulsas **🎙 Hablar**
o **Enviar**. Convocar la reunión por voz solo mueve a los agentes a la sala en
la vista 2D/3D. El dictado del navegador (Chrome/Edge) puede usar el servicio
en línea del navegador para transcribir el audio. Si **🔊 Leer respuestas** está
activo (o `tts` no es `false`), el texto de la respuesta del agente se envía al
servicio **Edge Read Aloud de Microsoft** (`@andresaya/edge-tts`) para generar el audio
neuronal; el audio queda en memoria del servidor unos 10 minutos y no se
escribe en disco. Si desactivas **🔊 Leer respuestas**, usas
`AGENT_OFFICE_TTS=0` o la síntesis falla, no se envía texto a ese servicio y se
usa la voz local del navegador. El historial de la conversación por voz, la
reunión por voz y los audios temporales viven en memoria del servidor.

La **ejecución de propuestas** crea una sesión real de OpenCode en el
directorio del proyecto con permisos `allow` y le pide al agente implementar la
mejora. Solo ocurre cuando pulsas **▶ Ejecutar mejora** o cuando activas la
**Autonomía** (desactivada por defecto). Estas funciones no hacen commit ni
push: los cambios quedan sin commitear para que los revises. Los datos de
ejecución quedan en `data/` (ignorado por git): `settings.json`,
`projects.json`, `proposals.json` y `offices.json`.

## Estructura

```text
index.ts          Plugin de OpenCode V2 (entrypoint del paquete)
install.mjs       Instalador del plugin en proyectos de OpenCode
server.mjs        Servidor HTTP + SSE + estáticos (/ y /3d), estado por proyecto
public/           Vista 2D (canvas 2D) + assets del logo + office-style.mjs + voice-client.mjs + metronic-theme.css
public3d/         Vista 3D (Three.js local en vendor/), texturas y simulación
package.json      Metadatos y dependencia @opencode/plugin
README.md         Uso, instalación, API y solución de problemas
MEMORY.md         Memoria del desarrollo: arquitectura, decisiones e historial
```

## Sincronización con VerifyCode2.0

El plugin se distribuye a los proyectos con `node install.mjs --all`: en
**VerifyCode2.0** debe ser idéntico a `.opencode/plugins/agent-office/index.ts`.
El servidor y las vistas 2D/3D se ejecutan desde este repositorio
(`C:\xampp\htdocs\opencode-agent-office`); la copia antigua que quedó en
`VerifyCode2.0/tools/agent-office/` está obsoleta y no se usa.

Los archivos de datos (`data/`) son propios de cada entorno y están ignorados
por git.

## Solución de problemas

- **"Esperando a OpenCode"**: abre OpenCode en el proyecto y ejecuta `/reload`.
  El plugin manda un heartbeat cada 15 s; "OpenCode conectado" aparece cuando
  llega alguno.
- **"Servidor no disponible"**: el servidor no está corriendo o cambiaste el
  puerto; inícialo con `node server.mjs`.
- **No aparecen delegaciones**: se dibujan a partir de `session.created` con
  `parentID`; si una herramienta no crea sesión hija no hay línea, pero sí
  aparecen burbujas y feed.
- **Probar sin OpenCode**: usa "Ver demo" o `POST /demo` al servidor.
- **La reunión tarda en empezar**: en modo IA la generación puede tardar ~1
  minuto; en modo `Fijas / locales` es inmediata y sin costo. Con `Apagadas` no
  hay reuniones automáticas, pero el botón **📋 Reunión** sigue funcionando.
- **No hay propuestas**: aparecen al iniciar la primera reunión; si la IA falla,
  el servidor usa el plan local.
- **No se puede ejecutar una propuesta**: revisa que OpenCode esté corriendo
  (`opencode service status`), que el proyecto tenga `directory` asociado y que
  no haya otra mejora en ejecución en ese proyecto. El error se muestra en la
  tarjeta de la propuesta.
- **La oficina no se personalizó sola**: la personalización automática ocurre a
  los ~25 s de abrir la vista, solo si el modo no es `Apagadas` y hay agentes
  sin estilo; también puedes usar **🎨 Personalizar oficina** en la ficha de
  cada agente.
- **No funciona el micrófono**: usa Chrome o Edge en `http://127.0.0.1:4599`
  (el dictado necesita permiso de micrófono y conexión a internet). Si el
  navegador no lo soporta, escribe el mensaje en el campo del panel; la
  respuesta del agente y su lectura en voz alta funcionan igual.
- **La voz suena robótica o con acento de España**: la voz natural usa
  `@andresaya/edge-tts` (necesita `npm install` y conexión a internet) y se sintetiza en
  el servidor; reinícialo tras actualizar. Si no hay internet o el servicio de
  Microsoft falla, a los ~3 s se usa la voz local del navegador (en Chrome de
  este equipo suele ser `es-ES`; en Edge hay voces naturales `es-VE`). También
  puedes probar en Edge, que expone las voces neuronales `es-VE` como respaldo.
- **Un agente hombre suena con voz de mujer (o al revés)**: revisa
  `AGENT_GENDERS` en `public/agents-data.js` y que `VOICE_NEURAL_BY_AGENT` /
  `VOICE_NEURAL_CATALOG` en `server.mjs` coincidan; el servidor corrige
  automáticamente una voz que no corresponda al género del agente usando la voz
  `es-VE` de su género. En la voz del navegador se filtra por nombre
  (Pablo/Sebastián/Alonso para hombres; Helena/Laura/Paola/Dalia para mujeres).
- **La reunión por voz no responde**: revisa que OpenCode esté corriendo
  (`opencode service status`) y que el proyecto tenga `directory` asociado; el
  error aparece en el panel y en el feed. En condiciones normales la respuesta
  puede tardar unos segundos (o hasta ~1 minuto si el agente revisa archivos).
- **El botón 📋 Reunión está deshabilitado**: hay una reunión por voz en curso;
  pulsa **Terminar** en el panel Reunión por voz (o espera a que termine por
  inactividad) para volver a convocar reuniones de equipo normales.
- **Los agentes no se sientan en la sala al hablar por voz**: solo asisten los
  agentes libres (sin sesión trabajando ni esperando aprobación) y no se mueven
  si ya hay una reunión de equipo normal en curso; al pulsar **🎙 Hablar** o
  enviar el mensaje deben caminar hacia la sala en unos segundos. Si acabas de
  pulsar **Terminar** o **Nueva**, el siguiente mensaje los vuelve a convocar.
- **Logs de OpenCode**: si el plugin falla al cargar, revisa
  `%USERPROFILE%\.local\share\opencode\log\opencode.log` buscando
  `agent-office`.
