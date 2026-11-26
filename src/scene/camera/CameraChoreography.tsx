import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { CAMERA_POS_CURVE, CAMERA_TARGET_CURVE } from "../../data/chapters";
import { HOTSPOTS } from "../../data/hotspots";
import { telemetry, useExperienceStore } from "../../state/useExperienceStore";
import { spatialAudio } from "../../audio/SpatialForestAudio";

export function CameraChoreography() {
  const exploreMode = useExperienceStore((s) => s.exploreMode);
  const selectedHotspotId = useExperienceStore((s) => s.selectedHotspotId);
  const { camera } = useThree();

  const controlsRef = useRef<OrbitControlsImpl>(null);
  const smoothedProgress = useRef(0);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const currentTarget = useMemo(() => new THREE.Vector3(0, 3.2, -3.5), []);
  const prevExplore = useRef(exploreMode);
  const prevHotspotId = useRef<string | null>(selectedHotspotId);

  const activeHotspot = useMemo(
    () => (selectedHotspotId ? HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? null : null),
    [selectedHotspotId]
  );

  // Sync OrbitControls target seamlessly when user switches from Cinema to Explore
  useEffect(() => {
    if (exploreMode === "explore" && prevExplore.current !== "explore" && controlsRef.current) {
      controlsRef.current.target.copy(currentTarget);
      controlsRef.current.update();
    }
    prevExplore.current = exploreMode;
  }, [exploreMode, currentTarget]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (activeHotspot) {
      desiredPos.set(...activeHotspot.inspectCamera);
      desiredTarget.set(...activeHotspot.inspectTarget);

      camera.position.lerp(desiredPos, 1 - Math.exp(-dt * 4.5));
      currentTarget.lerp(desiredTarget, 1 - Math.exp(-dt * 5.0));

      if (exploreMode === "explore" && controlsRef.current) {
        controlsRef.current.target.copy(currentTarget);
        controlsRef.current.update();
      } else {
        camera.lookAt(currentTarget);
      }
      prevHotspotId.current = selectedHotspotId;
    } else if (exploreMode === "cinema") {
      // If returning from an inspect hotspot or free-explore, snap smoothedProgress cleanly if needed
      if (prevHotspotId.current !== null && selectedHotspotId === null) {
        prevHotspotId.current = null;
      }

      // Lerp curve parameter smoothedProgress (NOT camera.position) so fast forward/reverse scroll
      // ALWAYS stays strictly on the collision-free CatmullRom spline corridor!
      smoothedProgress.current = THREE.MathUtils.lerp(
        smoothedProgress.current,
        telemetry.scrollProgress,
        1 - Math.exp(-dt * 8.2)
      );

      const u = Math.max(0, Math.min(1, smoothedProgress.current));
      CAMERA_POS_CURVE.getPoint(u, desiredPos);
      CAMERA_TARGET_CURVE.getPoint(u, desiredTarget);

      // Subtle micro-breathing strictly within doorway & slab safety margins (<= 1.4cm)
      const t = state.clock.elapsedTime;
      desiredPos.y += Math.sin(t * 0.7) * 0.014;
      desiredPos.x += Math.cos(t * 0.5) * 0.012;

      camera.position.copy(desiredPos);
      currentTarget.copy(desiredTarget);
      camera.lookAt(currentTarget);
    } else if (controlsRef.current) {
      currentTarget.copy(controlsRef.current.target);
    }

    // Update live transient telemetry for 2D Floorplan Radar & Spatial Audio
    telemetry.cameraPos[0] = camera.position.x;
    telemetry.cameraPos[1] = camera.position.y;
    telemetry.cameraPos[2] = camera.position.z;

    telemetry.cameraTarget[0] = currentTarget.x;
    telemetry.cameraTarget[1] = currentTarget.y;
    telemetry.cameraTarget[2] = currentTarget.z;

    telemetry.cameraYaw = Math.atan2(
      currentTarget.x - camera.position.x,
      currentTarget.z - camera.position.z
    );
    telemetry.activeFloor = camera.position.y >= 3.65 ? 2 : 1;

    spatialAudio.updateSpatialMix(camera.position, telemetry.dayPhase);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={exploreMode === "explore"}
      enableDamping
      dampingFactor={0.07}
      minDistance={1.6}
      maxDistance={48}
      maxPolarAngle={Math.PI * 0.495}
      minPolarAngle={0.08}
    />
  );
}
