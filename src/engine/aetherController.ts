import type { AetherSearchRequest, AetherSearchResponse } from './AetherEngine.worker';
import {
  getExperienceBonusesForState,
  recordMatchIntoExperienceBook,
} from './experienceBook';
import { buildPositionHistoryHashes } from './zobrist';
import type { Color, DifficultyId, GameState, PieceType } from './types';

export type AetherTacticalKind = 'evasion' | 'shield' | 'hunt' | 'mind_control';

export interface AetherTelemetry {
  depth: number;
  nodes: number;
  nps: number;
  pvUci: string | null;
  elapsedMs: number;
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

  const isRealSacrifice =
    lowestAttackerValue !== null &&
    movedVal >= 300 &&
    (lowestAttackerValue < movedVal ||
      capturedVal < movedVal ||
      !capturedPieceType);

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

export class AetherController {
  private worker: Worker | null = null;
  private seq = 0;
  private pendingResolve: ((res: AetherSearchResponse | null) => void) | null = null;
  private watchdogTimer: number | null = null;
  public initError: string | null = null;

  constructor() {
    this.initWorker();
  }

  private initWorker(): void {
    if (typeof Worker === 'undefined') {
      this.initError = 'Web Workers no disponibles.';
      return;
    }
    try {
      this.worker = new Worker(new URL('./AetherEngine.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (e: MessageEvent<AetherSearchResponse>) => {
        const res = e.data;
        if (res.id !== this.seq) return;
        this.clearPending(res);
      };
      this.worker.onerror = (err) => {
        console.error('[AetherEngine] Worker error:', err);
        this.initError = 'Error en AetherEngine Web Worker.';
        this.clearPending(null);
      };
      console.info('[AetherEngine] Native TypeScript Alpha-Beta Worker ready.');
    } catch (err) {
      console.error('[AetherEngine] Failed to spawn worker:', err);
      this.initError = 'No se pudo iniciar AetherEngine Worker.';
    }
  }

  private clearPending(res: AetherSearchResponse | null): void {
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.pendingResolve) {
      const resolve = this.pendingResolve;
      this.pendingResolve = null;
      resolve(res);
    }
  }

  public cancelPending(): void {
    this.seq += 1;
    this.clearPending(null);
  }

  public async chooseBestMove(params: {
    state: GameState;
    difficulty: DifficultyId;
    isBossMode: boolean;
    forSide?: Color;
  }): Promise<AetherSearchResponse | null> {
    if (!this.worker || this.initError) return null;

    this.cancelPending();
    const requestId = ++this.seq;

    return new Promise<AetherSearchResponse | null>((resolve) => {
      this.pendingResolve = resolve;
      this.watchdogTimer = window.setTimeout(() => {
        if (requestId === this.seq) {
          console.warn('[AetherEngine] Search watchdog timeout (2000ms).');
          this.clearPending(null);
        }
      }, 2000);

      const payload: AetherSearchRequest = {
        id: requestId,
        state: params.state,
        difficulty: params.difficulty,
        isBossMode: params.isBossMode,
        forSide: params.forSide,
        experienceBonuses: getExperienceBonusesForState(params.state),
        positionHistory: buildPositionHistoryHashes(params.state),
      };
      this.worker!.postMessage(payload);
    });
  }

  public recordMatchOutcome(state: GameState): void {
    recordMatchIntoExperienceBook(state);
  }

  public terminate(): void {
    this.cancelPending();
    this.worker?.terminate();
    this.worker = null;
  }
}
