# OpenCode Agent Office Plugin

Plugin para **OpenCode V2** que reporta en tiempo real la actividad de los
agentes de un proyecto (herramientas, delegaciones a subagentes, skills,
permisos y cierres de sesión) a la oficina local **Agent Office** (vista 2D y
vista 3D).

> Este repositorio contiene **solo el plugin**. El servidor y las oficinas
> 2D/3D que consumen los eventos son otro componente aparte.

## Qué hace

- Escucha los hooks `tool.execute.before` / `tool.execute.after` y el flujo de
  eventos de OpenCode (`session.*`, `permission.*`, `skill.activated`).
- Envía cada evento por HTTP a `http://127.0.0.1:4599/event` (configurable con
  `AGENT_OFFICE_URL`). Si la oficina está apagada, falla en silencio y OpenCode
  sigue funcionando normal.
- Etiqueta cada evento con `projectId` (ruta normalizada del proyecto),
  `project` (nombre de la carpeta) y `directory`, para que la oficina pueda
  separar varios proyectos.
- Envía el nombre de la herramienta y una etiqueta corta y segura (archivo,
  patrón, primer token de un comando), además de fragmentos recortados de los
  mensajes de los agentes para las burbujas de diálogo (sin bloques de código,
  máx. ~150 caracteres). **Nunca** envía prompts del usuario, contenido de
  archivos, resultados de herramientas ni secretos. El diálogo se puede
  desactivar con `AGENT_OFFICE_SPEECH=0`.

## Requisitos

- OpenCode V2 (probado con 2.5.1).
- Node.js 18+ (para el instalador y `npm`).
- La oficina Agent Office escuchando en `http://127.0.0.1:4599` (opcional para
  que el plugin cargue; sin ella simplemente no se ve actividad).

## Instalación en un proyecto

Cloná este repositorio y ejecutá el instalador apuntando al proyecto:

```powershell
node install.mjs C:\ruta\al\proyecto
```

o, si ya estás dentro del proyecto:

```powershell
node C:\ruta\a\opencode-agent-office\install.mjs --here
```

El instalador:

1. Copia `index.ts` a `<proyecto>/.opencode/plugins/agent-office/index.ts`.
2. Agrega `@opencode/plugin` a `<proyecto>/.opencode/package.json` (archivo
   ignorado por git en el proyecto) y `"type": "module"`.
3. Ejecuta `npm install` dentro de `.opencode` si falta la dependencia.

Después abrí OpenCode en el proyecto (o ejecutá `/reload`) para que cargue el
plugin.

### Alternativa manual

1. Copiá `index.ts` a `.opencode/plugins/agent-office/index.ts` del proyecto.
2. En `.opencode/package.json` agregá `"@opencode/plugin": "^2.5.1"` y
   `"type": "module"`, y corré `npm install` dentro de `.opencode`.

También se puede cargar el repo directamente como plugin local en
`opencode.json`:

```jsonc
{
  "plugins": ["C:/ruta/a/opencode-agent-office"]
}
```

En ese caso necesitás ejecutar `npm install` dentro de este repositorio.

## Configuración

| Variable | Default | Uso |
| --- | --- | --- |
| `AGENT_OFFICE_URL` | `http://127.0.0.1:4599` | URL del servidor de Agent Office. |
| `AGENT_OFFICE_SPEECH` | `1` | Con `0` no envía los textos de diálogo (solo herramientas y estados). |

## Eventos que envía

| `kind` | Cuándo |
| --- | --- |
| `hello` | Al cargar el plugin y cada 15 s (heartbeat con versión de OpenCode). |
| `session` | Sesión creada, agente seleccionado o renombrado. |
| `status` | Inicio/fin de ejecución, espera de permiso, `working` / `waiting` / `idle`. |
| `tool` | Antes y después de ejecutar una herramienta (incluye `speech` con la descripción breve si es una delegación a subagente). |
| `say` | Fragmento de lo que dice un agente (mensaje intermedio o respuesta final) para las burbujas de diálogo. |
| `skill` | Skill activada. |
| `removed` | Sesión eliminada. |

Formato común: `{ projectId, project, directory, kind, sessionID?, agent?, ... }`.

## Estructura

```text
index.ts        Plugin de OpenCode (entrypoint)
install.mjs     Instalador en proyectos
package.json    Metadatos y dependencia @opencode/plugin
README.md
```

## Notas

- El plugin está pensado para ejecutarse desde el servidor local de OpenCode;
  todos los eventos salen por HTTP hacia la oficina configurada.
- Los eventos de cierre (`session.execution.*`, `session.idle`) llegan sin
  `location`; el plugin recuerda las sesiones del proyecto para no mezclar
  eventos de otros proyectos.
