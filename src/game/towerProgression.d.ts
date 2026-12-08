import type { CampaignRunState } from '../engine/campaign';

export const TOWER_CYCLE_LENGTH: number;
export function getTowerStageFloor(floor: number): number;
export function shouldOfferTowerReward(run: Pick<CampaignRunState, 'runMode' | 'currentFloor'>, won: boolean): boolean;
export function getInfiniteDifficulty(baseDifficulty: number, floor: number): number;
export function completeTowerFloor(run: CampaignRunState, won: boolean): CampaignRunState;
export function advanceTowerFloor(run: CampaignRunState): CampaignRunState;
