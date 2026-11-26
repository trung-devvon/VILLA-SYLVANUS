import { create } from "zustand";

export type ExploreMode = "cinema" | "explore";
export type CutawayMode = "standard" | "roof-cutaway" | "blueprint";
export type TimeMode = "scroll" | "dawn" | "noon" | "golden" | "twilight";
export type QualityPreset = "auto" | "ultra" | "balanced" | "eco";

export interface RenderTelemetryStats {
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
}

export interface ExperienceTelemetry {
  scrollProgress: number;
  dayPhase: number; // 0 = dawn, 0.35 = noon, 0.68 = golden hour, 1.0 = blue hour twilight
  interiorWarmth: number; // 0..1 multiplier for interior & pool architectural lighting
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  cameraYaw: number; // radians for 2D floorplan radar cone
  activeFloor: 1 | 2;
  fps: number;
  resolvedDpr: number;
  isIdle: boolean;
  isPageHidden: boolean;
  lastActivityMs: number;
  renderStats: RenderTelemetryStats;
}

export const telemetry: ExperienceTelemetry = {
  scrollProgress: 0,
  dayPhase: 0.08,
  interiorWarmth: 0.35,
  cameraPos: [-21, 16, -30],
  cameraTarget: [0, 3.2, -3],
  cameraYaw: 0,
  activeFloor: 1,
  fps: 60,
  resolvedDpr: 1.5,
  isIdle: false,
  isPageHidden: false,
  lastActivityMs: typeof performance !== "undefined" ? performance.now() : 0,
  renderStats: {
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    programs: 0,
  },
};

interface ExperienceStore {
  activeChapter: number;
  exploreMode: ExploreMode;
  cutawayMode: CutawayMode;
  timeMode: TimeMode;
  qualityPreset: QualityPreset;
  audioEnabled: boolean;
  selectedHotspotId: string | null;
  viewingDrawerOpen: boolean;
  specsOpen: boolean;
  sceneReady: boolean;
  jumpNonce: number;
  jumpTargetProgress: number | null;

  setActiveChapter: (chapter: number) => void;
  setExploreMode: (mode: ExploreMode) => void;
  setCutawayMode: (mode: CutawayMode) => void;
  setTimeMode: (mode: TimeMode) => void;
  setQualityPreset: (preset: QualityPreset) => void;
  setAudioEnabled: (enabled: boolean) => void;
  setSelectedHotspotId: (id: string | null) => void;
  setViewingDrawerOpen: (open: boolean) => void;
  setSpecsOpen: (open: boolean) => void;
  setSceneReady: (ready: boolean) => void;
  jumpToProgress: (progress: number) => void;
}

export const useExperienceStore = create<ExperienceStore>((set) => ({
  activeChapter: 0,
  exploreMode: "cinema",
  cutawayMode: "standard",
  timeMode: "scroll",
  qualityPreset: "auto",
  audioEnabled: false,
  selectedHotspotId: null,
  viewingDrawerOpen: false,
  specsOpen: false,
  sceneReady: false,
  jumpNonce: 0,
  jumpTargetProgress: null,

  setActiveChapter: (activeChapter) => set({ activeChapter }),
  setExploreMode: (exploreMode) => set({ exploreMode }),
  setCutawayMode: (cutawayMode) => set({ cutawayMode }),
  setTimeMode: (timeMode) => set({ timeMode }),
  setQualityPreset: (qualityPreset) => set({ qualityPreset }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  setSelectedHotspotId: (selectedHotspotId) => set({ selectedHotspotId }),
  setViewingDrawerOpen: (viewingDrawerOpen) => set({ viewingDrawerOpen }),
  setSpecsOpen: (specsOpen) => set({ specsOpen }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  jumpToProgress: (progress) =>
    set((state) => ({
      exploreMode: "cinema",
      selectedHotspotId: null,
      jumpTargetProgress: Math.max(0, Math.min(1, progress)),
      jumpNonce: state.jumpNonce + 1,
    })),
}));
