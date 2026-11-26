import { Compass, Film, Layers, Sparkles, Sun, Volume2, VolumeX } from "lucide-react";
import {
  CutawayMode,
  QualityPreset,
  TimeMode,
  useExperienceStore,
} from "../state/useExperienceStore";
import { spatialAudio } from "../audio/SpatialForestAudio";

export function AtmosphereAndModeDock() {
  const exploreMode = useExperienceStore((s) => s.exploreMode);
  const cutawayMode = useExperienceStore((s) => s.cutawayMode);
  const timeMode = useExperienceStore((s) => s.timeMode);
  const audioEnabled = useExperienceStore((s) => s.audioEnabled);
  const qualityPreset = useExperienceStore((s) => s.qualityPreset);

  const setExploreMode = useExperienceStore((s) => s.setExploreMode);
  const setCutawayMode = useExperienceStore((s) => s.setCutawayMode);
  const setTimeMode = useExperienceStore((s) => s.setTimeMode);
  const setAudioEnabled = useExperienceStore((s) => s.setAudioEnabled);
  const setQualityPreset = useExperienceStore((s) => s.setQualityPreset);
  const setSelectedHotspotId = useExperienceStore((s) => s.setSelectedHotspotId);

  const toggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    if (next) {
      spatialAudio.start();
    } else {
      spatialAudio.stop();
    }
  };

  const cutawayOptions: Array<{ id: CutawayMode; label: string }> = [
    { id: "standard", label: "Nguyên bản" },
    { id: "roof-cutaway", label: "Bóc mái" },
    { id: "blueprint", label: "X-Ray" },
  ];

  const timeOptions: Array<{ id: TimeMode; label: string }> = [
    { id: "scroll", label: "Tự động" },
    { id: "dawn", label: "Sớm" },
    { id: "noon", label: "Trưa" },
    { id: "golden", label: "Chiều" },
    { id: "twilight", label: "Đêm" },
  ];

  const cycleQuality = () => {
    const order: QualityPreset[] = ["auto", "ultra", "balanced", "eco"];
    const next = order[(order.indexOf(qualityPreset) + 1) % order.length];
    setQualityPreset(next);
  };

  const qualityLabel =
    qualityPreset === "ultra"
      ? "Ultra"
      : qualityPreset === "balanced"
        ? "Mượt"
        : qualityPreset === "eco"
          ? "Mát máy"
          : "Tự động";

  return (
    <div className="pointer-events-auto fixed bottom-3 left-1/2 z-30 flex max-w-[97vw] -translate-x-1/2 flex-nowrap items-center justify-center gap-1 rounded-full px-2 py-1.5 hud-glass-strong sm:bottom-6 sm:gap-2 sm:px-3.5 sm:py-2">
      {/* Camera Mode: Cinema Scroll vs Free Orbit */}
      <div className="flex shrink-0 items-center rounded-full bg-[#090D0B]/70 p-0.5">
        <button
          type="button"
          onClick={() => {
            setSelectedHotspotId(null);
            setExploreMode("cinema");
          }}
          className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-medium transition sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
            exploreMode === "cinema"
              ? "bg-[#C8A472] text-[#090D0B]"
              : "text-[#8A968D] hover:text-[#ECE8DF]"
          }`}
        >
          <Film className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          <span>Cuộn</span>
          <span className="hidden sm:inline">Phim</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedHotspotId(null);
            setExploreMode("explore");
          }}
          className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-medium transition sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
            exploreMode === "explore"
              ? "bg-[#C8A472] text-[#090D0B]"
              : "text-[#8A968D] hover:text-[#ECE8DF]"
          }`}
        >
          <Compass className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          <span>Tự Do</span>
        </button>
      </div>

      <span className="hidden h-5 w-px shrink-0 bg-[#ECE8DF]/12 sm:block" />

      {/* Architectural Cutaway / X-Ray */}
      <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#090D0B]/70 p-0.5">
        <Layers className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#8A968D] md:block" />
        {cutawayOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              spatialAudio.playUiCue("mode");
              setCutawayMode(opt.id);
            }}
            className={`whitespace-nowrap rounded-full px-1.5 py-1 text-[10.5px] font-medium transition sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
              cutawayMode === opt.id
                ? "bg-[#ECE8DF]/18 text-[#ECE8DF]"
                : "text-[#8A968D] hover:text-[#ECE8DF]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <span className="hidden h-5 w-px bg-[#ECE8DF]/12 sm:block" />

      {/* Time of Day Scrubber */}
      <div className="hidden items-center gap-0.5 rounded-full bg-[#090D0B]/70 p-0.5 md:flex">
        <Sun className="ml-2 mr-1 h-3.5 w-3.5 text-[#C8A472]" />
        {timeOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTimeMode(opt.id)}
            className={`rounded-full px-2 py-1.5 text-[11px] font-medium transition ${
              timeMode === opt.id
                ? "bg-[#C8A472]/25 text-[#ECE8DF]"
                : "text-[#8A968D] hover:text-[#ECE8DF]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Spatial Forest Audio & Graphics Quality */}
      <button
        type="button"
        onClick={toggleAudio}
        title="Âm thanh Rừng & Hồ bơi"
        className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
          audioEnabled
            ? "border-[#C8A472]/60 bg-[#C8A472]/20 text-[#C8A472]"
            : "border-[#ECE8DF]/12 bg-[#090D0B]/60 text-[#8A968D] hover:text-[#ECE8DF]"
        }`}
      >
        {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
      </button>

      <button
        type="button"
        onClick={cycleQuality}
        title={`Chế độ đồ họa & hiệu năng: ${qualityLabel}`}
        className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#ECE8DF]/12 bg-[#090D0B]/60 px-2.5 py-1.5 text-[11px] text-[#8A968D] transition hover:text-[#ECE8DF] sm:flex"
      >
        <Sparkles className="h-3 w-3 text-[#C8A472]" />
        <span>{qualityLabel}</span>
      </button>
    </div>
  );
}
