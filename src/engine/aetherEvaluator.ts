import { evaluateLaserExposure, getSquareAttackers, inBounds } from './chessRules';
import type { Color, Coord, GameState, PieceType } from './types';

export const MATERIAL_CP: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// PeSTO-style Piece-Square Tables (from White's perspective, row 0 = rank 8, row 7 = rank 1)
const PST: Record<PieceType, number[][]> = {
  p: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 27, 27, 10, 5, 5],
    [0, 0, 0, 24, 24, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -22, -22, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  n: [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-30, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
  ],
  b: [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 10, 10, 5, 0, -10],
    [-10, 5, 5, 10, 10, 5, 5, -10],
    [-10, 0, 10, 10, 10, 10, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
  ],
  r: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 5, 5, 0, 0, 0],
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

const DESTRUCTIVE_READY_ABILITIES = new Set([
  'orbital_laser',
  'orbital_annihilator',
  'solar_prism',
  'iron_citadel',
  'dragon_breath',
  'black_hole',
  'singularity_pulse',
  'abyssal_tentacles',
  'mind_control',
  'mind_infestation',
]);

/**
 * Evaluates the custom board state in centipawns from White's perspective (+ = White advantage, - = Black advantage).
 * Combines PeSTO material/positional tables with shields, hazards, lasers, spore eggs, and cooldown threats.
 */
export function evaluateBoard(state: GameState): number {
  let score = 0;

  const readyWhiteThreatCoords: { row: number; col: number }[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;

      const mat = MATERIAL_CP[p.type];
      const pstRow = p.color === 'w' ? r : 7 - r;
      const pos = PST[p.type][pstRow][c];
      let unitScore = mat + pos;

      // Active shields & status modifiers
      if (p.shieldCharges && p.shieldCharges > 0) {
        unitScore += p.shieldCharges * 180;
      }
      if (p.blessedTurns && p.blessedTurns > 0) {
        unitScore += 140;
      }
      if (p.frozenTurns && p.frozenTurns > 0) {
        unitScore -= 220;
      }

      // Ready active ability bonus
      if (p.abilityId && p.cooldown === 0 && (p.usesRemaining === undefined || p.usesRemaining > 0)) {
        unitScore += state.gameMode === 'overpowered' ? 85 : 42;
        if (p.color === 'w' && DESTRUCTIVE_READY_ABILITIES.has(p.abilityId)) {
          readyWhiteThreatCoords.push({ row: r, col: c });
        }
      }

      // Vulnerability bonus when white special piece is on cooldown & attacked by Black
      if (p.color === 'w' && p.cooldown > 0 && getSquareAttackers(state.board, r, c, 'b', state.hazards).length > 0) {
        unitScore -= 70;
      }

      score += p.color === 'w' ? unitScore : -unitScore;
    }
  }

  // Hazards (acid_pool / fire): heavy -800cp penalty for Black standing in a lethal trap
  for (const h of state.hazards) {
    if (h.kind === 'acid_pool' || h.kind === 'fire') {
      const occ = state.board[h.row]?.[h.col];
      if (occ && occ.color === 'b' && occ.type !== 'k') {
        score += 800; // Great for White / terrible for Black
      }
    }
  }

  // Spore eggs: value + immediate threat to adjacent Black pieces
  for (const egg of state.sporeEggs) {
    score += 110;
    if (egg.turnsRemaining <= 1) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = egg.row + dr;
          const cc = egg.col + dc;
          if (!inBounds(rr, cc)) continue;
          const bp = state.board[rr][cc];
          if (bp && bp.color === 'b' && bp.type !== 'k') {
            score += 240;
          }
        }
      }
    }
  }

  // Telegraphed orbital laser exposure (-800cp / full piece penalty for Black)
  if (state.pendingLasers.length > 0) {
    const exposure = evaluateLaserExposure(state.board, state.pendingLasers);
    score += Math.max(exposure, exposure > 0 ? 800 : 0);
  }

  // Penalize valuable Black pieces aligned near White pieces with ready destructive abilities
  if (readyWhiteThreatCoords.length > 0) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const bp = state.board[r][c];
        if (!bp || bp.color !== 'b' || bp.type === 'p' || bp.type === 'k') continue;
        for (const wc of readyWhiteThreatCoords) {
          const dr = Math.abs(r - wc.row);
          const dc = Math.abs(c - wc.col);
          if ((dr === 0 || dc === 0 || dr === dc) && Math.max(dr, dc) <= 3) {
            score += 130;
            break;
          }
        }
      }
    }
  }

  // Endgame conversion mop-up heuristic when one side has >= +300cp advantage and opponent is low on material
  score += evaluateMopUp(state);

  return score;
}

/**
 * Dedicated endgame mop-up evaluator (from White's perspective):
 * - Neutralizes middlegame King shelter PST so the winning King can march forward.
 * - Pushes the losing King toward board edges/corners (+15 to +114 cp).
 * - Rewards closing Manhattan distance between Kings to cut escape squares.
 * - Rewards restricting safe adjacent squares around the losing King and advancing passed pawns/majors.
 */
export function evaluateMopUp(state: GameState): number {
  let whiteMatNoKing = 0;
  let blackMatNoKing = 0;
  let whiteNonKingCount = 0;
  let blackNonKingCount = 0;
  let whiteKing: Coord | null = null;
  let blackKing: Coord | null = null;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      if (p.type === 'k') {
        if (p.color === 'w') whiteKing = { row: r, col: c };
        else blackKing = { row: r, col: c };
      } else if (p.color === 'w') {
        whiteMatNoKing += MATERIAL_CP[p.type];
        whiteNonKingCount += 1;
      } else {
        blackMatNoKing += MATERIAL_CP[p.type];
        blackNonKingCount += 1;
      }
    }
  }

  if (!whiteKing || !blackKing) return 0;

  const whiteWinning =
    whiteMatNoKing - blackMatNoKing >= 300 && (blackMatNoKing <= 650 || blackNonKingCount <= 2);
  const blackWinning =
    blackMatNoKing - whiteMatNoKing >= 300 && (whiteMatNoKing <= 650 || whiteNonKingCount <= 2);

  if (!whiteWinning && !blackWinning) return 0;

  const winningColor: Color = whiteWinning ? 'w' : 'b';
  const losingColor: Color = winningColor === 'w' ? 'b' : 'w';
  const winningKing = winningColor === 'w' ? whiteKing : blackKing;
  const losingKing = winningColor === 'w' ? blackKing : whiteKing;

  // 1. Neutralize middlegame King PST so the winning King isn't penalized for leaving the back rank
  const wPstRow = winningColor === 'w' ? winningKing.row : 7 - winningKing.row;
  const lPstRow = losingColor === 'w' ? losingKing.row : 7 - losingKing.row;
  const cancelKingPst = PST.k[lPstRow][losingKing.col] - PST.k[wPstRow][winningKing.col];

  // 2. Push enemy King away from d4/e4/d5/e5 center toward edges/corners (+15 to +114)
  const dRow = Math.max(3 - losingKing.row, losingKing.row - 4, 0);
  const dCol = Math.max(3 - losingKing.col, losingKing.col - 4, 0);
  const centerManhattan = dRow + dCol;
  const edgePushBonus = centerManhattan * 15 + Math.max(dRow, dCol) * 8;

  // 3. Bring attacking King closer to cut off escape squares
  const kingsManhattan =
    Math.abs(winningKing.row - losingKing.row) + Math.abs(winningKing.col - losingKing.col);
  const proximityBonus = (14 - kingsManhattan) * 8;

  // 4. Restrict legal/safe adjacent squares around enemy King + progress tie-breaker
  let safeAdjacent = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = losingKing.row + dr;
      const nc = losingKing.col + dc;
      if (!inBounds(nr, nc)) continue;
      const occ = state.board[nr][nc];
      if (occ && occ.color === losingColor) continue;
      if (getSquareAttackers(state.board, nr, nc, winningColor, state.hazards).length === 0) {
        safeAdjacent += 1;
      }
    }
  }
  const mobilityRestrictionBonus = (8 - safeAdjacent) * 10;

  let progressTieBreaker = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== winningColor) continue;
      if (p.type === 'p') {
        const adv = winningColor === 'w' ? 7 - r : r;
        progressTieBreaker += adv * 6;
      } else if (p.type === 'q' || p.type === 'r') {
        const dist = Math.abs(r - losingKing.row) + Math.abs(c - losingKing.col);
        progressTieBreaker += Math.max(0, 14 - dist) * 2;
      }
    }
  }

  const mopUp =
    cancelKingPst + edgePushBonus + proximityBonus + mobilityRestrictionBonus + progressTieBreaker;
  return winningColor === 'w' ? mopUp : -mopUp;
}
