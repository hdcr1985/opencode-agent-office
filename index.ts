import { Plugin } from "@opencode/plugin"

const OFFICE_URL = (process.env.AGENT_OFFICE_URL ?? "http://127.0.0.1:4599").replace(/\/+$/, "")
const REQUEST_TIMEOUT_MS = 900
// Las burbujas de diálogo (texto de agentes) se pueden desactivar con AGENT_OFFICE_SPEECH=0
const SPEECH_ENABLED = process.env.AGENT_OFFICE_SPEECH !== "0"

function normalizeDir(value: unknown): string {
  if (typeof value !== "string") return ""
  return value.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase()
}

function short(value: unknown, max = 44): string | undefined {
  if (typeof value !== "string") return undefined
  const clean = value.replace(/\s+/g, " ").trim()
  if (!clean) return undefined
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

function shortPath(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const parts = value.replace(/\\/g, "/").split("/").filter(Boolean)
  return short(parts.slice(-2).join("/"))
}

/**
 * Devuelve una etiqueta corta y sin datos sensibles sobre la entrada de una
 * herramienta. Nunca reenvía contenido de archivos, prompts ni comandos completos.
 */
function summarizeInput(tool: string, input: unknown): string | undefined {
  if (!input || typeof input !== "object") return undefined
  const data = input as Record<string, unknown>

  if (["bash", "shell", "powershell", "cmd"].includes(tool)) {
    if (typeof data.command !== "string") return undefined
    return short(data.command.trim().split(/\s+/)[0])
  }

  for (const key of ["filePath", "path", "file", "target"]) {
    const label = shortPath(data[key])
    if (label) return label
  }

  for (const key of ["pattern", "description", "subagent_type", "agent", "name", "query", "url"]) {
    const label = short(data[key])
    if (label) return label
  }

  return undefined
}

/**
 * Limpia un texto para mostrarlo como burbuja de diálogo: quita bloques de
 * código, enlaces, marcas de Markdown y recorta a `max` caracteres.
 */
function cleanSpeech(value: unknown, max = 140): string | undefined {
  if (typeof value !== "string") return undefined
  const clean = value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/[*_>#~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (!clean) return undefined
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

/** Extrae la instrucción breve cuando el agente delega en un subagente. */
function speechFromToolInput(tool: string, input: unknown): string | undefined {
  if (!input || typeof input !== "object") return undefined
  const data = input as Record<string, unknown>
  const name = tool.toLowerCase()
  const isDelegation =
    name === "subagent" ||
    name === "task" ||
    name === "delegate" ||
    "subagent_type" in data ||
    (typeof data.prompt === "string" && typeof data.description === "string")
  if (!isDelegation) return undefined
  return cleanSpeech(data.description, 90) || cleanSpeech(data.prompt, 120) || short(data.title, 90)
}

export default Plugin.define({
  id: "verifycode.agent-office",
  async setup(ctx) {
    const directory = ctx.location.directory
    const projectDir = normalizeDir(directory)
    const projectId = projectDir || "proyecto"
    const nameParts = directory.split(/[\\/]/).filter(Boolean)
    const projectName = nameParts[nameParts.length - 1] ?? projectId
    let failureLogged = false
    const knownSessions = new Set<string>()

    const post = (payload: Record<string, unknown>) => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) as unknown as { unref?: () => void }
      timer.unref?.()
      void fetch(`${OFFICE_URL}/event`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        // todos los eventos van etiquetados con el proyecto para separar las oficinas
        body: JSON.stringify({ projectId, project: projectName, directory, ...payload }),
        signal: controller.signal,
      })
        .catch(() => {
          if (!failureLogged) {
            failureLogged = true
            console.log("[agent-office] oficina no disponible en " + OFFICE_URL + "; inicia tools/agent-office/server.mjs para verla")
          }
        })
        .finally(() => clearTimeout(timer as unknown as ReturnType<typeof setTimeout>))
    }

    const hello = () => {
      post({ kind: "hello", version: ctx.app.version })
    }

    hello()
    const heartbeat = setInterval(hello, 15_000)

    const rememberSession = (sessionID: unknown, agent?: unknown) => {
      if (typeof sessionID !== "string" || !sessionID) return
      if (!knownSessions.has(sessionID)) {
        knownSessions.add(sessionID)
        // sesión creada antes de cargar el plugin (o detectada por un hook)
        post({ kind: "session", sessionID, agent })
      }
    }

    await ctx.tool.hook("execute.before", (event) => {
      rememberSession(event.sessionID, event.agent)
      post({
        kind: "tool",
        phase: "start",
        sessionID: event.sessionID,
        agent: event.agent,
        tool: event.tool,
        detail: summarizeInput(event.tool, event.input),
        speech: SPEECH_ENABLED ? speechFromToolInput(event.tool, event.input) : undefined,
      })
    })

    await ctx.tool.hook("execute.after", (event) => {
      rememberSession(event.sessionID, event.agent)
      post({
        kind: "tool",
        phase: "end",
        sessionID: event.sessionID,
        agent: event.agent,
        tool: event.tool,
        ok: event.status === "completed",
      })
    })

    const controller = new AbortController()

    void (async () => {
      try {
        for await (const raw of ctx.event.subscribe({ signal: controller.signal })) {
          const event = raw as any
          const data = event.data ?? {}
          const sessionID = typeof data.sessionID === "string" && data.sessionID ? data.sessionID : null
          const locationMatches = normalizeDir(event.location?.directory) === projectDir
          const known = sessionID ? knownSessions.has(sessionID) : false

          if (event.type === "session.created") {
            if (!locationMatches) continue
          } else if (!locationMatches && !(event.location == null && known)) {
            // Los eventos de ejecución/cierre llegan sin location: solo se aceptan
            // si la sesión ya fue registrada como parte de este proyecto.
            continue
          }

          switch (event.type) {
            case "session.created":
              if (sessionID) knownSessions.add(sessionID)
              post({ kind: "session", sessionID, agent: data.agent, parentID: data.parentID, title: data.title })
              break
            case "session.agent.selected":
              post({ kind: "session", sessionID, agent: data.agent })
              break
            case "session.renamed":
              post({ kind: "session", sessionID, title: data.title })
              break
            case "session.execution.started":
              if (sessionID) post({ kind: "status", sessionID, status: "working" })
              break
            case "session.execution.succeeded":
              if (sessionID) post({ kind: "status", sessionID, status: "idle", outcome: "succeeded" })
              break
            case "session.execution.failed":
              if (sessionID) post({ kind: "status", sessionID, status: "idle", outcome: "failed" })
              break
            case "session.execution.interrupted":
              if (sessionID) post({ kind: "status", sessionID, status: "idle", outcome: "interrupted" })
              break
            case "session.idle":
              if (sessionID) post({ kind: "status", sessionID, status: "idle" })
              break
            case "session.text.ended": {
              // respuesta (o mensaje intermedio) del agente: se muestra como diálogo
              if (SPEECH_ENABLED && sessionID && known) {
                const speech = cleanSpeech(data.text, 150)
                if (speech) post({ kind: "say", sessionID, text: speech })
              }
              break
            }
            case "session.skill.activated":
              if (sessionID) post({ kind: "skill", sessionID, name: data.name })
              break
            case "permission.asked":
              if (sessionID) post({ kind: "status", sessionID, status: "waiting", action: data.action })
              break
            case "permission.replied":
              if (sessionID) post({ kind: "status", sessionID, status: "working" })
              break
            case "session.deleted":
              if (sessionID) {
                knownSessions.delete(sessionID)
                post({ kind: "removed", sessionID })
              }
              break
            default:
              break
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("[agent-office] error leyendo eventos de OpenCode", error)
        }
      }
    })()

    return () => {
      controller.abort()
      clearInterval(heartbeat)
    }
  },
})
