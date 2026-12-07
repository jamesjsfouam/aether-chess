---
name: gamedev-juice-and-shaders
description: Game-dev standards for Three.js PBR shaders, clean topology, camera juice, 2D/3D beat-synced Chess Edit VFX, and Liquid Glass HUD polish extracted from awesome-gamedev-agent-skills, skills-for-antigravity (3d-modeling), antigravity-skills, and the 7 ZaveeCHESS / CHESS.chief reference edits.
---

# GameDev Juice, Shaders PBR & Chess Edit Choreography

## 1. 3D Topology & PBR Material Discipline (`omer-metin/skills-for-antigravity` `3d-modeling`)
- **Zero Non-Manifold / Zero Floating Geometry:** Every accessory (visors, shields, prisms, crowns, spines) must physically intersect or anchor into the primary lathe/Staunton mesh.
- **Smooth Normals & Specular Breakup:** Always recompute vertex normals (`computeVertexNormals()`), pair `roughnessMap` and `bumpMap` on `MeshPhysicalMaterial`, and separate White (`#f1f5f9`, `roughness: 0.28`, `metalness: 0.35`) from Black (`#0b1120`, `roughness: 0.22`, `metalness: 0.65`) with Fresnel/emissive edge rimming and `y = 0.02` diegetic pedestal rings.
- **Zero Uncompiled Shader Stutter:** Preload all `.glb` piece meshes + arena `.hdr` environment maps and run `gl.compile(scene, camera)` inside `MatchLoadingScreen` before revealing the board.

## 2. Camera Juice & Edit Pacing (`awesome-gamedev-agent-skills` + 7 Reference Shorts)
- **ZaveeCHESS / CHESS.chief Beat-Synced Edit Language:**
  - **2D Zoom Punch & Micro-Tilt:** Trigger GPU-only `transform: scale(1.08–1.14) rotate(±1.4deg)` on captures, checks, and `!!` brilliancies, decaying elastically in `260–420ms`.
  - **3D Dolly-In & Impact Shake:** On captures/brilliancies/check, briefly dolly the Three.js camera `10–14%` toward the target square with subtle roll/shake and smooth cubic return.
  - **Promotion Transmutation (`V09wOvcJJbM`):** Darken surrounding board, converge luminous chains/rings onto the 8th-rank pawn with orbiting Q/R/B/N silhouettes, and burst radial light on promotion.
  - **Brilliant Cut-In (`NFdQmccbLTE` & `9EqCFENiBAc`):** Brief `280ms` dark spotlight + lit protagonist piece silhouette before impact on `!!` sacrifices or multi-fork captures.
  - **On-Board 3D Checkmate Executions:** Never swap to a generic empty stage; swoop the real board camera directly to the defeated King's square while all remaining pieces stay visible, executing one of 18 unique role×faction lethal choreographies.

## 3. Audio Synchronization
- **Lobby Ambient -> Arena Crossfade:** Unlock audio on first pointer/key gesture in the Lobby and crossfade `1.5s` into the active arena theme on match start.
- **Phonk / Brazilian Funk Edit Engine (`Tone.js`):** During Highlights / Recreations and `!!` climax moments, drive a punchy 140 BPM 808 sub-bass + syncopated cowbell/snare groove synced with move transitions and beat drops.
