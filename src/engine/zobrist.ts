import { computeCastlingRights } from './fen';
import type { Board, Color, GameState, PieceType } from './types';

const PIECE_IDX: Record<PieceType, number> = {
  p: 0,
  n: 1,
  b: 2,
  r: 3,
  q: 4,
  k: 5,
};

// Deterministic 32-bit xorshift table for fast Zobrist hashing in Web Worker
const Z_TABLE = new Uint32Array(64 * 12 + 8);
(() => {
  let x = 0x9e3779b9;
  for (let i = 0; i < Z_TABLE.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    Z_TABLE[i] = x >>> 0;
  }
})();

export function computeBoardZobristHash(
  board: Board,
  turn: Color,
  pendingLasersCount = 0,
  hazardsCount = 0
): string {
  let h1 = turn === 'w' ? Z_TABLE[64 * 12] : Z_TABLE[64 * 12 + 1];
  let h2 = 0x811c9dc5;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const sq = r * 8 + c;
      const pIdx = PIECE_IDX[p.type] + (p.color === 'b' ? 6 : 0);
      h1 ^= Z_TABLE[sq * 12 + pIdx];
      const flags = Number(Boolean(p.shapeshiftActive)) | Number(Boolean(p.refractActive)) << 1 | Number(Boolean(p.heroicChargeActive)) << 2;
      h2 = Math.imul(h2 ^ ((p.cooldown ?? 0) + (p.blessedTurns ?? 0) * 17 + (p.usesRemaining ?? 15) * 41 + flags * 137), 0x01000193);
      if (p.abilityId) {
        for (let i = 0; i < p.abilityId.length; i++) h2 = Math.imul(h2 ^ p.abilityId.charCodeAt(i), 0x01000193);
      }
      h2 =
        Math.imul(
          h2 ^ (sq + pIdx * 31 + (p.shieldCharges ?? 0) * 7 + (p.frozenTurns ?? 0) * 13),
          0x01000193
        ) >>> 0;
    }
  }

  if (pendingLasersCount > 0 || hazardsCount > 0) {
    h2 ^= pendingLasersCount * 101 + hazardsCount * 37;
  }

  return `${h1.toString(36)}_${h2.toString(36)}_${computeCastlingRights(board)}`;
}

export function computeZobristHash(state: GameState): string {
  const key = computeBoardZobristHash(state.board, state.turn);
  const { enPassantTarget: ep, pendingBonusMove: bonus } = state;
  const enPassant = ep && [-1, 1].some((offset) => {
    const pawn = state.board[ep.row + (state.turn === 'w' ? 1 : -1)]?.[ep.col + offset];
    return pawn?.type === 'p' && pawn.color === state.turn && !(pawn.frozenTurns ?? 0);
  }) ? `/ep${ep.row}${ep.col}` : '';
  const hazards = state.hazards.map((h) => `/h${h.kind}${h.row}${h.col}${h.turnsRemaining}`).sort().join('');
  const eggs = state.sporeEggs.map((e) => `/s${e.row}${e.col}${e.turnsRemaining}${e.hatchMinor ? 1 : 0}`).sort().join('');
  const lasers = state.pendingLasers.filter((l) => state.board[l.from.row]?.[l.from.col]?.id === l.casterId)
    .map((l) => `/l${l.from.row}${l.from.col}:${l.lineSquares.map((square) => square.row * 8 + square.col).join('.')}`).sort().join('');
  return key + enPassant + hazards + eggs + lasers + (bonus ? `/b${bonus.kind}${bonus.from.row}${bonus.from.col}` : '');
}

export function computeSearchHash(state: GameState): string {
  const context = state.tacticalContext;
  const tactical = context ? (['w', 'b'] as const).map((color) => [
    context.energy[color], context.veloSoberanoUsed[color] ? 1 : 0,
    context.furiaBastionUsed[color] ? 1 : 0, context.royalDecreeUsed?.[color] ? 1 : 0,
    context.recyclingUsed?.[color] ? 1 : 0, context.recycledReserve[color].join(''),
    context.turnsWithoutLoss[color], context.bishopMovesCount[color] % 2,
  ].join(':')).join('/') : '';
  const tacticalKey = context ? `/t${Math.min(context.turnCount, 9)}:${context.turnCount % 24}/${tactical}` : '';
  const bossKey = state.bossInitialMaterial ? `/p${state.bossPhase}` : '';
  return computeZobristHash(state) + tacticalKey + bossKey;
}

export function buildPositionHistoryHashes(state: GameState): string[] {
  const len = state.boardHistory.length;
  if (len === 0) {
    return [computeZobristHash(state)];
  }
  const hashes: string[] = [];
  for (let idx = 0; idx < len; idx++) {
    const stepsBack = len - 1 - idx;
    const turnAtIdx: Color =
      stepsBack % 2 === 0 ? state.turn : state.turn === 'w' ? 'b' : 'w';
    const isLatest = idx === len - 1;
    hashes.push(
      isLatest ? computeZobristHash(state) : computeBoardZobristHash(state.boardHistory[idx], turnAtIdx)
    );
  }
  return hashes;
}
