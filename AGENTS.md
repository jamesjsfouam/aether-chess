# AGENTS.md — AETHER CHESS: FACTIONS

Juego web de ajedrez táctico asimétrico 100% Single-Player (3 facciones: Imperio del Futuro, Reino Medieval, Enjambre Alienígena).
- Stack: React, TypeScript, Vite, Three.js (@react-three/fiber, @react-three/drei, @react-three/postprocessing), GSAP, Howler.js.
- Reglas estrictas:
  - Cero multijugador, salas online ni WebSockets.
  - UI Liquid Glass (`backdrop-filter: blur`), cero emojis Unicode, `tabular-nums` en relojes/métricas.
  - Modo 3D Estudio predeterminado a pantalla completa (`100vw x 100vh`).
  - Nunca abrir modal de fin de partida antes de completar `gamePhase: 'checkmate_cinematic'`.
- Archivos clave: `src/App.tsx`, `src/engine/`, `src/components/ChessBoard3D.tsx`, `src/components/DynamicPieceLoader.tsx`, `src/components/ArenaEnvironmentBuilder.ts`, `src/components/PieceAnimationController.ts`, `src/audio/AudioEngine.ts`.
- Comandos obligatorios antes de finalizar cambios:
  - `npx tsc --noEmit`
  - `npm run build`
