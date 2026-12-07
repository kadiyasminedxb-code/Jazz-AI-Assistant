import { useEffect, useRef } from "react";
import type { VoiceStatus } from "../hooks/useJazzLive";

interface EtherealAuraProps {
  status: VoiceStatus;
  isJazzSpeaking: boolean;
  isMuted: boolean;
  getAudioLevels: () => { input: number; output: number };
}

export function EtherealAura({
  status,
  isJazzSpeaking,
  isMuted,
  getAudioLevels,
}: EtherealAuraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothOutputRef = useRef(0);
  const smoothInputRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let phase = 0;

    const renderFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetWidth = Math.max(1, Math.floor(rect.width * dpr));
      const targetHeight = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const baseRadius = Math.min(rect.width, rect.height) * 0.25;

      const { input, output } = getAudioLevels();
      smoothOutputRef.current += (output - smoothOutputRef.current) * 0.18;
      smoothInputRef.current += (input - smoothInputRef.current) * 0.18;

      const activity =
        status === "live"
          ? Math.max(smoothOutputRef.current, smoothInputRef.current * 0.85, 0.08)
          : status === "connecting"
            ? 0.12
            : 0.03;

      if (!prefersReduced) {
        phase += 0.02 + activity * 0.045;
      }

      // Rich dark violet & ember ambient halo
      const haloRadius = baseRadius * (2.05 + activity * 0.85);
      const radial = ctx.createRadialGradient(cx, cy, baseRadius * 0.15, cx, cy, haloRadius);
      radial.addColorStop(0, "rgba(216, 75, 36, 0.34)");
      radial.addColorStop(0.4, "rgba(116, 62, 206, 0.42)");
      radial.addColorStop(0.75, "rgba(62, 28, 122, 0.22)");
      radial.addColorStop(1, "rgba(8, 5, 16, 0)");

      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Smooth harmonic rings
      const ringCount = 3;
      for (let r = 0; r < ringCount; r++) {
        const ringBase = baseRadius * (0.94 + r * 0.27);
        const harmonicAmp =
          prefersReduced
            ? 0
            : (r === 0 ? 3.5 : r === 1 ? 6 : 8.5) * (0.35 + activity * 4);

        ctx.beginPath();
        const steps = 108;
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const wave1 = Math.sin(theta * (3 + r) + phase * (1 + r * 0.35));
          const wave2 = Math.cos(theta * (2 + r) - phase * 0.85);
          const radius = ringBase + (wave1 * 0.6 + wave2 * 0.4) * harmonicAmp;
          const x = cx + Math.cos(theta) * radius;
          const y = cy + Math.sin(theta) * radius;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        const alpha =
          status === "live"
            ? isJazzSpeaking
              ? 0.68 - r * 0.14
              : 0.46 - r * 0.1
            : 0.34 - r * 0.06;

        ctx.strokeStyle =
          r === 0
            ? `rgba(220, 79, 40, ${alpha})`
            : r === 1
              ? `rgba(154, 102, 240, ${alpha})`
              : `rgba(114, 62, 198, ${alpha})`;
        ctx.lineWidth = r === 0 ? 1.6 : 1.15;
        ctx.stroke();
      }

      // Luminous dark-violet & ember core
      const coreScale = 1 + (prefersReduced ? 0 : Math.sin(phase * 1.4) * 0.03 + activity * 0.15);
      const coreRadius = baseRadius * 0.56 * coreScale;
      const coreGrad = ctx.createRadialGradient(
        cx - coreRadius * 0.22,
        cy - coreRadius * 0.25,
        coreRadius * 0.08,
        cx,
        cy,
        coreRadius
      );
      coreGrad.addColorStop(0, "rgba(228, 86, 44, 0.84)");
      coreGrad.addColorStop(0.55, "rgba(108, 54, 196, 0.88)");
      coreGrad.addColorStop(1, "rgba(24, 14, 46, 0.96)");

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(182, 146, 246, 0.26)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [getAudioLevels, isJazzSpeaking, isMuted, status]);

  const statusCaption =
    status === "connecting"
      ? "Connecting…"
      : status === "live"
        ? isJazzSpeaking
          ? "Speaking"
          : isMuted
            ? "Muted"
            : "Listening"
        : "Voice & Text Ready";

  return (
    <div className="relative flex flex-col items-center justify-center py-1">
      <canvas
        ref={canvasRef}
        className="w-full h-40 sm:h-48 block"
        aria-label="Jazz acoustic resonance visualization"
      />
      <p className="text-xs tracking-wide text-ink-muted text-center">
        {statusCaption}
      </p>
    </div>
  );
}
