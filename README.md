# OpenCode Agent Office

Plugin para **OpenCode V2** + **oficina virtual 2D/3D** que muestra en tiempo
real lo que hacen los agentes de un proyecto (herramientas, delegaciones a
subagentes, skills, permisos, diálogo y cierres de sesión), los reúne en una
**sala de conferencias** para investigar el proyecto y proponer mejoras, deja
que cada agente **personalice su oficina** y permite **ejecutar esas mejoras**
de verdad en el proyecto con OpenCode.

Este repositorio es el paquete completo de Agent Office:

- **Plugin** (`index.ts` + `install.mjs`) para instalar en cada proyecto de
  OpenCode. Es lo único que se copia a los proyectos.
- **Servidor local** (`server.mjs`, solo Node.js) que recibe los eventos del
  plugin, mantiene el estado por proyecto, sirve las vistas 2D/3D, genera las
  charlas y reuniones, personaliza oficinas y ejecuta las propuestas.
- **Oficina 2D** (`public/`) y **oficina 3D** (`public3d/`, Three.js servido
  localmente) con mapa ampliado, una oficina de vidrio personalizable por
  agente, sala de conferencias, rincones de descanso y panel de propuestas con
  ejecución y autonomía.
- **Memoria del desarrollo** (`MEMORY.md`): arquitectura, decisiones de diseño,
  datos persistidos, flujos, historial de versiones y próximos pasos.

## Inicio rápido

Requisitos: Node.js 18+ y OpenCode V2 en el proyecto.

```powershell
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
  avatar tiene peinado, anteojos, auriculares, barba y parpadeo propios.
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

La **ejecución de propuestas** es la única función que modifica archivos:
crea una sesión real de OpenCode en el directorio del proyecto con permisos
`allow` y le pide al agente implementar la mejora. Solo ocurre cuando vos
pulsás **▶ Ejecutar mejora** o cuando activás la **Autonomía** (desactivada por
defecto). No hace commit ni push: los cambios quedan sin commitear para que los
revises. Los datos de ejecución quedan en `data/` (ignorado por git):
`settings.json`, `projects.json`, `proposals.json` y `offices.json`.

## Estructura

```text
index.ts          Plugin de OpenCode V2 (entrypoint del paquete)
install.mjs       Instalador del plugin en proyectos de OpenCode
server.mjs        Servidor HTTP + SSE + estáticos (/ y /3d), estado por proyecto
public/           Vista 2D (canvas 2D) + assets del logo + office-style.mjs
public3d/         Vista 3D (Three.js local en vendor/), texturas y simulación
package.json      Metadatos y dependencia @opencode/plugin
README.md         Uso, instalación, API y solución de problemas
MEMORY.md         Memoria del desarrollo: arquitectura, decisiones e historial
```

## Sincronización con VerifyCode2.0

Este repositorio y el proyecto **VerifyCode2.0** comparten el mismo código de
Agent Office y deben mantenerse sincronizados:

- `index.ts` ↔ `.opencode/plugins/agent-office/index.ts`
- `server.mjs` ↔ `tools/agent-office/server.mjs`
- `public/` ↔ `tools/agent-office/public/`
- `public3d/` ↔ `tools/agent-office/public3d/`

Los archivos de datos (`data/`) y `install-plugin.mjs` (instalador para
proyectos hermanos de VerifyCode2.0) son propios de cada entorno.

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
- **No se puede ejecutar una propuesta**: revisá que OpenCode esté corriendo
  (`opencode service status`), que el proyecto tenga `directory` asociado y que
  no haya otra mejora en ejecución en ese proyecto. El error se muestra en la
  tarjeta de la propuesta.
- **La oficina no se personalizó sola**: la personalización automática ocurre a
  los ~25 s de abrir la vista, solo si el modo no es `Apagadas` y hay agentes
  sin estilo; también podés usar **🎨 Personalizar oficina** en la ficha de
  cada agente.
- **Logs de OpenCode**: si el plugin falla al cargar, revisa
  `%USERPROFILE%\.local\share\opencode\log\opencode.log` buscando
  `agent-office`.
