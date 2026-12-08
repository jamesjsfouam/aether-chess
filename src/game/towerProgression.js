export const TOWER_CYCLE_LENGTH = 8;

/** Maps an endless run's absolute floor onto the eight-stratum encounter loop. */
export function getTowerStageFloor(floor) {
  return ((Math.max(1, Math.floor(floor)) - 1) % TOWER_CYCLE_LENGTH) + 1;
}

export function shouldOfferTowerReward(run, won) {
  return won && (run.runMode === 'infinite' || run.currentFloor < TOWER_CYCLE_LENGTH);
}

export function getInfiniteDifficulty(baseDifficulty, floor) {
  const cycle = Math.floor((Math.max(1, floor) - 1) / TOWER_CYCLE_LENGTH);
  return Math.min(8, Math.max(1, baseDifficulty + cycle));
}

export function completeTowerFloor(run, won) {
  return {
    ...run,
    clearedFloors: won && !run.clearedFloors.includes(run.currentFloor)
      ? [...run.clearedFloors, run.currentFloor]
      : run.clearedFloors,
    pendingRelicDraft: shouldOfferTowerReward(run, won),
  };
}

export function advanceTowerFloor(run) {
  if (!run.pendingRelicDraft) return run;
  return { ...run, currentFloor: run.currentFloor + 1, pendingRelicDraft: false, draftReroll: 0 };
}
