import { publicAsset } from '../config/assets';
import { applyRawBoardMove, evaluateLaserExposure } from './chessRules';
import { BOSS_DIFFICULTY, DIFFICULTIES } from './factions';
import { uciToCoords } from './fen';
import type { DifficultyId, GameState, LegalMove, PieceType } from './types';

export interface CandidateMove {
  uci: string;
  scoreCp: number;
  mateIn: number | null;
}

export interface StockfishResult {
  bestMove: string | null;
  evalCp: number | null;
  mateIn: number | null;
  elapsedMs: number;
  candidates: CandidateMove[];
  error?: string;
}

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 300,
  b: 320,
  r: 500,
  q: 900,
  k: 0,
};

export function evaluateBrilliantMove(params: {
  isAbilityMove: boolean;
  prevEvalCp: number;
  newEvalCp: number | null;
  mateIn: number | null;
  movedPieceType: PieceType;
  capturedPieceType: PieceType | null;
  lowestAttackerValue: number | null;
}): { isBrilliant: boolean; accuracyScore: number } {
  const {
    isAbilityMove,
    prevEvalCp,
    newEvalCp,
    mateIn,
    movedPieceType,
    capturedPieceType,
    lowestAttackerValue,
  } = params;

  if (isAbilityMove) {
    return { isBrilliant: false, accuracyScore: 90 };
  }

  if (newEvalCp === null && !(mateIn !== null && mateIn > 0)) {
    return { isBrilliant: false, accuracyScore: 85 };
  }

  const movedVal = PIECE_VALUES[movedPieceType];
  const capturedVal = capturedPieceType ? PIECE_VALUES[capturedPieceType] : 0;

  // Must be a real material sacrifice: piece left hanging to a lower-value attacker,
  // or captured a defended lower-value piece / moved a piece >= 300 into an attacked square
  const isRealSacrifice =
    lowestAttackerValue !== null &&
    movedVal >= 300 &&
    (lowestAttackerValue < movedVal ||
      capturedVal < movedVal ||
      !capturedPieceType);

  // Stockfish backing: eval does not drop (> -30cp) and leads to >= +150cp, saving draw, or forced mate
  const noDrop =
    (mateIn !== null && mateIn > 0) ||
    (newEvalCp !== null && newEvalCp >= prevEvalCp - 30);

  const strongOutcome =
    (mateIn !== null && mateIn > 0) ||
    (newEvalCp !== null &&
      (newEvalCp >= 150 || (prevEvalCp <= -200 && newEvalCp >= -50)));

  const isBrilliant = isRealSacrifice && noDrop && strongOutcome;
  const cpLoss = newEvalCp !== null ? Math.max(0, prevEvalCp - newEvalCp) : 0;
  const accuracyScore =
    mateIn !== null && mateIn > 0
      ? 100
      : Math.max(25, Math.min(100, Math.round(100 - cpLoss * 0.18)));

  return { isBrilliant, accuracyScore };
}

/**
 * Filter MultiPV candidates when telegraphed lasers are active so Stockfish
 * prioritizes dodging out of the laser line or interposing a cheaper pawn
 * without walking into checkmate.
 */
export function chooseEvasiveMove(
  state: GameState,
  candidates: CandidateMove[],
  legalMoves: LegalMove[]
): LegalMove | null {
  if (state.pendingLasers.length === 0 || candidates.length === 0) return null;

  let bestLegal: LegalMove | null = null;
  let bestAdjusted = -Infinity;

  for (const cand of candidates) {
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

    // Normalize score from Black's perspective
    const blackScore =
      cand.mateIn !== null
        ? cand.mateIn < 0
          ? 100000
          : -100000
        : -cand.scoreCp;

    const simBoard = applyRawBoardMove(state.board, match);
    const laserLoss = evaluateLaserExposure(simBoard, state.pendingLasers);
    const adjusted = blackScore - laserLoss * 1.15;

    if (adjusted > bestAdjusted) {
      bestAdjusted = adjusted;
      bestLegal = match;
    }
  }

  return bestLegal;
}

export class StockfishBridge {
  private worker: Worker | null = null;
  private isReady = false;
  private readyPromise: Promise<void> | null = null;
  private currentResolve: ((res: StockfishResult) => void) | null = null;
  private activeTimer: number | null = null;
  private lastEvalCp: number | null = null;
  private lastMateIn: number | null = null;
  private pvMap: Map<number, CandidateMove> = new Map();
  private searchSide: 'w' | 'b' = 'b';
  private searchStart = 0;
  private searchSeq = 0;
  public initError: string | null = null;

  constructor() {
    this.initWorker();
  }

  private initWorker(): void {
    if (typeof Worker === 'undefined') {
      this.initError = 'Web Workers no disponibles en este navegador.';
      return;
    }
    try {
      this.worker = new Worker(publicAsset('/stockfish/stockfish-19-lite-single.js'));
      this.readyPromise = new Promise<void>((resolve) => {
        let gotUciOk = false;
        const uciTimer = window.setTimeout(() => {
          if (!gotUciOk) {
            this.initError = 'Stockfish WASM no respondió uciok en 2 segundos.';
            console.error('[Stockfish] Timeout esperando uciok (2000ms).');
            resolve();
          }
        }, 2000);

        const onMsg = (e: MessageEvent) => {
          const line = typeof e.data === 'string' ? e.data : String(e.data);
          if (line === 'uciok') {
            gotUciOk = true;
            window.clearTimeout(uciTimer);
            console.info('[Stockfish] uciok');
            this.worker?.postMessage('setoption name Hash value 32');
            this.worker?.postMessage('setoption name MultiPV value 5');
            this.worker?.postMessage('isready');
          } else if (line === 'readyok') {
            console.info('[Stockfish] readyok');
            this.isReady = true;
            resolve();
          }
          this.handleMessage(line);
        };
        if (this.worker) {
          this.worker.onmessage = onMsg;
          this.worker.onerror = (err) => {
            window.clearTimeout(uciTimer);
            this.initError = 'Error al cargar el binario WASM de Stockfish.';
            console.error('Stockfish Worker Error:', err);
            this.finishSearch(null, this.searchSeq);
            resolve();
          };
          this.worker.postMessage('uci');
        } else {
          window.clearTimeout(uciTimer);
          resolve();
        }
      });
    } catch (err) {
      this.initError = 'No se pudo iniciar el Web Worker de Stockfish.';
      console.error('Failed to spawn Stockfish worker:', err);
      this.readyPromise = Promise.resolve();
    }
  }

  private handleMessage(line: string): void {
    if (line.startsWith('info ') && line.includes(' score ')) {
      const pvIdxMatch = line.match(/\bmultipv (\d+)/);
      const pvIdx = pvIdxMatch ? parseInt(pvIdxMatch[1], 10) : 1;
      const cpMatch = line.match(/score cp (-?\d+)/);
      const mateMatch = line.match(/score mate (-?\d+)/);
      const pvMoveMatch = line.match(/\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/);
      const sign = this.searchSide === 'b' ? -1 : 1;

      let scoreCp = 0;
      let mateIn: number | null = null;

      if (cpMatch) {
        scoreCp = parseInt(cpMatch[1], 10) * sign;
      } else if (mateMatch) {
        mateIn = parseInt(mateMatch[1], 10) * sign;
        scoreCp = mateIn > 0 ? 10000 : -10000;
      }

      if (pvIdx === 1) {
        this.lastEvalCp = scoreCp;
        this.lastMateIn = mateIn;
      }

      if (pvMoveMatch) {
        this.pvMap.set(pvIdx, {
          uci: pvMoveMatch[1],
          scoreCp,
          mateIn,
        });
      }
    } else if (line.startsWith('bestmove ')) {
      const token = line.split(/\s+/)[1];
      const bestMove = token && token !== '(none)' ? token : null;
      this.finishSearch(bestMove, this.searchSeq);
    }
  }

  public cancelPending(): void {
    this.searchSeq += 1;
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    this.worker?.postMessage('stop');
    if (this.currentResolve) {
      const res = this.currentResolve;
      this.currentResolve = null;
      res({
        bestMove: null,
        evalCp: null,
        mateIn: null,
        elapsedMs: 0,
        candidates: [],
      });
    }
  }

  private finishSearch(bestMove: string | null, seq: number): void {
    if (seq !== this.searchSeq) return;
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.currentResolve) {
      const res = this.currentResolve;
      this.currentResolve = null;
      const candidates = Array.from(this.pvMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, c]) => c);
      res({
        bestMove,
        evalCp: this.lastEvalCp,
        mateIn: this.lastMateIn,
        elapsedMs: Math.round(performance.now() - this.searchStart),
        candidates,
      });
    }
  }

  public async getBestMove(
    fen: string,
    difficulty: DifficultyId,
    options?: { searchMoves?: string[]; multiPv?: number; isBossMode?: boolean }
  ): Promise<StockfishResult> {
    if (!this.worker) {
      return {
        bestMove: null,
        evalCp: null,
        mateIn: null,
        elapsedMs: 0,
        candidates: [],
        error: this.initError ?? 'Stockfish Worker no disponible.',
      };
    }
    if (this.readyPromise && !this.isReady) {
      await Promise.race([
        this.readyPromise,
        new Promise<void>((r) => window.setTimeout(r, 2100)),
      ]);
    }
    if (this.initError || !this.isReady) {
      return {
        bestMove: null,
        evalCp: null,
        mateIn: null,
        elapsedMs: 0,
        candidates: [],
        error: this.initError ?? 'Stockfish WASM no completó readyok.',
      };
    }

    // Cancel any previous in-flight search cleanly before starting a new one
    this.cancelPending();
    const seq = ++this.searchSeq;

    const cfg = options?.isBossMode ? BOSS_DIFFICULTY : DIFFICULTIES[difficulty];
    const multiPv = options?.multiPv ?? 5;
    const movetime = Math.max(cfg.movetimeMs, 900);

    this.lastEvalCp = null;
    this.lastMateIn = null;
    this.pvMap.clear();
    this.searchSide = fen.split(' ')[1] === 'w' ? 'w' : 'b';
    this.searchStart = performance.now();

    return new Promise<StockfishResult>((resolve) => {
      this.currentResolve = resolve;

      this.activeTimer = window.setTimeout(() => {
        if (seq !== this.searchSeq) return;
        this.worker?.postMessage('stop');
        const fallbackMove = this.pvMap.get(1)?.uci ?? null;
        this.finishSearch(fallbackMove, seq);
      }, 3000);

      this.worker!.postMessage(`setoption name Skill Level value ${cfg.skillLevel}`);
      this.worker!.postMessage(`setoption name MultiPV value ${multiPv}`);
      this.worker!.postMessage(`position fen ${fen}`);

      let goCmd = `go depth ${cfg.depth} movetime ${movetime}`;
      if (options?.searchMoves && options.searchMoves.length > 0) {
        goCmd += ` searchmoves ${options.searchMoves.join(' ')}`;
      }
      this.worker!.postMessage(goCmd);
    });
  }

  public terminate(): void {
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    this.worker?.terminate();
    this.worker = null;
  }
}
