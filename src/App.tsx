import { useEffect, useRef } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { VillaExperienceCanvas } from "./scene/VillaExperienceCanvas";
import { EditorialHUD } from "./ui/EditorialHUD";
import { LoadingCurtain } from "./ui/LoadingCurtain";
import { telemetry, useExperienceStore } from "./state/useExperienceStore";
import { CHAPTERS, getChapterIndexForProgress } from "./data/chapters";
import { spatialAudio } from "./audio/SpatialForestAudio";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function App() {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const exploreMode = useExperienceStore((s) => s.exploreMode);
  const jumpNonce = useExperienceStore((s) => s.jumpNonce);
  const jumpTargetProgress = useExperienceStore((s) => s.jumpTargetProgress);
  const setActiveChapter = useExperienceStore((s) => s.setActiveChapter);

  // Sync Lenis Smooth Scroll + GSAP ScrollTrigger with clean lifecycle cleanup
  useGSAP(
    () => {
      const lenis = new Lenis({
        duration: 1.35,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5,
      });
      lenisRef.current = lenis;

      lenis.on("scroll", ScrollTrigger.update);

      const updateTicker = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(updateTicker);
      gsap.ticker.lagSmoothing(0);

      ScrollTrigger.create({
        trigger: scrollTrackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.25,
        onUpdate: (self) => {
          telemetry.scrollProgress = self.progress;
          telemetry.lastActivityMs = performance.now();
          const nextChapter = getChapterIndexForProgress(self.progress);
          if (useExperienceStore.getState().activeChapter !== nextChapter) {
            setActiveChapter(nextChapter);
          }
        },
      });

      return () => {
        gsap.ticker.remove(updateTicker);
        lenis.destroy();
        lenisRef.current = null;
        spatialAudio.dispose();
      };
    },
    { scope: scrollTrackRef }
  );

  // Lock page scrolling cleanly when user activates Free Explore Orbit mode
  useEffect(() => {
    const lenis = lenisRef.current;
    if (exploreMode === "explore") {
      lenis?.stop();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      lenis?.start();
    }
  }, [exploreMode]);

  // Smooth jump to chapter or room on Mini-Map / Chapter Rail click
  useEffect(() => {
    if (jumpNonce === 0 || jumpTargetProgress === null) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const targetPx = Math.max(0, maxScroll * jumpTargetProgress);
    if (lenisRef.current) {
      lenisRef.current.start();
      lenisRef.current.scrollTo(targetPx, { duration: 1.05 });
    } else {
      window.scrollTo({ top: targetPx, behavior: "smooth" });
    }
  }, [jumpNonce, jumpTargetProgress]);

  return (
    <main className="relative min-h-screen bg-[#090D0B]">
      {/* Fixed Full-Viewport 3D WebGL Scene */}
      <VillaExperienceCanvas />

      {/* Editorial HUD Overlay */}
      <EditorialHUD />

      {/* Loading Curtain */}
      <LoadingCurtain />

      {/* Pointer-transparent Scroll Runway Driving 6 Cinematic Chapters */}
      <div
        ref={scrollTrackRef}
        className="pointer-events-none relative z-10 w-full"
      >
        {CHAPTERS.map((ch) => (
          <section
            key={ch.id}
            id={`chapter-runway-${ch.id}`}
            aria-label={ch.title}
            className="h-[115vh] w-full"
          />
        ))}
      </div>
    </main>
  );
}
