import {
  PERKS_CATALOG,
  PERKS_BY_ID,
  type PerkDefinition,
  type PerkScope,
} from '../data/perksCatalog';
import type { V6FactionId } from '../config/balanceConfig';
import type { Board, Color, PieceType } from '../engine/types';

export type SurvivingRoster = Record<Exclude<PerkScope, 'global'>, number>;

export interface TowerRunState {
  seed: string;
  runMode?: 'campaign' | 'infinite';
  draftReroll?: number;
  currentFloor: number;
  clearedFloors: number[];
  faction: V6FactionId;
  activePerks: Record<string, number>;
  survivingRoster: SurvivingRoster;
  rerollsRemaining: number;
  masteryPoints?: number;
}

export interface RolledPerkChoice {
  perk: PerkDefinition;
  currentStacks: number;
  nextStacks: number;
  compatibilityLabel: string;
  stackingBadge: string;
  weight: number;
}

const PIECE_TYPE_TO_SCOPE: Record<PieceType, Exclude<PerkScope, 'global'>> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const SCOPE_PLURAL_LABELS: Record<Exclude<PerkScope, 'global'>, string> = {
  pawn: 'PEONES VIVOS',
  knight: 'CABALLOS VIVOS',
  bishop: 'ALFILES VIVOS',
  rook: 'TORRES VIVAS',
  queen: 'DAMAS VIVAS',
  king: 'REY VIVO',
};

export function createDefaultSurvivingRoster(): SurvivingRoster {
  return {
    pawn: 8,
    knight: 2,
    bishop: 2,
    rook: 2,
    queen: 1,
    king: 1,
  };
}

export function extractSurvivingRosterFromBoard(
  board: Board,
  color: Color = 'w'
): SurvivingRoster {
  const roster: SurvivingRoster = {
    pawn: 0,
    knight: 0,
    bishop: 0,
    rook: 0,
    queen: 0,
    king: 0,
  };
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;
      const scope = PIECE_TYPE_TO_SCOPE[piece.type];
      roster[scope] += 1;
    }
  }
  return roster;
}

export function getTotalAlivePieces(roster: SurvivingRoster): number {
  return (
    roster.pawn +
    roster.knight +
    roster.bishop +
    roster.rook +
    roster.queen +
    roster.king
  );
}

export function createInitialTowerRunState(
  faction: V6FactionId = 'horizonte',
  seed = 'AC-904'
): TowerRunState {
  return {
    seed,
    currentFloor: 1,
    clearedFloors: [],
    faction,
    activePerks: {},
    survivingRoster: createDefaultSurvivingRoster(),
    rerollsRemaining: 0,
  };
}

export function getPerkEffectiveValue(perkId: string, stacks: number): number {
  const def = PERKS_BY_ID[perkId];
  if (!def || stacks <= 0) return 0;
  return def.baseValue + Math.max(0, stacks - 1) * def.stepValue;
}

export function formatPerkDescription(perk: PerkDefinition, targetStacks = 1): string {
  const val = perk.baseValue + Math.max(0, targetStacks - 1) * perk.stepValue;
  return perk.descriptionTemplate.replace('{value}', String(val));
}

export function getPerkCompatibilityLabel(
  scope: PerkScope,
  roster: SurvivingRoster
): string {
  if (scope === 'global') return 'GLOBAL · TODO EL EJÉRCITO';
  const count = roster[scope];
  return `COMPATIBLE CON: ${count} ${SCOPE_PLURAL_LABELS[scope]}`;
}

export function getPerkStackingBadge(
  perk: PerkDefinition,
  currentStacks: number
): string {
  if (perk.stacking === 'unique') {
    return 'Único [1/1]';
  }
  return `Acumulable ×${currentStacks} / ${perk.maxStacks}`;
}

/**
 * Deterministic-capable weighted perk roller enforcing:
 * 1. Unique perks already owned NEVER appear again.
 * 2. Stackable perks at maxStacks NEVER appear again.
 * 3. Scoped perks with survivingRoster[scope] === 0 NEVER appear.
 * 4. 1.6x weight bonus for faction affinity or scopes with >= 2 living units.
 * 5. Returns 4 choices when `forja_de_reliquias` is owned, else 3.
 */
export function rollPerkChoices(
  runState: Pick<TowerRunState, 'activePerks' | 'survivingRoster' | 'faction'>,
  rng: () => number = Math.random
): RolledPerkChoice[] {
  const hasForge = (runState.activePerks.forja_de_reliquias ?? 0) > 0;
  const choiceCount = hasForge ? 4 : 3;

  const eligible: Array<{ perk: PerkDefinition; currentStacks: number; weight: number }> = [];

  for (const perk of PERKS_CATALOG) {
    const currentStacks = runState.activePerks[perk.id] ?? 0;

    // 1. Absolute exclusion of obtained unique perks
    if (perk.stacking === 'unique' && currentStacks >= 1) {
      continue;
    }

    // 2. Exclusion when stackable reaches maxStacks
    if (perk.stacking === 'stackable' && currentStacks >= perk.maxStacks) {
      continue;
    }

    // 3. Synchronization with surviving pieces
    if (perk.scope !== 'global' && runState.survivingRoster[perk.scope] === 0) {
      continue;
    }

    // 4. Synergistic weighting
    let weight = 1.0;
    if (perk.factionAffinity === runState.faction) {
      weight *= 1.6;
    }
    if (perk.scope !== 'global' && runState.survivingRoster[perk.scope] >= 2) {
      weight *= 1.6;
    }

    eligible.push({ perk, currentStacks, weight });
  }

  const chosen: RolledPerkChoice[] = [];
  const pool = [...eligible];

  while (chosen.length < choiceCount && pool.length > 0) {
    const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
    let roll = rng() * totalWeight;
    let pickedIndex = 0;

    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].weight;
      if (roll <= 0) {
        pickedIndex = i;
        break;
      }
    }

    const [picked] = pool.splice(pickedIndex, 1);
    chosen.push({
      perk: picked.perk,
      currentStacks: picked.currentStacks,
      nextStacks: picked.currentStacks + 1,
      compatibilityLabel: getPerkCompatibilityLabel(
        picked.perk.scope,
        runState.survivingRoster
      ),
      stackingBadge: getPerkStackingBadge(picked.perk, picked.currentStacks),
      weight: picked.weight,
    });
  }

  return chosen;
}

/**
 * Applies a chosen perk to the run state respecting maxStacks and unique rules.
 */
export function applyPerkSelection(
  runState: TowerRunState,
  perkId: string
): TowerRunState {
  const def = PERKS_BY_ID[perkId];
  if (!def) return runState;

  const current = runState.activePerks[perkId] ?? 0;
  const maxAllowed = def.stacking === 'unique' ? 1 : def.maxStacks;
  if (current >= maxAllowed) return runState;

  const nextPerks = {
    ...runState.activePerks,
    [perkId]: current + 1,
  };

  return {
    ...runState,
    activePerks: nextPerks,
    rerollsRemaining:
      perkId === 'forja_de_reliquias'
        ? runState.rerollsRemaining + 1
        : runState.rerollsRemaining,
  };
}

export function getActivePerkEntries(
  activePerks: Record<string, number>,
  roster: SurvivingRoster
): Array<{
  perk: PerkDefinition;
  stacks: number;
  scopeSummary: string;
  badgeText: string;
}> {
  const result: Array<{
    perk: PerkDefinition;
    stacks: number;
    scopeSummary: string;
    badgeText: string;
  }> = [];

  for (const [id, stacks] of Object.entries(activePerks)) {
    if (stacks <= 0) continue;
    const perk = PERKS_BY_ID[id];
    if (!perk) continue;
    const scopeSummary =
      perk.scope === 'global'
        ? 'Aplica a: Global'
        : `Aplica a: ${SCOPE_PLURAL_LABELS[perk.scope].toLowerCase()} (${roster[perk.scope]})`;
    const badgeText =
      perk.stacking === 'unique' ? 'ÚNICO [1/1]' : `×${stacks}`;
    result.push({ perk, stacks, scopeSummary, badgeText });
  }

  return result;
}
