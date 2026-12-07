---
name: tactical-balance-auditor
description: Protocolo para auditar balance de habilidades, presupuesto de 15 de Energía en el Armero Táctico, compatibilidad con AetherEngine y blindaje absoluto contra captura ilegal del Rey.
---

# Tactical Balance Auditor — Balance y Blindaje de Reglas

## 1. Blindaje Absoluto del Rey (Regla Cero)
- `canCaptureTarget` en `src/engine/chessRules.ts` **siempre** debe retornar `false` si `target.type === 'k'`.
- Toda habilidad de área, rayo, espora o daño (`eliminateOrStunBlackByAbility`, `detonatePendingLasers`, etc.) debe excluir explícitamente `type === 'k'`.
- `executeMove` debe mantener el guardrail que aborta cualquier captura accidental sobre un Rey y fuerza `finalizeTurnAndStatus`.
- Toda habilidad activa o de movimiento (`getAbilityTargets`, `getLegalMovesForSquare`) debe validar que el Rey del bando activo no quede en jaque (`!isKingInCheck(...)`) al finalizar la acción.
- `finalizeTurnAndStatus` y `detonatePendingLasers` deben evaluar inmediatamente Jaque Mate (`legalMoves.length === 0 && inCheck`) o Ahogado (`legalMoves.length === 0 && !inCheck`) y rellenar `checkmateMeta`.

## 2. Presupuesto de Energía y Cooldowns (`src/engine/factions.ts`)
- En **Modo Táctico** (y Campaña base), la suma de costes de las 6 ranuras en `UNIT_CATALOG_META` no puede superar `TACTICAL_ENERGY_BUDGET` (15 puntos; `18` con la reliquia `energy_reserve`).
- Ninguna habilidad Táctica debe tener cooldown `0` si realiza eliminación directa sin riesgo; rango recomendado: `2` a `4` turnos, y `usesRemaining` (`1` o `2`) en habilidades de invocación o bendición.
- Verifica que la reliquia `fractured_chronometer` reduzca el cooldown recién aplicado en `1` (mínimo `1`) sin volver a descontar en turnos posteriores.

## 3. Compatibilidad con `AetherEngine` (`src/engine/AetherEngine.worker.ts`)
- El árbol Minimax + Alpha-Beta + Quiescence Search debe usar `getAllLegalMoves(state, state.turn)` y nunca generar capturas sobre `type === 'k'`.
- Cualquier nueva mecánica de tablero (`hazards`, `shieldCharges`, `frozenTurns`) debe reflejarse tanto en `isSquareAttacked` / `canCaptureTarget` como en `evaluateBoard` del Worker.
