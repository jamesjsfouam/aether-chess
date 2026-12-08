import { ENERGY_ECONOMY, V6_TOWER_FLOORS } from '../config/balanceConfig';
import {
  applyMatchStartPerksToBoard,
  applySovereignVeil,
  applyTacticalStun,
  completeTacticalTurn,
  createTacticalContext,
  getBishopRefractionCandidates,
  getTacticalAbilityCost,
  resolveTurnPipeline,
} from '../game/chessEngine';
import { computeZobristHash } from './zobrist';
import { getAbilityForPiece, getPieceDisplayName } from './factions';
import { coordsToSquare, coordsToUci } from './fen';
import type {
  AbilityId,
  Board,
  BoardHazard,
  BossLevel,
  Color,
  Coord,
  DeckConfig,
  FactionId,
  GameMode,
  GameState,
  LegalMove,
  PendingLaser,
  Piece,
  PieceType,
  RelicId,
  VFXEvent,
} from './types';

let idCounter = 1;
let simulationDepth = 0;
let simulationId = 0;

function simulate<T>(apply: () => T): T {
  if (simulationDepth === 0) simulationId = 0;
  simulationDepth += 1;
  try {
    return apply();
  } finally {
    simulationDepth -= 1;
  }
}
export function nextUid(prefix = 'id'): string {
  if (simulationDepth) return `sim_${prefix}_${++simulationId}`;
  idCounter += 1;
  return `${prefix}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

export function cloneGameState(state: GameState): GameState {
  return {
    ...state,
    board: cloneBoard(state.board),
    boardHistory: [...state.boardHistory],
    positionCounts: { ...state.positionCounts },
    rewindHistory: [...state.rewindHistory],
    enPassantTarget: state.enPassantTarget ? { ...state.enPassantTarget } : null,
    sporeEggs: state.sporeEggs.map((e) => ({ ...e })),
    hazards: state.hazards.map((h) => ({ ...h })),
    pendingLasers: state.pendingLasers.map((l) => ({
      ...l,
      from: { ...l.from },
      direction: { ...l.direction },
      lineSquares: l.lineSquares.map((s) => ({ ...s })),
    })),
    pendingBonusMove: state.pendingBonusMove
      ? { from: { ...state.pendingBonusMove.from }, kind: state.pendingBonusMove.kind }
      : null,
    capturedByWhite: [...state.capturedByWhite],
    capturedByBlack: [...state.capturedByBlack],
    moveHistory: [...state.moveHistory],
    stats: { ...state.stats },
    lastMove: state.lastMove
      ? { from: { ...state.lastMove.from }, to: { ...state.lastMove.to } }
      : null,
    lastEvent: state.lastEvent ? { ...state.lastEvent } : null,
  };
}

function getInitialUses(abilityId?: AbilityId): number | undefined {
  if (
    abilityId === 'defense_matrix' ||
    abilityId === 'call_to_arms' ||
    abilityId === 'symbiosis'
  ) {
    return 1;
  }
  if (abilityId === 'blessing' || abilityId === 'mind_control') {
    return 2;
  }
  return undefined;
}

function getInitialShields(abilityId?: AbilityId): number | undefined {
  if (abilityId === 'steel_shield') return 1;
  if (abilityId === 'immortal_phalanx') return 2;
  return undefined;
}

export function makePiece(
  color: Color,
  type: PieceType,
  deck: DeckConfig,
  idSuffix: string,
  gameMode: GameMode = 'tactical'
): Piece {
  const faction = color === 'b' ? 'classic' : deck.slots[type];
  const abilityId = color === 'w' ? getAbilityForPiece(faction, type, gameMode) : undefined;
  return {
    id: `${color}_${type}_${idSuffix}`,
    color,
    type,
    faction,
    abilityId,
    cooldown: 0,
    usesRemaining: getInitialUses(abilityId),
    shieldCharges: getInitialShields(abilityId),
    blessedTurns: 0,
    frozenTurns: 0,
    stationaryTurns: 0,
    shapeshiftActive: false,
    refractActive: false,
    heroicChargeActive: false,
    hasMoved: false,
  };
}

function applyTacticalSiphonRelic(state: GameState): void {
  for (const targetType of ['q', 'r'] as const) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'w' && p.type === targetType && p.cooldown > 0) {
          p.cooldown -= 1;
          return;
        }
      }
    }
  }
}

export interface CampaignInitOptions {
  floor: number;
  relics: RelicId[];
  sanctuary?: boolean;
  overpoweredSlots?: Partial<Record<PieceType, boolean>>;
  blackFaction?: FactionId;
  isBossOverpowered?: boolean;
  activePerks?: Record<string, number>;
}

export function createInitialGameState(
  deck: DeckConfig,
  gameMode: GameMode = 'tactical',
  bossLevel: BossLevel = 'boss1',
  campaignOptions?: CampaignInitOptions,
  opponentFaction: FactionId = 'classic',
  unlockedRoles?: readonly PieceType[]
): GameState {
  const effectiveBossLevel: BossLevel = campaignOptions?.isBossOverpowered ? 'boss3' : bossLevel;
  const effectiveBlackFaction: FactionId = campaignOptions?.blackFaction ?? opponentFaction;
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const whiteBackRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const blackBackRank: PieceType[] =
    campaignOptions
      ? campaignOptions.isBossOverpowered
        ? ['r', 'n', 'q', 'q', 'k', 'q', 'n', 'r']
        : campaignOptions.floor === 4
        ? ['r', 'n', 'b', 'q', 'k', 'q', 'n', 'r']
        : whiteBackRank
      : gameMode === 'overpowered'
      ? effectiveBossLevel === 'boss2'
        ? ['r', 'r', 'q', 'q', 'k', 'q', 'r', 'r']
        : effectiveBossLevel === 'boss3'
        ? ['r', 'n', 'q', 'q', 'k', 'q', 'n', 'r']
        : ['r', 'n', 'b', 'q', 'k', 'q', 'n', 'r']
      : whiteBackRank;

  for (let c = 0; c < 8; c++) {
    const blackTop = makePiece('b', blackBackRank[c], deck, `b0_${c}`, gameMode);
    const blackPawn = makePiece('b', 'p', deck, `b1_${c}`, gameMode);
    if (effectiveBlackFaction !== 'classic') {
      blackTop.faction = effectiveBlackFaction;
      blackPawn.faction = effectiveBlackFaction;
    }
    board[0][c] = blackTop;
    board[1][c] = blackPawn;

    const whitePawn = makePiece('w', 'p', deck, `w6_${c}`, gameMode);
    const whiteTop = makePiece('w', whiteBackRank[c], deck, `w7_${c}`, gameMode);
    for (const piece of [whitePawn, whiteTop]) {
      if (unlockedRoles && !unlockedRoles.includes(piece.type)) {
        piece.faction = 'classic';
        piece.abilityId = undefined;
        piece.usesRemaining = undefined;
        piece.shieldCharges = undefined;
      }
    }
    board[6][c] = whitePawn;
    board[7][c] = whiteTop;
  }

  if (campaignOptions) {
    for (let r = 6; r <= 7; r++) {
      for (let c = 0; c < 8; c++) {
        const wp = board[r][c];
        if (!wp || wp.color !== 'w') continue;
        if (campaignOptions.overpoweredSlots?.[wp.type]) {
          const opAbility = getAbilityForPiece(wp.faction, wp.type, 'overpowered');
          wp.abilityId = opAbility;
          wp.usesRemaining = getInitialUses(opAbility);
          wp.shieldCharges = getInitialShields(opAbility);
        }
        if (wp.type === 'p' && (campaignOptions.sanctuary || campaignOptions.relics.includes('vanguard_aegis'))) {
          wp.shieldCharges = Math.max(wp.shieldCharges ?? 0, 1);
        }
      }
    }

    if (campaignOptions.floor === 1) {
      for (const col of [3, 4]) {
        const extraPawn = makePiece('b', 'p', deck, `camp1_p_${col}`, gameMode);
        extraPawn.hasMoved = true;
        board[2][col] = extraPawn;
      }
    } else if (campaignOptions.floor === 2) {
      for (const col of [0, 7]) {
        const rook = board[0][col];
        if (rook && rook.color === 'b') {
          rook.shieldCharges = Math.max(rook.shieldCharges ?? 0, 1);
        }
      }
    }
  }

  let initial: GameState = {
    gameMode,
    bossLevel: gameMode === 'overpowered' || campaignOptions?.isBossOverpowered ? effectiveBossLevel : undefined,
    bossPhase: 1,
    bossMovesCount: 0,
    board,
    boardHistory: [cloneBoard(board)],
    positionCounts: {},
    rewindHistory: [
      {
        board: cloneBoard(board),
        sporeEggs: [],
        hazards: [],
        capturedByWhite: [],
        capturedByBlack: [],
      },
    ],
    turn: 'w',
    enPassantTarget: null,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    sporeEggs: [],
    hazards: [],
    pendingLasers: [],
    pendingBonusMove: null,
    capturedByWhite: [],
    capturedByBlack: [],
    moveHistory: [],
    stats: {
      abilitiesUsed: 0,
      abilityKills: 0,
      brilliantMoves: 0,
      captures: 0,
      totalPlayerMoves: 0,
      accuracySum: 0,
    },
    status: 'playing',
    winner: null,
    lastMove: null,
    lastEvent: null,
    deck,
    campaignFloor: campaignOptions?.floor,
    activeRelics: campaignOptions?.relics,
    overpoweredSlots: campaignOptions?.overpoweredSlots,
  };
  if (campaignOptions) {
    const floor = V6_TOWER_FLOORS.find(({ floor }) => floor === campaignOptions.floor);
    const enemyPerks = Object.fromEntries(
      (floor?.enemyPerks ?? []).slice(0, floor?.enemyPerkCount ?? 0).map((id) => [id, 1])
    );
    initial = applyMatchStartPerksToBoard(initial, createTacticalContext(campaignOptions.activePerks, enemyPerks));
    initial.boardHistory[0] = cloneBoard(initial.board);
    initial.rewindHistory[0] = { ...initial.rewindHistory[0], board: cloneBoard(initial.board) };
    if (floor?.nodeType === 'final_boss' || campaignOptions.isBossOverpowered) {
      initial.bossInitialMaterial = getBlackMaterial(initial.board);
    }
  }
  initial.positionCounts[computeZobristHash(initial)] = 1;
  return initial;
}

export function findKing(board: Board, color: Color): Coord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

function isBlockingHazardAt(hazards: BoardHazard[], r: number, c: number): boolean {
  return hazards.some(
    (h) => h.row === r && h.col === c && (h.kind === 'energy_wall' || h.kind === 'fire')
  );
}

function hasAdjacentAlliedPawn(board: Board, r: number, c: number, color: Color): boolean {
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === color && p.type === 'p') return true;
    }
  }
  return false;
}



function isRangedEmitter(piece: Piece, diagonal: boolean): boolean {
  return piece.cooldown === 0 && (piece.usesRemaining ?? 1) > 0 &&
    (diagonal
      ? piece.abilityId === 'solar_prism' || piece.abilityId === 'prism_refract'
      : piece.abilityId === 'orbital_laser' || piece.abilityId === 'orbital_annihilator');
}

export function isSquareAttacked(
  board: Board,
  targetRow: number,
  targetCol: number,
  byColor: Color,
  hazards: BoardHazard[] = []
): boolean {
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetRow + pawnDir;
    const pc = targetCol + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p' && !(p.frozenTurns && p.frozenTurns > 0)) {
        return true;
      }
    }
  }

  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = targetRow + dr;
    const nc = targetCol + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (
        p &&
        p.color === byColor &&
        p.type === 'n' &&
        !p.shapeshiftActive &&
        !(p.frozenTurns && p.frozenTurns > 0)
      ) {
        return true;
      }
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetRow + dr;
      const kc = targetCol + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  const ortho = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of ortho) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      if (isBlockingHazardAt(hazards, r, c)) break;
      const p = board[r][c];
      if (p) {
        if (
          p.color === byColor &&
          (p.type === 'r' || p.type === 'q' || isRangedEmitter(p, false)) &&
          !(p.frozenTurns && p.frozenTurns > 0)
        ) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  const diag = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of diag) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    let crossedAlly = false;
    while (inBounds(r, c)) {
      if (isBlockingHazardAt(hazards, r, c)) break;
      const p = board[r][c];
      if (p) {
        if (
          p.color === byColor &&
          !(p.frozenTurns && p.frozenTurns > 0) &&
          (crossedAlly ? p.type === 'b' && p.refractingBishop : (p.type === 'b' ||
            p.type === 'q' ||
            isRangedEmitter(p, true) ||
            (p.type === 'n' && (p.shapeshiftActive || p.abilityId === 'acid_predator'))))
        ) {
          return true;
        }
        if (crossedAlly || p.color !== byColor) break;
        crossedAlly = true;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function getSquareAttackers(
  board: Board,
  targetRow: number,
  targetCol: number,
  byColor: Color,
  hazards: BoardHazard[] = []
): Array<{ from: Coord; pieceType: PieceType }> {
  const attackers: Array<{ from: Coord; pieceType: PieceType }> = [];

  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetRow + pawnDir;
    const pc = targetCol + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p' && !(p.frozenTurns && p.frozenTurns > 0)) {
        attackers.push({ from: { row: pr, col: pc }, pieceType: 'p' });
      }
    }
  }

  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = targetRow + dr;
    const nc = targetCol + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (
        p &&
        p.color === byColor &&
        p.type === 'n' &&
        !p.shapeshiftActive &&
        !(p.frozenTurns && p.frozenTurns > 0)
      ) {
        attackers.push({ from: { row: nr, col: nc }, pieceType: 'n' });
      }
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetRow + dr;
      const kc = targetCol + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') {
          attackers.push({ from: { row: kr, col: kc }, pieceType: 'k' });
        }
      }
    }
  }

  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      if (isBlockingHazardAt(hazards, r, c)) break;
      const p = board[r][c];
      if (p) {
        if (
          p.color === byColor &&
          (p.type === 'r' || p.type === 'q' || isRangedEmitter(p, false)) &&
          !(p.frozenTurns && p.frozenTurns > 0)
        ) {
          attackers.push({ from: { row: r, col: c }, pieceType: p.type });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  for (const [dr, dc] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    let crossedAlly = false;
    while (inBounds(r, c)) {
      if (isBlockingHazardAt(hazards, r, c)) break;
      const p = board[r][c];
      if (p) {
        if (
          p.color === byColor &&
          !(p.frozenTurns && p.frozenTurns > 0) &&
          (crossedAlly ? p.type === 'b' && p.refractingBishop : (p.type === 'b' ||
            p.type === 'q' ||
            isRangedEmitter(p, true) ||
            (p.type === 'n' && (p.shapeshiftActive || p.abilityId === 'acid_predator'))))
        ) {
          attackers.push({ from: { row: r, col: c }, pieceType: p.type });
        }
        if (crossedAlly || p.color !== byColor) break;
        crossedAlly = true;
      }
      r += dr;
      c += dc;
    }
  }

  return attackers;
}

export function getCheckingAttackers(
  position: GameState | Board,
  kingColor: Color,
  hazards: BoardHazard[] = []
): Array<{ from: Coord; pieceType: PieceType; kingSquare: Coord }> {
  const board = Array.isArray(position) ? position : position.board;
  const walls = Array.isArray(position) ? hazards : position.hazards;
  const kingSquare = findKing(board, kingColor);
  if (!kingSquare) return [];
  const byColor: Color = kingColor === 'w' ? 'b' : 'w';
  const attackers = getSquareAttackers(board, kingSquare.row, kingSquare.col, byColor, walls);
  if (!Array.isArray(position)) {
    for (const laser of position.pendingLasers) {
      const caster = board[laser.from.row][laser.from.col];
      if (!caster || caster.id !== laser.casterId || caster.color !== byColor || (caster.frozenTurns ?? 0) > 0) continue;
      const first = firstLaserImpact(position, laser);
      if (first && first.row === kingSquare.row && first.col === kingSquare.col &&
          !attackers.some(({ from }) => from.row === laser.from.row && from.col === laser.from.col)) {
        attackers.push({ from: laser.from, pieceType: caster.type });
      }
    }
  }
  return attackers.map((attacker) => ({ ...attacker, kingSquare }));
}

function firstLaserImpact(state: GameState, laser: PendingLaser): Coord | undefined {
  for (const square of laser.lineSquares) {
    const { row, col } = square;
    if (isBlockingHazardAt(state.hazards, row, col)) return square;
    if (state.board[row][col]) return square;
  }
  return undefined;
}

export function getPinAttackers(state: GameState, square: Coord): Coord[] {
  const piece = state.board[square.row][square.col];
  if (!piece || piece.type === 'k') return [];
  const king = findKing(state.board, piece.color);
  if (!king) return [];
  const { row, col } = square;
  if (row !== king.row && col !== king.col && Math.abs(row - king.row) !== Math.abs(col - king.col)) return [];
  const before = getCheckingAttackers(state, piece.color);
  const next = cloneGameState(state);
  next.board[row][col] = null;
  return getCheckingAttackers(next, piece.color)
    .filter(({ from }) => !before.some((a) => a.from.row === from.row && a.from.col === from.col))
    .map(({ from }) => from);
}

export function getCheckmateEscapeBlocks(
  board: Board,
  defeatedKingColor: Color,
  hazards: BoardHazard[] = []
): Array<{ square: Coord; blockers: Coord[] }> {
  const kingPos = findKing(board, defeatedKingColor);
  if (!kingPos) return [];
  const byColor: Color = defeatedKingColor === 'w' ? 'b' : 'w';

  // Temporarily lift defeated King so sliding rays through it are accurately detected as blocking escape squares
  const savedKing = board[kingPos.row][kingPos.col];
  board[kingPos.row][kingPos.col] = null;

  const clockwiseOffsets: Coord[] = [
    { row: -1, col: 0 },
    { row: -1, col: 1 },
    { row: 0, col: 1 },
    { row: 1, col: 1 },
    { row: 1, col: 0 },
    { row: 1, col: -1 },
    { row: 0, col: -1 },
    { row: -1, col: -1 },
  ];

  const blocks: Array<{ square: Coord; blockers: Coord[] }> = [];
  try {
    for (const off of clockwiseOffsets) {
      const rr = kingPos.row + off.row;
      const cc = kingPos.col + off.col;
      if (!inBounds(rr, cc) || board[rr][cc] !== null) continue;
      if (isBlockingHazardAt(hazards, rr, cc)) {
        blocks.push({ square: { row: rr, col: cc }, blockers: [] });
        continue;
      }
      const blockers = getSquareAttackers(board, rr, cc, byColor, hazards).map((a) => a.from);
      if (blockers.length > 0) {
        blocks.push({ square: { row: rr, col: cc }, blockers });
      }
    }
  } finally {
    board[kingPos.row][kingPos.col] = savedKing;
  }

  return blocks;
}

const ATTACKER_VAL: Record<PieceType, number> = {
  p: 100,
  n: 300,
  b: 320,
  r: 500,
  q: 900,
  k: 10000,
};

export function getLowestAttackerValue(
  board: Board,
  targetRow: number,
  targetCol: number,
  byColor: Color,
  hazards: BoardHazard[] = []
): number | null {
  let minVal = Infinity;

  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetRow + pawnDir;
    const pc = targetCol + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p' && !(p.frozenTurns && p.frozenTurns > 0)) {
        minVal = Math.min(minVal, ATTACKER_VAL.p);
      }
    }
  }

  for (const [dr, dc] of [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ]) {
    const nr = targetRow + dr;
    const nc = targetCol + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (
        p &&
        p.color === byColor &&
        p.type === 'n' &&
        !p.shapeshiftActive &&
        !(p.frozenTurns && p.frozenTurns > 0)
      ) {
        minVal = Math.min(minVal, ATTACKER_VAL.n);
      }
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetRow + dr;
      const kc = targetCol + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') {
          minVal = Math.min(minVal, ATTACKER_VAL.k);
        }
      }
    }
  }

  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      if (isBlockingHazardAt(hazards, r, c)) break;
      const p = board[r][c];
      if (p) {
        if (
          p.color === byColor &&
          (p.type === 'r' || p.type === 'q' || isRangedEmitter(p, false)) &&
          !(p.frozenTurns && p.frozenTurns > 0)
        ) {
          minVal = Math.min(minVal, ATTACKER_VAL[p.type]);
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  for (const [dr, dc] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (inBounds(r, c)) {
      if (isBlockingHazardAt(hazards, r, c)) break;
      const p = board[r][c];
      if (p) {
        if (
          p.color === byColor &&
          !(p.frozenTurns && p.frozenTurns > 0) &&
          (p.type === 'b' ||
            p.type === 'q' ||
            isRangedEmitter(p, true) ||
            (p.type === 'n' && (p.shapeshiftActive || p.abilityId === 'acid_predator')))
        ) {
          minVal = Math.min(minVal, ATTACKER_VAL[p.type]);
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return minVal === Infinity ? null : minVal;
}

export function isKingInCheck(
  position: GameState | Board,
  color: Color,
  hazards: BoardHazard[] = []
): boolean {
  const board = Array.isArray(position) ? position : position.board;
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const walls = Array.isArray(position) ? hazards : position.hazards;
  if (isSquareAttacked(board, kingPos.row, kingPos.col, color === 'w' ? 'b' : 'w', walls)) return true;
  return !Array.isArray(position) && position.pendingLasers.length > 0 &&
    getCheckingAttackers(position, color).length > 0;
}

function canCaptureTarget(
  board: Board,
  attacker: Piece,
  target: Piece,
  targetRow: number,
  targetCol: number
): boolean {
  if (attacker.color === target.color) return false;
  // Inmunidad absoluta de captura al Rey
  if (target.type === 'k') return false;
  if (target.blessedTurns && target.blessedTurns > 0) return false;
  if (
    target.abilityId === 'bastion_armor' &&
    (attacker.type === 'p' || attacker.type === 'n')
  ) {
    return false;
  }
  if (
    target.abilityId === 'iron_citadel' &&
    attacker.type !== 'q' &&
    attacker.type !== 'k'
  ) {
    return false;
  }
  if (
    target.abilityId === 'immortal_phalanx' &&
    (attacker.type === 'n' || attacker.type === 'b') &&
    hasAdjacentAlliedPawn(board, targetRow, targetCol, target.color)
  ) {
    return false;
  }
  return true;
}

function generatePseudoMovesForPiece(state: GameState, from: Coord): LegalMove[] {
  const { board, enPassantTarget, hazards, pendingBonusMove } = state;
  const piece = board[from.row][from.col];
  if (!piece) return [];

  if (piece.frozenTurns && piece.frozenTurns > 0) return [];

  // If in bonus move phase, only that piece can move in its bonus pattern
  if (pendingBonusMove) {
    if (pendingBonusMove.from.row !== from.row || pendingBonusMove.from.col !== from.col) {
      return [];
    }
    const bonusMoves: LegalMove[] = [];
    if (pendingBonusMove.kind === 'templar_step') {
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const r = from.row + dr;
        const c = from.col + dc;
        if (inBounds(r, c) && !board[r][c] && !isBlockingHazardAt(hazards, r, c)) {
          bonusMoves.push({ from, to: { row: r, col: c } });
        }
      }
    } else if (pendingBonusMove.kind === 'apocalypse_chain') {
      const offsets = [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ];
      for (const [dr, dc] of offsets) {
        const r = from.row + dr;
        const c = from.col + dc;
        if (inBounds(r, c) && !isBlockingHazardAt(hazards, r, c)) {
          const t = board[r][c];
          if (t && canCaptureTarget(board, piece, t, r, c)) {
            bonusMoves.push({ from, to: { row: r, col: c } });
          }
        }
      }
    }
    return bonusMoves;
  }

  const moves: LegalMove[] = [];
  const dir = piece.color === 'w' ? -1 : 1;
  const startRank = piece.color === 'w' ? 6 : 1;
  const promoRank = piece.color === 'w' ? 0 : 7;

  if (piece.type === 'p') {
    const r1 = from.row + dir;
    if (inBounds(r1, from.col) && !board[r1][from.col] && !isBlockingHazardAt(hazards, r1, from.col)) {
      if (r1 === promoRank) {
        if (piece.abilityId === 'quantum_pawn') {
          moves.push({ from, to: { row: r1, col: from.col }, promotion: 'q' });
        } else {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({ from, to: { row: r1, col: from.col }, promotion: promo });
          }
        }
      } else {
        moves.push({ from, to: { row: r1, col: from.col } });
        const r2 = from.row + dir * 2;
        if (
          from.row === startRank &&
          inBounds(r2, from.col) &&
          !board[r2][from.col] &&
          !isBlockingHazardAt(hazards, r2, from.col)
        ) {
          moves.push({ from, to: { row: r2, col: from.col } });
        }
      }
    }

    for (const dc of [-1, 1]) {
      const cr = from.row + dir;
      const cc = from.col + dc;
      if (!inBounds(cr, cc) || isBlockingHazardAt(hazards, cr, cc)) continue;
      const target = board[cr][cc];
      if (target && canCaptureTarget(board, piece, target, cr, cc)) {
        if (cr === promoRank) {
          if (piece.abilityId === 'quantum_pawn') {
            moves.push({ from, to: { row: cr, col: cc }, promotion: 'q' });
          } else {
            for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
              moves.push({ from, to: { row: cr, col: cc }, promotion: promo });
            }
          }
        } else {
          moves.push({ from, to: { row: cr, col: cc } });
        }
      } else if (
        !target && enPassantTarget &&
        enPassantTarget.row === cr &&
        enPassantTarget.col === cc
      ) {
        const epVictim = board[from.row][cc];
        if (epVictim?.type === 'p' && canCaptureTarget(board, piece, epVictim, from.row, cc)) {
          moves.push({ from, to: { row: cr, col: cc }, isEnPassant: true });
        }
      } else if (
        !target &&
        piece.color === 'w' &&
        piece.abilityId === 'xenomorph_pawn'
      ) {
        // Peón Xenomorfo: puede avanzar en diagonal sin capturar
        if (cr === promoRank) {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({ from, to: { row: cr, col: cc }, promotion: promo });
          }
        } else {
          moves.push({ from, to: { row: cr, col: cc } });
        }
      }
    }

    // Crono-Peón (CD 2): retroceder 1 casilla
    if (piece.color === 'w' && piece.abilityId === 'chrono_step' && piece.cooldown === 0) {
      const backRow = from.row + 1;
      if (inBounds(backRow, from.col) && !board[backRow][from.col] && !isBlockingHazardAt(hazards, backRow, from.col)) {
        moves.push({ from, to: { row: backRow, col: from.col }, isChronoStep: true });
      }
    }

    // Crono-Peón Cuántico (OP): 1 casilla en cualquier dirección ortogonal
    if (piece.color === 'w' && piece.abilityId === 'quantum_pawn') {
      for (const [dr, dc] of [
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nr = from.row + dr;
        const nc = from.col + dc;
        if (inBounds(nr, nc) && !board[nr][nc] && !isBlockingHazardAt(hazards, nr, nc)) {
          moves.push({ from, to: { row: nr, col: nc } });
        }
      }
    }

    return moves;
  }

  // Knight / Shapeshift / Acid Predator
  if (piece.type === 'n') {
    if (!piece.shapeshiftActive) {
      const offsets = [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ];
      for (const [dr, dc] of offsets) {
        const nr = from.row + dr;
        const nc = from.col + dc;
        if (!inBounds(nr, nc) || isBlockingHazardAt(hazards, nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || canCaptureTarget(board, piece, target, nr, nc)) {
          moves.push({ from, to: { row: nr, col: nc } });
        }
      }
    }

    if (piece.shapeshiftActive || piece.abilityId === 'acid_predator') {
      for (const [dr, dc] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]) {
        let r = from.row + dr;
        let c = from.col + dc;
        while (inBounds(r, c)) {
          if (isBlockingHazardAt(hazards, r, c)) break;
          const target = board[r][c];
          if (!target) {
            moves.push({ from, to: { row: r, col: c }, isShapeshift: Boolean(piece.shapeshiftActive) });
          } else {
            if (canCaptureTarget(board, piece, target, r, c)) {
              moves.push({ from, to: { row: r, col: c }, isShapeshift: Boolean(piece.shapeshiftActive) });
            }
            break;
          }
          r += dr;
          c += dc;
        }
      }
    }
    return moves;
  }

  // Sliding pieces (Bishop, Rook, Queen)
  if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const rays: [number, number][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
      rays.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
      rays.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }

    for (const [dr, dc] of rays) {
      let r = from.row + dr;
      let c = from.col + dc;
      let jumpedAlly = false;

      while (inBounds(r, c)) {
        if (isBlockingHazardAt(hazards, r, c)) break;
        const target = board[r][c];
        if (!target) {
          if (!jumpedAlly) {
            moves.push({ from, to: { row: r, col: c } });
          }
        } else {
          if (target.color === piece.color) {
            if (piece.heroicChargeActive && !jumpedAlly) {
              jumpedAlly = true;
            } else {
              break;
            }
          } else {
            if (canCaptureTarget(board, piece, target, r, c)) {
              moves.push({
                from,
                to: { row: r, col: c },
                isHeroicCharge: jumpedAlly,
              });
            }
            break;
          }
        }
        r += dr;
        c += dc;
      }
    }

    // Alfil Prisma: Refracción (rebota 1 vez en col 0 o col 7)
    if (piece.type === 'b' && piece.refractActive) {
      for (const [dr, dc] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]) {
        let r = from.row + dr;
        let c = from.col + dc;
        let curDc = dc;
        let refractPivot: Coord | undefined;
        let passedAlly = false;
        while (inBounds(r, c)) {
          if (isBlockingHazardAt(hazards, r, c)) break;
          const target = board[r][c];
          if (refractPivot) {
            if (!target) {
              moves.push({ from, to: { row: r, col: c }, isRefract: true, refractPivot });
            } else if (piece.refractingBishop && target.color === piece.color && !passedAlly) {
              passedAlly = true;
            } else {
              if (canCaptureTarget(board, piece, target, r, c)) {
                moves.push({ from, to: { row: r, col: c }, isRefract: true, refractPivot });
              }
              break;
            }
          } else if (target) {
            if (target.color === piece.color && !passedAlly) {
              passedAlly = true;
            } else {
              break;
            }
          }
          if (!refractPivot && (c === 0 || c === 7)) {
            refractPivot = { row: r, col: c };
            curDc = -curDc;
          }
          r += dr;
          c += curDc;
        }
      }
    }

    return moves;
  }

  // King + Castling
  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = from.row + dr;
        const kc = from.col + dc;
        if (!inBounds(kr, kc) || isBlockingHazardAt(hazards, kr, kc)) continue;
        const target = board[kr][kc];
        if (!target || canCaptureTarget(board, piece, target, kr, kc)) {
          moves.push({ from, to: { row: kr, col: kc } });
        }
      }
    }

    if (!piece.hasMoved && !isKingInCheck(state, piece.color)) {
      const rank = piece.color === 'w' ? 7 : 0;
      if (from.row === rank && from.col === 4) {
        const rookK = board[rank][7];
        if (
          rookK &&
          rookK.color === piece.color &&
          rookK.type === 'r' &&
          !rookK.hasMoved &&
          !(rookK.frozenTurns ?? 0) &&
          !board[rank][5] &&
          !board[rank][6] &&
          !isBlockingHazardAt(hazards, rank, 5) &&
          !isBlockingHazardAt(hazards, rank, 6)
        ) {
          moves.push({ from, to: { row: rank, col: 6 }, isCastle: 'K' });
        }
        const rookQ = board[rank][0];
        if (
          rookQ &&
          rookQ.color === piece.color &&
          rookQ.type === 'r' &&
          !rookQ.hasMoved &&
          !(rookQ.frozenTurns ?? 0) &&
          !board[rank][3] &&
          !board[rank][2] &&
          !board[rank][1] &&
          !isBlockingHazardAt(hazards, rank, 3) &&
          !isBlockingHazardAt(hazards, rank, 2)
        ) {
          moves.push({ from, to: { row: rank, col: 2 }, isCastle: 'Q' });
        }
      }
    }
  }

  return moves;
}

function applyBoardMove(next: Board, move: LegalMove): void {
  const piece = next[move.from.row][move.from.col];
  if (!piece) return;

  next[move.from.row][move.from.col] = null;

  if (move.isEnPassant) {
    next[move.from.row][move.to.col] = null;
  }

  if (move.isCastle === 'K') {
    const rank = move.from.row;
    const rook = next[rank][7];
    next[rank][7] = null;
    next[rank][5] = rook ? { ...rook, hasMoved: true, stationaryTurns: 0 } : null;
  } else if (move.isCastle === 'Q') {
    const rank = move.from.row;
    const rook = next[rank][0];
    next[rank][0] = null;
    next[rank][3] = rook ? { ...rook, hasMoved: true, stationaryTurns: 0 } : null;
  }

  next[move.to.row][move.to.col] = {
    ...piece,
    type: move.promotion ?? piece.type,
    hasMoved: true,
    stationaryTurns: 0,
  };
}

export function applyRawBoardMove(board: Board, move: LegalMove): Board {
  const next = cloneBoard(board);
  applyBoardMove(next, move);
  return next;
}

function simulateMove(state: GameState, move: LegalMove, color: Color): boolean {
  if (move.isCastle) {
    const transit = cloneGameState(state);
    const to = { row: move.from.row, col: (move.from.col + move.to.col) / 2 };
    applyBoardMove(transit.board, { from: move.from, to });
    if (isKingInCheck(transit, color)) return false;
  }
  return simulate(() => {
    const next = applyMoveEffects(state, move);
    if (next === state || isKingInCheck(next, color)) return false;
    if (!next.pendingBonusMove && color === 'b' && (next.hazards.length || next.sporeEggs.length)) {
      applyTurnEffects(next, 'w');
      return !isKingInCheck(next, color);
    }
    return true;
  });
}

function getStrictMovesForSquare(state: GameState, from: Coord): LegalMove[] {
  const piece = state.board[from.row]?.[from.col];
  if (!piece || piece.color !== state.turn) return [];
  const moves = generatePseudoMovesForPiece(state, from);
  if (
    piece.type === 'b' && !state.pendingBonusMove && !piece.frozenTurns &&
    state.tacticalContext?.activePerks[piece.color].lente_refractaria
  ) {
    for (const move of getBishopRefractionCandidates(state, from)) {
      const { row, col } = move.to;
      const target = state.board[row][col];
      if (target && !canCaptureTarget(state.board, piece, target, row, col)) continue;
      if (!moves.some((existing) => existing.to.row === row && existing.to.col === col)) moves.push(move);
    }
  }
  const context = state.tacticalContext;
  if (piece.type === 'k' && context && !state.pendingBonusMove && !piece.frozenTurns) {
    const perks = context.activePerks[piece.color];
    const canSwap = perks.decreto_real && !context.royalDecreeUsed?.[piece.color];
    if (canSwap) {
      for (const [row, rank] of state.board.entries()) {
        for (const [col, ally] of rank.entries()) {
          if (ally?.color === piece.color && (ally.type === 'r' || ally.type === 'b')) {
            moves.push({ from, to: { row, col }, tacticalAction: 'royal_decree' });
          }
        }
      }
    }
    if (context.recycledReserve[piece.color].length && context.energy[piece.color] >= 3) {
      const row = piece.color === 'w' ? 7 : 0;
      for (let col = 0; col < 8; col++) {
        if (state.board[row][col] || isBlockingHazardAt(state.hazards, row, col)) continue;
        if (moves.some((move) => move.to.row === row && move.to.col === col)) continue;
        moves.push({ from, to: { row, col }, tacticalAction: 'redeploy_reserve' });
      }
    }
  }
  return moves.filter((move) => simulateMove(state, move, piece.color));
}

export function getStrictLegalMoves(state: GameState, from?: Coord): LegalMove[] {
  if (from) return getStrictMovesForSquare(state, from);
  const all: LegalMove[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      all.push(...getStrictMovesForSquare(state, { row, col }));
    }
  }
  return all;
}

export function getLegalMovesForSquare(state: GameState, from: Coord): LegalMove[] {
  return getStrictLegalMoves(state, from);
}

export function getAllLegalMoves(state: GameState, color: Color): LegalMove[] {
  return getStrictLegalMoves(state.turn === color ? state : { ...state, turn: color });
}

export function hasCustomImmunitiesForBlack(state: GameState): boolean {
  if (state.hazards.length > 0) {
    return true;
  }
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      if (p.color === 'b' && p.frozenTurns && p.frozenTurns > 0) return true;
      if (p.color === 'w') {
        if (
          (p.blessedTurns && p.blessedTurns > 0) ||
          p.abilityId === 'bastion_armor' ||
          p.abilityId === 'iron_citadel' ||
          p.abilityId === 'immortal_phalanx'
        ) {
          return true;
        }
      }
    }
  }
  return false;
}



export function getBlackLegalUciMoves(state: GameState): string[] {
  return getAllLegalMoves(state, 'b').map((m) => coordsToUci(m.from, m.to, m.promotion));
}

function isInsufficientMaterial(board: Board): boolean {
  const minors: { color: Color; type: PieceType }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if ((p.abilityId === 'call_to_arms' || p.abilityId === 'royal_crusade' || p.abilityId === 'infinite_swarm') && (p.usesRemaining ?? 1) > 0) return false;
      if (p.type === 'k') continue;
      if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
      minors.push({ color: p.color, type: p.type });
    }
  }
  return minors.length <= 1;
}

function eliminateOrStunBlackByAbility(state: GameState, r: number, c: number): boolean {
  const target = state.board[r][c];
  if (!target || target.color !== 'b' || target.type === 'k') return false;
  if (
    state.gameMode === 'overpowered' &&
    (target.type === 'q' || target.type === 'r')
  ) {
    applyTacticalStun(state, { row: r, col: c });
    return false;
  }
  state.board[r][c] = null;
  state.capturedByWhite.push(target.type);
  state.stats.captures += 1;
  state.stats.abilityKills += 1;

  // Overpowered Boss counterplay: summon 1 reinforcement Black pawn on rank 7 if safe
  if (state.gameMode === 'overpowered') {
    for (let col = 0; col < 8; col++) {
      if (state.board[1][col] === null) {
        const reinf = makePiece('b', 'p', state.deck, nextUid('boss_reinf'), state.gameMode);
        reinf.hasMoved = true;
        state.board[1][col] = reinf;
        if (isKingInCheck(state, 'w')) {
          state.board[1][col] = null;
        } else {
          break;
        }
      }
    }
  }
  return true;
}

const BOSS_MATERIAL: Record<PieceType, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function getBlackMaterial(board: Board): number {
  let material = 0;
  for (const rank of board) {
    for (const piece of rank) {
      if (piece?.color === 'b') material += BOSS_MATERIAL[piece.type];
    }
  }
  return material;
}

function applyMaterialBossPhase(state: GameState): VFXEvent | undefined {
  const context = state.tacticalContext;
  if (state.bossPhase !== 1 || !state.bossInitialMaterial || !context ||
      getBlackMaterial(state.board) * 2 >= state.bossInitialMaterial) return;
  state.bossPhase = 2;
  state.tacticalContext = {
    ...context,
    energy: { ...context.energy, b: Math.min(ENERGY_ECONOMY.maxEnergy, context.energy.b + 2) },
  };
  for (const rank of state.board) {
    for (const piece of rank) {
      if (piece?.color === 'b') piece.cooldown = Math.max(0, piece.cooldown - 1);
    }
  }
  return { id: nextUid('vfx'), type: 'boss_phase2', faction: 'classic', to: findKing(state.board, 'b') ?? undefined };
}

function triggerBossPhase2(state: GameState): void {
  state.bossPhase = 2;
  const kingPos = findKing(state.board, 'b');
  if (!kingPos) return;

  const bKing = state.board[kingPos.row][kingPos.col];
  if (bKing) {
    bKing.hasMoved = true;
    bKing.frozenTurns = 0;
  }

  // Clear 3x3 around Black King (never removing either King)
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const rr = kingPos.row + dr;
      const cc = kingPos.col + dc;
      if (!inBounds(rr, cc)) continue;
      const occ = state.board[rr][cc];
      if (occ && occ.type !== 'k') {
        if (occ.color === 'w') {
          state.capturedByBlack.push(occ.type);
        }
        state.board[rr][cc] = null;
      }
    }
  }

  const in3x3 = (r: number, c: number) =>
    Math.abs(r - kingPos.row) <= 1 && Math.abs(c - kingPos.col) <= 1;

  state.sporeEggs = state.sporeEggs.filter((e) => !in3x3(e.row, e.col));
  state.hazards = state.hazards.filter((h) => !in3x3(h.row, h.col));
  state.pendingLasers = state.pendingLasers.filter(
    (l) => !l.lineSquares.some((sq) => in3x3(sq.row, sq.col))
  );

  // Summon up to 2 guard Rooks adjacent to Black King without putting White King in check (valid FEN)
  const guardOffsets: Coord[] = [
    { row: 0, col: -1 },
    { row: 0, col: 1 },
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: -1, col: -1 },
    { row: -1, col: 1 },
    { row: 1, col: -1 },
    { row: 1, col: 1 },
  ];

  let summoned = 0;
  for (const off of guardOffsets) {
    if (summoned >= 2) break;
    const rr = kingPos.row + off.row;
    const cc = kingPos.col + off.col;
    if (!inBounds(rr, cc) || state.board[rr][cc] !== null) continue;
    const guardRook = makePiece('b', 'r', state.deck, nextUid('boss_guard'), state.gameMode);
    guardRook.hasMoved = true;
    state.board[rr][cc] = guardRook;
    if (isKingInCheck(state, 'w')) {
      state.board[rr][cc] = null;
    } else {
      summoned += 1;
    }
  }

  // Ensure Black has at least one legal move in Phase 2 (remove distant non-King attackers pinning/checking if needed)
  if (getAllLegalMoves(state, 'b').length === 0) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'w' && p.type !== 'k') {
          state.board[r][c] = null;
          if (getAllLegalMoves(state, 'b').length > 0) {
            state.capturedByBlack.push(p.type);
            break;
          }
          state.board[r][c] = p;
        }
      }
      if (getAllLegalMoves(state, 'b').length > 0) break;
    }
  }

  state.enPassantTarget = null;
  const stillChecked = isKingInCheck(state, 'b');
  state.status = stillChecked ? 'check' : 'playing';
  state.winner = null;
  state.lastEvent = {
    id: nextUid('vfx'),
    type: 'boss_phase2',
    faction: 'classic',
    to: kingPos,
  };
  state.moveHistory.push({
    id: nextUid('mv'),
    turnNumber: state.fullmoveNumber,
    color: 'b',
    notation: 'PHASE 2',
    pieceType: 'k',
    to: kingPos,
    kind: 'boss_phase2',
    faction: 'classic',
    details: 'Dios de la Máquina activó Fase 2: radio 3×3 despejado y 2 Torres de guardia invocadas.',
  });
}

function hasLegalAbility(state: GameState): boolean {
  return state.board.some((rank, row) =>
    rank.some((piece, col) => piece?.color === state.turn && getAbilityTargets(state, { row, col }).length > 0)
  );
}

function applyTurnEffects(state: GameState, nextTurn: Color): void {
  if (nextTurn === 'w') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (!p) continue;
        if (p.color === 'b' && p.frozenTurns && p.frozenTurns > 0) {
          p.frozenTurns -= 1;
        }
        if (p.color === 'w') {
          if (p.cooldown > 0) p.cooldown -= 1;
          if (p.blessedTurns && p.blessedTurns > 0) p.blessedTurns = 0;
          if (p.shapeshiftActive) p.shapeshiftActive = false;
          if (p.refractActive) p.refractActive = false;
          if (p.heroicChargeActive) p.heroicChargeActive = false;

          // Torre Nido de Esporas (Alien Tactical): 3 stationary turns -> spawn Peón Parásito
          if (p.abilityId === 'spore_nest') {
            p.stationaryTurns = (p.stationaryTurns ?? 0) + 1;
            if (p.stationaryTurns >= 3) {
              let spawned = false;
              for (const [dr, dc] of [
                [-1, 0],
                [1, 0],
                [0, -1],
                [0, 1],
              ]) {
                const nr = r + dr;
                const nc = c + dc;
                if (
                  inBounds(nr, nc) &&
                  nr > 0 &&
                  nr < 7 &&
                  state.board[nr][nc] === null &&
                  !isBlockingHazardAt(state.hazards, nr, nc)
                ) {
                  const pNew = makePiece(
                    'w',
                    'p',
                    { ...state.deck, slots: { ...state.deck.slots, p: 'alien' } },
                    nextUid('nest'),
                    state.gameMode
                  );
                  pNew.hasMoved = true;
                  state.board[nr][nc] = pNew;
                  p.stationaryTurns = 0;
                  spawned = true;
                  break;
                }
              }
              if (spawned) {
                state.lastEvent = {
                  id: nextUid('vfx'),
                  type: 'spore_egg_hatch',
                  faction: 'alien',
                  to: { row: r, col: c },
                };
              }
            }
          }
        }
      }
    }

    // Tick hazards
    state.hazards = state.hazards
      .map((h) => ({ ...h, turnsRemaining: h.turnsRemaining - 1 }))
      .filter((h) => h.turnsRemaining > 0);

    // Tick spore eggs
    const remainingEggs = [];
    for (const egg of state.sporeEggs) {
      if (state.board[egg.row][egg.col] !== null) continue;
      const nextTurns = egg.turnsRemaining - 1;
      if (nextTurns <= 0) {
        if (egg.hatchMinor || egg.row === 0 || egg.row === 7) {
          const hatchedType: PieceType = egg.id.charCodeAt(egg.id.length - 1) % 2 === 0 ? 'b' : 'n';
          const hatched = makePiece(
            'w',
            hatchedType,
            { ...state.deck, slots: { ...state.deck.slots, [hatchedType]: 'alien' } },
            nextUid('hatch_major'),
            state.gameMode
          );
          hatched.hasMoved = true;
          hatched.cooldown = 0;
          state.board[egg.row][egg.col] = hatched;
          state.lastEvent = {
            id: nextUid('vfx'),
            type: 'spore_egg_major_hatch',
            faction: 'alien',
            to: { row: egg.row, col: egg.col },
          };
          state.moveHistory.push({
            id: nextUid('mv'),
            turnNumber: state.fullmoveNumber,
            color: 'w',
            notation: hatchedType === 'b' ? 'Huevo->B' : 'Huevo->N',
            pieceType: hatchedType,
            to: { row: egg.row, col: egg.col },
            kind: 'major_hatch',
            faction: 'alien',
            details: `¡Mutación Mayor! Huevo eclosionó en ${getPieceDisplayName(
              state.gameMode,
              'alien',
              hatchedType
            )}.`,
          });
        } else {
          const pHatch = makePiece(
            'w',
            'p',
            { ...state.deck, slots: { ...state.deck.slots, p: 'alien' } },
            nextUid('hatch'),
            state.gameMode
          );
          pHatch.hasMoved = true;
          state.board[egg.row][egg.col] = pHatch;
          state.lastEvent = {
            id: nextUid('vfx'),
            type: 'spore_egg_hatch',
            faction: 'alien',
            to: { row: egg.row, col: egg.col },
          };
        }
      } else {
        remainingEggs.push({ ...egg, turnsRemaining: nextTurns });
      }
    }
    state.sporeEggs = remainingEggs;
  }

  state.turn = nextTurn;
  if (nextTurn === 'w') {
    state.fullmoveNumber += 1;
  }

}

function finalizeTurnAndStatus(state: GameState, nextTurn: Color): GameState {
  const actionEvent = state.lastEvent;
  applyTurnEffects(state, nextTurn);
  state.actionEvent = actionEvent ?? state.lastEvent;
  applySovereignVeil(state, nextTurn);
  const phaseEvent = applyMaterialBossPhase(state);
  const inCheck = isKingInCheck(state, nextTurn);
  const legalMoves = getAllLegalMoves(state, nextTurn);

  const hasAbilityEscape = nextTurn === 'w' && legalMoves.length === 0 && hasLegalAbility(state);
  if (legalMoves.length === 0 && !hasAbilityEscape) {
    if (inCheck) {
      if (
        nextTurn === 'b' &&
        state.bossLevel === 'boss3' &&
        !state.bossInitialMaterial &&
        state.bossPhase === 1
      ) {
        triggerBossPhase2(state);
      } else {
        state.status = 'checkmate';
        state.winner = nextTurn === 'w' ? 'b' : 'w';
        state.lastEvent = {
          id: nextUid('vfx'),
          type: 'checkmate',
          faction: state.winner === 'w' ? state.deck.slots.k : 'classic',
          winner: state.winner,
          to: findKing(state.board, nextTurn) ?? undefined,
        };
      }
    } else {
      state.status = 'stalemate';
      state.winner = null;
    }
  } else {
    const key = computeZobristHash(state);
    const count = (state.positionCounts[key] ?? 0) + 1;
    state.positionCounts[key] = count;

    if (
      count >= 3 ||
      (isInsufficientMaterial(state.board) &&
        state.sporeEggs.length === 0 &&
        state.pendingLasers.length === 0)
    ) {
      state.status = 'draw';
      state.winner = null;
    } else if (inCheck) {
      state.status = 'check';
      if (!state.lastEvent || state.lastEvent.type !== 'checkmate') {
        state.lastEvent = {
          id: nextUid('vfx'),
          type: 'check',
          faction: nextTurn === 'w' ? 'classic' : state.deck.slots.q,
          to: findKing(state.board, nextTurn) ?? undefined,
        };
      }
    } else {
      state.status = 'playing';
      state.winner = null;
    }
  }

  if (phaseEvent && (state.status === 'playing' || state.status === 'check')) state.lastEvent = phaseEvent;
  state.boardHistory = [...state.boardHistory, cloneBoard(state.board)];
  state.rewindHistory = [
    ...state.rewindHistory.slice(-7),
    {
      board: cloneBoard(state.board),
      sporeEggs: state.sporeEggs.map((e) => ({ ...e })),
      hazards: state.hazards.map((h) => ({ ...h })),
      capturedByWhite: [...state.capturedByWhite],
      capturedByBlack: [...state.capturedByBlack],
    },
  ];
  return state;
}

export function skipBonusMove(state: GameState): GameState {
  if (!state.pendingBonusMove) return state;
  const next = cloneGameState(state);
  next.pendingBonusMove = null;
  next.lastEvent = null;
  completeTacticalTurn(next, state.turn);
  return finalizeTurnAndStatus(next, state.turn === 'w' ? 'b' : 'w');
}

function applyTacticalKingMove(state: GameState, move: LegalMove): GameState {
  const context = state.tacticalContext;
  const king = state.board[move.from.row][move.from.col];
  if (!context || king?.type !== 'k') return state;
  const { color, faction } = king;
  const next = cloneGameState(state);
  const { row, col } = move.to;
  const ally = next.board[row][col];
  const isDecree = move.tacticalAction === 'royal_decree';
  const reserve = context.recycledReserve[color];
  const type = reserve[0];
  if (isDecree) {
    if (!ally || ally.color !== color || (ally.type !== 'r' && ally.type !== 'b')) return state;
    next.board[move.from.row][move.from.col] = { ...ally, hasMoved: true };
    next.board[row][col] = { ...king, hasMoved: true };
    next.tacticalContext = { ...context, royalDecreeUsed: { ...context.royalDecreeUsed, [color]: true } };
  } else {
    if (!type || ally || context.energy[color] < 3) return state;
    next.board[row][col] = makePiece(color, type, next.deck, nextUid('reserve'), next.gameMode);
    const deployed = next.board[row][col]!;
    deployed.hasMoved = true;
    deployed.refractingBishop = type === 'b' && Boolean(context.activePerks[color].lente_refractaria);
    next.tacticalContext = {
      ...context,
      energy: { ...context.energy, [color]: context.energy[color] - 3 },
      recycledReserve: { ...context.recycledReserve, [color]: reserve.slice(1) },
    };
  }
  next.enPassantTarget = null;
  next.halfmoveClock = isDecree ? next.halfmoveClock + 1 : 0;
  next.lastMove = { from: move.from, to: move.to };
  next.lastEvent = { id: nextUid('vfx'), type: isDecree ? 'warp_jump' : 'call_to_arms', faction,
    from: move.from, to: move.to };
  next.moveHistory.push({
    id: nextUid('mv'), turnNumber: state.fullmoveNumber, color, faction,
    notation: isDecree ? `K⇄${coordsToSquare(move.to)}` : `+${type.toUpperCase()}${coordsToSquare(move.to)}`,
    pieceType: isDecree ? 'k' : type, from: move.from, to: move.to,
    kind: isDecree ? 'warp_jump' : 'call_to_arms',
    details: isDecree ? 'Decreto Real' : 'Protocolo de Reciclaje',
  });
  return next;
}

export function applyMoveEffects(state: GameState, move: LegalMove): GameState {
  if (move.tacticalAction) return applyTacticalKingMove(state, move);
  const next = cloneGameState(state);
  const attacker = next.board[move.from.row][move.from.col];
  if (!attacker) return state;

  const target = next.board[move.to.row][move.to.col];

  if (target?.type === 'k') return state;

  // Shield bounce applies symmetrically to any piece with active shieldCharges
  if (
    target &&
    target.color !== attacker.color &&
    (target.shieldCharges ?? 0) > 0
  ) {
    target.shieldCharges = (target.shieldCharges ?? 1) - 1;
    attacker.hasMoved = true;
    next.halfmoveClock = 0;
    next.enPassantTarget = null;
    next.lastMove = { from: move.from, to: move.to };
    next.lastEvent = {
      id: nextUid('vfx'),
      type: 'shield_bounce',
      faction: target.faction === 'classic' ? 'medieval' : target.faction,
      from: move.from,
      to: move.to,
    };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: attacker.color,
      notation: `${coordsToSquare(move.from)}×${coordsToSquare(move.to)} [ESCUDO]`,
      pieceType: attacker.type,
      from: move.from,
      to: move.to,
      kind: 'shield_bounce',
      faction: attacker.faction,
      details: `Escudo bloqueó la captura (${target.shieldCharges} carga(s) restante(s)).`,
    });
    return next;
  }

  next.sporeEggs = next.sporeEggs.filter(
    (e) => !(e.row === move.to.row && e.col === move.to.col)
  );

  const isCapture = Boolean(target || move.isEnPassant);
  let capturedPiece: Piece | null = target ? { ...target } : null;
  if (move.isEnPassant) {
    capturedPiece = next.board[move.from.row][move.to.col]
      ? { ...next.board[move.from.row][move.to.col]! }
      : null;
  }

  if (isCapture && capturedPiece) {
    if (attacker.color === 'w') {
      next.capturedByWhite.push(capturedPiece.type);
    } else {
      next.capturedByBlack.push(capturedPiece.type);
    }
  }

  applyBoardMove(next.board, move);
  const movedPiece = next.board[move.to.row][move.to.col]!;

  // Acid Pool hazard check for Black
  const acidIdx = next.hazards.findIndex(
    (h) => h.kind === 'acid_pool' && h.row === move.to.row && h.col === move.to.col
  );
  if (acidIdx >= 0 && movedPiece.color === 'b' && movedPiece.type !== 'k') {
    if (eliminateOrStunBlackByAbility(next, move.to.row, move.to.col)) {
      next.hazards.splice(acidIdx, 1);
    }
  }

  let hiveSporeCoord: Coord | null = null;
  if (attacker.color === 'b') {
    next.bossMovesCount = (state.bossMovesCount ?? 0) + 1;
    // Campaña Piso 3 (Colmena Abisal): cada 4 turnos de las Negras engendra una espora en su mitad del tablero
    if (next.campaignFloor === 3 && next.bossMovesCount % 4 === 0) {
      let spawned = false;
      for (const r of [2, 3, 1, 0]) {
        if (spawned) break;
        for (const c of [3, 4, 2, 5, 1, 6, 0, 7]) {
          if (next.board[r][c] === null && !isBlockingHazardAt(next.hazards, r, c)) {
            const spore = makePiece('b', 'p', next.deck, nextUid('hive'), next.gameMode);
            spore.faction = 'alien';
            spore.hasMoved = true;
            next.board[r][c] = spore;
            if (!isKingInCheck(next, 'w')) {
              hiveSporeCoord = { row: r, col: c };
              spawned = true;
              break;
            }
            next.board[r][c] = null;
          }
        }
      }
    }
  }

  if (move.promotion === 'b' && next.tacticalContext?.activePerks[movedPiece.color].lente_refractaria) {
    movedPiece.refractingBishop = true;
  }

  if (move.promotion && movedPiece.color === 'w') {
    const newAbility = getAbilityForPiece(movedPiece.faction, move.promotion, next.gameMode);
    movedPiece.type = move.promotion;
    movedPiece.abilityId = newAbility;
    movedPiece.cooldown = 0;
    movedPiece.shieldCharges = getInitialShields(newAbility);
    movedPiece.shapeshiftActive = false;
    movedPiece.refractActive = false;
    movedPiece.heroicChargeActive = false;
    movedPiece.usesRemaining = getInitialUses(newAbility);
  }

  if (move.isChronoStep) {
    movedPiece.cooldown = 1;
    movedPiece.shieldCharges = Math.max(movedPiece.shieldCharges ?? 0, 1);
  }
  if (move.isShapeshift) {
    movedPiece.shapeshiftActive = false;
    movedPiece.cooldown = 3;
    next.stats.abilitiesUsed += 1;
  }
  if (move.isRefract) {
    movedPiece.refractActive = false;
    movedPiece.cooldown = 2;
    next.stats.abilitiesUsed += 1;
  }
  if (move.isHeroicCharge) {
    movedPiece.heroicChargeActive = false;
    movedPiece.cooldown = 4;
    next.stats.abilitiesUsed += 1;
  }

  if (movedPiece.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    next.enPassantTarget = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  } else {
    next.enPassantTarget = null;
  }

  next.halfmoveClock =
    movedPiece.type === 'p' || isCapture ? 0 : next.halfmoveClock + 1;

  if (attacker.color === 'w') {
    next.stats.totalPlayerMoves += 1;
    if (isCapture) next.stats.captures += 1;
  }

  let vfx: VFXEvent | null = isCapture
    ? {
        id: nextUid('vfx'),
        type: 'capture',
        faction: attacker.faction,
        from: move.from,
        to: move.to,
      }
    : null;

  if (move.isRefract) {
    vfx = {
      id: nextUid('vfx'),
      type: 'prism_refract',
      faction: attacker.faction,
      from: move.from,
      to: move.to,
      affected: move.refractPivot ? [move.refractPivot] : undefined,
    };
  }

  let extraDetails: string | undefined;

  // Trigger bonus move completion
  const wasBonusMove = Boolean(next.pendingBonusMove);
  next.pendingBonusMove = null;

  // White Passives on Move / Capture
  if (attacker.color === 'w') {
    if (isCapture && capturedPiece) {
      // Futuro Tactical: Dama Singularidad
      if (movedPiece.abilityId === 'singularity_pulse') {
        const pushed: Coord[] = [];
        for (const [dr, dc] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const ar = move.to.row + dr;
          const ac = move.to.col + dc;
          if (!inBounds(ar, ac)) continue;
          const adj = next.board[ar][ac];
          if (adj && adj.color === 'b') {
            const pr = ar + dr;
            const pc = ac + dc;
            if (inBounds(pr, pc) && next.board[pr][pc] === null && !isBlockingHazardAt(next.hazards, pr, pc)) {
              next.board[pr][pc] = adj;
              next.board[ar][ac] = null;
              pushed.push({ row: pr, col: pc });
            } else if (adj.type !== 'k') {
              if (applyTacticalStun(next, { row: ar, col: ac })) pushed.push({ row: ar, col: ac });
            }
          }
        }
        if (pushed.length > 0) {
          vfx = {
            id: nextUid('vfx'),
            type: 'singularity_pulse',
            faction: 'future',
            to: move.to,
            affected: pushed,
          };
          extraDetails = `Pulso Gravitacional empujó ${pushed.length} pieza(s).`;
        }
      }

      // Futuro OP: Dama Agujero Negro
      if (movedPiece.abilityId === 'black_hole') {
        let absorbed = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const ar = move.to.row + dr;
            const ac = move.to.col + dc;
            if (!inBounds(ar, ac)) continue;
            const adj = next.board[ar][ac];
            if (adj && adj.color === 'b' && (adj.type === 'p' || adj.type === 'n' || adj.type === 'b')) {
              if (eliminateOrStunBlackByAbility(next, ar, ac)) {
                absorbed += 1;
              }
            }
          }
        }
        if (absorbed > 0) {
          vfx = {
            id: nextUid('vfx'),
            type: 'singularity_pulse',
            faction: 'future',
            to: move.to,
          };
          extraDetails = `Agujero Negro absorbió ${absorbed} pieza(s) adyacente(s).`;
        }
      }

      // Alien Tactical / OP: Mutación Parásita / Xenomorfo
      if (
        ((movedPiece.abilityId === 'parasite_mutation' &&
          capturedPiece.type !== 'q' &&
          capturedPiece.type !== 'k') ||
          (movedPiece.abilityId === 'xenomorph_pawn' && capturedPiece.type !== 'k')) &&
        !move.promotion &&
        move.to.row !== 0
      ) {
        const newAb = getAbilityForPiece('alien', capturedPiece.type, next.gameMode);
        movedPiece.type = capturedPiece.type;
        movedPiece.abilityId = newAb;
        movedPiece.cooldown = 0;
        movedPiece.usesRemaining = getInitialUses(newAb);
        vfx = {
          id: nextUid('vfx'),
          type: 'parasite_mutation',
          faction: 'alien',
          to: move.to,
        };
        extraDetails = `Mutó en ${getPieceDisplayName(
          next.gameMode,
          'alien',
          capturedPiece.type
        )}.`;
      }

      // Alien OP: Depredador Ácido leaves acid pool
      if (movedPiece.abilityId === 'acid_predator') {
        next.hazards.push({
          id: nextUid('acid'),
          kind: 'acid_pool',
          row: move.from.row,
          col: move.from.col,
          turnsRemaining: 4,
        });
        extraDetails = 'Dejó un charco de ácido letal.';
      }

      // Alien Tactical: Reina Colmena leaves 2-turn egg on capture
      if (movedPiece.abilityId === 'spore_egg') {
        next.sporeEggs.push({
          id: nextUid('egg'),
          row: move.from.row,
          col: move.from.col,
          turnsRemaining: 2,
        });
        vfx = {
          id: nextUid('vfx'),
          type: 'spore_egg_plant',
          faction: 'alien',
          from: move.from,
          to: move.to,
        };
        extraDetails = 'Dejó un Huevo de Esporas (2 turnos).';
      }

      // Medieval Tactical: Caballo Templario bonus step
      if (!wasBonusMove && movedPiece.abilityId === 'templar_step') {
        const hasOrtho = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].some(([dr, dc]) => {
          const r = move.to.row + dr;
          const c = move.to.col + dc;
          return inBounds(r, c) && !next.board[r][c] && !isBlockingHazardAt(next.hazards, r, c);
        });
        if (hasOrtho) {
          next.pendingBonusMove = { from: move.to, kind: 'templar_step' };
          extraDetails = 'Paso Templario disponible.';
        }
      }

      // Medieval OP: Jinete del Apocalipsis double L-capture
      if (!wasBonusMove && movedPiece.abilityId === 'apocalypse_rider') {
        const hasNextCap = [
          [-2, -1],
          [-2, 1],
          [-1, -2],
          [-1, 2],
          [1, -2],
          [1, 2],
          [2, -1],
          [2, 1],
        ].some(([dr, dc]) => {
          const r = move.to.row + dr;
          const c = move.to.col + dc;
          if (!inBounds(r, c) || isBlockingHazardAt(next.hazards, r, c)) return false;
          const t = next.board[r][c];
          return Boolean(t && canCaptureTarget(next.board, movedPiece, t, r, c));
        });
        if (hasNextCap) {
          next.pendingBonusMove = { from: move.to, kind: 'apocalypse_chain' };
          extraDetails = '¡Carga Imparable! Segunda captura disponible.';
        }
      }
    }

    // Alien OP: Emperatriz Colmena leaves 1-turn minor-hatching egg on ANY move
    if (movedPiece.abilityId === 'empress_hive') {
      next.sporeEggs.push({
        id: nextUid('egg'),
        row: move.from.row,
        col: move.from.col,
        turnsRemaining: 1,
        hatchMinor: true,
      });
      vfx = {
        id: nextUid('vfx'),
        type: 'spore_egg_plant',
        faction: 'alien',
        from: move.from,
        to: move.to,
      };
    }
  }

  const piecePrefix = movedPiece.type === 'p' ? '' : movedPiece.type.toUpperCase();
  const notation = move.isCastle
    ? move.isCastle === 'K'
      ? 'O-O'
      : 'O-O-O'
    : `${piecePrefix}${isCapture ? '×' : ''}${coordsToSquare(move.to)}${
        move.promotion ? `=${move.promotion.toUpperCase()}` : ''
      }`;

  if (attacker.color === 'w') {
    if (next.activeRelics?.includes('fractured_chronometer') && movedPiece.cooldown > 1) {
      movedPiece.cooldown = Math.max(1, movedPiece.cooldown - 1);
    }
    if (next.activeRelics?.includes('tactical_siphon') && isCapture) {
      applyTacticalSiphonRelic(next);
    }
  }

  if (hiveSporeCoord && !vfx) {
    vfx = {
      id: nextUid('vfx'),
      type: 'spore_egg_hatch',
      faction: 'alien',
      to: hiveSporeCoord,
    };
  }

  next.lastMove = { from: move.from, to: move.to };
  next.lastEvent = vfx;
  next.moveHistory.push({
    id: nextUid('mv'),
    turnNumber: next.fullmoveNumber,
    color: attacker.color,
    notation,
    pieceType: attacker.type,
    from: move.from,
    to: move.to,
    kind: isCapture ? 'capture' : move.isCastle ? 'castle' : move.promotion ? 'promotion' : 'normal',
    faction: attacker.faction,
    details: extraDetails,
  });

  return next;
}

export function projectSearchMove(state: GameState, move: LegalMove): GameState {
  return simulate(() => {
    const position = { ...state, boardHistory: [], moveHistory: [], positionCounts: {}, rewindHistory: [] };
    const nextTurn = state.turn === 'w' ? 'b' : 'w';
    const finishProjection = (next: GameState): GameState => {
      if (!next.pendingBonusMove) {
        applyTurnEffects(next, nextTurn);
        applySovereignVeil(next, nextTurn);
        applyMaterialBossPhase(next);
      }
      return next;
    };
    return position.tacticalContext
      ? resolveTurnPipeline(position, move, position.tacticalContext, finishProjection).state
      : finishProjection(applyMoveEffects(position, move));
  });
}

export function executeMove(state: GameState, move: LegalMove): GameState {
  if (state.tacticalContext) return resolveTurnPipeline(state, move, state.tacticalContext).state;
  const legalMove = getLegalMovesForSquare(state, move.from).find((candidate) =>
    candidate.to.row === move.to.row && candidate.to.col === move.to.col &&
    candidate.promotion === move.promotion
  );
  if (!legalMove) return state;
  return finishResolvedMove(state, applyMoveEffects(state, legalMove), legalMove);
}

export function finishResolvedMove(state: GameState, next: GameState, move: LegalMove): GameState {
  const attacker = state.board[move.from.row][move.from.col]!;
  const movedPiece = next.board[move.to.row][move.to.col];
  if (next.pendingBonusMove) {
    next.actionEvent = next.lastEvent;
    next.boardHistory = [...next.boardHistory, cloneBoard(next.board)];
    return next;
  }

  const opp: Color = attacker.color === 'w' ? 'b' : 'w';
  const result = finalizeTurnAndStatus(next, opp);
  if (result.status === 'checkmate') {
    result.checkmateMeta = {
      deliveringPiece: movedPiece?.type ?? attacker.type,
      deliveringSquare: move.to,
      defeatedKingSquare: findKing(result.board, opp) ?? move.to,
      faction: attacker.faction,
      overpowered: result.gameMode === 'overpowered',
    };
  }
  return result;
}

export function isToggleAbility(abilityId?: AbilityId): boolean {
  return (
    abilityId === 'shapeshift' ||
    abilityId === 'prism_refract' ||
    abilityId === 'heroic_charge'
  );
}

export function toggleModeAbility(state: GameState, pos: Coord): GameState {
  const next = cloneGameState(state);
  const piece = next.board[pos.row]?.[pos.col];
  if (!piece || piece.color !== 'w' || state.turn !== 'w' || piece.cooldown > 0) return state;

  if (piece.abilityId === 'shapeshift') {
    piece.shapeshiftActive = !piece.shapeshiftActive;
    return isKingInCheck(next, state.turn) ? state : next;
  }
  if (piece.abilityId === 'prism_refract') {
    piece.refractActive = !piece.refractActive;
    return isKingInCheck(next, state.turn) ? state : next;
  }
  if (piece.abilityId === 'heroic_charge') {
    piece.heroicChargeActive = !piece.heroicChargeActive;
    return isKingInCheck(next, state.turn) ? state : next;
  }
  return state;
}

function getAbilityCandidates(state: GameState, from: Coord): Coord[] {
  const piece = state.board[from.row]?.[from.col];
  if (!piece || piece.color !== 'w' || state.turn !== 'w' || !piece.abilityId) return [];
  if (piece.cooldown > 0 || (piece.frozenTurns ?? 0) > 0 || state.pendingBonusMove) return [];
  if (piece.usesRemaining !== undefined && piece.usesRemaining <= 0) return [];

  const context = state.tacticalContext;
  if (context && context.energy.w < getTacticalAbilityCost(context, piece)) return [];

  const ab = piece.abilityId;
  const targets: Coord[] = [];

  if (ab === 'warp_jump') {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = from.row + dr;
        const c = from.col + dc;
        if (!inBounds(r, c) || state.board[r][c] !== null || isBlockingHazardAt(state.hazards, r, c)) continue;
        targets.push({ row: r, col: c });
      }
    }
  } else if (ab === 'hyper_jump') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (state.board[r][c] !== null || isBlockingHazardAt(state.hazards, r, c)) continue;
        targets.push({ row: r, col: c });
      }
    }
  } else if (ab === 'orbital_laser' || ab === 'orbital_annihilator') {
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      let r = from.row + dr;
      let c = from.col + dc;
      while (inBounds(r, c)) {
        targets.push({ row: r, col: c });
        r += dr;
        c += dc;
      }
    }
  } else if (ab === 'solar_prism') {
    for (const [dr, dc] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]) {
      let r = from.row + dr;
      let c = from.col + dc;
      while (inBounds(r, c)) {
        targets.push({ row: r, col: c });
        r += dr;
        c += dc;
      }
    }
  } else if (ab === 'defense_matrix') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (state.board[r][c] === null && !isBlockingHazardAt(state.hazards, r, c)) {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'time_rewind') {
    if (state.rewindHistory.length >= 3) {
      targets.push({ ...from });
    }
  } else if (ab === 'blessing') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = from.row + dr;
        const c = from.col + dc;
        if (inBounds(r, c) && state.board[r][c]?.color === 'w') {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'sacred_aura') {
    targets.push({ ...from });
  } else if (ab === 'iron_citadel') {
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      for (let dist = 1; dist <= 3; dist++) {
        const r = from.row + dr * dist;
        const c = from.col + dc * dist;
        if (!inBounds(r, c)) break;
        const occ = state.board[r][c];
        if (occ && occ.color === 'b' && occ.type !== 'k') {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'dragon_breath') {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (Math.abs(r - from.row) <= 3 && Math.abs(c - from.col) <= 3) {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'call_to_arms') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = from.row + dr;
        const c = from.col + dc;
        if (!inBounds(r, c) || r === 0 || r === 7 || state.board[r][c] !== null || isBlockingHazardAt(state.hazards, r, c)) continue;
        targets.push({ row: r, col: c });
      }
    }
  } else if (ab === 'royal_crusade') {
    targets.push({ ...from });
  } else if (ab === 'mind_control') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'b' && p.type === 'p') {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'mind_infestation') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'b' && (p.type === 'p' || p.type === 'n' || p.type === 'b')) {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'abyssal_tentacles') {
    targets.push({ ...from });
  } else if (ab === 'symbiosis') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'w' && p.type === 'p') {
          targets.push({ row: r, col: c });
        }
      }
    }
  } else if (ab === 'infinite_swarm') {
    targets.push({ ...from }); // Click own King to summon up to 3 Xenomorphs
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (r === from.row && c === from.col) continue;
        const p = state.board[r][c];
        if (p && p.color === 'w') {
          targets.push({ row: r, col: c });
        }
      }
    }
  }

  return targets;
}

export function getLegalAbilityTargets(state: GameState, from: Coord): Coord[] {
  const candidates = getAbilityCandidates(state, from);
  if (state.board[from.row]?.[from.col]?.abilityId === 'mind_control') {
    return candidates.filter((pawn) => getMindControlDestinations(state, pawn, from).length > 0);
  }
  return candidates.filter((target) => simulate(() => {
    const next = applyAbilityEffects(state, from, target);
    return next !== state && !isKingInCheck(next, state.turn);
  }));
}

export const getAbilityTargets = getLegalAbilityTargets;

export function getMindControlDestinations(state: GameState, pawnPos: Coord, caster?: Coord): Coord[] {
  if (!caster) {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const source = { row, col };
        if (state.board[row][col]?.abilityId === 'mind_control' &&
            getAbilityCandidates(state, source).some((p) => p.row === pawnPos.row && p.col === pawnPos.col)) {
          return getMindControlDestinations(state, pawnPos, source);
        }
      }
    }
    return [];
  }
  const pawn = state.board[pawnPos.row][pawnPos.col];
  if (!pawn || pawn.color !== 'b' || pawn.type !== 'p') return [];
  const dests: Coord[] = [];
  const nextRow = pawnPos.row + 1;
  if (!inBounds(nextRow, pawnPos.col)) return [];

  const candidates: Coord[] = [];
  if (state.board[nextRow][pawnPos.col] === null && !isBlockingHazardAt(state.hazards, nextRow, pawnPos.col)) {
    candidates.push({ row: nextRow, col: pawnPos.col });
  }
  for (const dc of [-1, 1]) {
    const nc = pawnPos.col + dc;
    if (inBounds(nextRow, nc) && !isBlockingHazardAt(state.hazards, nextRow, nc)) {
      const target = state.board[nextRow][nc];
      if (target && target.type !== 'k') {
        candidates.push({ row: nextRow, col: nc });
      }
    }
  }

  for (const dest of candidates) {
    const legal = simulate(() => {
      const next = applyAbilityEffects(state, caster, pawnPos, dest);
      if (next === state || isKingInCheck(next, state.turn)) return false;
      return !isKingInCheck(next, 'b') || getAllLegalMoves(next, 'b').length > 0;
    });
    if (legal) dests.push(dest);
  }
  return dests;
}

function applyAbilityEffects(
  state: GameState,
  from: Coord,
  target: Coord,
  mindControlDest?: Coord
): GameState {
  const next = cloneGameState(state);
  const piece = next.board[from.row][from.col];
  if (!piece || piece.color !== 'w' || !piece.abilityId) return state;

  const prevCaptures = state.stats.captures;
  const zeroCooldownIds = new Set<string>();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const wp = next.board[r][c];
      if (wp && wp.color === 'w' && wp.cooldown === 0) {
        zeroCooldownIds.add(wp.id);
      }
    }
  }
  const finishAbilityTurn = (s: GameState): GameState => {
    const newCaptures = Math.max(0, s.stats.captures - prevCaptures);
    s.stats.abilityKills += newCaptures;
    if (s.activeRelics?.includes('fractured_chronometer')) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const wp = s.board[r][c];
          if (wp && wp.color === 'w' && zeroCooldownIds.has(wp.id) && wp.cooldown > 1) {
            wp.cooldown = Math.max(1, wp.cooldown - 1);
          }
        }
      }
    }
    if (s.activeRelics?.includes('tactical_siphon') && newCaptures > 0) {
      applyTacticalSiphonRelic(s);
    }
    const last = s.moveHistory[s.moveHistory.length - 1];
    if (last) {
      s.moveHistory[s.moveHistory.length - 1] = {
        ...last,
        abilityBadge: s.gameMode === 'overpowered' ? 'overpowered' : 'ability',
      };
    }
    return s;
  };

  const ab = piece.abilityId;
  next.lastEvent = null;
  next.stats.abilitiesUsed += 1;
  next.stats.totalPlayerMoves += 1;
  next.enPassantTarget = null;

  if (ab === 'warp_jump' || ab === 'hyper_jump') {
    next.board[from.row][from.col] = null;
    piece.cooldown = ab === 'warp_jump' ? 3 : 2;
    piece.hasMoved = true;
    next.board[target.row][target.col] = piece;
    next.sporeEggs = next.sporeEggs.filter((e) => !(e.row === target.row && e.col === target.col));

    let frozenCount = 0;
    if (ab === 'hyper_jump') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = target.row + dr;
          const c = target.col + dc;
          if (inBounds(r, c)) {
            const adj = next.board[r][c];
            if (adj && adj.color === 'b' && adj.type !== 'k') {
              if (applyTacticalStun(next, { row: r, col: c })) frozenCount += 1;
            }
          }
        }
      }
    } else if (ab === 'warp_jump') {
      // Pulso EMP de 1 turno al enemigo no-Rey adyacente más cercano
      for (let dr = -1; dr <= 1 && frozenCount === 0; dr++) {
        for (let dc = -1; dc <= 1 && frozenCount === 0; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = target.row + dr;
          const c = target.col + dc;
          if (inBounds(r, c)) {
            const adj = next.board[r][c];
            if (adj && adj.color === 'b' && adj.type !== 'k') {
              if (applyTacticalStun(next, { row: r, col: c })) frozenCount = 1;
            }
          }
        }
      }
    }

    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'warp_jump', faction: 'future', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `N⇢${coordsToSquare(target)}`,
      pieceType: 'n',
      from,
      to: target,
      kind: 'warp_jump',
      faction: 'future',
      details:
        ab === 'hyper_jump'
          ? `Hiper-Salto congeló ${frozenCount} enemigo(s).`
          : 'Salto Cuántico ejecutado.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'orbital_laser') {
    const dr = Math.sign(target.row - from.row);
    const dc = Math.sign(target.col - from.col);
    const lineSquares: Coord[] = [];
    let r = from.row + dr;
    let c = from.col + dc;
    while (inBounds(r, c)) {
      lineSquares.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
    if (lineSquares.length === 0) return state;

    piece.cooldown = 3;
    // Al fijar el Láser Orbital, rompe 1 escudo o inmoviliza 1 turno al primer objetivo en línea
    for (const lsq of lineSquares) {
      const occ = next.board[lsq.row][lsq.col];
      if (occ) {
        if (occ.color === 'b' && occ.type !== 'k') {
          if (occ.shieldCharges && occ.shieldCharges > 0) {
            occ.shieldCharges = 0;
          } else {
            applyTacticalStun(next, lsq);
          }
        }
        break;
      }
    }
    next.pendingLasers.push({
      id: nextUid('laser'),
      casterId: piece.id,
      from: { ...from },
      direction: { dr, dc },
      lineSquares,
    });
    const endSq = lineSquares[lineSquares.length - 1];
    next.lastMove = { from, to: endSq };
    next.lastEvent = {
      id: nextUid('vfx'),
      type: 'laser_lock',
      faction: 'future',
      from,
      to: endSq,
      affected: lineSquares,
    };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `R-Láser ${coordsToSquare(endSq)} (Mira)`,
      pieceType: 'r',
      from,
      to: endSq,
      kind: 'laser_lock',
      faction: 'future',
      details: 'Láser Orbital fijado.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'orbital_annihilator') {
    const dr = Math.sign(target.row - from.row);
    const dc = Math.sign(target.col - from.col);
    let r = from.row + dr;
    let c = from.col + dc;
    let destroyed = 0;
    let lastSq = target;
    while (inBounds(r, c)) {
      lastSq = { row: r, col: c };
      const occ = next.board[r][c];
      if (occ && occ.color === 'b' && occ.type !== 'k') {
        if (eliminateOrStunBlackByAbility(next, r, c)) {
          destroyed += 1;
        }
      }
      r += dr;
      c += dc;
    }
    piece.cooldown = 2;
    next.lastMove = { from, to: lastSq };
    next.lastEvent = { id: nextUid('vfx'), type: 'orbital_laser', faction: 'future', from, to: lastSq };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `R-Láser ×${destroyed}`,
      pieceType: 'r',
      from,
      to: lastSq,
      kind: 'ability_aoe',
      faction: 'future',
      details: `Aniquilador Orbital borró ${destroyed} pieza(s) en la línea.`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'solar_prism') {
    const dr = Math.sign(target.row - from.row);
    const dc = Math.sign(target.col - from.col);
    let r = from.row + dr;
    let c = from.col + dc;
    let hits = 0;
    let lastSq = target;
    while (inBounds(r, c) && hits < 2) {
      lastSq = { row: r, col: c };
      const occ = next.board[r][c];
      if (occ && occ.color === 'b' && occ.type !== 'k') {
        if (eliminateOrStunBlackByAbility(next, r, c)) {
          hits += 1;
        }
      }
      r += dr;
      c += dc;
    }
    piece.cooldown = 2;
    next.lastMove = { from, to: lastSq };
    next.lastEvent = { id: nextUid('vfx'), type: 'orbital_laser', faction: 'future', from, to: lastSq };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `B-Láser ×${hits}`,
      pieceType: 'b',
      from,
      to: lastSq,
      kind: 'ability_aoe',
      faction: 'future',
      details: `Prisma Solar desintegró ${hits} pieza(s).`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'defense_matrix') {
    next.hazards.push({
      id: nextUid('wall'),
      kind: 'energy_wall',
      row: target.row,
      col: target.col,
      turnsRemaining: 2,
    });
    piece.usesRemaining = Math.max(0, (piece.usesRemaining ?? 1) - 1);
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'blessing', faction: 'future', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `K+${coordsToSquare(target)} (Muro)`,
      pieceType: 'k',
      from,
      to: target,
      kind: 'ability_aoe',
      faction: 'future',
      details: 'Matriz de Defensa bloqueó la casilla por 2 turnos.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'time_rewind' && next.rewindHistory.length >= 3) {
    const snap = next.rewindHistory[next.rewindHistory.length - 3];
    next.board = cloneBoard(snap.board);
    next.sporeEggs = snap.sporeEggs.map((e) => ({ ...e }));
    next.hazards = snap.hazards.map((h) => ({ ...h }));
    next.capturedByWhite = [...snap.capturedByWhite];
    next.capturedByBlack = [...snap.capturedByBlack];
    const kingNow = findKing(next.board, 'w');
    if (kingNow && next.board[kingNow.row][kingNow.col]) {
      next.board[kingNow.row][kingNow.col]!.cooldown = 4;
    }
    next.lastEvent = { id: nextUid('vfx'), type: 'warp_jump', faction: 'future', to: kingNow ?? from };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: 'K⟲ (Rebobinar)',
      pieceType: 'k',
      kind: 'ability_aoe',
      faction: 'future',
      details: 'Soberano del Tiempo revirtió el tablero 2 jugadas.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'blessing') {
    const ally = next.board[target.row][target.col];
    if (!ally || ally.color !== 'w') return state;
    ally.blessedTurns = 1;
    piece.cooldown = 3;
    if (piece.usesRemaining !== undefined) {
      piece.usesRemaining = Math.max(0, piece.usesRemaining - 1);
    }
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'blessing', faction: 'medieval', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `B✦${coordsToSquare(target)}`,
      pieceType: 'b',
      from,
      to: target,
      kind: 'blessing',
      faction: 'medieval',
      details: 'Bendición otorgó inmunidad por 1 turno.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'sacred_aura') {
    let blessed = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = from.row + dr;
        const c = from.col + dc;
        if (inBounds(r, c) && next.board[r][c]?.color === 'w') {
          next.board[r][c]!.blessedTurns = 1;
          blessed += 1;
        }
      }
    }
    piece.cooldown = 2;
    next.lastEvent = { id: nextUid('vfx'), type: 'blessing', faction: 'medieval', to: from };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `B✦×${blessed} (Aura)`,
      pieceType: 'b',
      from,
      to: from,
      kind: 'ability_aoe',
      faction: 'medieval',
      details: `Aura Sagrada protegió ${blessed} pieza(s) en 3×3.`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'iron_citadel') {
    const victim = next.board[target.row][target.col];
    if (!victim || victim.color !== 'b' || victim.type === 'k') return state;
    eliminateOrStunBlackByAbility(next, target.row, target.col);
    piece.cooldown = 3;
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'capture', faction: 'medieval', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `R-Fuego ×${coordsToSquare(target)}`,
      pieceType: 'r',
      from,
      to: target,
      kind: 'ability_aoe',
      faction: 'medieval',
      details: 'Fuego de Catapulta destruyó pieza enemiga.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'dragon_breath') {
    let burned = 0;
    const affected: Coord[] = [];
    for (let dr = 0; dr <= 1; dr++) {
      for (let dc = 0; dc <= 1; dc++) {
        const r = target.row + dr;
        const c = target.col + dc;
        if (!inBounds(r, c)) continue;
        affected.push({ row: r, col: c });
        const occ = next.board[r][c];
        if (occ && occ.color === 'b' && occ.type !== 'k') {
          if (eliminateOrStunBlackByAbility(next, r, c)) {
            burned += 1;
          }
        }
        if (next.board[r][c] === null) {
          next.hazards.push({
            id: nextUid('fire'),
            kind: 'fire',
            row: r,
            col: c,
            turnsRemaining: 1,
          });
        }
      }
    }
    piece.cooldown = 2;
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'dragon_breath', faction: 'medieval', from, to: target, affected };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `Q-Fuego ×${burned}`,
      pieceType: 'q',
      from,
      to: target,
      kind: 'ability_aoe',
      faction: 'medieval',
      details: `Aliento de Dragón incineró ${burned} enemigo(s) en 2×2.`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'call_to_arms') {
    const summoned = makePiece(
      'w',
      'p',
      { ...next.deck, slots: { ...next.deck.slots, p: 'medieval' } },
      nextUid('summon'),
      next.gameMode
    );
    summoned.hasMoved = true;
    next.board[target.row][target.col] = summoned;
    piece.usesRemaining = Math.max(0, (piece.usesRemaining ?? 1) - 1);
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'call_to_arms', faction: 'medieval', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `K+${coordsToSquare(target)}`,
      pieceType: 'k',
      from,
      to: target,
      kind: 'call_to_arms',
      faction: 'medieval',
      details: 'Peón Escudero invocado junto al Rey.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'royal_crusade') {
    let knights = 0;
    for (let dr = -1; dr <= 1 && knights < 2; dr++) {
      for (let dc = -1; dc <= 1 && knights < 2; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = from.row + dr;
        const c = from.col + dc;
        if (inBounds(r, c) && next.board[r][c] === null && !isBlockingHazardAt(next.hazards, r, c)) {
          const kn = makePiece(
            'w',
            'n',
            { ...next.deck, slots: { ...next.deck.slots, n: 'medieval' } },
            nextUid('crusade'),
            next.gameMode
          );
          kn.hasMoved = true;
          next.board[r][c] = kn;
          knights += 1;
        }
      }
    }
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = next.board[r][c];
        if (p && p.color === 'w' && p.type === 'p') {
          p.shieldCharges = (p.shieldCharges ?? 0) + 1;
        }
      }
    }
    piece.cooldown = 3;
    next.lastEvent = { id: nextUid('vfx'), type: 'call_to_arms', faction: 'medieval', to: from };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `K++${knights}N (Cruzada)`,
      pieceType: 'k',
      from,
      to: from,
      kind: 'ability_aoe',
      faction: 'medieval',
      details: `Cruzada Real invocó ${knights} Caballo(s) y escudó tus peones.`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'mind_control' && mindControlDest) {
    const enemyPawn = next.board[target.row][target.col];
    if (!enemyPawn || enemyPawn.color !== 'b' || enemyPawn.type !== 'p') return state;
    const victim = next.board[mindControlDest.row][mindControlDest.col];
    if (victim) {
      next.stats.captures += 1;
      next.capturedByWhite.push(victim.type);
    }
    next.board[target.row][target.col] = null;
    next.board[mindControlDest.row][mindControlDest.col] = {
      ...enemyPawn,
      type: mindControlDest.row === 7 ? 'q' : 'p',
      hasMoved: true,
    };
    piece.cooldown = 5;
    if (piece.usesRemaining !== undefined) {
      piece.usesRemaining = Math.max(0, piece.usesRemaining - 1);
    }
    next.lastMove = { from: target, to: mindControlDest };
    next.lastEvent = { id: nextUid('vfx'), type: 'mind_control', faction: 'alien', from: target, to: mindControlDest };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `Î¨${coordsToSquare(target)}→${coordsToSquare(mindControlDest)}`,
      pieceType: 'b',
      from: target,
      to: mindControlDest,
      kind: 'mind_control',
      faction: 'alien',
      details: 'Control Mental movió peón enemigo.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'mind_infestation') {
    const victim = next.board[target.row][target.col];
    if (!victim || victim.color !== 'b' || victim.type === 'k' || victim.type === 'q' || victim.type === 'r') {
      return state;
    }
    const converted = makePiece(
      'w',
      victim.type,
      { ...next.deck, slots: { ...next.deck.slots, [victim.type]: 'alien' } },
      nextUid('infest'),
      next.gameMode
    );
    converted.hasMoved = true;
    next.board[target.row][target.col] = converted;
    piece.cooldown = 2;
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'parasite_mutation', faction: 'alien', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `Î¨+${coordsToSquare(target)}`,
      pieceType: 'b',
      from,
      to: target,
      kind: 'ability_aoe',
      faction: 'alien',
      details: `Infestación Mental convirtió ${victim.type.toUpperCase()} enemigo en aliado.`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'abyssal_tentacles') {
    let devoured = 0;
    let pulled = 0;
    const row = from.row;
    for (const dirCol of [-1, 1]) {
      let c = from.col + dirCol;
      while (inBounds(row, c)) {
        const occ = next.board[row][c];
        if (occ && occ.color === 'b' && occ.type !== 'k') {
          if (occ.type === 'p') {
            if (eliminateOrStunBlackByAbility(next, row, c)) {
              devoured += 1;
            }
          } else {
            // Pull toward closest empty square next to Rook
            let destC = from.col + dirCol;
            while (destC !== c && next.board[row][destC] !== null) {
              destC += dirCol;
            }
            if (destC !== c && next.board[row][destC] === null) {
              next.board[row][destC] = occ;
              next.board[row][c] = null;
              pulled += 1;
            }
          }
        }
        c += dirCol;
      }
    }
    piece.cooldown = 2;
    next.lastEvent = { id: nextUid('vfx'), type: 'spore_egg_major_hatch', faction: 'alien', to: from };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `R-Tentáculos ×${devoured}`,
      pieceType: 'r',
      from,
      to: from,
      kind: 'ability_aoe',
      faction: 'alien',
      details: `Tentáculos atrajeron ${pulled} pieza(s) y devoraron ${devoured} peón(es).`,
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'symbiosis') {
    const ally = next.board[target.row][target.col];
    if (!ally || ally.color !== 'w' || ally.type !== 'p') return state;
    next.board[target.row][target.col] = piece;
    next.board[from.row][from.col] = ally;
    piece.usesRemaining = 0;
    next.lastMove = { from, to: target };
    next.lastEvent = { id: nextUid('vfx'), type: 'warp_jump', faction: 'alien', from, to: target };
    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: 'w',
      notation: `K⇄${coordsToSquare(target)}`,
      pieceType: 'k',
      from,
      to: target,
      kind: 'warp_jump',
      faction: 'alien',
      details: 'Simbiosis intercambió Rey y Peón Parásito.',
    });
    return finishAbilityTurn(next);
  }

  if (ab === 'infinite_swarm') {
    if (target.row === from.row && target.col === from.col) {
      let spawned = 0;
      for (let r = 4; r <= 6 && spawned < 3; r++) {
        for (let c = 0; c < 8 && spawned < 3; c++) {
          if (next.board[r][c] === null && !isBlockingHazardAt(next.hazards, r, c)) {
            const xeno = makePiece(
              'w',
              'p',
              { ...next.deck, slots: { ...next.deck.slots, p: 'alien' } },
              nextUid('swarm'),
              next.gameMode
            );
            xeno.hasMoved = true;
            next.board[r][c] = xeno;
            spawned += 1;
          }
        }
      }
      piece.cooldown = 3;
      next.lastEvent = { id: nextUid('vfx'), type: 'spore_egg_major_hatch', faction: 'alien', to: from };
      next.moveHistory.push({
        id: nextUid('mv'),
        turnNumber: next.fullmoveNumber,
        color: 'w',
        notation: `K+${spawned}P (Enjambre)`,
        pieceType: 'k',
        from,
        to: from,
        kind: 'ability_aoe',
        faction: 'alien',
        details: `Enjambre Infinito invocó ${spawned} Peones Xenomorfos.`,
      });
      return finishAbilityTurn(next);
    } else {
      const ally = next.board[target.row][target.col];
      if (!ally || ally.color !== 'w') return state;
      next.board[target.row][target.col] = piece;
      next.board[from.row][from.col] = ally;
      piece.cooldown = 3;
      next.lastMove = { from, to: target };
      next.lastEvent = { id: nextUid('vfx'), type: 'warp_jump', faction: 'alien', from, to: target };
      next.moveHistory.push({
        id: nextUid('mv'),
        turnNumber: next.fullmoveNumber,
        color: 'w',
        notation: `K⇄${coordsToSquare(target)}`,
        pieceType: 'k',
        from,
        to: target,
        kind: 'warp_jump',
        faction: 'alien',
        details: 'Overmind intercambió posición con aliado.',
      });
      return finishAbilityTurn(next);
    }
  }

  return state;
}

export function executeActiveAbility(
  state: GameState,
  from: Coord,
  target: Coord,
  mindControlDest?: Coord
): GameState {
  const piece = state.board[from.row]?.[from.col];
  const matches = (a: Coord, b: Coord) => a.row === b.row && a.col === b.col;
  if (!piece || !getAbilityCandidates(state, from).some((candidate) => matches(candidate, target))) return state;
  if (piece.abilityId === 'mind_control' &&
      (!mindControlDest || !getMindControlDestinations(state, target, from).some((dest) => matches(dest, mindControlDest)))) {
    return state;
  }

  const next = applyAbilityEffects(state, from, target, mindControlDest);
  if (next === state || isKingInCheck(next, state.turn)) return state;
  completeTacticalTurn(next, state.turn, { piece, target });
  const result = finalizeTurnAndStatus(next, 'b');
  if (result.status === 'checkmate') {
    result.checkmateMeta = {
      deliveringPiece: piece.type,
      deliveringSquare: target,
      defeatedKingSquare: findKing(result.board, 'b') ?? target,
      faction: piece.faction,
      overpowered: result.gameMode === 'overpowered',
    };
  }
  return result;
}

const EXPOSURE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 300,
  b: 320,
  r: 500,
  q: 900,
  k: 0,
};

export function evaluateLaserExposure(board: Board, lasers: PendingLaser[]): number {
  let loss = 0;
  for (const laser of lasers) {
    const caster = board[laser.from.row]?.[laser.from.col];
    if (!caster || caster.id !== laser.casterId) continue;
    for (const sq of laser.lineSquares) {
      const occupant = board[sq.row][sq.col];
      if (occupant) {
        if (occupant.color === 'b' && occupant.type !== 'k') {
          loss += EXPOSURE_VALUES[occupant.type];
        }
        break;
      }
    }
  }
  return loss;
}

export function detonatePendingLasers(state: GameState): {
  state: GameState;
  detonated: boolean;
  hitPiece: PieceType | null;
  targetCoord: Coord | null;
} {
  if (state.pendingLasers.length === 0) {
    return { state, detonated: false, hitPiece: null, targetCoord: null };
  }

  const next = cloneGameState(state);
  let hitPiece: PieceType | null = null;
  let targetCoord: Coord | null = null;

  let detonated = false;
  for (const laser of next.pendingLasers) {
    const caster = next.board[laser.from.row]?.[laser.from.col];
    if (!caster || caster.id !== laser.casterId || (caster.frozenTurns ?? 0) > 0) continue;
    const impactSq = firstLaserImpact(next, laser) ?? laser.lineSquares.at(-1);
    if (!impactSq) continue;
    detonated = true;

    const victim = next.board[impactSq.row][impactSq.col];
    const hit = victim && victim.color !== caster.color && victim.type !== 'k';
    if (hit) {
      if ((victim.shieldCharges ?? 0) > 0) victim.shieldCharges = 0;
      hitPiece = victim.type;
      targetCoord = impactSq;
      if (caster.color === 'w') {
        eliminateOrStunBlackByAbility(next, impactSq.row, impactSq.col);
      } else {
        next.board[impactSq.row][impactSq.col] = null;
        next.capturedByBlack.push(victim.type);
      }
    }

    next.lastEvent = {
      id: nextUid('vfx'),
      type: 'orbital_laser',
      faction: caster.faction,
      from: laser.from,
      to: impactSq,
    };

    next.moveHistory.push({
      id: nextUid('mv'),
      turnNumber: next.fullmoveNumber,
      color: caster.color,
      notation: hit
        ? `LASER x${coordsToSquare(impactSq)} (${victim.type.toUpperCase()})`
        : `LASER ${coordsToSquare(impactSq)} (Evadido)`,
      pieceType: caster.type,
      from: laser.from,
      to: impactSq,
      kind: 'laser_fire',
      faction: caster.faction,
    });
  }

  next.pendingLasers = [];
  if (!detonated) return { state: next, detonated, hitPiece, targetCoord };
  next.actionEvent = next.lastEvent;

  applySovereignVeil(next, next.turn);
  const phaseEvent = applyMaterialBossPhase(next);
  const blackInCheck = isKingInCheck(next, 'b');
  const blackLegal = getAllLegalMoves(next, 'b');
  const whiteInCheck = isKingInCheck(next, 'w');
  const whiteLegal = getAllLegalMoves(next, 'w');

  if (blackLegal.length === 0 && blackInCheck) {
    if (
      next.bossLevel === 'boss3' &&
      !next.bossInitialMaterial &&
      next.bossPhase === 1
    ) {
      triggerBossPhase2(next);
    } else {
      next.status = 'checkmate';
      next.turn = 'b';
      next.winner = 'w';
      next.checkmateMeta = {
        deliveringPiece: 'r',
        deliveringSquare: targetCoord ?? findKing(next.board, 'b') ?? { row: 0, col: 4 },
        defeatedKingSquare: findKing(next.board, 'b') ?? { row: 0, col: 4 },
        faction: next.deck.slots.r,
        overpowered: next.gameMode === 'overpowered',
      };
      next.lastEvent = {
        id: nextUid('vfx'),
        type: 'checkmate',
        faction: next.deck.slots.r,
        winner: 'w',
        to: findKing(next.board, 'b') ?? undefined,
      };
    }
  } else if (whiteLegal.length === 0 && !hasLegalAbility({ ...next, turn: 'w' })) {
    next.status = whiteInCheck ? 'checkmate' : 'stalemate';
    next.winner = whiteInCheck ? 'b' : null;
    if (whiteInCheck) {
      next.checkmateMeta = {
        deliveringPiece: 'q',
        deliveringSquare: findKing(next.board, 'w') ?? { row: 7, col: 4 },
        defeatedKingSquare: findKing(next.board, 'w') ?? { row: 7, col: 4 },
        faction: 'classic',
        overpowered: next.gameMode === 'overpowered',
      };
    }
  } else if (next.turn === 'w' ? whiteInCheck : blackInCheck) {
    next.status = 'check';
  } else {
    next.status = 'playing';
  }

  next.boardHistory = [...next.boardHistory, cloneBoard(next.board)];
  if (phaseEvent && (next.status === 'playing' || next.status === 'check')) next.lastEvent = phaseEvent;
  return { state: next, detonated, hitPiece, targetCoord };
}
