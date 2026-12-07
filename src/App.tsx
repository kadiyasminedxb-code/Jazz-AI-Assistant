import { useEffect, useState } from "react";
import { Download, FileText, X } from "lucide-react";
import { JazzVoiceStudio } from "./components/JazzVoiceStudio";
import { LANGUAGE_OPTIONS, YASMINE_PROFILE } from "./data/yasmineProfile";
import { useJazzLive } from "./hooks/useJazzLive";

export default function App() {
  const jazz = useJazzLive();
  const [showCvModal, setShowCvModal] = useState(false);

  useEffect(() => {
    if (!showCvModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowCvModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCvModal]);

  const handlePrimaryCta = () => {
    const studioElement = document.getElementById("voice-studio");
    studioElement?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (jazz.status === "live" || jazz.status === "connecting") {
      jazz.stopLiveSession();
    } else {
      jazz.startLiveSession();
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col text-ink">
      {/* Top Bar Contract: strictly 3 zones */}
      <header className="sticky top-0 z-30 bg-obsidian/80 backdrop-blur-xl border-b border-violet-glow/15">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ember"
          >
            {YASMINE_PROFILE.name}
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted"
          >
            <a
              href="#assistant"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              Assistant
            </a>
            <a
              href="#experience"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              Experience
            </a>
            <a
              href="#education"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              Education
            </a>
            <a
              href="#capabilities"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              Skills
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-4 py-2 text-xs sm:text-sm font-medium rounded-xl bg-ember text-white hover:bg-ember-hover transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              {jazz.status === "live"
                ? "End Session"
                : jazz.status === "connecting"
                  ? "Connecting…"
                  : "Speak with Jazz"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Centered Hero & Live Voice Studio */}
        <section
          id="assistant"
          className="max-w-5xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-16 text-center"
        >
          <div className="max-w-2xl mx-auto flex flex-col items-center space-y-5">
            <h1
              className="font-display font-medium text-ink leading-[1.06] tracking-tight"
              style={{
                fontSize: "clamp(2.5rem, 4.6vw, 3.85rem)",
                textWrap: "balance",
              }}
            >
              Meet Jazz.
            </h1>

            <p className="text-[15px] sm:text-base leading-relaxed text-ink-muted">
              Yasmine Kadi’s assistant · Business Development Alternance (Paris &amp; Dubai)
            </p>

            {/* Unified Language Switcher */}
            <div
              role="group"
              aria-label="Conversation language"
              className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-obsidian-surface/95 border border-violet-glow/20 rounded-2xl"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = jazz.language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => jazz.selectLanguage(opt.code)}
                    className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember ${
                      active
                        ? "bg-ember text-white"
                        : "text-ink-muted hover:text-ink hover:bg-violet-deep/50"
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Centered Voice Studio */}
          <div id="voice-studio" className="mt-9">
            <JazzVoiceStudio
              status={jazz.status}
              errorMessage={jazz.errorMessage}
              language={jazz.language}
              isMuted={jazz.isMuted}
              isJazzSpeaking={jazz.isJazzSpeaking}
              isSendingText={jazz.isSendingText}
              voices={jazz.voices}
              selectedVoice={jazz.selectedVoice}
              messages={jazz.messages}
              onSelectVoice={jazz.setSelectedVoice}
              onStartVoice={() => jazz.startLiveSession()}
              onStopVoice={jazz.stopLiveSession}
              onToggleMute={jazz.toggleMute}
              onInterrupt={jazz.stopAllPlayback}
              onSendText={jazz.sendTextMessage}
              getAudioLevels={jazz.getAudioLevels}
            />
          </div>

          {/* Compact CV Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setShowCvModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl border border-violet-glow/25 bg-obsidian-surface text-ink hover:bg-violet-deep/55 transition-colors whitespace-nowrap shrink-0 min-h-[42px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              <FileText className="w-4 h-4 text-ember" />
              <span>View CV</span>
            </button>

            <a
              href={YASMINE_PROFILE.cvUrl}
              download="CV_Yasmine_Kadi.pdf"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </a>
          </div>

          {/* Minimalist 4-Column Highlights */}
          <div className="mt-14 pt-10 border-t border-violet-glow/15 grid grid-cols-2 lg:grid-cols-4 gap-5 text-center">
            {YASMINE_PROFILE.highlights.map((item) => (
              <div
                key={item.label}
                className="bg-obsidian-surface/85 border border-violet-glow/18 rounded-2xl p-5 space-y-1"
              >
                <p className="font-display text-3xl sm:text-4xl font-medium text-ink tabular-nums">
                  {item.figure}
                </p>
                <p className="text-xs font-medium text-ink-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Simplified Experience Section */}
        <section
          id="experience"
          className="max-w-4xl mx-auto px-6 py-12 border-t border-violet-glow/15 text-center"
        >
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink mb-8">
            Experience
          </h2>

          <div className="space-y-5">
            {YASMINE_PROFILE.experiences.map((exp) => (
              <article
                key={`${exp.company}-${exp.period}`}
                className="bg-obsidian-surface/85 border border-violet-glow/18 rounded-3xl p-6 sm:p-7 space-y-3 text-center"
              >
                <p className="font-mono text-xs text-ink-muted tabular-nums">
                  {exp.company}
                  <span aria-hidden="true"> · </span>
                  {exp.location}
                  <span aria-hidden="true"> · </span>
                  {exp.period}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-medium text-ink">
                  {exp.role}
                </h3>
                <ul className="space-y-1.5 text-sm leading-relaxed text-ink-muted max-w-2xl mx-auto">
                  {exp.points.slice(0, 2).map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* Simplified Education Section */}
        <section
          id="education"
          className="max-w-5xl mx-auto px-6 py-12 border-t border-violet-glow/15 text-center"
        >
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink mb-8">
            Education
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {YASMINE_PROFILE.education.map((edu) => (
              <article
                key={edu.school}
                className="bg-obsidian-surface/85 border border-violet-glow/18 rounded-3xl p-6 space-y-2 text-center flex flex-col items-center justify-center"
              >
                <p className="font-mono text-xs text-ink-muted tabular-nums">
                  {edu.location}
                  <span aria-hidden="true"> · </span>
                  {edu.period}
                </p>
                <h3 className="font-display text-lg font-medium text-ink leading-snug">
                  {edu.degree}
                </h3>
                <p className="text-xs font-medium text-ember">{edu.school}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Simplified Skills & Languages Section */}
        <section
          id="capabilities"
          className="max-w-5xl mx-auto px-6 py-12 border-t border-violet-glow/15 text-center"
        >
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink mb-8">
            Languages &amp; Skills
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-obsidian-surface/85 border border-violet-glow/18 rounded-3xl p-6 space-y-3">
              <h3 className="text-sm font-semibold text-ink">Languages</h3>
              <dl className="space-y-2 text-xs">
                {LANGUAGE_OPTIONS.map((lang) => (
                  <div
                    key={lang.code}
                    className="flex items-center justify-center gap-2 text-ink-muted"
                  >
                    <dt className="font-medium text-ink">{lang.nativeLabel}</dt>
                    <span aria-hidden="true">·</span>
                    <dd>{lang.proficiency}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="bg-obsidian-surface/85 border border-violet-glow/18 rounded-3xl p-6 space-y-3">
              <h3 className="text-sm font-semibold text-ink">Tools</h3>
              <dl className="space-y-2.5 text-xs">
                {YASMINE_PROFILE.technicalSkills.map((skill) => (
                  <div key={skill.group} className="space-y-0.5">
                    <dt className="font-medium text-ember">{skill.group}</dt>
                    <dd className="text-ink-muted">{skill.items}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="bg-obsidian-surface/85 border border-violet-glow/18 rounded-3xl p-6 space-y-3">
              <h3 className="text-sm font-semibold text-ink">Strengths</h3>
              <p className="text-xs leading-relaxed text-ink-muted">
                {YASMINE_PROFILE.softSkills.join(" · ")}
              </p>
              <p className="pt-2 border-t border-violet-glow/15 text-xs leading-relaxed text-ink-muted">
                {YASMINE_PROFILE.interests.join(" · ")}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Centered Footer */}
      <footer className="border-t border-violet-glow/15 bg-obsidian-surface/60">
        <div className="max-w-5xl mx-auto px-6 py-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-ink-muted text-center">
          <span className="font-medium text-ink">{YASMINE_PROFILE.name}</span>
          <span aria-hidden="true">·</span>
          <a
            href={`mailto:${YASMINE_PROFILE.email}`}
            className="hover:text-ink transition-colors"
          >
            {YASMINE_PROFILE.email}
          </a>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{YASMINE_PROFILE.phone}</span>
          <span aria-hidden="true">·</span>
          <a
            href={YASMINE_PROFILE.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink transition-colors"
          >
            LinkedIn
          </a>
        </div>
      </footer>

      {/* In-Page CV Dossier Modal */}
      {showCvModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Yasmine Kadi CV Dossier"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
        >
          <div className="bg-obsidian-surface border border-violet-glow/25 rounded-3xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-violet-glow/15 flex items-center justify-between gap-4 bg-obsidian-elevated">
              <div>
                <h2 className="font-display text-xl font-medium text-ink">
                  Yasmine Kadi — CV
                </h2>
                <p className="text-xs text-ink-muted">
                  {YASMINE_PROFILE.apprenticeshipRhythm}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={YASMINE_PROFILE.cvUrl}
                  download="CV_Yasmine_Kadi.pdf"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-ember text-white hover:bg-ember-hover transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowCvModal(false)}
                  aria-label="Close CV preview"
                  className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              src={YASMINE_PROFILE.cvUrl}
              title="Yasmine Kadi CV PDF"
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
