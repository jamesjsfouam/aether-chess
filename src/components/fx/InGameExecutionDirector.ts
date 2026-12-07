import gsap from 'gsap';

let restoreTimer: number | null = null;

export function triggerBulletTimeImpact(durationMs = 1100): void {
  try {
    gsap.globalTimeline.timeScale(0.38);
    if (restoreTimer !== null) {
      window.clearTimeout(restoreTimer);
    }
    restoreTimer = window.setTimeout(() => {
      gsap.globalTimeline.timeScale(1.0);
      restoreTimer = null;
    }, durationMs);
  } catch {
    gsap.globalTimeline.timeScale(1.0);
  }
}

export function resetBulletTime(): void {
  if (restoreTimer !== null) {
    window.clearTimeout(restoreTimer);
    restoreTimer = null;
  }
  gsap.globalTimeline.timeScale(1.0);
}
