---
description: Plantilla guiada paso a paso para añadir una nueva facción jugable completa en Aether Chess (SVG duales, habilidades Táctica y Overpowered, lore, audio y evaluación en AetherEngine).
---

# Workflow `/new-faction` — Añadir Nueva Facción Jugable

1. **Tipos e Identidad (`src/engine/types.ts` y `src/engine/factions.ts`):**
   - Añade el nuevo `FactionId` y los `AbilityId` (versión Táctica y versión Overpowered por cada una de las 6 piezas: `p, n, b, r, q, k`).
   - Define en `FACTIONS`, `ABILITIES` y `UNIT_CATALOG_META` el nombre, lore, costes de energía (balanceados para el presupuesto de `15`) y descripciones sin emojis.

2. **Arte Vectorial Dual (`public/assets/pieces/<new-faction>/`):**
   - Siguiendo `.agent/skills/svg-sculptor/SKILL.md`, crea los 6 SVG blancos (`wP..wK.svg`) y los 6 SVG negros (`bP..bK.svg`) con silueta Staunton, IDs de gradiente únicos y contraste Blanco/Negro garantizado.
   - Ejecuta `npm.cmd run optimize:svg`.

3. **Materiales 3D y Emblema (`src/components/three/pieceGeometries.ts` y `src/components/icons/CustomIcons.tsx`):**
   - Agrega la paleta `white` y `black` en `getMaterials()` de `pieceGeometries.ts`.
   - Dibuja el emblema SVG geométrico de la facción en `CustomIcons.tsx` y conéctalo en `ArmyBuilderScreen.tsx` y `TowerMapScreen.tsx`.

4. **Lógica de Reglas y Motor IA (`src/engine/chessRules.ts` y `src/engine/AetherEngine.worker.ts`):**
   - Implementa los targets y efectos en `getAbilityTargets` y `executeActiveAbility` respetando `.agent/skills/tactical-balance-auditor/SKILL.md` (inmunidad del Rey y validación `!isKingInCheck`).
   - Añade el stinger sonoro de la facción en `src/services/externalMedia.ts` (`playToneAbilityStinger`) y `src/audio/AudioEngine.ts`.

5. **Validación Final:**
   - Ejecuta `/audit` (`npx.cmd tsc --noEmit`, `npm.cmd run build` y auditoría visual).
