import { useCallback, useEffect, useRef, useState } from "react";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "../data/yasmineProfile";

export type VoiceStatus = "idle" | "connecting" | "live" | "error";

export interface TranscriptEntry {
  id: string;
  speaker: "user" | "jazz";
  text: string;
  mode: "voice" | "text";
  isPartial?: boolean;
}

export interface FemaleVoiceOption {
  id: string;
  displayName: string;
  description: string;
  accent: string;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const length = binary.length;
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

function computeRmsFromAnalyser(analyser: AnalyserNode | null, scratch: Uint8Array<ArrayBuffer>): number {
  if (!analyser) return 0;
  analyser.getByteTimeDomainData(scratch);
  let sum = 0;
  for (let i = 0; i < scratch.length; i++) {
    const normalized = (scratch[i] - 128) / 128;
    sum += normalized * normalized;
  }
  return Math.min(1, Math.sqrt(sum / scratch.length) * 3.2);
}

export function useJazzLive() {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [isMuted, setIsMuted] = useState(false);
  const [isJazzSpeaking, setIsJazzSpeaking] = useState(false);
  const [isSendingText, setIsSendingText] = useState(false);
  const [voices, setVoices] = useState<FemaleVoiceOption[]>([
    { id: "Kore", displayName: "Kore", description: "Clear, poised female voice", accent: "" },
    { id: "Aoede", displayName: "Aoede", description: "Warm, articulate female voice", accent: "" },
    { id: "Zephyr", displayName: "Zephyr", description: "Bright, conversational female voice", accent: "" },
  ]);
  const [selectedVoice, setSelectedVoice] = useState<string>("Kore");
  const [messages, setMessages] = useState<TranscriptEntry[]>([
    {
      id: "welcome-jazz",
      speaker: "jazz",
      text: "Hello, I'm Jazz. Speak or write in English, French, Arabic, or Korean.",
      mode: "text",
    },
  ]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const statusRef = useRef<VoiceStatus>("idle");
  const languageRef = useRef<SupportedLanguage>("en");
  const activeUserTurnIdRef = useRef<string | null>(null);
  const activeJazzTurnIdRef = useRef<string | null>(null);
  const inputScratchRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(new ArrayBuffer(128)));
  const outputScratchRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(new ArrayBuffer(128)));

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    let active = true;
    fetch("/api/voices")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.voices?.length) return;
        setVoices(data.voices);
        if (data.defaultVoice) {
          setSelectedVoice(data.defaultVoice);
        }
      })
      .catch(() => {
        // Keep curated female fallback list if voices fetch fails
      });
    return () => {
      active = false;
    };
  }, []);

  const stopAllPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsJazzSpeaking(false);
  }, []);

  const cleanupAudioAndSocket = useCallback(() => {
    stopAllPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    inputAnalyserRef.current = null;
    outputAnalyserRef.current = null;

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    activeUserTurnIdRef.current = null;
    activeJazzTurnIdRef.current = null;
  }, [stopAllPlayback]);

  useEffect(() => {
    return () => {
      cleanupAudioAndSocket();
    };
  }, [cleanupAudioAndSocket]);

  const appendOrUpdateTranscript = useCallback(
    (speaker: "user" | "jazz", chunk: string) => {
      const trimmed = chunk;
      if (!trimmed) return;

      const ref = speaker === "user" ? activeUserTurnIdRef : activeJazzTurnIdRef;
      if (!ref.current) {
        const newId = `${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        ref.current = newId;
        setMessages((prev) => [
          ...prev,
          { id: newId, speaker, text: trimmed, mode: "voice", isPartial: true },
        ]);
      } else {
        const targetId = ref.current;
        setMessages((prev) =>
          prev.map((m) => (m.id === targetId ? { ...m, text: m.text + trimmed } : m))
        );
      }
    },
    []
  );

  const finalizeTurns = useCallback(() => {
    const userId = activeUserTurnIdRef.current;
    const jazzId = activeJazzTurnIdRef.current;
    activeUserTurnIdRef.current = null;
    activeJazzTurnIdRef.current = null;

    if (userId || jazzId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === userId || m.id === jazzId ? { ...m, isPartial: false } : m
        )
      );
    }
  }, []);

  const playAudioChunk = useCallback((base64Audio: string) => {
    const outputCtx = outputCtxRef.current;
    const analyser = outputAnalyserRef.current;
    if (!outputCtx) return;

    if (outputCtx.state === "suspended") {
      outputCtx.resume().catch(() => {});
    }

    const float32 = pcm16Base64ToFloat32(base64Audio);
    if (float32.length === 0) return;

    const audioBuffer = outputCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(float32), 0);

    const source = outputCtx.createBufferSource();
    source.buffer = audioBuffer;

    if (analyser) {
      source.connect(analyser);
      analyser.connect(outputCtx.destination);
    } else {
      source.connect(outputCtx.destination);
    }

    const startTime = Math.max(outputCtx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setIsJazzSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsJazzSpeaking(false);
      }
    };
  }, []);

  const startLiveSession = useCallback(
    async (overrideLang?: SupportedLanguage) => {
      if (statusRef.current === "connecting" || statusRef.current === "live") {
        return;
      }

      const targetLang = overrideLang ?? languageRef.current;
      if (overrideLang) {
        setLanguage(overrideLang);
      }

      setErrorMessage(null);
      setStatus("connecting");
      setIsMuted(false);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;

        const inputAnalyser = inputCtx.createAnalyser();
        inputAnalyser.fftSize = 128;
        inputAnalyserRef.current = inputAnalyser;
        inputScratchRef.current = new Uint8Array(new ArrayBuffer(inputAnalyser.frequencyBinCount));

        const outputAnalyser = outputCtx.createAnalyser();
        outputAnalyser.fftSize = 128;
        outputAnalyserRef.current = outputAnalyser;
        outputScratchRef.current = new Uint8Array(new ArrayBuffer(outputAnalyser.frequencyBinCount));

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = inputCtx.createGain();
        silentGain.gain.value = 0;

        source.connect(inputAnalyser);
        inputAnalyser.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);
        processorRef.current = processor;

        const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${wsProto}//${window.location.host}/live?lang=${encodeURIComponent(
          targetLang
        )}&voice=${encodeURIComponent(selectedVoice)}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        processor.onaudioprocess = (event) => {
          if (isMutedRef.current) return;
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
          const channelData = event.inputBuffer.getChannelData(0);
          const base64 = float32ToPcm16Base64(channelData);
          wsRef.current.send(JSON.stringify({ type: "audio", audio: base64 }));
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              audio?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === "ready") {
              setStatus("live");
              const langMeta = LANGUAGE_OPTIONS.find((l) => l.code === targetLang);
              if (langMeta) {
                ws.send(JSON.stringify({ type: "text", text: langMeta.greetingPrompt }));
              }
            } else if (msg.type === "audio" && msg.audio) {
              playAudioChunk(msg.audio);
            } else if (msg.type === "inputTranscript" && msg.text) {
              appendOrUpdateTranscript("user", msg.text);
            } else if (msg.type === "outputTranscript" && msg.text) {
              appendOrUpdateTranscript("jazz", msg.text);
            } else if (msg.type === "interrupted") {
              stopAllPlayback();
              finalizeTurns();
            } else if (msg.type === "turnComplete") {
              finalizeTurns();
            } else if (msg.type === "error") {
              setErrorMessage(msg.message || "Voice connection encountered an issue.");
              setStatus("error");
              cleanupAudioAndSocket();
            } else if (msg.type === "closed") {
              if (statusRef.current !== "error") {
                setStatus("idle");
              }
              cleanupAudioAndSocket();
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onerror = () => {
          setErrorMessage("Could not connect to Jazz's live voice service.");
          setStatus("error");
          cleanupAudioAndSocket();
        };

        ws.onclose = () => {
          if (statusRef.current === "live" || statusRef.current === "connecting") {
            setStatus("idle");
          }
          cleanupAudioAndSocket();
        };
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Microphone access is required for live voice conversation. You can still type below."
            : err instanceof Error
              ? err.message
              : "Unable to initialize microphone.";
        setErrorMessage(msg);
        setStatus("error");
        cleanupAudioAndSocket();
      }
    },
    [
      appendOrUpdateTranscript,
      cleanupAudioAndSocket,
      finalizeTurns,
      playAudioChunk,
      selectedVoice,
      stopAllPlayback,
    ]
  );

  const stopLiveSession = useCallback(() => {
    cleanupAudioAndSocket();
    setStatus("idle");
  }, [cleanupAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const selectLanguage = useCallback((nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "language", language: nextLang }));
      const langMeta = LANGUAGE_OPTIONS.find((l) => l.code === nextLang);
      if (langMeta) {
        wsRef.current.send(JSON.stringify({ type: "text", text: langMeta.greetingPrompt }));
      }
    }
  }, []);

  const sendTextMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      setErrorMessage(null);

      const userEntry: TranscriptEntry = {
        id: `user-${Date.now()}`,
        speaker: "user",
        text,
        mode: statusRef.current === "live" ? "voice" : "text",
      };
      setMessages((prev) => [...prev, userEntry]);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text", text }));
        return;
      }

      setIsSendingText(true);
      try {
        const history = messages.slice(-8).map((m) => ({
          role: m.speaker === "user" ? ("user" as const) : ("model" as const),
          text: m.text,
        }));
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, history, language: languageRef.current }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || data.error) {
          throw new Error(data.error || "Unable to reach Jazz right now.");
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `jazz-${Date.now()}`,
            speaker: "jazz",
            text: data.reply || "",
            mode: "text",
          },
        ]);
      } catch (err: unknown) {
        setErrorMessage(err instanceof Error ? err.message : "Unable to reach Jazz.");
      } finally {
        setIsSendingText(false);
      }
    },
    [messages]
  );

  const getAudioLevels = useCallback(() => {
    const input = isMutedRef.current
      ? 0
      : computeRmsFromAnalyser(inputAnalyserRef.current, inputScratchRef.current);
    const output = computeRmsFromAnalyser(outputAnalyserRef.current, outputScratchRef.current);
    return { input, output };
  }, []);

  return {
    status,
    errorMessage,
    language,
    isMuted,
    isJazzSpeaking,
    isSendingText,
    voices,
    selectedVoice,
    messages,
    setSelectedVoice,
    startLiveSession,
    stopLiveSession,
    toggleMute,
    selectLanguage,
    sendTextMessage,
    stopAllPlayback,
    getAudioLevels,
  };
}
