import { useEffect, useRef, useState } from "react";
import { telemetry, useExperienceStore } from "../state/useExperienceStore";
import { CHAPTERS } from "../data/chapters";

/**
 * Interactive 2D Architectural Floorplan Radar tracking live camera position & FOV cone.
 * Villa footprint spans X in [-12, +12], Z in [-14, +6].
 */
export function FloorplanRadar() {
  const jumpToProgress = useExperienceStore((s) => s.jumpToProgress);
  const [floorOverride, setFloorOverride] = useState<1 | 2 | null>(null);
  const [displayFloor, setDisplayFloor] = useState<1 | 2>(1);

  const markerGroupRef = useRef<SVGGElement>(null);

  useEffect(() => {
    let rafId = 0;
    let lastTransform = "";
    const sync = () => {
      if (!document.hidden) {
        const targetFloor = floorOverride ?? telemetry.activeFloor;
        setDisplayFloor((prev) => (prev !== targetFloor ? targetFloor : prev));

        if (markerGroupRef.current) {
          const [cx, , cz] = telemetry.cameraPos;
          // Map world X [-18..18] -> SVG X [8..172], world Z [-20..10] -> SVG Y [126..10]
          const sx = Math.max(8, Math.min(172, ((cx + 18) / 36) * 164 + 8));
          const sy = Math.max(8, Math.min(128, ((cz + 20) / 30) * -116 + 124));
          // Convert yaw (atan2(dx, dz)) to SVG rotation degrees
          const deg = (telemetry.cameraYaw * 180) / Math.PI;
          const nextTransform = `translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${(180 - deg).toFixed(1)})`;
          if (nextTransform !== lastTransform) {
            markerGroupRef.current.setAttribute("transform", nextTransform);
            lastTransform = nextTransform;
          }
        }
      }
      rafId = requestAnimationFrame(sync);
    };
    rafId = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(rafId);
  }, [floorOverride]);

  return (
    <div className="pointer-events-auto fixed right-6 bottom-24 z-20 hidden w-56 rounded-2xl p-3.5 hud-glass lg:block">
      <div className="mb-2 flex items-center justify-between text-[10px]">
        <span className="font-medium text-[#ECE8DF]/85">Mặt bằng Radar</span>
        <div className="flex gap-1">
          {([1, 2] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFloorOverride(floorOverride === f ? null : f)}
              className={`rounded px-1.5 py-0.5 font-mono transition ${
                displayFloor === f
                  ? "bg-[#C8A472] text-[#090D0B]"
                  : "text-[#8A968D] hover:text-[#ECE8DF]"
              }`}
            >
              T{f}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 180 136" className="w-full overflow-visible">
        {/* Background terrain contour subtle rings */}
        <rect x="2" y="2" width="176" height="132" rx="8" fill="#090D0B" fillOpacity="0.45" stroke="#ECE8DF" strokeOpacity="0.08" />

        {displayFloor === 1 ? (
          <g stroke="#ECE8DF" strokeOpacity="0.35" strokeWidth="1" fill="none">
            {/* Infinity Pool */}
            <rect
              x="40"
              y="76"
              width="77"
              height="21"
              fill="#195259"
              fillOpacity="0.45"
              stroke="#5eead4"
              strokeOpacity="0.5"
              className="cursor-pointer transition hover:fill-opacity-70"
              onClick={() => jumpToProgress(CHAPTERS[2].snapProgress)}
            />
            {/* Outdoor Fire Pit */}
            <circle
              cx="130"
              cy="87"
              r="7"
              fill="#c86d3b"
              fillOpacity="0.35"
              stroke="#C8A472"
              className="cursor-pointer"
              onClick={() => jumpToProgress(CHAPTERS[2].snapProgress)}
            />
            {/* Great Room */}
            <rect
              x="42"
              y="26"
              width="43"
              height="44"
              fill="#ECE8DF"
              fillOpacity="0.05"
              className="cursor-pointer hover:fill-opacity-15"
              onClick={() => jumpToProgress(CHAPTERS[3].snapProgress)}
            />
            {/* Hearth symbol */}
            <circle cx="54" cy="52" r="3.5" fill="#C8A472" fillOpacity="0.6" stroke="none" />
            {/* Culinary & Wine */}
            <rect
              x="85"
              y="26"
              width="52"
              height="44"
              fill="#ECE8DF"
              fillOpacity="0.05"
              className="cursor-pointer hover:fill-opacity-15"
              onClick={() => jumpToProgress(0.51)}
            />
            {/* Kitchen Island */}
            <rect x="105" y="42" width="20" height="5" fill="#C8A472" fillOpacity="0.4" stroke="none" />
            <text x="51" y="44" fontSize="6" fill="#8A968D" stroke="none" pointerEvents="none">
              Sảnh
            </text>
            <text x="104" y="61" fontSize="6" fill="#8A968D" stroke="none" pointerEvents="none">
              Bếp · Rượu
            </text>
            <text x="64" y="89" fontSize="6" fill="#99f6e4" stroke="none" pointerEvents="none">
              Hồ Bơi 17m
            </text>
          </g>
        ) : (
          <g stroke="#ECE8DF" strokeOpacity="0.35" strokeWidth="1" fill="none">
            {/* Double height void */}
            <rect
              x="42"
              y="26"
              width="43"
              height="44"
              strokeDasharray="2 2"
              strokeOpacity="0.22"
            />
            {/* Upper Cantilevered Master Bedroom */}
            <rect
              x="85"
              y="26"
              width="33"
              height="54"
              fill="#ECE8DF"
              fillOpacity="0.08"
              className="cursor-pointer"
              onClick={() => jumpToProgress(CHAPTERS[4].snapProgress)}
            />
            {/* Forest Spa Bathroom */}
            <rect
              x="118"
              y="26"
              width="19"
              height="54"
              fill="#C8A472"
              fillOpacity="0.1"
              className="cursor-pointer"
              onClick={() => jumpToProgress(0.79)}
            />
            {/* Soaking Tub icon */}
            <ellipse cx="128" cy="70" rx="5" ry="3" fill="#5eead4" fillOpacity="0.45" stroke="#5eead4" />
            <text x="90" y="54" fontSize="6" fill="#ECE8DF" stroke="none" pointerEvents="none">
              Master
            </text>
            <text x="120" y="54" fontSize="6" fill="#C8A472" stroke="none" pointerEvents="none">
              Spa
            </text>
          </g>
        )}

        {/* Live Camera Marker + FOV Cone */}
        <g ref={markerGroupRef} transform="translate(40, 110)">
          <path d="M 0 0 L -11 -22 A 24 24 0 0 1 11 -22 Z" fill="#C8A472" fillOpacity="0.28" />
          <circle cx="0" cy="0" r="3.2" fill="#C8A472" stroke="#090D0B" strokeWidth="1.2" />
        </g>
      </svg>

      <p className="mt-1.5 text-[10px] text-[#8A968D]">
        Bấm vào phòng trên sơ đồ để di chuyển nhanh
      </p>
    </div>
  );
}
