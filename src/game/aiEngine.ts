import {
  cloneGameState,
  getAllLegalMoves,
  isKingInCheck,
  projectSearchMove,
} from '../engine/chessRules';
import { computeSearchHash } from '../engine/zobrist';
import {
  AI_DIFFICULTY_PROFILES,
  type AIDifficultyProfile,
} from '../config/balanceConfig';
import type { Color, GameState, LegalMove, PieceType } from '../engine/types';

export const AI_MATERIAL_CP: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 920,
  k: 20000,
};

const OPENING_PST: Record<PieceType, number[][]> = {
  p: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [45, 45, 45, 45, 45, 45, 45, 45],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 26, 26, 10, 5, 5],
    [0, 0, 0, 24, 24, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -20, -20, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  n: [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 12, 16, 16, 12, 0, -30],
    [-30, 5, 16, 22, 22, 16, 5, -30],
    [-30, 0, 16, 22, 22, 16, 0, -30],
    [-30, 5, 12, 16, 16, 12, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
  ],
  b: [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 8, 12, 12, 8, 0, -10],
    [-10, 5, 8, 12, 12, 8, 5, -10],
    [-10, 0, 12, 12, 12, 12, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 6, 0, 0, 0, 0, 6, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
  ],
  r: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [6, 12, 12, 12, 12, 12, 12, 6],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 6, 6, 0, 0, 0],
  ],
  q: [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20],
  ],
  k: [
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-20, -30, -30, -40, -40, -30, -30, -20],
    [-10, -20, -20, -20, -20, -20, -20, -10],
    [20, 20, 0, 0, 0, 0, 20, 20],
    [20, 30, 10, 0, 0, 10, 30, 20],
  ],
};

const ENDGAME_KING_PST: number[][] = [
  [-50, -30, -20, -20, -20, -20, -30, -50],
  [-30, -10, 0, 10, 10, 0, -10, -30],
  [-20, 0, 20, 30, 30, 20, 0, -20],
  [-20, 10, 30, 40, 40, 30, 10, -20],
  [-20, 10, 30, 40, 40, 30, 10, -20],
  [-20, 0, 20, 30, 30, 20, 0, -20],
  [-30, -10, 0, 10, 10, 0, -10, -30],
  [-50, -30, -20, -20, -20, -20, -30, -50],
];

export interface EvaluatePositionOptions {
  energy?: Record<Color, number>;
  recognizesShields?: boolean;
}

function getShieldValueCp(type: PieceType): number {
  if (type === 'p') return 65;
  if (type === 'n' || type === 'b') return 110;
  return 160;
}

export function evaluateTacticalResources(state: GameState, energy = state.tacticalContext?.energy): number {
  if (!energy) return 0;
  let score = (energy.w - energy.b) * 22;
  for (const rank of state.board) {
    for (const piece of rank) {
      if (piece?.cooldown) score += (piece.color === 'w' ? -1 : 1) * piece.cooldown * 8;
    }
  }
  return score;
}

/**
 * Faction-, shield-, energy-, and stun-aware position evaluator.
 * Returns centipawns from `perspective` color's point of view.
 */
export function evaluatePosition(
  state: GameState,
  perspective: Color = 'w',
  options: EvaluatePositionOptions = {}
): number {
  const recognizesShields = options.recognizesShields ?? true;
  let nonKingMaterial = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.type !== 'k') {
        nonKingMaterial += AI_MATERIAL_CP[p.type];
      }
    }
  }
  const isEndgame = nonKingMaterial <= 2600;

  let whiteScore = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;

      const pstRow = p.color === 'w' ? r : 7 - r;
      const pstVal =
        p.type === 'k' && isEndgame
          ? ENDGAME_KING_PST[pstRow][c]
          : OPENING_PST[p.type][pstRow][c];

      let unitCp = AI_MATERIAL_CP[p.type] + pstVal;

      if (recognizesShields && (p.shieldCharges ?? 0) > 0) {
        unitCp += (p.shieldCharges ?? 0) * getShieldValueCp(p.type);
      }

      if ((p.frozenTurns ?? 0) > 0) {
        unitCp -= 35;
      }

      whiteScore += p.color === 'w' ? unitCp : -unitCp;
    }
  }

  whiteScore += evaluateTacticalResources(state, options.energy);

  return perspective === 'w' ? whiteScore : -whiteScore;
}

interface TTEntry {
  depth: number;
  score: number;
  flag: 'exact' | 'lower' | 'upper';
  bestMove?: LegalMove;
}

function scoreMoveOrdering(
  state: GameState,
  move: LegalMove,
  ttBest?: LegalMove
): number {
  if (
    ttBest &&
    move.from.row === ttBest.from.row &&
    move.from.col === ttBest.from.col &&
    move.to.row === ttBest.to.row &&
    move.to.col === ttBest.to.col
  ) {
    return 1_000_000;
  }

  const attacker = state.board[move.from.row]?.[move.from.col];
  const victim = state.board[move.to.row]?.[move.to.col];
  let score = 0;

  if (victim && attacker) {
    // Shielded targets cannot be captured directly on first hit: penalize high-value trades into shielded low-value pieces
    if ((victim.shieldCharges ?? 0) > 0) {
      score -= AI_MATERIAL_CP[attacker.type] - 40;
    } else {
      // MVV-LVA
      score += 10_000 + AI_MATERIAL_CP[victim.type] * 10 - AI_MATERIAL_CP[attacker.type];
    }
  }

  if (move.promotion) {
    score += 8_000 + AI_MATERIAL_CP[move.promotion];
  }

  // Central control bonus
  const centerDist = Math.abs(move.to.row - 3.5) + Math.abs(move.to.col - 3.5);
  score += Math.round((7 - centerDist) * 8);

  return score;
}

function orderMoves(
  state: GameState,
  moves: LegalMove[],
  ttBest?: LegalMove
): LegalMove[] {
  return [...moves].sort(
    (a, b) => scoreMoveOrdering(state, b, ttBest) - scoreMoveOrdering(state, a, ttBest)
  );
}

function quiescence(
  state: GameState,
  alpha: number,
  beta: number,
  perspective: Color,
  qDepth: number,
  options: EvaluatePositionOptions
): number {
  const standPat = evaluatePosition(state, perspective, options);
  if (qDepth <= 0) return standPat;
  if (standPat >= beta) return beta;
  let localAlpha = Math.max(alpha, standPat);

  const captures = orderMoves(
    state,
    getAllLegalMoves(state, perspective).filter((m) => {
      const target = state.board[m.to.row]?.[m.to.col];
      return Boolean(m.isEnPassant || (target && target.color !== perspective && (target.shieldCharges ?? 0) === 0));
    })
  );

  for (const move of captures.slice(0, 8)) {
    const next = projectSearchMove(state, move);
    const score = next.turn === perspective
      ? quiescence(next, localAlpha, beta, next.turn, qDepth - 1, options)
      : -quiescence(next, -beta, -localAlpha, next.turn, qDepth - 1, options);
    if (score >= beta) return beta;
    if (score > localAlpha) localAlpha = score;
  }

  return localAlpha;
}

function negamax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  perspective: Color,
  profile: AIDifficultyProfile,
  tt: Map<string, TTEntry>,
  options: EvaluatePositionOptions
): number {
  const hash = computeSearchHash(state);
  const cached = tt.get(hash);
  if (cached && cached.depth >= depth) {
    if (cached.flag === 'exact') return cached.score;
    if (cached.flag === 'lower') alpha = Math.max(alpha, cached.score);
    else if (cached.flag === 'upper') beta = Math.min(beta, cached.score);
    if (alpha >= beta) return cached.score;
  }

  const legalMoves = getAllLegalMoves(state, perspective);
  if (legalMoves.length === 0) {
    if (isKingInCheck(state, perspective)) {
      return -90_000 - depth * 100;
    }
    return 0;
  }

  if (depth <= 0) {
    if (profile.useQuiescence) {
      return quiescence(state, alpha, beta, perspective, 3, options);
    }
    return evaluatePosition(state, perspective, options);
  }

  const ordered = orderMoves(state, legalMoves, cached?.bestMove);
  let bestScore = -Infinity;
  let bestMove = ordered[0];
  const origAlpha = alpha;

  for (const move of ordered) {
    const next = projectSearchMove(state, move);
    const score = next.turn === perspective
      ? negamax(next, depth - 1, alpha, beta, next.turn, profile, tt, options)
      : -negamax(next, depth - 1, -beta, -alpha, next.turn, profile, tt, options);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }

  const flag: TTEntry['flag'] =
    bestScore <= origAlpha ? 'upper' : bestScore >= beta ? 'lower' : 'exact';
  tt.set(hash, { depth, score: bestScore, flag, bestMove });

  return bestScore;
}

export interface AISearchResult {
  move: LegalMove | null;
  scoreCp: number;
  profile: AIDifficultyProfile;
  evaluatedNodes: number;
}

/**
 * Finds the best AI move using Iterative Deepening + Alpha-Beta + Quiescence + Zobrist TT
 * according to the calibrated 6-tier difficulty curve.
 */
export function findBestAIMove(
  state: GameState,
  tier: 1 | 2 | 3 | 4 | 5 | 6,
  options: EvaluatePositionOptions = {},
  rng: () => number = Math.random
): AISearchResult {
  const profile = AI_DIFFICULTY_PROFILES[tier];
  const color = state.turn;
  const legalMoves = getAllLegalMoves(state, color);
  if (legalMoves.length === 0) {
    return { move: null, scoreCp: 0, profile, evaluatedNodes: 0 };
  }

  const tt = new Map<string, TTEntry>();
  const evalOptions: EvaluatePositionOptions = {
    ...options,
    recognizesShields: profile.recognizesShields,
  };

  let bestMove = legalMoves[0];
  let bestScore = -Infinity;
  let evaluatedNodes = 0;

  for (let d = 1; d <= profile.depth; d++) {
    const ordered = orderMoves(state, legalMoves, bestMove);
    let iterBestMove = ordered[0];
    let iterBestScore = -Infinity;

    for (const move of ordered) {
      evaluatedNodes += 1;
      const next = projectSearchMove(state, move);
      const child = cloneGameState(next);
      let score = (next.turn === color ? 1 : -1) * negamax(
        child,
        d - 1,
        -100_000,
        100_000,
        next.turn,
        profile,
        tt,
        evalOptions
      );

      if (d === profile.depth && profile.noiseCp > 0) {
        score += (rng() * 2 - 1) * profile.noiseCp;
      }

      if (score > iterBestScore) {
        iterBestScore = score;
        iterBestMove = move;
      }
    }

    bestMove = iterBestMove;
    bestScore = iterBestScore;
  }

  return {
    move: bestMove,
    scoreCp: Math.round(bestScore),
    profile,
    evaluatedNodes,
  };
}
