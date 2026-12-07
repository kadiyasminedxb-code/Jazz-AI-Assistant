import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Mic, MicOff, PhoneOff, Send, VolumeX } from "lucide-react";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "../data/yasmineProfile";
import type {
  FemaleVoiceOption,
  TranscriptEntry,
  VoiceStatus,
} from "../hooks/useJazzLive";
import { EtherealAura } from "./EtherealAura";

interface JazzVoiceStudioProps {
  status: VoiceStatus;
  errorMessage: string | null;
  language: SupportedLanguage;
  isMuted: boolean;
  isJazzSpeaking: boolean;
  isSendingText: boolean;
  voices: FemaleVoiceOption[];
  selectedVoice: string;
  messages: TranscriptEntry[];
  onSelectVoice: (voiceId: string) => void;
  onStartVoice: () => void;
  onStopVoice: () => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onSendText: (text: string) => Promise<void>;
  getAudioLevels: () => { input: number; output: number };
}

export function JazzVoiceStudio({
  status,
  errorMessage,
  language,
  isMuted,
  isJazzSpeaking,
  isSendingText,
  voices,
  selectedVoice,
  messages,
  onSelectVoice,
  onStartVoice,
  onStopVoice,
  onToggleMute,
  onInterrupt,
  onSendText,
  getAudioLevels,
}: JazzVoiceStudioProps) {
  const [draft, setDraft] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  const currentLang =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ?? LANGUAGE_OPTIONS[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isSendingText) return;
    const text = draft;
    setDraft("");
    await onSendText(text);
  };

  return (
    <div className="bg-obsidian-surface/90 backdrop-blur-xl border border-violet-glow/20 rounded-3xl p-6 sm:p-8 flex flex-col justify-between w-full max-w-2xl mx-auto shadow-[0_28px_90px_-22px_rgba(92,42,168,0.5)]">
      {/* Compact Centered Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-violet-glow/15">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl font-medium tracking-tight text-ink">
            Jazz
          </h2>
          {status === "live" && (
            <span
              className="inline-block w-2 h-2 rounded-full bg-ember animate-pulse"
              aria-label="Live voice active"
            />
          )}
          <span className="text-xs text-ink-muted">
            {currentLang.nativeLabel}
          </span>
        </div>

        <div>
          <label htmlFor="jazz-voice-select" className="sr-only">
            Voice persona
          </label>
          <select
            id="jazz-voice-select"
            value={selectedVoice}
            disabled={status === "live" || status === "connecting"}
            onChange={(e) => onSelectVoice(e.target.value)}
            className="text-xs text-ink bg-obsidian-elevated border border-violet-glow/25 rounded-xl px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:opacity-60"
            title="Select Jazz's female voice"
          >
            {voices.map((v) => (
              <option key={v.id} value={v.id} className="bg-obsidian text-ink">
                {v.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Acoustic Aura */}
      <EtherealAura
        status={status}
        isJazzSpeaking={isJazzSpeaking}
        isMuted={isMuted}
        getAudioLevels={getAudioLevels}
      />

      {/* Centered Voice Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3 pb-5 border-b border-violet-glow/15">
        {status === "live" || status === "connecting" ? (
          <>
            <button
              type="button"
              onClick={onToggleMute}
              disabled={status === "connecting"}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl border border-violet-glow/25 bg-obsidian-elevated text-ink hover:bg-violet-deep/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember min-h-[40px]"
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            {isJazzSpeaking && (
              <button
                type="button"
                onClick={onInterrupt}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl border border-violet-glow/25 bg-obsidian-elevated text-ink hover:bg-violet-deep/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember min-h-[40px]"
              >
                <VolumeX className="w-4 h-4" />
                <span>Pause</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStopVoice}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-xl bg-violet-deep text-ink hover:bg-violet-deep/80 border border-violet-glow/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember min-h-[40px]"
            >
              <PhoneOff className="w-4 h-4" />
              <span>End</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onStartVoice}
            className="inline-flex items-center gap-2.5 px-6 py-2.5 text-sm font-medium rounded-xl bg-ember text-white hover:bg-ember-hover transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember min-h-[44px]"
          >
            <Mic className="w-4 h-4" />
            <span>Start Voice Conversation</span>
          </button>
        )}
      </div>

      {/* Error Notice */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 px-4 py-2.5 rounded-xl border border-ember/40 bg-ember/15 text-xs text-ink text-center"
        >
          {errorMessage}
        </div>
      )}

      {/* Transcript Log */}
      <div
        className="mt-4 h-40 overflow-y-auto px-1 space-y-2.5 text-sm text-left"
        aria-live="polite"
      >
        {messages.map((entry) => (
          <div
            key={entry.id}
            className={`flex flex-col ${
              entry.speaker === "user" ? "items-end" : "items-start"
            }`}
          >
            <p
              className={`max-w-[85%] px-4 py-2.5 rounded-2xl leading-relaxed text-[13.5px] ${
                entry.speaker === "user"
                  ? "bg-ember text-white"
                  : "bg-obsidian-elevated border border-violet-glow/20 text-ink"
              }`}
              dir="auto"
            >
              {entry.text}
            </p>
          </div>
        ))}
        {isSendingText && (
          <div className="flex flex-col items-start">
            <p className="px-4 py-2 rounded-2xl bg-obsidian-elevated border border-violet-glow/20 text-ink-muted text-xs">
              …
            </p>
          </div>
        )}
        <div ref={transcriptEndRef} />
      </div>

      {/* Streamlined Text Input */}
      <form
        onSubmit={handleSubmit}
        className="mt-4 pt-4 border-t border-violet-glow/15 flex items-center gap-2"
      >
        <label htmlFor="jazz-text-input" className="sr-only">
          Write a message to Jazz
        </label>
        <input
          id="jazz-text-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={currentLang.sampleQuestion}
          className="flex-1 min-w-0 bg-obsidian-elevated border border-violet-glow/25 rounded-xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember min-h-[42px]"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isSendingText}
          aria-label="Send message"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-ember text-white hover:bg-ember-hover disabled:opacity-45 transition-colors min-h-[42px] min-w-[42px] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
