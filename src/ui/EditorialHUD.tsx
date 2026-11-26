import { CHAPTERS } from "../data/chapters";
import { useExperienceStore } from "../state/useExperienceStore";
import { spatialAudio } from "../audio/SpatialForestAudio";
import { ChapterNarrativeCard } from "./ChapterNarrativeCard";
import { FloorplanRadar } from "./FloorplanRadar";
import { AtmosphereAndModeDock } from "./AtmosphereAndModeDock";
import { HotspotOverlayPins } from "../scene/villa/ArchitecturalHotspots";
import { PrivateViewingDrawer } from "./PrivateViewingDrawer";

export function EditorialHUD() {
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const jumpToProgress = useExperienceStore((s) => s.jumpToProgress);
  const setViewingDrawerOpen = useExperienceStore((s) => s.setViewingDrawerOpen);
  const setSpecsOpen = useExperienceStore((s) => s.setSpecsOpen);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Top Architectural Header with subtle sky-contrast scrim */}
      <header className="flex items-start justify-between bg-gradient-to-b from-[#090D0B]/75 via-[#090D0B]/30 to-transparent px-5 pt-5 pb-8 sm:px-8 sm:pt-6">
        <div className="pointer-events-auto drop-shadow-[0_2px_10px_rgba(9,13,11,0.9)]">
          <p className="text-[11px] font-medium text-[#C8A472]">
            Bất động sản Rừng Nguyên sinh
          </p>
          <h1 className="font-serif text-2xl font-normal tracking-wide text-[#ECE8DF] sm:text-3xl">
            Villa Sylvanus
          </h1>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSpecsOpen(true)}
            className="hidden rounded-full border border-[#ECE8DF]/25 bg-[#090D0B]/55 px-4 py-2 text-xs font-medium text-[#ECE8DF]/95 backdrop-blur-md transition hover:border-[#C8A472]/60 sm:inline-block"
          >
            Hồ sơ Kỹ thuật
          </button>
          <button
            type="button"
            onClick={() => setViewingDrawerOpen(true)}
            className="rounded-full bg-[#C8A472] px-4 py-2 text-xs font-semibold text-[#090D0B] shadow-lg transition hover:bg-[#d8b88a]"
          >
            Đặt lịch Tham quan
          </button>
        </div>
      </header>

      {/* Left Edge Sequential Chapter Rail */}
      <nav
        aria-label="Hành trình kiến trúc"
        className="pointer-events-auto fixed top-1/2 left-4 hidden -translate-y-1/2 flex-col gap-2.5 sm:left-8 md:flex"
      >
        {CHAPTERS.map((ch) => {
          const active = ch.id === activeChapter;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                spatialAudio.playUiCue("chapter");
                jumpToProgress(ch.snapProgress);
              }}
              className={`group flex items-center gap-2.5 rounded-full py-1 pr-3 text-left transition-all focus:outline-none ${
                active ? "bg-[#090D0B]/55 backdrop-blur-md pl-1.5" : "pl-0"
              }`}
            >
              <span
                className={`h-px transition-all duration-300 ${
                  active
                    ? "w-6 bg-[#C8A472]"
                    : "w-3 bg-[#ECE8DF]/35 group-hover:w-5 group-hover:bg-[#ECE8DF]/75"
                }`}
              />
              <span
                className={`font-mono text-[11px] drop-shadow-[0_1px_4px_rgba(9,13,11,0.9)] transition-colors ${
                  active
                    ? "text-[#C8A472]"
                    : "text-[#ECE8DF]/70 group-hover:text-[#ECE8DF]"
                }`}
              >
                {ch.indexLabel}
              </span>
              <span
                className={`text-xs drop-shadow-[0_1px_6px_rgba(9,13,11,0.95)] transition-all duration-200 ${
                  active
                    ? "translate-x-0 text-[#ECE8DF] opacity-100"
                    : "-translate-x-1 text-[#ECE8DF]/80 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                }`}
              >
                {ch.title}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Projected 3D Architectural Hotspots */}
      <HotspotOverlayPins />

      {/* Current Chapter Narrative + Live Telemetry */}
      <ChapterNarrativeCard />

      {/* Live 2D Floorplan Radar */}
      <FloorplanRadar />

      {/* Bottom Studio Control Dock */}
      <AtmosphereAndModeDock />

      {/* Viewing Booking & Architectural Dossier Drawer */}
      <PrivateViewingDrawer />
    </div>
  );
}
