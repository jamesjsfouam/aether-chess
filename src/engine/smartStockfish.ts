import {
  applyRawBoardMove,
  evaluateLaserExposure,
  getSquareAttackers,
  inBounds,
} from './chessRules';
import { uciToCoords } from './fen';
import { StockfishBridge, type CandidateMove, type StockfishResult } from './stockfish';
import type { DifficultyId, GameState, LegalMove, PieceType } from './types';

export type TacticalInterventionKind = 'evasion' | 'shield' | 'hunt' | 'mind_control';

export interface TacticalDecision {
  move: LegalMove;
  stockfishCp: number;
  tacticalModifierCp: number;
  combinedScore: number;
  interventionReason: string | null;
  interventionKind: TacticalInterventionKind | null;
  evaluatedCandidates: number;
}

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 300,
  b: 320,
  r: 500,
  q: 900,
  k: 0,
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
]);

export function evaluateCandidatesWithAbilityLookahead(
  state: GameState,
  candidates: CandidateMove[],
  legalMoves: LegalMove[],
  difficulty: DifficultyId
): TacticalDecision | null {
  if (legalMoves.length === 0) return null;

  const isLowDifficulty =
    state.gameMode === 'tactical' &&
    (difficulty === 'lvl1' || difficulty === 'lvl2' || difficulty === 'lvl3' || difficulty === 'lvl4');
  const jitterRange = isLowDifficulty ? (difficulty === 'lvl1' ? 55 : difficulty === 'lvl2' ? 35 : 18) : 0;

  let best: TacticalDecision | null = null;
  let evaluatedCount = 0;
  let firstCandidateUci: string | null = null;
  let firstCandidateReason: string | null = null;
  let firstCandidateKind: TacticalInterventionKind | null = null;

  const pool = candidates.slice(0, 5);
  for (const cand of pool) {
    const parsed = uciToCoords(cand.uci);
    if (!parsed) continue;
    const match = legalMoves.find(
      (m) =>
        m.from.row === parsed.from.row &&
        m.from.col === parsed.from.col &&
        m.to.row === parsed.to.row &&
        m.to.col === parsed.to.col &&
        (m.promotion ?? undefined) === (parsed.promotion ?? undefined)
    );
    if (!match) continue;

    evaluatedCount += 1;

    // Normalize centipawn score to Black's perspective
    const blackStockfishCp =
      cand.mateIn !== null
        ? cand.mateIn < 0
          ? 100_000
          : -100_000
        : -cand.scoreCp;

    const movingPiece = state.board[match.from.row][match.from.col];
    const targetPiece = state.board[match.to.row][match.to.col];
    const movingVal = movingPiece ? PIECE_VALUES[movingPiece.type] : 100;
    const simBoard = applyRawBoardMove(state.board, match);

    let modifier = 0;
    let bestReason: string | null = null;
    let bestKind: TacticalInterventionKind | null = null;
    let bestImpact = 0;

    const recordImpact = (delta: number, kind: TacticalInterventionKind, reason: string) => {
      modifier += delta;
      const absDelta = Math.abs(delta);
      if (absDelta > bestImpact) {
        bestImpact = absDelta;
        bestKind = kind;
        bestReason = reason;
      }
    };

    // 1A. Hazard trap evasion (acid_pool / fire: subtract full piece value)
    const destHazard = state.hazards.find(
      (h) => (h.kind === 'acid_pool' || h.kind === 'fire') && h.row === match.to.row && h.col === match.to.col
    );
    if (destHazard && movingPiece && movingPiece.type !== 'k') {
      recordImpact(-movingVal, 'evasion', 'Evasión táctica: evitando trampa de área');
    }

    // 1B. Telegraphed laser line evasion (subtract full piece value: -300/-500/-900 cp) & rescue bonus
    if (state.pendingLasers.length > 0) {
      const baseExposure = evaluateLaserExposure(state.board, state.pendingLasers);
      const laserLoss = evaluateLaserExposure(simBoard, state.pendingLasers);
      if (laserLoss > 0) {
        const penalty = -Math.max(movingVal, laserLoss);
        recordImpact(penalty, 'evasion', 'Evasión táctica: esquivando línea de láser');
      } else if (baseExposure > 0) {
        recordImpact(220, 'evasion', 'Rescatando pieza clave de línea de láser');
      }
    }

    // 1C. Immediate destructive ready-ability or hatching spore egg danger (subtract full piece value)
    if (movingVal >= 300 && movingPiece?.type !== 'k') {
      let inDanger = false;
      for (const egg of state.sporeEggs) {
        if (
          egg.turnsRemaining <= 1 &&
          Math.abs(egg.row - match.to.row) <= 1 &&
          Math.abs(egg.col - match.to.col) <= 1
        ) {
          inDanger = true;
          break;
        }
      }
      if (!inDanger) {
        for (let r = 0; r < 8 && !inDanger; r++) {
          for (let c = 0; c < 8 && !inDanger; c++) {
            const wp = simBoard[r][c];
            if (
              wp &&
              wp.color === 'w' &&
              wp.cooldown === 0 &&
              wp.abilityId &&
              DESTRUCTIVE_READY_ABILITIES.has(wp.abilityId)
            ) {
              const dist = Math.max(Math.abs(r - match.to.row), Math.abs(c - match.to.col));
              if (dist <= 2) {
                inDanger = true;
              }
            }
          }
        }
      }
      if (inDanger) {
        recordImpact(-movingVal, 'evasion', 'Evasión táctica: evitando rango de poder listo');
      }
    }

    // 2. Shield & Bounce calculation (-400 cp / +90 cp pawn shield-break)
    if (targetPiece && targetPiece.color === 'w') {
      const hasShield = (targetPiece.shieldCharges ?? 0) > 0;
      const isBlessed = (targetPiece.blessedTurns ?? 0) > 0;

      if (isBlessed) {
        recordImpact(-400, 'shield', 'Evitando ataque contra pieza inmune');
      } else if (hasShield) {
        if (movingPiece?.type === 'p' && targetPiece.shieldCharges === 1) {
          recordImpact(90, 'shield', 'Sacrificando peón para romper escudo');
        } else {
          recordImpact(-400, 'shield', 'Evitando rebote contra escudo activo');
        }
      }
    }

    // 3. Threatening charged-ability pieces & key generators (+120 cp)
    if (targetPiece && targetPiece.color === 'w' && !(targetPiece.shieldCharges && targetPiece.shieldCharges > 0) && !(targetPiece.blessedTurns && targetPiece.blessedTurns > 0)) {
      if (targetPiece.cooldown === 0 || targetPiece.type === 'q' || targetPiece.type === 'r' || targetPiece.type === 'b') {
        recordImpact(120, 'hunt', 'Cazando pieza clave con habilidad');
      }
    } else if (movingPiece) {
      const attackedCoords = [
        [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
      ];
      let huntsKey = false;
      for (const [dr, dc] of attackedCoords) {
        const rr = match.to.row + dr;
        const cc = match.to.col + dc;
        if (!inBounds(rr, cc)) continue;
        const wp = simBoard[rr][cc];
        if (wp && wp.color === 'w' && (wp.cooldown === 0 || wp.type === 'q') && getSquareAttackers(simBoard, rr, cc, 'b', state.hazards).length > 0) {
          huntsKey = true;
          break;
        }
      }
      if (huntsKey) {
        recordImpact(120, 'hunt', 'Amenazando pieza con poder cargado');
      }
    }

    // 4. Mind control / infestation line avoidance (-350 cp)
    if (movingVal >= 300 && movingPiece?.type !== 'k') {
      let exposedToMindControl = false;
      for (let r = 0; r < 8 && !exposedToMindControl; r++) {
        for (let c = 0; c < 8 && !exposedToMindControl; c++) {
          const wp = simBoard[r][c];
          if (
            wp &&
            wp.color === 'w' &&
            wp.cooldown === 0 &&
            (wp.abilityId === 'mind_control' || wp.abilityId === 'mind_infestation')
          ) {
            const dr = Math.abs(r - match.to.row);
            const dc = Math.abs(c - match.to.col);
            if ((dr === 0 || dc === 0 || dr === dc) && Math.max(dr, dc) <= 3) {
              exposedToMindControl = true;
            }
          }
        }
      }
      if (exposedToMindControl) {
        recordImpact(-350, 'mind_control', 'Evitando línea de control mental');
      }
    }

    const jitter = jitterRange > 0 ? (Math.random() * 2 - 1) * jitterRange : 0;
    const combinedScore = blackStockfishCp + modifier + jitter;

    if (evaluatedCount === 1) {
      firstCandidateUci = cand.uci;
      firstCandidateReason = bestImpact >= 95 ? bestReason : null;
      firstCandidateKind = bestImpact >= 95 ? bestKind : null;
    }

    if (!best || combinedScore > best.combinedScore) {
      const overrodeTop =
        firstCandidateUci !== null &&
        cand.uci !== firstCandidateUci &&
        firstCandidateReason !== null;
      best = {
        move: match,
        stockfishCp: blackStockfishCp,
        tacticalModifierCp: modifier,
        combinedScore,
        interventionReason:
          bestImpact >= 95 ? bestReason : overrodeTop ? firstCandidateReason : null,
        interventionKind:
          bestImpact >= 95 ? bestKind : overrodeTop ? firstCandidateKind : null,
        evaluatedCandidates: evaluatedCount,
      };
    }
  }

  if (!best) {
    return null;
  }

  return best;
}

export const TacticalEvaluator = evaluateCandidatesWithAbilityLookahead;

export class SmartStockfishController {
  private bridge: StockfishBridge;

  constructor() {
    this.bridge = new StockfishBridge();
  }

  public async chooseSmartMove(params: {
    fen: string;
    state: GameState;
    legalMoves: LegalMove[];
    difficulty: DifficultyId;
    searchMoves?: string[];
    isBossMode?: boolean;
  }): Promise<{ decision: TacticalDecision | null; rawResult: StockfishResult }> {
    const { fen, state, legalMoves, difficulty, searchMoves, isBossMode } = params;
    const rawResult = await this.bridge.getBestMove(fen, difficulty, {
      searchMoves,
      multiPv: 5,
      isBossMode,
    });

    if (rawResult.error || (rawResult.candidates.length === 0 && !rawResult.bestMove)) {
      return { decision: null, rawResult };
    }

    const candidates =
      rawResult.candidates.length > 0
        ? rawResult.candidates
        : rawResult.bestMove
        ? [{ uci: rawResult.bestMove, scoreCp: rawResult.evalCp ?? 0, mateIn: rawResult.mateIn }]
        : [];

    const decision = evaluateCandidatesWithAbilityLookahead(
      state,
      candidates,
      legalMoves,
      difficulty
    );

    return { decision, rawResult };
  }

  public cancelPending(): void {
    this.bridge.cancelPending();
  }

  public terminate(): void {
    this.bridge.terminate();
  }
}
