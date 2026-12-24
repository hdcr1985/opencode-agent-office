/* Reunión por voz · panel compartido por las vistas 2D y 3D.
 * Micrófono: Web Speech API del navegador (Chrome/Edge).
 * Respuesta: agente real de OpenCode vía /voice/message; se lee con speechSynthesis.
 */

const RECOGNITION_LANGS = ["es-VE", "es-419", "es-ES"];
const STORE_AGENT = "agent-office-voice-agent";
const STORE_TTS = "agent-office-voice-tts";
const STORE_LANG = "agent-office-voice-lang";
const AUTO_AGENT = "auto";

/** Reunión sintética para la sala de conferencias mientras dura la reunión por voz. */
export function buildVoiceConferenceMeeting(project) {
  const voice = project?.voice;
  const state = voice?.meeting;
  if (!state || !state.active || !Array.isArray(state.attendees) || !state.attendees.length) return null;
  const pending = voice.pending || null;
  const last = voice.lastReply || null;
  const current = pending
    ? { speaker: pending.agent, text: "Preparando respuesta…", t: pending.startedAt }
    : last
      ? { speaker: last.agent, text: last.text, t: last.t }
      : null;
  return {
    id: `voice-${state.startedAt || 0}`,
    active: true,
    phase: "live",
    mode: "voice",
    auto: false,
    kind: "voice",
    voice: true,
    topic: "Reunión por voz con el equipo",
    attendees: state.attendees.slice(0, 10),
    startedAt: state.startedAt || 0,
    readyAt: state.startedAt || 0,
    liveAt: state.startedAt || 0,
    endedAt: 0,
    ready: true,
    lineIndex: 0,
    lineCount: 0,
    current,
    transcript: [],
    proposals: [],
  };
}

function loadValue(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

function storeValue(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* ignore */
  }
}

function cleanForSpeech(value) {
  return String(value || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hashForAgent(agent) {
  let hash = 0;
  for (const char of String(agent || "")) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return Math.abs(hash);
}

function pitchForAgent(agent) {
  return 0.9 + (hashForAgent(agent) % 7) * 0.035;
}

function formatClock(t) {
  try {
    return new Date(t || Date.now()).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function initVoicePanel({ agents = [] } = {}) {
  const root = document.getElementById("voicePanel");
  const statusEl = document.getElementById("voiceStatus");
  const agentSelect = document.getElementById("voiceAgent");
  const ttsInput = document.getElementById("voiceTts");
  const micBtn = document.getElementById("voiceMicBtn");
  const stopBtn = document.getElementById("voiceStopBtn");
  const newBtn = document.getElementById("voiceNewBtn");
  const leaveBtn = document.getElementById("voiceLeaveBtn");
  const hintEl = document.getElementById("voiceHint");
  const transcriptEl = document.getElementById("voiceTranscript");
  const formEl = document.getElementById("voiceForm");
  const inputEl = document.getElementById("voiceInput");
  const sendBtn = document.getElementById("voiceSendBtn");

  const noop = { update() {}, handleEvent() {}, focus() {} };
  if (!root || !micBtn || !formEl) return noop;

  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  const labelFor = (id) => byId.get(id)?.label || id || "Agente";
  const colorFor = (id) => byId.get(id)?.color || "#64748b";

  agentSelect.textContent = "";
  const autoOption = document.createElement("option");
  autoOption.value = AUTO_AGENT;
  autoOption.textContent = "Equipo · cualquiera responde";
  agentSelect.append(autoOption);
  for (const agent of agents) {
    const option = document.createElement("option");
    option.value = agent.id;
    option.textContent = agent.role ? `${agent.label} · ${agent.role}` : agent.label;
    agentSelect.append(option);
  }
  let selectedAgent = loadValue(STORE_AGENT, AUTO_AGENT);
  if (selectedAgent !== AUTO_AGENT && !byId.has(selectedAgent)) selectedAgent = AUTO_AGENT;
  agentSelect.value = selectedAgent;

  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const recognitionSupported = Boolean(SpeechRecognitionCtor);
  let activeLangIndex = Math.max(0, Math.min(RECOGNITION_LANGS.length - 1, Number(loadValue(STORE_LANG, "0")) || 0));
  let recognition = null;
  let listening = false;
  let listeningPartial = "";
  let sending = false;
  let ttsEnabled = loadValue(STORE_TTS, "1") !== "0";
  let currentProjectId = null;
  let projectSnapshot = null;
  let localMessage = "";
  let localTone = "";
  let lastTranscriptKey = "";
  let voices = [];

  ttsInput.checked = ttsEnabled;

  let hintShown = "";
  let hintShownTone = "";
  let statusShown = "";
  function setHint(message, tone = "") {
    if (hintEl) {
      if (hintShown !== message) {
        hintShown = message;
        hintEl.textContent = message;
      }
      if (hintShownTone !== tone) {
        hintShownTone = tone;
        hintEl.className = `voice-hint${tone ? ` is-${tone}` : ""}`;
      }
    }
  }
  function setStatus(message) {
    if (statusEl && statusShown !== message) {
      statusShown = message;
      statusEl.textContent = message;
    }
  }
  function setLocal(message, tone = "") {
    localMessage = message || "";
    localTone = tone || "";
  }

  /* ---------- Voz del navegador (TTS) ---------- */
  function loadVoices() {
    if (!("speechSynthesis" in window)) return;
    try {
      voices = window.speechSynthesis.getVoices() || [];
    } catch {
      voices = [];
    }
  }
  if ("speechSynthesis" in window) {
    loadVoices();
    try {
      if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    } catch {
      /* ignore */
    }
  }

  function pickSpanishVoice(agent) {
    if (!voices.length) loadVoices();
    const score = (lang) => {
      const value = String(lang || "").toLowerCase().replace("_", "-");
      if (value === "es-ve") return 0;
      if (value.startsWith("es-419")) return 1;
      if (value === "es-us") return 2;
      if (["es-mx", "es-co", "es-ec", "es-pe", "es-cl", "es-ar", "es-cu", "es-do", "es-pr"].includes(value)) return 3;
      if (value.startsWith("es-")) return 4;
      return 99;
    };
    const ranked = voices
      .map((voice) => ({ voice, score: score(voice.lang) }))
      .filter((entry) => entry.score < 99)
      .sort((a, b) => a.score - b.score || String(a.voice.name).localeCompare(String(b.voice.name)));
    if (!ranked.length) return null;
    const bestScore = ranked[0].score;
    // si hay varias voces del mismo nivel (p. ej. varias es-ES), cada agente usa una distinta
    const pool = bestScore <= 1 ? ranked.filter((entry) => entry.score === bestScore) : ranked.slice(0, 3);
    return (pool[hashForAgent(agent) % pool.length] || ranked[0]).voice;
  }

  function cancelSpeech() {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }

  function speak(text, agent) {
    if (!ttsEnabled) return;
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
    const clean = cleanForSpeech(text);
    if (!clean) return;
    const synth = window.speechSynthesis;
    cancelSpeech();
    const utterance = new SpeechSynthesisUtterance(clean);
    const voice = pickSpanishVoice(agent);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "es-VE";
    }
    utterance.rate = 1.02;
    utterance.pitch = pitchForAgent(agent);
    try {
      synth.speak(utterance);
    } catch {
      /* ignore */
    }
  }

  /* ---------- Micrófono (dictado del navegador) ---------- */
  function cancelRecognition() {
    const rec = recognition;
    recognition = null;
    listening = false;
    listeningPartial = "";
    if (rec) {
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    }
  }

  function ensureVoiceRoom() {
    if (!currentProjectId || projectSnapshot?.voice?.meeting?.active) return;
    fetch("/voice/meeting/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: currentProjectId }),
    }).catch(() => {});
  }

  function startListening() {
    if (!recognitionSupported) {
      setLocal("Este navegador no permite dictado por voz. Usa Chrome o Edge, o escribe tu mensaje abajo.", "error");
      render();
      return;
    }
    if (!currentProjectId || !projectSnapshot) return;
    if (projectSnapshot.voice?.pending || sending || listening) return;
    cancelSpeech();
    cancelRecognition();
    setLocal("", "");
    listeningPartial = "";
    ensureVoiceRoom();

    const lang = RECOGNITION_LANGS[activeLangIndex] || "es-VE";
    const rec = new SpeechRecognitionCtor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let currentText = "";
    let retry = false;
    let gotError = false;

    rec.onstart = () => {
      if (recognition !== rec) return;
      listening = true;
      render();
    };
    rec.onresult = (event) => {
      if (recognition !== rec) return;
      let final = "";
      let interim = "";
      for (let i = event.resultIndex || 0; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || "";
        if (result.isFinal) final += transcript;
        else interim += transcript;
      }
      if (final.trim()) currentText = `${currentText} ${final}`.trim();
      listeningPartial = (currentText || interim).trim();
      render();
    };
    rec.onerror = (event) => {
      if (recognition !== rec) return;
      const code = event?.error || "unknown";
      if (code === "language-not-supported" && activeLangIndex < RECOGNITION_LANGS.length - 1) {
        activeLangIndex += 1;
        retry = true;
        return;
      }
      if (code === "aborted") return;
      gotError = true;
      const messages = {
        "not-allowed": "Permiso de micrófono denegado. Actívalo en el navegador para hablar.",
        "service-not-allowed": "El navegador no permitió el servicio de dictado por voz.",
        "no-speech": "No escuché nada. Pulsa 🎙 Hablar y prueba de nuevo.",
        "audio-capture": "No se encontró un micrófono disponible.",
        network: "El dictado por voz necesita conexión a internet (Chrome/Edge). Puedes escribir tu mensaje.",
        "language-not-supported": "El navegador no soporta español para dictado. Escribe tu mensaje.",
      };
      setLocal(messages[code] || `No se pudo dictar (${code}).`, "error");
    };
    rec.onend = () => {
      if (recognition !== rec) return;
      recognition = null;
      listening = false;
      listeningPartial = "";
      if (retry) {
        retry = false;
        startListening();
        return;
      }
      const transcript = currentText.trim();
      if (!gotError && transcript) {
        storeValue(STORE_LANG, activeLangIndex);
        setLocal("", "");
        render();
        void sendMessage(transcript, { fromInput: false, inputWas: "" });
        return;
      }
      render();
    };

    recognition = rec;
    listening = true;
    listeningPartial = "";
    try {
      rec.start();
    } catch {
      if (recognition === rec) recognition = null;
      listening = false;
      listeningPartial = "";
      setLocal("No se pudo iniciar el micrófono. Revisa los permisos del navegador.", "error");
    }
    render();
  }

  /* ---------- Enviar y recibir ---------- */
  async function sendMessage(rawText, { fromInput = false, inputWas = "" } = {}) {
    const message = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!message || !currentProjectId) return;
    if (sending || projectSnapshot?.voice?.pending) return;
    if (selectedAgent !== AUTO_AGENT && !byId.has(selectedAgent)) selectedAgent = AUTO_AGENT;
    cancelSpeech();
    setLocal("", "");
    sending = true;
    render();
    try {
      const response = await fetch("/voice/message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectId: currentProjectId, text: message, agent: selectedAgent }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        sending = false;
        setLocal(data.error || `No se pudo enviar el mensaje (${response.status}).`, "error");
        if (fromInput && inputEl && !inputEl.value) inputEl.value = inputWas;
        render();
        return;
      }
      sending = false;
      render();
    } catch {
      sending = false;
      setLocal("No se pudo contactar al servidor de la oficina.", "error");
      if (fromInput && inputEl && !inputEl.value) inputEl.value = inputWas;
      render();
    }
  }

  /* ---------- Render ---------- */
  function renderTranscript(voice, pending) {
    if (!transcriptEl) return;
    const lines = voice?.transcript || [];
    transcriptEl.textContent = "";
    if (!lines.length && !pending) {
      const empty = document.createElement("li");
      empty.className = "voice-empty";
      empty.textContent = "Aún no hay mensajes en esta reunión.";
      transcriptEl.append(empty);
      return;
    }
    for (const entry of lines) {
      const li = document.createElement("li");
      const isUser = entry.role === "user";
      const who = isUser ? "Tú" : labelFor(entry.agent);
      li.className = `voice-line ${isUser ? "voice-line--user" : "voice-line--agent"}`;
      li.style.setProperty("--voice-color", isUser ? "#38bdf8" : colorFor(entry.agent));

      const head = document.createElement("div");
      head.className = "voice-line-who";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = who;
      const timeSpan = document.createElement("span");
      timeSpan.className = "voice-line-time";
      timeSpan.textContent = formatClock(entry.t);
      head.append(nameSpan, timeSpan);

      const body = document.createElement("div");
      body.className = "voice-line-text";
      body.textContent = isUser ? `🎤 ${entry.text}` : entry.text;
      li.append(head, body);
      transcriptEl.append(li);
    }
    if (pending) {
      const li = document.createElement("li");
      li.className = "voice-line voice-line--pending";
      li.style.setProperty("--voice-color", colorFor(pending.agent));
      const head = document.createElement("div");
      head.className = "voice-line-who";
      head.textContent = labelFor(pending.agent);
      const body = document.createElement("div");
      body.className = "voice-line-text";
      body.textContent = "Está pensando su respuesta…";
      li.append(head, body);
      transcriptEl.append(li);
    }
    transcriptEl.scrollTop = transcriptEl.scrollHeight;
  }

  function render() {
    const voice = projectSnapshot?.voice || { active: false, pending: null, agent: null, transcript: [], meeting: { active: false } };
    const pending = voice.pending || null;
    const meetingActive = Boolean(voice.meeting && voice.meeting.active);
    const hasProject = Boolean(currentProjectId);
    const busy = Boolean(pending) || sending;

    agentSelect.disabled = !hasProject || busy || listening;
    agentSelect.value = selectedAgent;
    ttsInput.checked = ttsEnabled;
    ttsInput.disabled = !hasProject;

    micBtn.disabled = !hasProject || busy || !recognitionSupported;
    micBtn.classList.toggle("is-listening", listening);
    const micLabel = listening ? "⏹ Escuchar…" : "🎙 Hablar";
    if (micBtn.textContent !== micLabel) micBtn.textContent = micLabel;
    micBtn.title = !recognitionSupported
      ? "Dictado no disponible en este navegador (usa Chrome o Edge)"
      : listening
        ? "Detener el dictado"
        : "Hablar por micrófono";

    stopBtn.disabled = !hasProject || !pending;
    const hasConversation = Boolean((voice.transcript || []).length);
    newBtn.disabled = !hasProject || (!busy && !hasConversation && !meetingActive);
    if (leaveBtn) leaveBtn.disabled = !hasProject || !meetingActive;

    if (inputEl) inputEl.disabled = !hasProject || busy;
    if (sendBtn) sendBtn.disabled = !hasProject || busy;

    const transcriptKey = [
      currentProjectId || "",
      (voice.transcript || []).length,
      voice.transcript?.[voice.transcript.length - 1]?.id || 0,
      pending ? `${pending.agent}:${pending.startedAt}:${pending.text}` : "none",
      sending ? `sending:${selectedAgent}` : "",
      meetingActive ? 1 : 0,
      hasProject ? 1 : 0,
    ].join("|");
    if (transcriptKey !== lastTranscriptKey) {
      lastTranscriptKey = transcriptKey;
      renderTranscript(voice, pending || (sending ? { agent: selectedAgent } : null));
    }

    let status = "En espera";
    if (!hasProject) status = "Sin proyecto";
    else if (listening) status = "Escuchando…";
    else if (busy) status = "Pensando…";
    else if (meetingActive) status = "En reunión";
    else if (hasConversation && localMessage) status = "En espera";
    setStatus(status);

    const teamMode = selectedAgent === AUTO_AGENT;
    const chosenName = teamMode ? "el equipo" : labelFor(selectedAgent);
    let hint = "";
    let tone = "";
    if (!hasProject) {
      hint = "Selecciona un proyecto para hablar con su equipo.";
    } else if (listening) {
      hint = listeningPartial ? `Escuchando: “${listeningPartial}”` : "Escuchando… habla ahora (pulsa ⏹ para cancelar).";
      tone = "listening";
    } else if (pending) {
      hint = `Pensando… ${labelFor(pending.agent)} está revisando y preparando su respuesta.`;
      tone = "pending";
    } else if (sending) {
      hint = "Enviando tu mensaje al equipo…";
      tone = "pending";
    } else if (localMessage) {
      hint = localMessage;
      tone = localTone || "info";
    } else if (!recognitionSupported) {
      hint = "Este navegador no permite dictado por voz (usa Chrome o Edge). Escribe tu mensaje abajo y el agente responderá igual.";
    } else if (meetingActive) {
      hint = hasConversation
        ? teamMode
          ? "Reunión por voz en la sala de conferencias. Pulsa 🎙 o escribe: responde el agente más afín (puedes nombrarlo)."
          : `Reunión por voz en la sala de conferencias. Pulsa 🎙 o escribe para hablar con ${chosenName}.`
        : teamMode
          ? "Los agentes están en la sala de conferencias. Pulsa 🎙 Hablar y cuéntale al equipo lo que necesitas: responde el agente más afín (puedes nombrarlo, p. ej. «seguridad» o «QA»)."
          : `Los agentes están en la sala de conferencias. Pulsa 🎙 Hablar y cuéntale a ${chosenName} lo que necesitas.`;
    } else if (hasConversation) {
      hint = "La reunión por voz terminó. Pulsa 🎙 Hablar o escribe para volver a convocar al equipo en la sala.";
    } else {
      hint = teamMode
        ? "Pulsa 🎙 Hablar, cuéntale al equipo lo que necesitas y escucha la respuesta. Responde el agente más afín (puedes nombrarlo, p. ej. «seguridad» o «QA»)."
        : `Pulsa 🎙 Hablar, cuéntale a ${chosenName} lo que necesitas y escucha su respuesta.`;
    }
    setHint(hint, tone);
  }

  /* ---------- Eventos ---------- */
  agentSelect.addEventListener("change", () => {
    selectedAgent = agentSelect.value;
    storeValue(STORE_AGENT, selectedAgent);
    render();
  });

  ttsInput.addEventListener("change", () => {
    ttsEnabled = ttsInput.checked;
    storeValue(STORE_TTS, ttsEnabled ? "1" : "0");
    if (!ttsEnabled) cancelSpeech();
    render();
  });

  micBtn.addEventListener("click", () => {
    if (listening) {
      cancelRecognition();
      render();
      return;
    }
    startListening();
  });

  stopBtn.addEventListener("click", () => {
    if (!currentProjectId) return;
    cancelSpeech();
    fetch("/voice/cancel", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: currentProjectId }),
    }).catch(() => {});
  });

  newBtn.addEventListener("click", () => {
    if (!currentProjectId) return;
    cancelSpeech();
    cancelRecognition();
    setLocal("", "");
    fetch("/voice/reset", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: currentProjectId }),
    }).catch(() => setLocal("No se pudo contactar al servidor de la oficina.", "error"));
  });

  if (leaveBtn) {
    leaveBtn.addEventListener("click", () => {
      if (!currentProjectId) return;
      cancelSpeech();
      cancelRecognition();
      setLocal("Terminando la reunión por voz…", "info");
      render();
      fetch("/voice/meeting/end", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectId: currentProjectId }),
      }).catch(() => {
        setLocal("No se pudo contactar al servidor de la oficina.", "error");
        render();
      });
    });
  }

  formEl.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!inputEl) return;
    const value = inputEl.value.trim();
    if (!value) return;
    inputEl.value = "";
    void sendMessage(value, { fromInput: true, inputWas: value });
  });

  window.addEventListener("beforeunload", () => {
    cancelRecognition();
    cancelSpeech();
  });

  return {
    update(project) {
      const nextId = project?.id || null;
      if (nextId !== currentProjectId) {
        cancelSpeech();
        cancelRecognition();
        setLocal("", "");
        lastTranscriptKey = "";
        currentProjectId = nextId;
        if (inputEl) inputEl.value = "";
      }
      projectSnapshot = project || null;
      render();
    },
    handleEvent(ev) {
      if (!ev || !ev.kind) return;
      if (ev.projectId && currentProjectId && ev.projectId !== currentProjectId) return;
      if (ev.kind === "reset") {
        cancelSpeech();
        cancelRecognition();
        setLocal("", "");
        render();
        return;
      }
      if (ev.kind !== "voice") return;
      if (ev.phase === "thinking") {
        cancelSpeech();
        setLocal("", "");
      } else if (ev.phase === "reply") {
        setLocal("", "");
        if (ttsEnabled) speak(ev.text, ev.agent);
      } else if (ev.phase === "error") {
        setLocal(`No pudo responder: ${ev.error || "error desconocido"}`, "error");
      } else if (ev.phase === "cancelled") {
        cancelSpeech();
        setLocal("Respuesta detenida.", "info");
      } else if (ev.phase === "meeting-started") {
        setLocal("", "");
      } else if (ev.phase === "meeting-ended") {
        cancelSpeech();
        cancelRecognition();
        setLocal(
          ev.reason === "idle"
            ? "La reunión por voz terminó por inactividad; el equipo vuelve a sus escritorios."
            : "Terminaste la reunión por voz; el equipo vuelve a sus escritorios.",
          "info",
        );
      } else if (ev.phase === "reset") {
        cancelSpeech();
        cancelRecognition();
        setLocal("", "");
      }
      render();
    },
    focus() {
      try {
        root.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch {
        /* ignore */
      }
      root.classList.add("is-flash");
      window.setTimeout(() => root.classList.remove("is-flash"), 1300);
      if (!micBtn.disabled) {
        try {
          micBtn.focus({ preventScroll: true });
        } catch {
          micBtn.focus();
        }
      }
    },
  };
}
