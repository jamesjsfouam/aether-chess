/**
 * Guaranteed Turn & Animation Execution Lock (`TurnExecutionLock`).
 * Ensures `isAnimating` is ALWAYS released via `try / finally` + `maxDurationMs = 2400`
 * safety watchdog so failed ability validations or cancelled casts never freeze input.
 */
export class TurnExecutionLock {
  private locked = false;
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private onUnlockCallback: (() => void) | null = null;
  private readonly maxDurationMs: number;

  constructor(maxDurationMs = 2400) {
    this.maxDurationMs = maxDurationMs;
  }

  get isLocked(): boolean {
    return this.locked;
  }

  acquire(onForceUnlock?: () => void): boolean {
    if (this.locked) return false;
    this.locked = true;
    this.onUnlockCallback = onForceUnlock ?? null;
    this.watchdogTimer = setTimeout(() => {
      this.release();
    }, this.maxDurationMs);
    return true;
  }

  release(): void {
    if (this.watchdogTimer !== null) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.locked) {
      this.locked = false;
      const cb = this.onUnlockCallback;
      this.onUnlockCallback = null;
      cb?.();
    }
  }

  async runGuarded<T>(
    fn: () => Promise<T> | T,
    onForceUnlock?: () => void
  ): Promise<T | undefined> {
    if (!this.acquire(onForceUnlock)) return undefined;
    try {
      return await fn();
    } finally {
      this.release();
    }
  }
}

export const globalTurnExecutionLock = new TurnExecutionLock(2400);
