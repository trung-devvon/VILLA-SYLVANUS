# Villa Sylvanus 3D — Interactive Architectural Forest Showcase

An interactive real-time 3D architectural experience presenting **Villa Sylvanus**, a cantilevered glass, steel, and board-formed concrete mountain residence nestled at +1,420m in a pine forest valley. Built with **React 19**, **Three.js**, **React Three Fiber**, **GSAP ScrollTrigger**, **Lenis**, and custom **GLSL shaders**.

---

## Visual Showcase

### Exterior Dawn Panorama — Cantilevered Steel Structure, Curved Skylight & Botanical Forest
![Villa Sylvanus Dawn Exterior](./docs/screenshots/villa-aerial-dawn.png)

### Infinity Pool, Fire-Pit Lounge & Open-Plan Interior
![Villa Sylvanus Infinity Pool and Interior](./docs/screenshots/infinity-pool-interior.png)

---

## Key Features

### 1. Architectural Storytelling & Collision-Free Camera Choreography
- **6-Chapter Scroll Journey:** Driven by **Lenis** smooth scroll and **GSAP ScrollTrigger**, interpolating directly along synchronized `CatmullRomCurve3` position and target splines ([chapters.ts](src/data/chapters.ts), [CameraChoreography.tsx](src/scene/camera/CameraChoreography.tsx)) for smooth forward and rapid reverse scrolling without wall or slab clipping.
- **Free Explore Mode (`OrbitControls`) & Hotspot Inspection:** Switch freely between guided Cinema Scroll and interactive 360° Free Orbit, or inspect 8 architectural hotspots with synchronized camera framing ([hotspots.ts](src/data/hotspots.ts)).
- **Interactive 2D Floorplan Radar:** Live camera position and FOV cone synced across Ground Floor (T1) and Upper Sanctuary (T2) with click-to-jump room navigation ([FloorplanRadar.tsx](src/ui/FloorplanRadar.tsx)).
- **Architectural Cutaway Modes:** Toggle between **Original**, **Roof Cutaway**, and **X-Ray Blueprint** wireframe views.

### 2. Detailed Two-Story Architectural Shell & Bespoke Interiors
- **Structural Engineering ([ArchitectureShell.tsx](src/scene/villa/ArchitectureShell.tsx)):** Wide-flange steel H-columns, bolted gusset plates, primary/secondary cantilever I-beams with angled haunch struts, tapered pool overhang ribs, and terraced basalt retaining walls.
- **Parametric Roof, Curved Skylight & Ceilings:** Double-curved standing-seam zinc canopy with green sedum roof gardens, maintenance guardrails, perimeter drip flashing, gutters/downspouts, a 100% surface-matched curved 3×3 glass skylight, and stepped acoustic oak + recessed 2700K cove-lit ceilings.
- **Ground Floor Living & Culinary Wing ([GreatRoomLiving.tsx](src/scene/villa/GreatRoomLiving.tsx), [KitchenAndWineVault.tsx](src/scene/villa/KitchenAndWineVault.tsx), [FloatingStaircase.tsx](src/scene/villa/FloatingStaircase.tsx)):** Double-height Great Room with suspended 360° steel hearth, curved Bouclé L-sofa, orbital brass chandelier, 4.5m Calacatta waterfall island, 108-bottle backlit climate wine vault, and 14 cantilevered oak treads with under-tread LED strips.
- **Master Sanctuary & Forest Spa ([MasterSuiteAndSpa.tsx](src/scene/villa/MasterSuiteAndSpa.tsx)):** Smoked-glass bronze wardrobe with interior LEDs, 3D fluted oak and backlit Calacatta feature headboard wall, dual-layer pleated curtains from a recessed ceiling pocket, vanity desk, carved monolithic stone soaking tub, and 3-sided tempered glass sky balcony with bronze spigots and mitered handrails.

### 3. Custom GLSL Shaders & Procedural Botanical Forest
- **Infinity Pool & Caustics ([poolWaterShader.ts](src/shaders/poolWaterShader.ts), [causticsShader.ts](src/shaders/causticsShader.ts), [InfinityPool.tsx](src/scene/villa/InfinityPool.tsx)):** Metric rounded-box SDF (`sdRoundedBox`) underwater glow eliminating corner artifacts, boundary-damped shoreline waves, Beer-Lambert depth tinting, infinity weir sheet flow, and animated dual-layer seabed caustics.
- **Botanical Foliage Cards & Custom Shadows ([foliageFactory.ts](src/scene/environment/foliageFactory.ts), [InstancedForest.tsx](src/scene/environment/InstancedForest.tsx), [textures.ts](src/procedural/textures.ts)):** Procedural 1K–2K PBR surface maps alongside alpha-cutout botanical foliage cards (pine needle shoots, 5-lobed maple branches, serrated fern fronds, woodland grass) mounted on tapered multi-branch `TubeGeometry` skeletons with wind-sway vertex patching ([windFoliagePatch.ts](src/shaders/windFoliagePatch.ts)) and custom `MeshDepthMaterial` shadows.
- **Dynamic Diurnal Atmosphere & Fireflies ([AtmosphereRig.tsx](src/scene/environment/AtmosphereRig.tsx), [FirefliesAndSunshafts.tsx](src/scene/environment/FirefliesAndSunshafts.tsx)):** Real-time transitions across **Dawn**, **Noon**, **Golden Hour**, and **Blue Hour Twilight** synced with physical sky scattering, valley mist shaders, and flickering hearth/fire-pit flames ([fireShader.ts](src/shaders/fireShader.ts)).

### 4. Spatial Web Audio & Thermal / GPU Optimization
- **5-Layer Procedural Web Audio Engine ([SpatialForestAudio.ts](src/audio/SpatialForestAudio.ts)):** Pure Web Audio API synthesis blending pine wind, pool water cascades, hearth crackles, diurnal birds/crickets, and a warm harmonic pad mixed dynamically by camera position.
- **Thermal & Memory Discipline ([VillaExperienceCanvas.tsx](src/scene/VillaExperienceCanvas.tsx)):** Demand-driven frame governor (`visibilitychange` pause when tab is hidden, idle FPS downscaling, `Auto / Ultra / Balanced / Eco` presets), throttled shadow-map updates (`shadow.autoUpdate = false`), zero per-frame `useFrame` allocations, cached hotspot DOM refs, and explicit `.dispose()` lifecycle cleanup.

---

## Tech Stack

| Category | Packages |
|---|---|
| **UI & State** | `react` 19, `react-dom` 19, `zustand`, `lucide-react`, `tailwindcss` v4 |
| **3D Engine** | `three` (r187), `@react-three/fiber` v9, `@react-three/drei` v10 |
| **Post-Processing** | `@react-three/postprocessing`, `postprocessing` (SMAA, MipmapBlur Bloom, Vignette) |
| **Scroll & Animation** | `lenis`, `gsap`, `@gsap/react` |
| **Tooling** | `typescript`, `vite` |

---

## Project Structure

```text
src/
├── audio/
│   └── SpatialForestAudio.ts         # Procedural 5-layer spatial Web Audio engine
├── data/
│   ├── chapters.ts                   # 6 narrative chapters & synchronized Catmull-Rom camera splines
│   └── hotspots.ts                   # 8 interactive architectural inspection points
├── procedural/
│   └── textures.ts                   # Procedural PBR material sets & alpha-cutout foliage textures
├── scene/
│   ├── VillaExperienceCanvas.tsx     # R3F Canvas, demand frame governor & post-processing pipeline
│   ├── camera/
│   │   └── CameraChoreography.tsx    # Progress-lerped spline follower & OrbitControls transition
│   ├── environment/
│   │   ├── AtmosphereRig.tsx         # Diurnal sky dome, IBL & throttled directional shadow rig
│   │   ├── FirefliesAndSunshafts.tsx # GPU particles & drifting valley mist layers
│   │   ├── foliageFactory.ts         # Hierarchical tree skeletons, foliage cards & depth materials
│   │   ├── InstancedForest.tsx       # Instanced pine, maple, fern & woodland grass scatter
│   │   ├── TerrainAndCreek.tsx       # Mountain promontory mesh, boulders & arrival stepping slabs
│   │   └── terrainMath.ts            # Deterministic FBM elevation & villa clearance mask
│   └── villa/
│       ├── ArchitecturalHotspots.tsx # Ref-cached 3D-to-DOM pin projector & detail card
│       ├── ArchitectureShell.tsx     # Steel/concrete structure, ceilings, curved skylight & balcony
│       ├── FloatingStaircase.tsx     # Cantilevered oak treads, LED strips & continuous bronze rail
│       ├── furniturePrimitives.ts    # Sculpted pillows, bentwood shells, fluted columns & glassware
│       ├── GreatRoomLiving.tsx       # Boucle L-sofa, suspended hearth, chandelier & credenza
│       ├── InfinityPool.tsx          # Teak pool deck, mosaic basin, weir cascade & fire-pit lounge
│       ├── KitchenAndWineVault.tsx   # Calacatta island, 8-seat dining suite & 108-bottle wine vault
│       └── MasterSuiteAndSpa.tsx     # King suite, smoked-glass wardrobe, curtains & Forest Spa tub
├── shaders/
│   ├── causticsShader.ts             # Rounded-SDF animated underwater pool caustics
│   ├── fireShader.ts                 # Procedural FBM volumetric flame shader
│   ├── forestMistShader.ts           # Drifting FBM valley mist shader
│   ├── poolWaterShader.ts            # Boundary-damped wave displacement & Fresnel pool water shader
│   └── windFoliagePatch.ts           # Vertex wind-sway injection for foliage & shadow depth materials
├── state/
│   └── useExperienceStore.ts         # Zustand experience state & transient telemetry
└── ui/
    ├── AtmosphereAndModeDock.tsx     # Bottom control dock (mode, cutaway, time of day, audio, quality)
    ├── ChapterNarrativeCard.tsx      # Editorial chapter card & live world telemetry
    ├── EditorialHUD.tsx              # Header, chapter rail & HUD layout shell
    ├── FloorplanRadar.tsx            # Live T1/T2 architectural mini-map radar
    ├── LoadingCurtain.tsx            # Initial scene loading curtain
    └── PrivateViewingDrawer.tsx      # Technical specifications & private viewing booking drawer
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20`
- **npm** `>= 10`

### Installation & Development

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev
```

### Type Check, Production Build & Preview

```bash
# Run TypeScript check and build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## Controls

- **Scroll (Mouse Wheel / Trackpad / Touch):** Navigate smoothly forward and backward along the 6 architectural chapters.
- **Left Chapter Rail / Floorplan Radar:** Jump directly to any chapter or room across Floor 1 (`T1`) and Floor 2 (`T2`).
- **Mode Dock:**
  - **Cuộn Phim / Tự Do:** Switch between guided spline tour and free `OrbitControls`.
  - **Nguyên bản / Bóc mái / X-Ray:** Toggle standard view, roof cutaway, or structural wireframe blueprint.
  - **Tự động / Sớm / Trưa / Chiều / Đêm:** Scrub lighting across diurnal phases.
  - **Audio Toggle:** Enable or mute procedural spatial forest, pool, and hearth audio.
  - **Quality Cycle (`Tự động` / `Ultra` / `Mượt` / `Mát máy`):** Balance visual fidelity against GPU thermal load.
