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

const MALE_VOICE_NAMES = new Set(
  (
    "pablo jorge gonzalo alonso sebastian alvaro raul diego carlos andres manuel emilio victor mateo tomas marcelo lorenzo luis " +
    "alex javier roberto mario rodrigo federico juan david mark george james daniel ryan christopher eric roger andrew brian"
  ).split(" "),
);
const FEMALE_VOICE_NAMES = new Set(
  (
    "helena laura paola dalia salome paloma elvira ximena elena sofia catalina maria belkys ramona andrea karla yolanda " +
    "margarita camila karina tania lorena valentina teresa marta sabina zira aria jenny michelle ana lucia linda sonia clara emma"
  ).split(" "),
);

function normalizeWords(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z]+/)
    .filter(Boolean);
}

/** Deduce el género de una voz del navegador por su nombre (Pablo, Paola, Helena...). */
function detectVoiceGender(name) {
  let male = false;
  let female = false;
  for (const word of normalizeWords(name)) {
    if (MALE_VOICE_NAMES.has(word)) male = true;
    if (FEMALE_VOICE_NAMES.has(word)) female = true;
  }
  if (male && !female) return "male";
  if (female && !male) return "female";
  return null;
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
    // respeta el género del agente: un agente hombre nunca usa una voz femenina (y viceversa)
    const desiredGender = byId.get(agent)?.gender || null;
    let pool = ranked;
    if (desiredGender) {
      const matching = ranked.filter((entry) => detectVoiceGender(entry.voice.name) === desiredGender);
      if (matching.length) pool = matching;
    }
    const bestScore = pool[0].score;
    // si hay varias voces del mismo nivel (p. ej. Helena y Laura), cada agente usa una distinta
    const tier = bestScore <= 1 ? pool.filter((entry) => entry.score === bestScore) : pool.slice(0, 3);
    return (tier[hashForAgent(agent) % tier.length] || pool[0]).voice;
  }

  let pendingSpeech = null;
  let currentAudio = null;

  function stopAudioElement() {
    if (!currentAudio) return;
    const audio = currentAudio;
    currentAudio = null;
    try {
      audio.pause();
      audio.removeAttribute("src");
      audio.load?.();
    } catch {
      /* ignore */
    }
  }

  function cancelSpeech() {
    if (pendingSpeech) {
      clearTimeout(pendingSpeech.timer);
      pendingSpeech = null;
    }
    stopAudioElement();
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }

  function speakWithBrowser(text, agent) {
    if (!ttsEnabled) return;
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
    const clean = cleanForSpeech(text);
    if (!clean) return;
    const synth = window.speechSynthesis;
    try {
      synth.cancel();
    } catch {
      /* ignore */
    }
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

  function playAudioReply(url, fallbackText, agent) {
    stopAudioElement();
    let started = false;
    let audio;
    try {
      audio = new Audio(url);
    } catch {
      speakWithBrowser(fallbackText, agent);
      return;
    }
    currentAudio = audio;
    const fallback = () => {
      if (currentAudio === audio) currentAudio = null;
      if (!started) {
        started = true;
        speakWithBrowser(fallbackText, agent);
      }
    };
    audio.addEventListener("playing", () => {
      started = true;
    });
    audio.addEventListener("ended", () => {
      if (currentAudio === audio) currentAudio = null;
    });
    audio.addEventListener("error", fallback, { once: true });
    const promise = audio.play();
    if (promise && typeof promise.catch === "function") promise.catch(fallback);
  }

  function queueReplySpeech(ev) {
    if (!ttsEnabled) return;
    const text = String(ev.text || "");
    const agent = ev.agent || "orchestrator";
    cancelSpeech();
    const entry = { replyT: ev.t, agent, text, timer: null, settled: false };
    pendingSpeech = entry;
    // si el audio neuronal no llega a tiempo (o falla), se usa la voz del navegador
    entry.timer = setTimeout(() => {
      if (pendingSpeech !== entry || entry.settled) return;
      entry.settled = true;
      pendingSpeech = null;
      speakWithBrowser(text, agent);
    }, 3200);
  }

  function handleReplyAudio(ev) {
    if (!ttsEnabled) return;
    const entry = pendingSpeech;
    if (!entry || entry.settled) return;
    if (ev.replyT !== undefined && ev.replyT !== entry.replyT) return;
    entry.settled = true;
    clearTimeout(entry.timer);
    pendingSpeech = null;
    if (!ev.ok || !ev.url) {
      speakWithBrowser(entry.text, entry.agent);
      return;
    }
    playAudioReply(ev.url, entry.text, entry.agent);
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
        body: JSON.stringify({ projectId: currentProjectId, text: message, agent: selectedAgent, tts: ttsEnabled }),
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
      const emptyRow = document.createElement("tr");
      emptyRow.className = "voice-row voice-row--empty";
      const cell = document.createElement("td");
      cell.colSpan = 3;
      cell.className = "voice-empty";
      cell.textContent = "Aún no hay mensajes en esta reunión.";
      emptyRow.append(cell);
      transcriptEl.append(emptyRow);
      return;
    }
    const row = (who, text, time, kind, color) => {
      const tr = document.createElement("tr");
      tr.className = `voice-row voice-row--${kind}`;
      tr.style.setProperty("--voice-color", color);
      const whoCell = document.createElement("td");
      whoCell.className = "voice-cell voice-cell-who";
      const dot = document.createElement("span");
      dot.className = "voice-dot";
      const name = document.createElement("span");
      name.className = "voice-name";
      name.textContent = who;
      whoCell.append(dot, name);
      const textCell = document.createElement("td");
      textCell.className = "voice-cell voice-cell-text";
      textCell.textContent = text;
      const timeCell = document.createElement("td");
      timeCell.className = "voice-cell voice-cell-time";
      timeCell.textContent = time;
      tr.append(whoCell, textCell, timeCell);
      return tr;
    };
    for (const entry of lines) {
      const isUser = entry.role === "user";
      const who = isUser ? "Tú" : labelFor(entry.agent);
      const color = isUser ? "#38bdf8" : colorFor(entry.agent);
      transcriptEl.append(row(who, isUser ? `🎤 ${entry.text}` : entry.text, formatClock(entry.t), isUser ? "user" : "agent", color));
    }
    if (pending) {
      const isAuto = pending.agent === AUTO_AGENT;
      const who = isAuto ? "Equipo" : labelFor(pending.agent);
      const color = isAuto ? "#2563eb" : colorFor(pending.agent);
      const tr = row(who, "Está pensando su respuesta…", "…", "pending", color);
      transcriptEl.append(tr);
    }
    const wrap = transcriptEl.closest(".voice-table-wrap");
    if (wrap) wrap.scrollTop = wrap.scrollHeight;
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
        queueReplySpeech(ev);
      } else if (ev.phase === "audio") {
        handleReplyAudio(ev);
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
