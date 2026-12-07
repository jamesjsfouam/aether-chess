import {
  applyRawBoardMove,
  evaluateLaserExposure,
  getAllLegalMoves,
  isKingInCheck,
} from './chessRules';
import { coordsToSquare, coordsToUci } from './fen';
import { MATERIAL_CP, evaluateBoard } from './aetherEvaluator';
import { pickOpeningBookMove } from './OpeningBookEngine';
import { buildPositionHistoryHashes, computeZobristHash } from './zobrist';
import type { Color, DifficultyId, GameState, LegalMove } from './types';

export interface AetherSearchRequest {
  id: number;
  state: GameState;
  difficulty: DifficultyId;
  isBossMode: boolean;
  forSide?: Color;
  experienceBonuses?: Record<string, number>;
  positionHistory?: string[];
}

export interface AetherSearchResponse {
  id: number;
  bestMove: LegalMove | null;
  bestUci: string | null;
  evalCp: number;
  mateIn: number | null;
  depth: number;
  nodes: number;
  nps: number;
  elapsedMs: number;
  tacticalNote: { text: string; kind: 'evasion' | 'shield' | 'hunt' | 'mind_control' } | null;
}

interface TTEntry {
  depth: number;
  score: number;
  flag: 'EXACT' | 'LOWER' | 'UPPER';
  bestUci?: string;
}

const INF = 1_000_000;
export const MATE_SCORE = 100_000;
const MATE_THRESHOLD = MATE_SCORE - 500;

function toTtScore(score: number, ply: number): number {
  if (score > MATE_THRESHOLD) return score + ply;
  if (score < -MATE_THRESHOLD) return score - ply;
  return score;
}

function fromTtScore(score: number, ply: number): number {
  if (score > MATE_THRESHOLD) return score - ply;
  if (score < -MATE_THRESHOLD) return score + ply;
  return score;
}

function countBoardPieces(state: GameState): number {
  let count = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (state.board[r][c]) count += 1;
    }
  }
  return count;
}

function getSearchConfig(difficulty: DifficultyId, isBossMode: boolean): {
  maxDepth: number;
  timeBudgetMs: number;
  useQuiescence: boolean;
  noiseCp: number;
} {
  if (isBossMode) {
    return { maxDepth: 5, timeBudgetMs: 520, useQuiescence: true, noiseCp: 0 };
  }
  switch (difficulty) {
    case 'lvl1':
      return { maxDepth: 2, timeBudgetMs: 140, useQuiescence: false, noiseCp: 75 };
    case 'lvl2':
      return { maxDepth: 2, timeBudgetMs: 180, useQuiescence: false, noiseCp: 40 };
    case 'lvl3':
      return { maxDepth: 3, timeBudgetMs: 260, useQuiescence: false, noiseCp: 16 };
    case 'lvl4':
      return { maxDepth: 3, timeBudgetMs: 320, useQuiescence: true, noiseCp: 0 };
    case 'lvl5':
    case 'lvl6':
      return { maxDepth: 4, timeBudgetMs: 420, useQuiescence: true, noiseCp: 0 };
    case 'lvl7':
    case 'lvl8':
      return { maxDepth: 5, timeBudgetMs: 440, useQuiescence: true, noiseCp: 0 };
  }
}

function hashState(state: GameState): string {
  return computeZobristHash(state);
}

function makeChildState(state: GameState, move: LegalMove): GameState {
  const nextBoard = applyRawBoardMove(state.board, move);
  const attacker = state.board[move.from.row][move.from.col];
  const target = state.board[move.to.row][move.to.col];

  // Simulate shield bounce in search so the engine never gifts pieces into active shields
  if (target && attacker && target.color !== attacker.color) {
    const hasShield = (target.shieldCharges ?? 0) > 0;
    const isBlessed = (target.blessedTurns ?? 0) > 0;
    if (isBlessed) {
      nextBoard[move.to.row][move.to.col] = { ...target };
      nextBoard[move.from.row][move.from.col] = { ...attacker };
    } else if (hasShield) {
      nextBoard[move.to.row][move.to.col] = {
        ...target,
        shieldCharges: (target.shieldCharges ?? 1) - 1,
      };
      nextBoard[move.from.row][move.from.col] = { ...attacker };
    }
  }

  return {
    ...state,
    board: nextBoard,
    turn: state.turn === 'w' ? 'b' : 'w',
    enPassantTarget: null,
  };
}

function scoreMoveOrder(
  state: GameState,
  move: LegalMove,
  ttUci?: string,
  killers?: string[],
  isSparseEndgame = false
): number {
  const uci = coordsToUci(move.from, move.to, move.promotion);
  if (ttUci && uci === ttUci) return 100_000;
  if (killers && (killers[0] === uci || killers[1] === uci)) return 8_500;

  let score = 0;
  const attacker = state.board[move.from.row][move.from.col];
  const victim = state.board[move.to.row][move.to.col];

  if (move.promotion) {
    score += 20_000 + MATERIAL_CP[move.promotion];
  }

  if (victim && attacker) {
    if ((victim.blessedTurns ?? 0) > 0) {
      score -= 8_000;
    } else if ((victim.shieldCharges ?? 0) > 0) {
      score += attacker.type === 'p' && victim.shieldCharges === 1 ? 900 : -4_000;
    } else {
      score += 10_000 + MATERIAL_CP[victim.type] * 10 - MATERIAL_CP[attacker.type];
    }
  }

  if (isSparseEndgame) {
    const enemyColor: Color = state.turn === 'w' ? 'b' : 'w';
    const afterBoard = applyRawBoardMove(state.board, move);
    if (isKingInCheck(afterBoard, enemyColor, state.hazards)) {
      score += 120;
    }
  } else if ((move.to.row === 3 || move.to.row === 4) && (move.to.col === 3 || move.to.col === 4)) {
    // Center control bonus
    score += 35;
  }

  return score;
}

function orderMoves(
  state: GameState,
  moves: LegalMove[],
  ttUci?: string,
  killers?: string[],
  isSparseEndgame = false
): LegalMove[] {
  return [...moves].sort(
    (a, b) =>
      scoreMoveOrder(state, b, ttUci, killers, isSparseEndgame) -
      scoreMoveOrder(state, a, ttUci, killers, isSparseEndgame)
  );
}

export function runAetherSearch(req: AetherSearchRequest): AetherSearchResponse {
  const startMs = performance.now();
  const cfg = getSearchConfig(req.difficulty, req.isBossMode);
  const deadline = startMs + cfg.timeBudgetMs;
  const tt = new Map<string, TTEntry>();
  const killerTable: string[][] = Array.from({ length: 16 }, () => []);

  let nodes = 0;
  let aborted = false;

  const rootState: GameState = req.forSide
    ? { ...req.state, turn: req.forSide }
    : req.state;
  const totalPieces = countBoardPieces(rootState);
  const isSparseEndgame = totalPieces <= 10;
  const effectiveMaxDepth =
    totalPieces <= 8 && cfg.maxDepth >= 3 && cfg.maxDepth < 5 ? cfg.maxDepth + 1 : cfg.maxDepth;

  const gameHistoryHashes = new Set<string>([
    ...(req.positionHistory ?? []),
    ...buildPositionHistoryHashes(rootState),
  ]);
  const rootTurn = rootState.turn;
  const rootStaticEvalSide = evaluateBoard(rootState) * (rootTurn === 'w' ? 1 : -1);
  const drawScoreForRoot =
    rootStaticEvalSide > 150 ? -15 : rootStaticEvalSide < -150 ? 15 : 0;

  const quiescence = (
    state: GameState,
    alpha: number,
    beta: number,
    qDepth: number,
    ply: number
  ): number => {
    nodes += 1;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      aborted = true;
      return 0;
    }

    const sideSign = state.turn === 'w' ? 1 : -1;
    const standPat = evaluateBoard(state) * sideSign;
    if (qDepth <= 0) return standPat;
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;

    const allMoves = getAllLegalMoves(state, state.turn);
    if (allMoves.length === 0) {
      return isKingInCheck(state.board, state.turn, state.hazards) ? -(MATE_SCORE - ply) : 0;
    }
    const captures = allMoves.filter((m) => {
      const target = state.board[m.to.row][m.to.col];
      return (target !== null && target.type !== 'k') || Boolean(m.promotion);
    });
    const ordered = orderMoves(state, captures, undefined, undefined, isSparseEndgame);

    for (const mv of ordered) {
      const child = makeChildState(state, mv);
      const score = -quiescence(child, -beta, -alpha, qDepth - 1, ply + 1);
      if (aborted) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  };

  const alphaBeta = (
    state: GameState,
    depth: number,
    alpha: number,
    beta: number,
    ply: number,
    pathHashes: Set<string>
  ): number => {
    nodes += 1;
    if ((nodes & 255) === 0 && performance.now() > deadline) {
      aborted = true;
      return 0;
    }

    const key = hashState(state);
    if (ply >= 1 && (gameHistoryHashes.has(key) || pathHashes.has(key))) {
      return state.turn === rootTurn ? drawScoreForRoot : -drawScoreForRoot;
    }

    const cached = tt.get(key);
    if (cached && cached.depth >= depth) {
      const cachedScore = fromTtScore(cached.score, ply);
      if (cached.flag === 'EXACT') return cachedScore;
      if (cached.flag === 'LOWER') alpha = Math.max(alpha, cachedScore);
      else if (cached.flag === 'UPPER') beta = Math.min(beta, cachedScore);
      if (alpha >= beta) return cachedScore;
    }

    const moves = getAllLegalMoves(state, state.turn);
    if (moves.length === 0) {
      return isKingInCheck(state.board, state.turn, state.hazards) ? -(MATE_SCORE - ply) : 0;
    }

    if (depth <= 0) {
      return cfg.useQuiescence
        ? quiescence(state, alpha, beta, 3, ply)
        : evaluateBoard(state) * (state.turn === 'w' ? 1 : -1);
    }

    const killers = killerTable[ply] ?? [];
    const ordered = orderMoves(state, moves, cached?.bestUci, killers, isSparseEndgame);
    let bestScore = -INF;
    let bestMoveUci: string | undefined;
    const origAlpha = alpha;

    pathHashes.add(key);
    for (const mv of ordered) {
      const child = makeChildState(state, mv);
      const score = -alphaBeta(child, depth - 1, -beta, -alpha, ply + 1, pathHashes);
      if (aborted) {
        pathHashes.delete(key);
        return 0;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMoveUci = coordsToUci(mv.from, mv.to, mv.promotion);
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (bestMoveUci && !state.board[mv.to.row][mv.to.col] && ply < killerTable.length) {
          if (killerTable[ply][0] !== bestMoveUci) {
            killerTable[ply] = [bestMoveUci, killerTable[ply][0]].filter(Boolean) as string[];
          }
        }
        break;
      }
    }
    pathHashes.delete(key);

    const flag: TTEntry['flag'] =
      bestScore <= origAlpha ? 'UPPER' : bestScore >= beta ? 'LOWER' : 'EXACT';
    if (tt.size < 65_536) {
      tt.set(key, { depth, score: toTtScore(bestScore, ply), flag, bestUci: bestMoveUci });
    }
    return bestScore;
  };

  const rootMoves = getAllLegalMoves(rootState, rootState.turn);
  if (rootMoves.length === 0) {
    return {
      id: req.id,
      bestMove: null,
      bestUci: null,
      evalCp: 0,
      mateIn: null,
      depth: 0,
      nodes,
      nps: 0,
      elapsedMs: Math.round(performance.now() - startMs),
      tacticalNote: null,
    };
  }

  // Opening Book lookup (only when board is near full opening setup)
  if (
    totalPieces >= 24 &&
    rootState.moveHistory.length < 10 &&
    rootState.pendingLasers.length === 0 &&
    rootState.hazards.length === 0
  ) {
    const historyUci = rootState.moveHistory
      .filter((m) => m.from && m.to)
      .map((m) => coordsToUci(m.from!, m.to!));
    const bookHit = pickOpeningBookMove(
      historyUci,
      rootMoves,
      rootState.deck?.mode === 'mixed' ? 'future' : (rootState.deck?.mode ?? 'classic')
    );
    if (bookHit) {
      return {
        id: req.id,
        bestMove: bookHit.move,
        bestUci: coordsToUci(bookHit.move.from, bookHit.move.to, bookHit.move.promotion),
        evalCp: evaluateBoard(rootState),
        mateIn: null,
        depth: 1,
        nodes: 1,
        nps: 1000,
        elapsedMs: Math.max(1, Math.round(performance.now() - startMs)),
        tacticalNote: { text: `Teoría: ${bookHit.openingName}`, kind: 'hunt' },
      };
    }
  }

  let bestMove: LegalMove = rootMoves[0];
  let bestScoreSide = 0;
  let completedDepth = 0;
  const rootKey = hashState(rootState);

  // Iterative Deepening
  for (let d = 1; d <= effectiveMaxDepth; d++) {
    aborted = false;
    let iterBest = rootMoves[0];
    let iterBestScore = -INF;

    const ttHit = tt.get(rootKey);
    const orderedRoot = orderMoves(rootState, rootMoves, ttHit?.bestUci, undefined, isSparseEndgame);

    let alpha = -INF;
    const beta = INF;
    const rootPath = new Set<string>([rootKey]);
    for (const mv of orderedRoot) {
      const child = makeChildState(rootState, mv);
      const childKey = hashState(child);
      const isRep = gameHistoryHashes.has(childKey);
      const uci = coordsToUci(mv.from, mv.to, mv.promotion);
      const expBonus = req.experienceBonuses?.[uci] ?? 0;
      const rawScore = isRep
        ? drawScoreForRoot
        : -alphaBeta(child, d - 1, -beta, -alpha, 1, rootPath);
      if (aborted) break;
      const noise =
        !isRep && Math.abs(rawScore) < MATE_THRESHOLD && cfg.noiseCp > 0
          ? (Math.random() * 2 - 1) * cfg.noiseCp
          : 0;
      const sc = rawScore + noise + expBonus;
      if (sc > iterBestScore) {
        iterBestScore = sc;
        iterBest = mv;
      }
      if (sc > alpha) alpha = sc;
    }

    if (!aborted) {
      bestMove = iterBest;
      bestScoreSide = iterBestScore;
      completedDepth = d;
    } else {
      break;
    }
  }

  const elapsedMs = Math.max(1, Math.round(performance.now() - startMs));
  const nps = Math.round((nodes / elapsedMs) * 1000);
  const whiteEvalCp = Math.round(rootState.turn === 'w' ? bestScoreSide : -bestScoreSide);

  let mateIn: number | null = null;
  if (Math.abs(bestScoreSide) > MATE_SCORE - 500) {
    const pliesToMate = Math.max(1, MATE_SCORE - Math.abs(bestScoreSide));
    const movesToMate = Math.ceil(pliesToMate / 2);
    mateIn = whiteEvalCp > 0 ? movesToMate : -movesToMate;
  }

  // Generate transparent tactical note for HUD
  let tacticalNote: AetherSearchResponse['tacticalNote'] = null;
  const attacker = rootState.board[bestMove.from.row][bestMove.from.col];
  const target = rootState.board[bestMove.to.row][bestMove.to.col];

  if (rootState.pendingLasers.length > 0) {
    const beforeExp = evaluateLaserExposure(rootState.board, rootState.pendingLasers);
    const afterExp = evaluateLaserExposure(applyRawBoardMove(rootState.board, bestMove), rootState.pendingLasers);
    if (beforeExp > afterExp) {
      tacticalNote = { text: 'Evasión táctica: esquivando línea de láser', kind: 'evasion' };
    }
  }
  if (!tacticalNote && target && attacker && (target.shieldCharges ?? 0) === 1 && attacker.type === 'p') {
    tacticalNote = { text: 'Sacrificando peón para romper escudo', kind: 'shield' };
  }
  if (!tacticalNote && target && target.cooldown > 0) {
    tacticalNote = {
      text: `Cazando pieza en recarga en ${coordsToSquare(bestMove.to)}`,
      kind: 'hunt',
    };
  }

  return {
    id: req.id,
    bestMove,
    bestUci: coordsToUci(bestMove.from, bestMove.to, bestMove.promotion),
    evalCp: whiteEvalCp,
    mateIn,
    depth: completedDepth || 1,
    nodes,
    nps,
    elapsedMs,
    tacticalNote,
  };
}

if (typeof self !== 'undefined' && typeof (self as unknown as { postMessage?: unknown }).postMessage === 'function') {
  self.onmessage = (e: MessageEvent<AetherSearchRequest>) => {
    const res = runAetherSearch(e.data);
    self.postMessage(res);
  };
}
