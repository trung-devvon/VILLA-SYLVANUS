import { useExperienceStore } from "../state/useExperienceStore";

export function LoadingCurtain() {
  const sceneReady = useExperienceStore((s) => s.sceneReady);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090D0B] transition-opacity duration-1000 ${
        sceneReady ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <p className="text-xs tracking-[0.3em] text-[#8A968D]">
        Kiến trúc Độc bản Giữa Đại ngàn
      </p>
      <h1 className="mt-3 font-serif text-4xl font-normal tracking-wide text-[#ECE8DF] sm:text-5xl">
        Villa Sylvanus
      </h1>
      <div className="mt-6 h-px w-44 overflow-hidden bg-[#ECE8DF]/15">
        <div className="h-full w-1/2 animate-pulse bg-[#C8A472]" />
      </div>
    </div>
  );
}
