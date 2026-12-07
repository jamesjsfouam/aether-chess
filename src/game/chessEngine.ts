import {
  cloneBoard,
  cloneGameState,
  createInitialGameState,
  executeMove,
  findKing,
  getLegalMovesForSquare,
  inBounds,
  isKingInCheck,
} from '../engine/chessRules';
import { coordsToSquare } from '../engine/fen';
import {
  ENERGY_ECONOMY,
  getCaptureEnergyGain,
  type V6FactionId,
  toV6Faction,
} from '../config/balanceConfig';
import { getPerkEffectiveValue } from './perksEngine';
import type {
  Color,
  Coord,
  DeckConfig,
  FactionId,
  GameState,
  LegalMove,
  Piece,
  PieceType,
} from '../engine/types';

export type TacticalStatusTag =
  | 'shielded'
  | 'stunned'
  | 'phased'
  | 'hive_linked'
  | 'royal_ward';

export interface TacticalPieceState {
  id: string;
  type: PieceType;
  color: Color;
  faction: V6FactionId;
  shieldCharges: number;
  maxShieldCharges: number;
  stunTurnsRemaining: number;
  fortifyStacks: number;
  abilityCooldown: number;
  hasMoved: boolean;
  timesPromotedOrBuffed: number;
  statusTags: TacticalStatusTag[];
}

export interface PipelineEvent {
  type:
    | 'on_validate_origin'
    | 'on_shield_blocked'
    | 'on_velo_soberano_triggered'
    | 'on_energy_gained'
    | 'on_perk_triggered'
    | 'on_turn_end'
    | 'on_match_status_check';
  square?: Coord;
  targetSquare?: Coord;
  message: string;
}

export interface TacticalTurnContext {
  activePerks: Record<Color, Record<string, number>>;
  energy: Record<Color, number>;
  turnCount: number;
  turnsWithoutLoss: Record<Color, number>;
  bishopMovesCount: Record<Color, number>;
  veloSoberanoUsed: Record<Color, boolean>;
  furiaBastionUsed: Record<Color, boolean>;
  recycledReserve: Record<Color, PieceType[]>;
  pendingKnightFlank?: { color: Color; square: Coord } | null;
}

export interface ResolveTurnResult {
  accepted: boolean;
  reason?: string;
  hudMessage?: string;
  notation?: string;
  shieldBlocked: boolean;
  state: GameState;
  context: TacticalTurnContext;
  events: PipelineEvent[];
}

export function toTacticalPieceState(
  piece: Piece,
  maxShieldCharges = 3
): TacticalPieceState {
  const shieldCharges = piece.shieldCharges ?? 0;
  const stunTurnsRemaining = piece.frozenTurns ?? 0;
  const statusTags: TacticalStatusTag[] = [];
  if (shieldCharges > 0) statusTags.push('shielded');
  if (stunTurnsRemaining > 0) statusTags.push('stunned');
  if (piece.refractActive || piece.shapeshiftActive) statusTags.push('phased');
  if ((piece.blessedTurns ?? 0) > 0) statusTags.push('royal_ward');

  return {
    id: piece.id,
    type: piece.type,
    color: piece.color,
    faction: toV6Faction(piece.faction),
    shieldCharges,
    maxShieldCharges,
    stunTurnsRemaining,
    fortifyStacks: 0,
    abilityCooldown: piece.cooldown,
    hasMoved: piece.hasMoved,
    timesPromotedOrBuffed: 0,
    statusTags,
  };
}

export function createTacticalContext(
  whitePerks: Record<string, number> = {},
  blackPerks: Record<string, number> = {}
): TacticalTurnContext {
  const whiteBonus = getPerkEffectiveValue(
    'inercia_tactica',
    whitePerks.inercia_tactica ?? 0
  );
  const blackBonus = getPerkEffectiveValue(
    'inercia_tactica',
    blackPerks.inercia_tactica ?? 0
  );

  return {
    activePerks: {
      w: { ...whitePerks },
      b: { ...blackPerks },
    },
    energy: {
      w: Math.min(ENERGY_ECONOMY.maxEnergy, ENERGY_ECONOMY.initialEnergy + whiteBonus),
      b: Math.min(ENERGY_ECONOMY.maxEnergy, ENERGY_ECONOMY.initialEnergy + blackBonus),
    },
    turnCount: 1,
    turnsWithoutLoss: { w: 0, b: 0 },
    bishopMovesCount: { w: 0, b: 0 },
    veloSoberanoUsed: { w: false, b: false },
    furiaBastionUsed: { w: false, b: false },
    recycledReserve: { w: [], b: [] },
    pendingKnightFlank: null,
  };
}

export function applyMatchStartPerksToBoard(
  state: GameState,
  context: TacticalTurnContext
): GameState {
  const next = cloneGameState(state);
  for (const color of ['w', 'b'] as const) {
    const perks = context.activePerks[color];
    const pawnShield = (perks.egida_vanguardia ?? 0) > 0 ? 1 : 0;
    const rookShields = getPerkEffectiveValue(
      'bastion_mamposteria',
      perks.bastion_mamposteria ?? 0
    );
    const hasQueenCrown = (perks.corona_de_singularidad ?? 0) > 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = next.board[r][c];
        if (!piece || piece.color !== color) continue;

        if (piece.type === 'p' && pawnShield > 0) {
          piece.shieldCharges = (piece.shieldCharges ?? 0) + pawnShield;
        }
        if (piece.type === 'r' && rookShields > 0) {
          piece.shieldCharges = (piece.shieldCharges ?? 0) + rookShields;
        }
        if (piece.type === 'q' && hasQueenCrown) {
          piece.cooldown = 0;
        }
      }
    }
  }
  return next;
}

/**
 * Generates Bishop diagonal moves with `lente_refractaria` allowing piercing through 1 allied piece.
 */
export function getBishopMovesWithRefraction(
  state: GameState,
  from: Coord,
  allowAllyPierce: boolean
): LegalMove[] {
  const piece = state.board[from.row]?.[from.col];
  if (!piece || piece.type !== 'b') return getLegalMovesForSquare(state, from);
  if (!allowAllyPierce) return getLegalMovesForSquare(state, from);

  const baseMoves = getLegalMovesForSquare(state, from);
  const extraMoves: LegalMove[] = [];
  const dirs = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];

  for (const [dr, dc] of dirs) {
    let piercedAllies = 0;
    let r = from.row + dr;
    let c = from.col + dc;
    while (inBounds(r, c)) {
      const occ = state.board[r][c];
      if (!occ) {
        if (piercedAllies === 1) {
          const cand: LegalMove = { from, to: { row: r, col: c } };
          const sim = cloneGameState(state);
          sim.board[r][c] = sim.board[from.row][from.col];
          sim.board[from.row][from.col] = null;
          if (!isKingInCheck(sim, piece.color)) {
            extraMoves.push(cand);
          }
        }
      } else if (occ.color === piece.color) {
        if (piercedAllies === 0) {
          piercedAllies = 1;
        } else {
          break;
        }
      } else {
        if (piercedAllies === 1) {
          const cand: LegalMove = { from, to: { row: r, col: c } };
          const sim = cloneGameState(state);
          sim.board[r][c] = sim.board[from.row][from.col];
          sim.board[from.row][from.col] = null;
          if (!isKingInCheck(sim, piece.color)) {
            extraMoves.push(cand);
          }
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return [...baseMoves, ...extraMoves];
}

function addEnergy(
  context: TacticalTurnContext,
  color: Color,
  amount: number
): void {
  context.energy[color] = Math.min(
    ENERGY_ECONOMY.maxEnergy,
    Math.max(0, context.energy[color] + amount)
  );
}

/**
 * 6-Stage Deterministic Turn Resolution Pipeline (`resolveTurnPipeline`):
 * 1. on_validate_origin
 * 2. on_before_capture (shield bounce + check legality guard)
 * 3. on_check_validation (velo_soberano + strict king safety)
 * 4. on_after_move (board/FEN/energy/post-move perks)
 * 5. on_turn_end (cooldowns, stun ticks, passive board perks)
 * 6. on_match_status_check (checkmate/stalemate/insufficient material)
 */
export function resolveTurnPipeline(
  state: GameState,
  move: LegalMove,
  context: TacticalTurnContext
): ResolveTurnResult {
  const events: PipelineEvent[] = [];
  const nextContext: TacticalTurnContext = {
    activePerks: { w: { ...context.activePerks.w }, b: { ...context.activePerks.b } },
    energy: { ...context.energy },
    turnCount: context.turnCount,
    turnsWithoutLoss: { ...context.turnsWithoutLoss },
    bishopMovesCount: { ...context.bishopMovesCount },
    veloSoberanoUsed: { ...context.veloSoberanoUsed },
    furiaBastionUsed: { ...context.furiaBastionUsed },
    recycledReserve: {
      w: [...context.recycledReserve.w],
      b: [...context.recycledReserve.b],
    },
    pendingKnightFlank: null,
  };

  const originPiece = state.board[move.from.row]?.[move.from.col];
  if (!originPiece || originPiece.color !== state.turn) {
    return {
      accepted: false,
      reason: 'No hay pieza válida del jugador activo en origen.',
      shieldBlocked: false,
      state,
      context,
      events,
    };
  }

  const moverColor = originPiece.color;
  const enemyColor: Color = moverColor === 'w' ? 'b' : 'w';
  const moverPerks = nextContext.activePerks[moverColor];
  const enemyPerks = nextContext.activePerks[enemyColor];

  // STAGE 1: on_validate_origin
  const stunRemaining = originPiece.frozenTurns ?? 0;
  if (stunRemaining > 0) {
    const hudMessage = `Unidad aturdida · ${stunRemaining} turno restante`;
    events.push({
      type: 'on_validate_origin',
      square: move.from,
      message: hudMessage,
    });
    return {
      accepted: false,
      reason: hudMessage,
      hudMessage,
      shieldBlocked: false,
      state,
      context,
      events,
    };
  }

  const hasRefractLens =
    originPiece.type === 'b' && (moverPerks.lente_refractaria ?? 0) > 0;
  const legalMoves = hasRefractLens
    ? getBishopMovesWithRefraction(state, move.from, true)
    : getLegalMovesForSquare(state, move.from);

  const matchedMove = legalMoves.find(
    (m) =>
      m.to.row === move.to.row &&
      m.to.col === move.to.col &&
      m.promotion === move.promotion
  );

  if (!matchedMove) {
    return {
      accepted: false,
      reason: 'Movimiento ilegal según las reglas de ajedrez.',
      shieldBlocked: false,
      state,
      context,
      events,
    };
  }

  // STAGE 2: on_before_capture (Functional Shield Interception for BOTH sides)
  const targetPiece = state.board[matchedMove.to.row]?.[matchedMove.to.col];
  if (targetPiece && targetPiece.color === enemyColor && (targetPiece.shieldCharges ?? 0) > 0) {
    const simBounce = cloneGameState(state);
    const simTarget = simBounce.board[matchedMove.to.row][matchedMove.to.col]!;
    const simAttacker = simBounce.board[matchedMove.from.row][matchedMove.from.col]!;
    simTarget.shieldCharges = Math.max(0, (simTarget.shieldCharges ?? 1) - 1);
    simAttacker.hasMoved = true;

    // Check-legality guard: if attacker was in check and bouncing leaves king in check, move is illegal
    if (isKingInCheck(simBounce, moverColor)) {
      const reason = 'Movimiento ilegal: el rebote contra Escudo deja al Rey en jaque.';
      return {
        accepted: false,
        reason,
        hudMessage: reason,
        shieldBlocked: false,
        state,
        context,
        events,
      };
    }

    const notation = `${coordsToSquare(matchedMove.from)}×${coordsToSquare(matchedMove.to)} [ESCUDO]`;
    simBounce.turn = enemyColor;
    if (moverColor === 'b') {
      simBounce.fullmoveNumber += 1;
    }
    simBounce.enPassantTarget = null;
    simBounce.lastMove = { from: matchedMove.from, to: matchedMove.to };
    simBounce.lastEvent = {
      id: `shield_${Date.now()}`,
      type: 'shield_bounce',
      faction: targetPiece.faction,
      from: matchedMove.from,
      to: matchedMove.to,
    };
    simBounce.moveHistory.push({
      id: `mv_shield_${simBounce.moveHistory.length + 1}`,
      turnNumber: state.fullmoveNumber,
      color: moverColor,
      notation,
      pieceType: originPiece.type,
      from: matchedMove.from,
      to: matchedMove.to,
      kind: 'shield_bounce',
      faction: originPiece.faction,
      details: `Escudo absorbió la captura (${simTarget.shieldCharges} carga(s) restante(s)).`,
    });

    events.push({
      type: 'on_shield_blocked',
      square: matchedMove.from,
      targetSquare: matchedMove.to,
      message: `${notation} · Cúpula absorbió el impacto`,
    });

    // Advance turn-end ticks & energy for completed turn
    addEnergy(nextContext, moverColor, ENERGY_ECONOMY.perTurnCompleted);
    applyTurnEndTickToBoard(simBounce, nextContext, moverColor, events);

    return {
      accepted: true,
      notation,
      shieldBlocked: true,
      state: simBounce,
      context: nextContext,
      events,
    };
  }

  // STAGE 3 & 4: Execute legal move + Check Validation + Energy & Post-Move Perks
  let nextState: GameState;
  if (hasRefractLens && !getLegalMovesForSquare(state, move.from).some((m) => m.to.row === matchedMove.to.row && m.to.col === matchedMove.to.col)) {
    // Piercing diagonal move through 1 ally
    nextState = cloneGameState(state);
    const moving = nextState.board[matchedMove.from.row][matchedMove.from.col]!;
    moving.hasMoved = true;
    nextState.board[matchedMove.to.row][matchedMove.to.col] = moving;
    nextState.board[matchedMove.from.row][matchedMove.from.col] = null;
    nextState.turn = enemyColor;
    if (moverColor === 'b') nextState.fullmoveNumber += 1;
    nextState.lastMove = { from: matchedMove.from, to: matchedMove.to };
  } else {
    nextState = executeMove(state, matchedMove);
  }

  // Check if opponent's King received check and has velo_soberano 1/1
  if (
    isKingInCheck(nextState, enemyColor) &&
    (enemyPerks.velo_soberano ?? 0) > 0 &&
    !nextContext.veloSoberanoUsed[enemyColor]
  ) {
    const enemyKingCoord = findKing(nextState.board, enemyColor);
    if (enemyKingCoord) {
      const king = nextState.board[enemyKingCoord.row][enemyKingCoord.col];
      if (king) {
        king.shieldCharges = Math.max(king.shieldCharges ?? 0, 1);
        nextContext.veloSoberanoUsed[enemyColor] = true;
        events.push({
          type: 'on_velo_soberano_triggered',
          square: enemyKingCoord,
          message: 'Velo Soberano interceptó el primer jaque (+1 Escudo al Rey).',
        });
      }
    }
  }

  // Energy generation
  let gainedEnergy = ENERGY_ECONOMY.perTurnCompleted;
  if (targetPiece) {
    gainedEnergy += getCaptureEnergyGain(targetPiece.type);
    gainedEnergy += getPerkEffectiveValue(
      'suministro_de_eter',
      moverPerks.suministro_de_eter ?? 0
    );
    nextContext.turnsWithoutLoss[enemyColor] = 0;

    // Protocolo de reciclaje (first captured piece goes to reserve)
    if (
      (enemyPerks.protocolo_de_reciclaje ?? 0) > 0 &&
      nextContext.recycledReserve[enemyColor].length === 0 &&
      targetPiece.type !== 'k'
    ) {
      nextContext.recycledReserve[enemyColor].push(targetPiece.type);
      events.push({
        type: 'on_perk_triggered',
        message: `Protocolo de Reciclaje guardó ${targetPiece.type.toUpperCase()} en reserva.`,
      });
    }
  } else {
    nextContext.turnsWithoutLoss[enemyColor] += 1;
  }

  // Perk: marcha_forzada (Pawn crosses row 5 -> row <= 3 for White, row >= 4 for Black)
  if (originPiece.type === 'p' && (moverPerks.marcha_forzada ?? 0) > 0) {
    const crossedFifth =
      (moverColor === 'w' && matchedMove.to.row <= 3 && matchedMove.from.row > 3) ||
      (moverColor === 'b' && matchedMove.to.row >= 4 && matchedMove.from.row < 4);
    if (crossedFifth) {
      const bonus = getPerkEffectiveValue('marcha_forzada', moverPerks.marcha_forzada);
      gainedEnergy += bonus;
      events.push({
        type: 'on_perk_triggered',
        square: matchedMove.to,
        message: `Marcha Forzada otorgó +${bonus} Energía.`,
      });
    }
  }

  // Perk: resonancia_diagonal (+1 energy every 2 bishop moves)
  if (originPiece.type === 'b' && (moverPerks.resonancia_diagonal ?? 0) > 0) {
    nextContext.bishopMovesCount[moverColor] += 1;
    if (nextContext.bishopMovesCount[moverColor] % 2 === 0) {
      gainedEnergy += 1;
      events.push({
        type: 'on_perk_triggered',
        square: matchedMove.to,
        message: 'Resonancia Diagonal otorgó +1 Energía.',
      });
    }
  }

  // Perk: soberania_letal (Queen capture grants +2/+1/stack energy & +1 enemy CD)
  if (originPiece.type === 'q' && targetPiece && (moverPerks.soberania_letal ?? 0) > 0) {
    const bonus = getPerkEffectiveValue('soberania_letal', moverPerks.soberania_letal);
    gainedEnergy += bonus;
    // Increase cooldown on first enemy piece found
    outer: for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const ep = nextState.board[r][c];
        if (ep && ep.color === enemyColor && ep.type !== 'k') {
          ep.cooldown += 1;
          break outer;
        }
      }
    }
    events.push({
      type: 'on_perk_triggered',
      square: matchedMove.to,
      message: `Soberanía Letal otorgó +${bonus} Energía y +1 CD rival.`,
    });
  }

  // Perk: flanqueo_relampago (Knight capture grants optional orthogonal step)
  if (originPiece.type === 'n' && targetPiece && (moverPerks.flanqueo_relampago ?? 0) > 0) {
    nextContext.pendingKnightFlank = { color: moverColor, square: matchedMove.to };
    events.push({
      type: 'on_perk_triggered',
      square: matchedMove.to,
      message: 'Flanqueo Relámpago disponible: paso ortogonal de 1 casilla.',
    });
  }

  // Perk: impacto_sismico (Knight stuns adjacent enemy pawns)
  if (originPiece.type === 'n' && (moverPerks.impacto_sismico ?? 0) > 0) {
    let remainingStuns = getPerkEffectiveValue('impacto_sismico', moverPerks.impacto_sismico);
    for (let dr = -1; dr <= 1 && remainingStuns > 0; dr++) {
      for (let dc = -1; dc <= 1 && remainingStuns > 0; dc++) {
        if (dr === 0 && dc === 0) continue;
        const rr = matchedMove.to.row + dr;
        const cc = matchedMove.to.col + dc;
        if (!inBounds(rr, cc)) continue;
        const adj = nextState.board[rr][cc];
        if (adj && adj.color === enemyColor && adj.type === 'p') {
          adj.frozenTurns = Math.max(adj.frozenTurns ?? 0, 1);
          remainingStuns -= 1;
        }
      }
    }
  }

  // Perk: vanguardia_blindada (Turn 1 first moved piece receives 1 shield)
  if (nextContext.turnCount <= 2 && (moverPerks.vanguardia_blindada ?? 0) > 0) {
    const movedPiece = nextState.board[matchedMove.to.row]?.[matchedMove.to.col];
    if (movedPiece && movedPiece.color === moverColor && (movedPiece.shieldCharges ?? 0) === 0) {
      movedPiece.shieldCharges = 1;
      events.push({
        type: 'on_perk_triggered',
        square: matchedMove.to,
        message: 'Vanguardia Blindada otorgó +1 Escudo.',
      });
    }
  }

  // Perk: tactica_de_desgaste (Check drains rival energy)
  if (isKingInCheck(nextState, enemyColor) && (moverPerks.tactica_de_desgaste ?? 0) > 0) {
    const drain = getPerkEffectiveValue('tactica_de_desgaste', moverPerks.tactica_de_desgaste);
    addEnergy(nextContext, enemyColor, -drain);
    events.push({
      type: 'on_perk_triggered',
      message: `Táctica de Desgaste drenó ${drain} Energía rival.`,
    });
  }

  addEnergy(nextContext, moverColor, gainedEnergy);
  events.push({
    type: 'on_energy_gained',
    message: `+${gainedEnergy} Energía (${nextContext.energy[moverColor]}/${ENERGY_ECONOMY.maxEnergy})`,
  });

  // STAGE 5: on_turn_end
  applyTurnEndTickToBoard(nextState, nextContext, moverColor, events);

  // STAGE 6: on_match_status_check
  events.push({
    type: 'on_match_status_check',
    message: `Estado: ${nextState.status}`,
  });

  return {
    accepted: true,
    notation: nextState.moveHistory[nextState.moveHistory.length - 1]?.notation,
    shieldBlocked: false,
    state: nextState,
    context: nextContext,
    events,
  };
}

function applyTurnEndTickToBoard(
  state: GameState,
  context: TacticalTurnContext,
  completedColor: Color,
  events: PipelineEvent[]
): void {
  context.turnCount += 1;
  const perks = context.activePerks[completedColor];

  // Cooldown & stun ticks for the side that just completed its turn
  const rooks: Coord[] = [];
  let aliveCount = 0;
  let mostAdvancedPiece: { coord: Coord; score: number } | null = null;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== completedColor) continue;
      aliveCount += 1;
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - 1);
      if (p.frozenTurns && p.frozenTurns > 0) {
        p.frozenTurns = Math.max(0, p.frozenTurns - 1);
      }
      if (p.type === 'r') rooks.push({ row: r, col: c });
      if (p.type !== 'k') {
        const adv = completedColor === 'w' ? 7 - r : r;
        if (!mostAdvancedPiece || adv > mostAdvancedPiece.score) {
          mostAdvancedPiece = { coord: { row: r, col: c }, score: adv };
        }
      }
    }
  }

  // Perk: linea_de_fuego (2 connected rooks regenerate 1 shield every 6 turns)
  if ((perks.linea_de_fuego ?? 0) > 0 && rooks.length >= 2 && context.turnCount % 6 === 0) {
    const [r1, r2] = rooks;
    const sameRow = r1.row === r2.row;
    const sameCol = r1.col === r2.col;
    if (sameRow || sameCol) {
      let clear = true;
      const dr = Math.sign(r2.row - r1.row);
      const dc = Math.sign(r2.col - r1.col);
      let rr = r1.row + dr;
      let cc = r1.col + dc;
      while (rr !== r2.row || cc !== r2.col) {
        if (state.board[rr][cc]) {
          clear = false;
          break;
        }
        rr += dr;
        cc += dc;
      }
      if (clear) {
        for (const rc of [r1, r2]) {
          const rook = state.board[rc.row][rc.col];
          if (rook) rook.shieldCharges = Math.min(3, (rook.shieldCharges ?? 0) + 1);
        }
        events.push({
          type: 'on_perk_triggered',
          message: 'Línea de Fuego regeneró +1 Escudo en ambas Torres.',
        });
      }
    }
  }

  // Perk: baluarte_de_obsidiana
  const obsidianStacks = perks.baluarte_de_obsidiana ?? 0;
  if (obsidianStacks > 0) {
    const threshold = obsidianStacks >= 2 ? 2 : 3;
    if (
      context.turnsWithoutLoss[completedColor] > 0 &&
      context.turnsWithoutLoss[completedColor] % threshold === 0 &&
      mostAdvancedPiece
    ) {
      const target = state.board[mostAdvancedPiece.coord.row][mostAdvancedPiece.coord.col];
      if (target) {
        target.shieldCharges = Math.min(3, (target.shieldCharges ?? 0) + 1);
        events.push({
          type: 'on_perk_triggered',
          square: mostAdvancedPiece.coord,
          message: 'Baluarte de Obsidiana otorgó +1 Escudo.',
        });
      }
    }
  }

  // Perk: furia_del_ultimo_bastion (<= 5 pieces -> +1 shield & -2 CD)
  if (
    (perks.furia_del_ultimo_bastion ?? 0) > 0 &&
    !context.furiaBastionUsed[completedColor] &&
    aliveCount <= 5
  ) {
    context.furiaBastionUsed[completedColor] = true;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (!p || p.color !== completedColor) continue;
        p.shieldCharges = Math.min(3, (p.shieldCharges ?? 0) + 1);
        p.cooldown = Math.max(0, p.cooldown - 2);
      }
    }
    events.push({
      type: 'on_perk_triggered',
      message: 'Furia del Último Bastión activada (+1 Escudo y -2 CD).',
    });
  }

  events.push({
    type: 'on_turn_end',
    message: `Fin de turno ${context.turnCount}`,
  });
}

export function createTestDeck(faction: Exclude<FactionId, 'classic'> = 'future'): DeckConfig {
  return {
    mode: faction,
    slots: {
      p: faction,
      n: faction,
      b: faction,
      r: faction,
      q: faction,
      k: faction,
    },
  };
}

export function createV6InitialMatchState(faction: Exclude<FactionId, 'classic'> = 'future'): GameState {
  return createInitialGameState(createTestDeck(faction), 'tactical', 'boss1');
}

export function cloneCleanBoard(board: Piece[][]): (Piece | null)[][] {
  return cloneBoard(board);
}
