import type { TacticalTurnContext } from '../game/chessEngine';
export type Color = 'w' | 'b';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type FactionId = 'future' | 'medieval' | 'alien' | 'classic';

export type PlayerFactionMode = 'future' | 'medieval' | 'alien' | 'mixed';

export type GameMode = 'tactical' | 'overpowered';

export type BossLevel = 'boss1' | 'boss2' | 'boss3';

export type DifficultyId =
  | 'lvl1'
  | 'lvl2'
  | 'lvl3'
  | 'lvl4'
  | 'lvl5'
  | 'lvl6'
  | 'lvl7'
  | 'lvl8';

export type BoardThemeId = 'tournament' | 'walnut' | 'ice' | 'aether_dark';

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

export type TimeControlId =
  | 'bullet_1_0'
  | 'bullet_1_1'
  | 'bullet_2_1'
  | 'blitz_3_0'
  | 'blitz_3_2'
  | 'blitz_5_0'
  | 'rapid_10_0'
  | 'rapid_15_10'
  | 'classical_30_20'
  | 'unlimited';

export type OpponentMode = 'stockfish' | 'campaign';

export type BoardViewMode = '2d' | '3d' | 'free3d';

export type ArenaEnvironmentId = 'orbital' | 'obsidian' | 'hive' | 'quantum' | 'forge';

export type CameraPresetId = 1 | 2 | 3 | 4 | 5;

export type RelicId =
  | 'fractured_chronometer'
  | 'vanguard_aegis'
  | 'tactical_siphon'
  | 'cross_recruitment'
  | 'energy_reserve'
  | 'chrono_core'
  | 'obsidian_plate'
  | 'swarm_echo'
  | 'prism_lens'
  | 'templar_banner'
  | 'void_carapace'
  | 'plasma_capacitor'
  | 'royal_decree'
  | 'neural_synapse'
  | 'stellar_anvil'
  | 'quantum_stabilizer'
  | 'solar_crown'
  | 'abyssal_chitin'
  | 'knight_spur'
  | 'bishop_incense'
  | 'rook_bastion'
  | 'queen_diadem'
  | 'aether_battery'
  | 'photon_mirror'
  | 'blood_forged_blade'
  | 'hive_pheromone'
  | 'time_anchor'
  | 'kinetic_coil'
  | 'runic_seal'
  | 'singularity_shard';

export type AbilityId =
  // Future Tactical
  | 'chrono_step'
  | 'warp_jump'
  | 'prism_refract'
  | 'orbital_laser'
  | 'singularity_pulse'
  | 'defense_matrix'
  // Future Overpowered
  | 'quantum_pawn'
  | 'hyper_jump'
  | 'solar_prism'
  | 'orbital_annihilator'
  | 'black_hole'
  | 'time_rewind'
  // Medieval Tactical
  | 'steel_shield'
  | 'templar_step'
  | 'blessing'
  | 'bastion_armor'
  | 'heroic_charge'
  | 'call_to_arms'
  // Medieval Overpowered
  | 'immortal_phalanx'
  | 'apocalypse_rider'
  | 'sacred_aura'
  | 'iron_citadel'
  | 'dragon_breath'
  | 'royal_crusade'
  // Alien Tactical
  | 'parasite_mutation'
  | 'shapeshift'
  | 'mind_control'
  | 'spore_nest'
  | 'spore_egg'
  | 'symbiosis'
  // Alien Overpowered
  | 'xenomorph_pawn'
  | 'acid_predator'
  | 'mind_infestation'
  | 'abyssal_tentacles'
  | 'empress_hive'
  | 'infinite_swarm';

export interface Coord {
  row: number;
  col: number;
}

export interface Piece {
  id: string;
  color: Color;
  type: PieceType;
  faction: FactionId;
  abilityId?: AbilityId;
  cooldown: number;
  usesRemaining?: number;
  shieldCharges?: number;
  blessedTurns?: number;
  frozenTurns?: number;
  refractingBishop?: boolean;
  commandStunGuardUsed?: boolean;
  stationaryTurns?: number;
  shapeshiftActive?: boolean;
  refractActive?: boolean;
  heroicChargeActive?: boolean;
  hasMoved: boolean;
}

export interface SporeEgg {
  id: string;
  row: number;
  col: number;
  turnsRemaining: number;
  hatchMinor?: boolean;
}

export interface BoardHazard {
  id: string;
  kind: 'energy_wall' | 'fire' | 'acid_pool';
  row: number;
  col: number;
  turnsRemaining: number;
}

export interface PendingBonusMove {
  from: Coord;
  kind: 'templar_step' | 'apocalypse_chain';
}

export interface PendingLaser {
  id: string;
  casterId: string;
  from: Coord;
  direction: { dr: number; dc: number };
  lineSquares: Coord[];
}

export type Board = (Piece | null)[][];

export interface DeckConfig {
  mode: PlayerFactionMode;
  slots: Record<PieceType, Exclude<FactionId, 'classic'>>;
}

export type MoveKind =
  | 'normal'
  | 'capture'
  | 'castle'
  | 'en_passant'
  | 'promotion'
  | 'chrono_step'
  | 'warp_jump'
  | 'orbital_laser'
  | 'laser_lock'
  | 'laser_fire'
  | 'blessing'
  | 'call_to_arms'
  | 'mind_control'
  | 'shield_bounce'
  | 'major_hatch'
  | 'ability_aoe'
  | 'boss_phase2';

export interface MoveRecord {
  id: string;
  turnNumber: number;
  color: Color;
  notation: string;
  pieceType?: PieceType;
  from?: Coord;
  to?: Coord;
  kind: MoveKind;
  faction: FactionId;
  isBrilliant?: boolean;
  classification?: MoveClassification;
  abilityBadge?: 'ability' | 'overpowered';
  evalCp?: number | null;
  details?: string;
}

export interface CheckmateMeta {
  deliveringPiece: PieceType;
  deliveringSquare: Coord;
  defeatedKingSquare: Coord;
  faction: FactionId;
  overpowered: boolean;
}

export type VFXEventType =
  | 'capture'
  | 'orbital_laser'
  | 'laser_lock'
  | 'laser_fire'
  | 'warp_jump'
  | 'singularity_pulse'
  | 'prism_refract'
  | 'dragon_breath'
  | 'shield_bounce'
  | 'blessing'
  | 'call_to_arms'
  | 'parasite_mutation'
  | 'mind_control'
  | 'spore_egg_plant'
  | 'spore_egg_hatch'
  | 'spore_egg_major_hatch'
  | 'check'
  | 'brilliant'
  | 'checkmate'
  | 'boss_phase2';

export interface VFXEvent {
  id: string;
  type: VFXEventType;
  faction: FactionId;
  from?: Coord;
  to?: Coord;
  affected?: Coord[];
  winner?: Color | null;
}

export interface GameStats {
  abilitiesUsed: number;
  abilityKills: number;
  brilliantMoves: number;
  captures: number;
  totalPlayerMoves: number;
  accuracySum: number;
}

export type GameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'resigned'
  | 'timeout'
  | 'draw';

export interface RewindSnapshot {
  board: Board;
  sporeEggs: SporeEgg[];
  hazards: BoardHazard[];
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
}

export interface GameState {
  tacticalContext?: TacticalTurnContext;
  gameMode: GameMode;
  bossLevel?: BossLevel;
  bossPhase: 1 | 2;
  bossInitialMaterial?: number;
  bossMovesCount: number;
  campaignFloor?: number;
  activeRelics?: RelicId[];
  overpoweredSlots?: Partial<Record<PieceType, boolean>>;
  board: Board;
  boardHistory: Board[];
  positionCounts: Record<string, number>;
  rewindHistory: RewindSnapshot[];
  turn: Color;
  enPassantTarget: Coord | null;
  halfmoveClock: number;
  fullmoveNumber: number;
  sporeEggs: SporeEgg[];
  hazards: BoardHazard[];
  pendingLasers: PendingLaser[];
  pendingBonusMove: PendingBonusMove | null;
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  moveHistory: MoveRecord[];
  stats: GameStats;
  status: GameStatus;
  winner: Color | null;
  lastMove: { from: Coord; to: Coord } | null;
  lastEvent: VFXEvent | null;
  actionEvent?: VFXEvent | null;
  checkmateMeta?: CheckmateMeta | null;
  deck: DeckConfig;
}

export interface CampaignMatchConfig {
  missionId: number;
  chapterFaction: Exclude<FactionId, 'classic'>;
  level: number;
  unlockedPieceTypes: PieceType[];
  arena: ArenaEnvironmentId;
}

export interface LegalMove {
  tacticalAction?: 'royal_decree' | 'redeploy_reserve';
  from: Coord;
  to: Coord;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q';
  isChronoStep?: boolean;
  isShapeshift?: boolean;
  isRefract?: boolean;
  refractPivot?: Coord;
  isHeroicCharge?: boolean;
}
