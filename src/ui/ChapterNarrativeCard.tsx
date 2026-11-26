import { useEffect, useRef } from "react";
import { CHAPTERS } from "../data/chapters";
import { telemetry, useExperienceStore } from "../state/useExperienceStore";

export function ChapterNarrativeCard() {
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const exploreMode = useExperienceStore((s) => s.exploreMode);
  const selectedHotspotId = useExperienceStore((s) => s.selectedHotspotId);

  const chapter = CHAPTERS[activeChapter] ?? CHAPTERS[0];
  const coordRef = useRef<HTMLSpanElement>(null);

  // Update live coordinates & altitude without triggering React re-renders
  useEffect(() => {
    let rafId = 0;
    let lastText = "";
    const tick = () => {
      if (!document.hidden && coordRef.current) {
        const [x, y, z] = telemetry.cameraPos;
        const pct = Math.round(telemetry.scrollProgress * 100);
        const nextText = `X ${x.toFixed(1)} · Y ${(1420 + y).toFixed(1)}m · Z ${z.toFixed(1)} · ${pct}%`;
        if (nextText !== lastText) {
          coordRef.current.textContent = nextText;
          lastText = nextText;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (selectedHotspotId) return null;

  return (
    <aside className="pointer-events-none fixed bottom-20 left-4 right-4 z-20 max-w-md sm:bottom-24 sm:left-8 sm:right-auto">
      <div className="rounded-2xl p-4 sm:p-5 hud-glass transition-all duration-500">
        <div className="flex items-center justify-between gap-4 text-[11px] text-[#8A968D]">
          <span className="font-mono text-[#C8A472]">
            Chương {chapter.indexLabel} / 06
          </span>
          <span>{chapter.metricLabel}</span>
        </div>

        <h2 className="mt-2 font-serif text-2xl font-medium leading-tight text-[#ECE8DF] sm:text-3xl">
          {chapter.title}
        </h2>

        <p className="mt-1 text-xs font-medium text-[#C8A472]/90">
          {chapter.architecturalTag}
        </p>

        <p className="mt-2.5 text-xs leading-relaxed text-[#ECE8DF]/80">
          {chapter.description}
        </p>

        <div className="mt-3.5 flex items-center justify-between border-t border-[#ECE8DF]/10 pt-2.5 text-[10px] text-[#8A968D]">
          <span ref={coordRef} className="font-mono">
            X 0.0 · Y 1420.0m · Z 0.0 · 0%
          </span>
          <span>{exploreMode === "explore" ? "Tự do xoay" : "Cuộn để di chuyển"}</span>
        </div>
      </div>
    </aside>
  );
}
