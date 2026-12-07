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

  return `${h1.toString(36)}_${h2.toString(36)}`;
}

export function computeZobristHash(state: GameState): string {
  return computeBoardZobristHash(
    state.board,
    state.turn,
    state.pendingLasers.length,
    state.hazards.length
  );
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
      computeBoardZobristHash(
        state.boardHistory[idx],
        turnAtIdx,
        isLatest ? state.pendingLasers.length : 0,
        isLatest ? state.hazards.length : 0
      )
    );
  }
  return hashes;
}
