import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, SMAA } from "@react-three/postprocessing";
import { QualityPreset, telemetry, useExperienceStore } from "../state/useExperienceStore";
import { spatialAudio } from "../audio/SpatialForestAudio";
import { AtmosphereRig } from "./environment/AtmosphereRig";
import { TerrainAndCreek } from "./environment/TerrainAndCreek";
import { InstancedForest } from "./environment/InstancedForest";
import { FirefliesAndSunshafts } from "./environment/FirefliesAndSunshafts";
import { ArchitectureShell } from "./villa/ArchitectureShell";
import { InfinityPool } from "./villa/InfinityPool";
import { GreatRoomLiving } from "./villa/GreatRoomLiving";
import { KitchenAndWineVault } from "./villa/KitchenAndWineVault";
import { FloatingStaircase } from "./villa/FloatingStaircase";
import { MasterSuiteAndSpa } from "./villa/MasterSuiteAndSpa";
import { HotspotProjector } from "./villa/ArchitecturalHotspots";
import { CameraChoreography } from "./camera/CameraChoreography";

const IDLE_TIMEOUT_MS = 7500;

interface FrameGovernorProps {
  qualityPreset: QualityPreset;
  isPageHidden: boolean;
  onIdleChange: (idle: boolean) => void;
  hostRef: React.RefObject<HTMLDivElement | null>;
}

function SceneReadyMonitor({
  qualityPreset,
  isPageHidden,
  onIdleChange,
  hostRef,
}: FrameGovernorProps) {
  const setSceneReady = useExperienceStore((s) => s.setSceneReady);
  const sceneReady = useExperienceStore((s) => s.sceneReady);
  const { gl, invalidate } = useThree();
  const isIdleRef = useRef(false);
  const lastRenderMsRef = useRef(0);
  const lastAttrSyncMsRef = useRef(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!sceneReady) setSceneReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, [sceneReady, setSceneReady]);

  // Demand-loop FPS governor: caps 120/144Hz monitors to 60fps (except active Ultra),
  // drops to 24fps when user is idle, and 0fps when tab is hidden.
  useEffect(() => {
    if (isPageHidden) return;
    let rafId = 0;

    const tick = (now: number) => {
      const idle = now - telemetry.lastActivityMs > IDLE_TIMEOUT_MS;
      if (idle !== isIdleRef.current) {
        isIdleRef.current = idle;
        telemetry.isIdle = idle;
        onIdleChange(idle);
      }

      const targetFps = idle
        ? qualityPreset === "ultra"
          ? 30
          : 20
        : qualityPreset === "eco"
          ? 45
          : qualityPreset === "ultra"
            ? 120
            : 60;

      const minInterval = 1000 / targetFps;
      if (now - lastRenderMsRef.current >= minInterval - 1.2) {
        lastRenderMsRef.current = now;
        invalidate();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [invalidate, isPageHidden, onIdleChange, qualityPreset]);

  // Kick an immediate frame on qualityPreset / unhide transitions
  useEffect(() => {
    if (!isPageHidden) {
      telemetry.lastActivityMs = performance.now();
      invalidate();
    }
  }, [invalidate, isPageHidden, qualityPreset]);

  useFrame((state, delta) => {
    if (delta > 0 && delta < 0.5) {
      telemetry.fps = Math.round(telemetry.fps * 0.9 + (1 / delta) * 0.1);
    }
    telemetry.renderStats.calls = gl.info.render.calls;
    telemetry.renderStats.triangles = gl.info.render.triangles;
    telemetry.renderStats.geometries = gl.info.memory.geometries;
    telemetry.renderStats.textures = gl.info.memory.textures;
    telemetry.renderStats.programs = gl.info.programs?.length ?? 0;

    // Sync non-reactive WebGL telemetry attributes onto canvas host every 0.4s for diagnostics
    const now = state.clock.elapsedTime;
    if (hostRef.current && now - lastAttrSyncMsRef.current >= 0.4) {
      lastAttrSyncMsRef.current = now;
      const el = hostRef.current;
      el.dataset.calls = String(telemetry.renderStats.calls);
      el.dataset.triangles = String(telemetry.renderStats.triangles);
      el.dataset.geometries = String(telemetry.renderStats.geometries);
      el.dataset.textures = String(telemetry.renderStats.textures);
      el.dataset.programs = String(telemetry.renderStats.programs);
      el.dataset.fps = String(telemetry.fps);
      el.dataset.idle = String(telemetry.isIdle);
    }
  });

  return null;
}

export function VillaExperienceCanvas() {
  const qualityPreset = useExperienceStore((s) => s.qualityPreset);
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const exploreMode = useExperienceStore((s) => s.exploreMode);
  const cutawayMode = useExperienceStore((s) => s.cutawayMode);
  const timeMode = useExperienceStore((s) => s.timeMode);
  const selectedHotspotId = useExperienceStore((s) => s.selectedHotspotId);

  const [autoDpr, setAutoDpr] = useState<[number, number]>([1.15, 1.75]);
  const [isPageHidden, setIsPageHidden] = useState<boolean>(
    typeof document !== "undefined" ? document.hidden : false
  );
  const [isIdle, setIsIdle] = useState(false);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  // Track visibilitychange + user interaction timestamps to prevent GPU/laptop overheating
  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.hidden;
      telemetry.isPageHidden = hidden;
      setIsPageHidden(hidden);
      spatialAudio.setVisibilitySuspended(hidden);
      if (!hidden) {
        telemetry.lastActivityMs = performance.now();
      }
    };

    const markActive = () => {
      telemetry.lastActivityMs = performance.now();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", markActive, { passive: true });
    window.addEventListener("pointermove", markActive, { passive: true });
    window.addEventListener("wheel", markActive, { passive: true });
    window.addEventListener("scroll", markActive, { passive: true });
    window.addEventListener("keydown", markActive, { passive: true });
    window.addEventListener("touchstart", markActive, { passive: true });

    // Expose read-only telemetry handle for automated verification & profiling
    (window as unknown as { __VILLA_TELEMETRY__?: typeof telemetry }).__VILLA_TELEMETRY__ =
      telemetry;

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("pointermove", markActive);
      window.removeEventListener("wheel", markActive);
      window.removeEventListener("scroll", markActive);
      window.removeEventListener("keydown", markActive);
      window.removeEventListener("touchstart", markActive);
    };
  }, []);

  // Wake from idle immediately on UI control changes
  useEffect(() => {
    telemetry.lastActivityMs = performance.now();
    telemetry.isIdle = false;
    setIsIdle(false);
  }, [activeChapter, exploreMode, cutawayMode, timeMode, selectedHotspotId, qualityPreset]);

  const resolvedDpr: number | [number, number] =
    qualityPreset === "ultra"
      ? [1.5, 2]
      : qualityPreset === "balanced"
        ? 1.15
        : qualityPreset === "eco"
          ? 1.0
          : autoDpr;

  const composerMultisampling =
    qualityPreset === "ultra" ? 4 : qualityPreset === "auto" ? 2 : 0;

  const bloomIntensity =
    qualityPreset === "eco" ? 0 : isIdle ? 0.08 : 0.2;

  return (
    <div
      ref={canvasHostRef}
      id="villa-canvas-host"
      className="fixed inset-0 z-0 h-screen w-screen"
    >
      <Canvas
        frameloop={isPageHidden ? "never" : "demand"}
        shadows="percentage"
        dpr={resolvedDpr}
        camera={{ position: [-22, 16.5, -31], fov: 44, near: 0.2, far: 280 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMappingExposure: 0.92,
        }}
      >
        <Suspense fallback={null}>
          <PerformanceMonitor
            onDecline={() => {
              if (!telemetry.isIdle && qualityPreset === "auto") {
                setAutoDpr([1, 1.3]);
                telemetry.resolvedDpr = 1.3;
              }
            }}
            onIncline={() => {
              if (!telemetry.isIdle && qualityPreset === "auto") {
                setAutoDpr([1.15, 1.75]);
                telemetry.resolvedDpr = 1.75;
              }
            }}
          />

          <AtmosphereRig />
          <TerrainAndCreek />
          <InstancedForest />
          <FirefliesAndSunshafts />

          <ArchitectureShell />
          <InfinityPool />
          <GreatRoomLiving />
          <KitchenAndWineVault />
          <FloatingStaircase />
          <MasterSuiteAndSpa />

          <CameraChoreography />
          <HotspotProjector />
          <SceneReadyMonitor
            qualityPreset={qualityPreset}
            isPageHidden={isPageHidden}
            onIdleChange={setIsIdle}
            hostRef={canvasHostRef}
          />

          <EffectComposer
            enabled={qualityPreset !== "eco"}
            multisampling={composerMultisampling}
          >
            <SMAA />
            <Bloom
              mipmapBlur
              luminanceThreshold={1.45}
              luminanceSmoothing={0.2}
              intensity={bloomIntensity}
            />
            <Vignette eskil={false} offset={0.26} darkness={0.3} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
