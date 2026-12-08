import {
  cloneBoard,
  cloneGameState,
  createInitialGameState,
  applyMoveEffects,
  finishResolvedMove,
  findKing,
  getLegalMovesForSquare,
  inBounds,
  isKingInCheck,
} from '../engine/chessRules';
import {
  ENERGY_ECONOMY,
  getCaptureEnergyGain,
  getAbilityBalance,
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
  recyclingUsed?: Partial<Record<Color, boolean>>;
  royalDecreeUsed?: Partial<Record<Color, boolean>>;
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

        if (piece.type === 'b' && perks.lente_refractaria) piece.refractingBishop = true;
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
  next.tacticalContext = context;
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
  if (!allowAllyPierce) return getLegalMovesForSquare(state, from);
  const context = state.tacticalContext ?? createTacticalContext();
  const activePerks = {
    ...context.activePerks,
    [state.turn]: { ...context.activePerks[state.turn], lente_refractaria: 1 },
  };
  return getLegalMovesForSquare({ ...state, tacticalContext: { ...context, activePerks } }, from);
}

export function getBishopRefractionCandidates(state: GameState, from: Coord): LegalMove[] {
  const piece = state.board[from.row][from.col];
  const moves: LegalMove[] = [];
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let pierced = false;
    for (let row = from.row + dr, col = from.col + dc; inBounds(row, col); row += dr, col += dc) {
      const target = state.board[row][col];
      if (state.hazards.some((hazard) =>
        hazard.row === row && hazard.col === col && (hazard.kind === 'energy_wall' || hazard.kind === 'fire')
      )) break;
      if (target?.color === piece?.color && target) {
        if (pierced) break;
        pierced = true;
        continue;
      }
      if (pierced && target?.type !== 'k') moves.push({ from, to: { row, col } });
      if (target) break;
    }
  }
  return moves;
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
  context: TacticalTurnContext,
  project?: (next: GameState) => GameState
): ResolveTurnResult {
  const events: PipelineEvent[] = [];
  const nextContext: TacticalTurnContext = {
    ...context,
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
  const legalMoves = project ? [move] : hasRefractLens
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

  const captureSquare = matchedMove.isEnPassant
    ? { row: matchedMove.from.row, col: matchedMove.to.col }
    : matchedMove.to;
  const nextState = applyMoveEffects(state, matchedMove);
  if (matchedMove.tacticalAction && nextState.tacticalContext) {
    nextContext.royalDecreeUsed = nextState.tacticalContext.royalDecreeUsed;
    nextContext.energy = { ...nextState.tacticalContext.energy };
    nextContext.recycledReserve[moverColor] = [...nextState.tacticalContext.recycledReserve[moverColor]];
  }
  nextState.tacticalContext = nextContext;
  const shieldBlocked = nextState.lastEvent?.type === 'shield_bounce';
  const targetPiece = shieldBlocked || matchedMove.tacticalAction
    ? null : state.board[captureSquare.row][captureSquare.col];

  if (shieldBlocked) {
    events.push({
      type: 'on_shield_blocked',
      square: matchedMove.from,
      targetSquare: matchedMove.to,
      message: 'La cúpula absorbió el impacto.',
    });
  }

  // Energy generation
  let gainedEnergy = 0;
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
      !nextContext.recyclingUsed?.[enemyColor] &&
      nextContext.recycledReserve[enemyColor].length === 0 &&
      targetPiece.type !== 'k'
    ) {
      nextContext.recyclingUsed = { ...nextContext.recyclingUsed, [enemyColor]: true };
      nextContext.recycledReserve[enemyColor].push(targetPiece.type);
      events.push({
        type: 'on_perk_triggered',
        message: `Protocolo de Reciclaje guardó ${targetPiece.type.toUpperCase()} en reserva.`,
      });
    }
  } else if (!state.pendingBonusMove) {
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
    nextState.pendingBonusMove ??= { from: matchedMove.to, kind: 'templar_step' };
    if (!getLegalMovesForSquare(nextState, matchedMove.to).length) {
      nextState.pendingBonusMove = null;
      nextContext.pendingKnightFlank = null;
    }
    events.push({
      type: 'on_perk_triggered',
      square: matchedMove.to,
      message: 'Flanqueo Relámpago disponible: paso ortogonal de 1 casilla.',
    });
  }

  if (originPiece.type === 'n' && !shieldBlocked && !state.pendingBonusMove) {
    applySeismicImpact(nextState, moverColor, matchedMove.to);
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

  if (!nextState.pendingBonusMove) gainedEnergy += ENERGY_ECONOMY.perTurnCompleted;
  addEnergy(nextContext, moverColor, gainedEnergy);
  events.push({
    type: 'on_energy_gained',
    message: `+${gainedEnergy} Energía (${nextContext.energy[moverColor]}/${ENERGY_ECONOMY.maxEnergy})`,
  });

  // STAGE 5: on_turn_end
  if (!nextState.pendingBonusMove) applyTurnEndTickToBoard(nextState, nextContext, moverColor, events);
  const result = project ? project(nextState) : finishResolvedMove(state, nextState, matchedMove);
  const resolvedContext = result.tacticalContext ?? nextContext;
  if (!context.veloSoberanoUsed[enemyColor] && resolvedContext.veloSoberanoUsed[enemyColor]) {
    events.push({
      type: 'on_velo_soberano_triggered',
      square: findKing(result.board, enemyColor) ?? undefined,
      message: 'Velo Soberano otorgó 1 carga de Escudo al Rey al recibir jaque.',
    });
  }

  // STAGE 6: on_match_status_check
  events.push({
    type: 'on_match_status_check',
    message: `Estado: ${result.status}`,
  });

  return {
    accepted: true,
    notation: nextState.moveHistory[nextState.moveHistory.length - 1]?.notation,
    shieldBlocked,
    state: result,
    context: resolvedContext,
    events,
  };
}

export function applySovereignVeil(state: GameState, color: Color): void {
  const context = state.tacticalContext;
  if (!context?.activePerks[color].velo_soberano || context.veloSoberanoUsed[color]) return;
  const square = findKing(state.board, color);
  if (!square || !isKingInCheck(state, color)) return;
  const king = state.board[square.row][square.col]!;
  king.shieldCharges = Math.max(king.shieldCharges ?? 0, 1);
  state.tacticalContext = {
    ...context,
    veloSoberanoUsed: { ...context.veloSoberanoUsed, [color]: true },
  };
}

export function getTacticalAbilityCost(context: TacticalTurnContext, piece: Piece): number {
  const perks = context.activePerks[piece.color];
  const crownDiscount = piece.type === 'q' && perks.corona_de_singularidad ? 1 : 0;
  const openingDiscount = context.turnCount <= 8 && perks.eco_de_apertura ? 1 : 0;
  return Math.max(1, getAbilityBalance(piece.faction, piece.type).energyCost - crownDiscount - openingDiscount);
}

export function applyTacticalStun(state: GameState, square: Coord): boolean {
  const piece = state.board[square.row]?.[square.col];
  if (!piece) return false;
  if (!piece.commandStunGuardUsed && state.tacticalContext?.activePerks[piece.color].presencia_de_mando) {
    const king = findKing(state.board, piece.color);
    if (king && Math.max(Math.abs(king.row - square.row), Math.abs(king.col - square.col)) === 1) {
      piece.commandStunGuardUsed = true;
      return false;
    }
  }
  piece.frozenTurns = Math.max(piece.frozenTurns ?? 0, 1);
  return true;
}

function applySeismicImpact(state: GameState, color: Color, square: Coord): void {
  const context = state.tacticalContext;
  if (!context) return;
  let remaining = getPerkEffectiveValue('impacto_sismico', context.activePerks[color].impacto_sismico ?? 0);
  for (let row = square.row - 1; row <= square.row + 1 && remaining > 0; row++) {
    for (let col = square.col - 1; col <= square.col + 1 && remaining > 0; col++) {
      const enemy = state.board[row]?.[col];
      if (enemy?.type !== 'p' || enemy.color === color) continue;
      applyTacticalStun(state, { row, col });
      remaining -= 1;
    }
  }
}

export function completeTacticalTurn(state: GameState, color: Color, ability?: { piece: Piece; target: Coord }): void {
  const previous = state.tacticalContext;
  if (!previous) return;
  const context = {
    ...previous,
    energy: { ...previous.energy },
    furiaBastionUsed: { ...previous.furiaBastionUsed },
    pendingKnightFlank: null,
  };
  state.tacticalContext = context;
  if (ability) {
    const { piece, target } = ability;
    const perks = context.activePerks[color];
    addEnergy(context, color, -getTacticalAbilityCost(previous, piece));
    const caster = state.board.flat().find((unit) => unit?.id === piece.id);
    if (caster && caster.cooldown > 0) {
      const bishopDiscount = piece.type === 'b'
        ? getPerkEffectiveValue('resonancia_diagonal', perks.resonancia_diagonal ?? 0)
        : 0;
      const ascensionDiscount = Math.floor((perks.catalizador_de_ascension ?? 0) / 2);
      caster.cooldown = Math.max(1, caster.cooldown - bishopDiscount - ascensionDiscount);
    }
    if (piece.type === 'n' && state.board[target.row][target.col]?.id === piece.id) {
      applySeismicImpact(state, color, target);
    }
  }
  addEnergy(context, color, ENERGY_ECONOMY.perTurnCompleted);
  applyTurnEndTickToBoard(state, context, color, []);
}

function applyTurnEndTickToBoard(
  state: GameState,
  context: TacticalTurnContext,
  completedColor: Color,
  events: PipelineEvent[]
): void {
  context.turnCount += 1;
  const perks = context.activePerks[completedColor];
  const completedTurns = Math.floor((context.turnCount - 1 + (completedColor === 'w' ? 1 : 0)) / 2);
  if (perks.presencia_de_mando && completedTurns % 4 === 0) {
    const king = findKing(state.board, completedColor);
    if (king) {
      for (const [row, rank] of state.board.entries()) {
        for (const [col, piece] of rank.entries()) {
          if (piece?.color !== completedColor || piece.type === 'k') continue;
          if (Math.max(Math.abs(row - king.row), Math.abs(col - king.col)) !== 1) continue;
          piece.shieldCharges = Math.min(3, (piece.shieldCharges ?? 0) +
            getPerkEffectiveValue('presencia_de_mando', perks.presencia_de_mando));
        }
      }
    }
  }

  // Cooldown & stun ticks for the side that just completed its turn
  const rooks: Coord[] = [];
  let aliveCount = 0;
  let mostAdvancedPiece: { coord: Coord; score: number } | null = null;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== completedColor) continue;
      aliveCount += 1;
      if (completedColor === 'w' && p.frozenTurns) p.frozenTurns -= 1;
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
  if ((perks.linea_de_fuego ?? 0) > 0 && rooks.length >= 2 && completedTurns % 6 === 0) {
    const connected = new Set<Coord>();
    for (const [index, first] of rooks.entries()) {
      for (const second of rooks.slice(index + 1)) {
        if (first.row !== second.row && first.col !== second.col) continue;
        const dr = Math.sign(second.row - first.row);
        const dc = Math.sign(second.col - first.col);
        let row = first.row + dr;
        let col = first.col + dc;
        while (row !== second.row || col !== second.col) {
          if (state.board[row][col] || state.hazards.some((hazard) =>
            hazard.row === row && hazard.col === col && (hazard.kind === 'energy_wall' || hazard.kind === 'fire')
          )) break;
          row += dr;
          col += dc;
        }
        if (row === second.row && col === second.col) {
          connected.add(first);
          connected.add(second);
        }
      }
    }
    for (const { row, col } of connected) {
      const rook = state.board[row][col]!;
      rook.shieldCharges = Math.min(3, (rook.shieldCharges ?? 0) + 1);
    }
    if (connected.size > 0) {
      events.push({
        type: 'on_perk_triggered',
        message: 'Línea de Fuego regeneró +1 Escudo en las Torres conectadas.',
      });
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
