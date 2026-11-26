import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { HOTSPOTS } from "../../data/hotspots";
import { useExperienceStore } from "../../state/useExperienceStore";
import { spatialAudio } from "../../audio/SpatialForestAudio";

// Shared DOM element registry populated by HotspotOverlayPins via ref callbacks
const hotspotButtonRegistry = new Map<string, HTMLButtonElement>();

/**
 * Projects 3D world-space architectural hotspots onto cached DOM refs inside useFrame
 * with zero React re-renders, zero per-frame DOM queries, and zero allocations.
 */
export function HotspotProjector() {
  const { camera, size } = useThree();
  const vec = useMemo(() => new THREE.Vector3(), []);
  const pinRefs = useRef<Map<string, HTMLButtonElement>>(hotspotButtonRegistry);
  const lastPinState = useRef<Map<string, { visible: boolean; transform: string }>>(new Map());

  useFrame(() => {
    const map = pinRefs.current;
    const prevStates = lastPinState.current;

    for (let i = 0; i < HOTSPOTS.length; i++) {
      const hs = HOTSPOTS[i];
      const el = map.get(hs.id);
      if (!el) continue;

      vec.set(hs.position[0], hs.position[1], hs.position[2]);
      const dist = camera.position.distanceTo(vec);
      vec.project(camera);

      // Hide pins behind camera or beyond horizon
      const inFrustum = vec.z > -1 && vec.z < 1 && dist < 44;
      let prev = prevStates.get(hs.id);
      if (!prev) {
        prev = { visible: false, transform: "" };
        prevStates.set(hs.id, prev);
      }

      if (!inFrustum) {
        if (prev.visible) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          prev.visible = false;
        }
        continue;
      }

      const x = (vec.x * 0.5 + 0.5) * size.width;
      const y = (-vec.y * 0.5 + 0.5) * size.height;

      const clampedMargin = 36;
      const inBounds =
        x > clampedMargin &&
        x < size.width - clampedMargin &&
        y > clampedMargin &&
        y < size.height - clampedMargin;

      if (inBounds) {
        const nextTransform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        if (prev.transform !== nextTransform) {
          el.style.transform = nextTransform;
          prev.transform = nextTransform;
        }
        if (!prev.visible) {
          el.style.opacity = "1";
          el.style.pointerEvents = "auto";
          prev.visible = true;
        }
      } else if (prev.visible) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        prev.visible = false;
      }
    }
  });

  return null;
}

export function HotspotOverlayPins() {
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const exploreMode = useExperienceStore((s) => s.exploreMode);
  const selectedHotspotId = useExperienceStore((s) => s.selectedHotspotId);
  const setSelectedHotspotId = useExperienceStore((s) => s.setSelectedHotspotId);
  const setExploreMode = useExperienceStore((s) => s.setExploreMode);

  const selected = HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? null;
  const activePinContainerRef = useRef<HTMLDivElement>(null);
  const pinMapRef = useRef<Map<string, HTMLButtonElement>>(hotspotButtonRegistry);

  const registerPinRef = useCallback(
    (id: string) => (el: HTMLButtonElement | null) => {
      if (el) {
        pinMapRef.current.set(id, el);
      } else {
        pinMapRef.current.delete(id);
      }
    },
    []
  );

  useEffect(() => {
    const map = pinMapRef.current;
    return () => {
      map.clear();
    };
  }, []);

  return (
    <div
      ref={activePinContainerRef}
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {HOTSPOTS.map((hs) => {
        const relevant = exploreMode === "explore" || hs.chapterId === activeChapter;
        const isSelected = hs.id === selectedHotspotId;

        return (
          <button
            key={hs.id}
            ref={registerPinRef(hs.id)}
            id={`hotspot-pin-${hs.id}`}
            type="button"
            onClick={() => {
              spatialAudio.playUiCue("hotspot");
              if (isSelected) {
                setSelectedHotspotId(null);
              } else {
                setSelectedHotspotId(hs.id);
              }
            }}
            style={{
              opacity: 0,
              visibility: relevant || isSelected ? "visible" : "hidden",
            }}
            className="group absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 focus:outline-none"
            aria-label={hs.title}
          >
            <span className="relative flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300 ${
                  isSelected
                    ? "scale-110 border-[#C8A472] bg-[#C8A472] text-[#090D0B]"
                    : "border-[#ECE8DF]/50 bg-[#090D0B]/70 text-[#ECE8DF] group-hover:border-[#C8A472] group-hover:scale-110"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              </span>
              <span
                className={`hidden sm:inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide transition-all duration-200 hud-glass ${
                  isSelected
                    ? "border-[#C8A472]/60 text-[#ECE8DF]"
                    : "text-[#ECE8DF]/85 opacity-85 group-hover:opacity-100"
                }`}
              >
                {hs.title}
              </span>
            </span>
          </button>
        );
      })}

      {/* Architectural Detail Inspection Card placed cleanly in left narrative slot (no FloorplanRadar overlap) */}
      {selected && (
        <div className="pointer-events-auto fixed left-4 right-4 bottom-20 sm:left-8 sm:right-auto sm:bottom-24 sm:w-96 rounded-2xl p-4 sm:p-5 hud-glass-strong shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium tracking-wider text-[#C8A472]">
                {selected.category}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-medium text-[#ECE8DF]">
                {selected.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHotspotId(null)}
              className="rounded-full border border-[#ECE8DF]/15 px-2.5 py-1 text-xs text-[#8A968D] hover:border-[#C8A472]/50 hover:text-[#ECE8DF]"
            >
              Đóng
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#ECE8DF]/80">
            {selected.summary}
          </p>

          <div className="mt-4 border-t border-[#ECE8DF]/10 pt-3">
            <p className="text-[11px] text-[#8A968D]">Vật liệu & Kỹ thuật</p>
            <p className="mt-1 text-xs font-medium text-[#ECE8DF]/90">
              {selected.materialSpec}
            </p>
          </div>

          {exploreMode === "cinema" && (
            <button
              type="button"
              onClick={() => setExploreMode("explore")}
              className="mt-4 w-full rounded-xl border border-[#C8A472]/40 bg-[#C8A472]/12 py-2 text-xs font-medium text-[#ECE8DF] transition hover:bg-[#C8A472]/25"
            >
              Chuyển sang Khám phá Tự do tại góc này
            </button>
          )}
        </div>
      )}
    </div>
  );
}
