import type { DifficultyId, FactionId, PieceType } from '../engine/types';

export type V6FactionId = 'horizonte' | 'valdris' | 'xylar';

export interface AbilityBalanceEntry {
  faction: V6FactionId;
  pieceType: PieceType;
  id: string;
  name: string;
  energyCost: number;
  cooldownMax: number;
  summary: string;
}

export interface EnergyEconomyConfig {
  initialEnergy: number;
  maxEnergy: number;
  perTurnCompleted: number;
  capturePawnBonus: number;
  captureMinorOrRookBonus: number;
  captureQueenBonus: number;
  maxAbilitiesPerTurn: number;
}

export const ENERGY_ECONOMY: EnergyEconomyConfig = {
  initialEnergy: 2,
  maxEnergy: 10,
  perTurnCompleted: 1,
  capturePawnBonus: 1,
  captureMinorOrRookBonus: 2,
  captureQueenBonus: 3,
  maxAbilitiesPerTurn: 1,
};

/**
 * Calibrated 18 Faction Abilities (6 unit roles x 3 factions).
 * Costs and cooldowns are strictly enforced across engine, AI, and UI.
 */
export const FACTION_ABILITY_MATRIX: Record<V6FactionId, Record<PieceType, AbilityBalanceEntry>> = {
  horizonte: {
    p: {
      faction: 'horizonte',
      pieceType: 'p',
      id: 'escaner_tactico',
      name: 'Escáner Táctico',
      energyCost: 2,
      cooldownMax: 3,
      summary: 'Revela amenazas y otorga +1 fortificación a Peones adyacentes.',
    },
    n: {
      faction: 'horizonte',
      pieceType: 'n',
      id: 'salto_cuantico',
      name: 'Salto Cuántico',
      energyCost: 3,
      cooldownMax: 4,
      summary: 'Teletransporta al Caballo a casilla libre en radio 2 sin capturar.',
    },
    b: {
      faction: 'horizonte',
      pieceType: 'b',
      id: 'laser_prisma',
      name: 'Láser Prisma',
      energyCost: 4,
      cooldownMax: 5,
      summary: 'Elimina 1 carga de Escudo o aturde 1 turno a un objetivo en su diagonal (alcance 4).',
    },
    r: {
      faction: 'horizonte',
      pieceType: 'r',
      id: 'bastion_aegis',
      name: 'Bastión Aegis',
      energyCost: 4,
      cooldownMax: 5,
      summary: 'Despliega cúpula hexagonal que da 1 Escudo funcional a la Torre y 1 aliado adyacente.',
    },
    q: {
      faction: 'horizonte',
      pieceType: 'q',
      id: 'singularidad_orbital',
      name: 'Singularidad Orbital',
      energyCost: 6,
      cooldownMax: 7,
      summary: 'Atrae 1 casilla hacia el centro a piezas no-Rey en radio 1 del objetivo.',
    },
    k: {
      faction: 'horizonte',
      pieceType: 'k',
      id: 'pulso_emp',
      name: 'Pulso EMP',
      energyCost: 5,
      cooldownMax: 6,
      summary: 'Aumenta en +2 turnos los enfriamientos activos del rival en todo el tablero.',
    },
  },
  valdris: {
    p: {
      faction: 'valdris',
      pieceType: 'p',
      id: 'muralla_de_escudos',
      name: 'Muralla de Escudos',
      energyCost: 2,
      cooldownMax: 3,
      summary: 'Otorga 1 carga de Escudo funcional al Peón durante 3 turnos.',
    },
    n: {
      faction: 'valdris',
      pieceType: 'n',
      id: 'carga_de_caballeria',
      name: 'Carga de Caballería',
      energyCost: 3,
      cooldownMax: 4,
      summary: 'Salto estándar que aturde 1 turno a un peón enemigo adyacente al aterrizar.',
    },
    b: {
      faction: 'valdris',
      pieceType: 'b',
      id: 'fuego_sagrado',
      name: 'Fuego Sagrado',
      energyCost: 4,
      cooldownMax: 5,
      summary: 'Purga efectos negativos aliados en diagonal y otorga 1 Escudo a un aliado.',
    },
    r: {
      faction: 'valdris',
      pieceType: 'r',
      id: 'almenas_de_piedra',
      name: 'Almenas de Piedra',
      energyCost: 4,
      cooldownMax: 5,
      summary: 'Bloquea 1 casilla vacía adyacente con pilar de piedra durante 2 turnos.',
    },
    q: {
      faction: 'valdris',
      pieceType: 'q',
      id: 'tajo_soberano',
      name: 'Tajo Soberano',
      energyCost: 6,
      cooldownMax: 7,
      summary: 'Rompe todos los escudos enemigos adyacentes y aturde 1 turno a piezas menores cercanas.',
    },
    k: {
      faction: 'valdris',
      pieceType: 'k',
      id: 'estandarte_real',
      name: 'Estandarte Real',
      energyCost: 5,
      cooldownMax: 6,
      summary: 'Otorga 1 carga de Escudo funcional a los 2 aliados más cercanos al Rey.',
    },
  },
  xylar: {
    p: {
      faction: 'xylar',
      pieceType: 'p',
      id: 'nube_de_esporas',
      name: 'Nube de Esporas',
      energyCost: 2,
      cooldownMax: 3,
      summary: 'Crea zona tóxica 1×1 por 2 turnos que aturde (1 turno) a quien entre.',
    },
    n: {
      faction: 'xylar',
      pieceType: 'n',
      id: 'tunel_subterraneo',
      name: 'Túnel Subterráneo',
      energyCost: 3,
      cooldownMax: 4,
      summary: 'Ignora bloqueo de peones en saltos cortos y otorga paso libre por 1 turno.',
    },
    b: {
      faction: 'xylar',
      pieceType: 'b',
      id: 'descarga_sinaptica',
      name: 'Descarga Sináptica',
      energyCost: 4,
      cooldownMax: 5,
      summary: 'Drena 2 de Energía al rival y añade +1 turno de CD a una pieza en diagonal.',
    },
    r: {
      faction: 'xylar',
      pieceType: 'r',
      id: 'espinas_de_quitina',
      name: 'Espinas de Quitina',
      energyCost: 4,
      cooldownMax: 5,
      summary: 'Contraataca drenando 1 Energía si un enemigo ataca casillas adyacentes.',
    },
    q: {
      faction: 'xylar',
      pieceType: 'q',
      id: 'enjambre_acido',
      name: 'Enjambre Ácido',
      energyCost: 6,
      cooldownMax: 7,
      summary: 'Aplica corrosión (-1 Escudo y +2 turnos de CD) hasta a 2 piezas enemigas.',
    },
    k: {
      faction: 'xylar',
      pieceType: 'k',
      id: 'venas_de_la_colmena',
      name: 'Venas de la Colmena',
      energyCost: 5,
      cooldownMax: 6,
      summary: 'Redistribuye 1 Escudo de una pieza sana hacia el Rey o pieza en peligro.',
    },
  },
};

export function toV6Faction(faction: FactionId | V6FactionId): V6FactionId {
  if (faction === 'future' || faction === 'horizonte') return 'horizonte';
  if (faction === 'medieval' || faction === 'valdris') return 'valdris';
  return 'xylar';
}

export function getAbilityBalance(
  faction: FactionId | V6FactionId,
  pieceType: PieceType
): AbilityBalanceEntry {
  return FACTION_ABILITY_MATRIX[toV6Faction(faction)][pieceType];
}

export function getAll18AbilityEntries(): AbilityBalanceEntry[] {
  const out: AbilityBalanceEntry[] = [];
  for (const faction of ['horizonte', 'valdris', 'xylar'] as const) {
    for (const pt of ['p', 'n', 'b', 'r', 'q', 'k'] as const) {
      out.push(FACTION_ABILITY_MATRIX[faction][pt]);
    }
  }
  return out;
}

export function getCaptureEnergyGain(capturedType: PieceType): number {
  if (capturedType === 'p') return ENERGY_ECONOMY.capturePawnBonus;
  if (capturedType === 'q') return ENERGY_ECONOMY.captureQueenBonus;
  return ENERGY_ECONOMY.captureMinorOrRookBonus;
}

export interface AIDifficultyProfile {
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  label: string;
  elo: number;
  depth: number;
  useQuiescence: boolean;
  noiseCp: number;
  recognizesShields: boolean;
  usesOpeningBook: boolean;
  abilityEnergyThreshold: number;
  hasPhase2: boolean;
}

export const AI_DIFFICULTY_PROFILES: Record<1 | 2 | 3 | 4 | 5 | 6, AIDifficultyProfile> = {
  1: {
    tier: 1,
    id: 'aprendiz',
    label: 'Aprendiz',
    elo: 950,
    depth: 1,
    useQuiescence: false,
    noiseCp: 90,
    recognizesShields: false,
    usesOpeningBook: false,
    abilityEnergyThreshold: 0.8,
    hasPhase2: false,
  },
  2: {
    tier: 2,
    id: 'estratega',
    label: 'Estratega',
    elo: 1250,
    depth: 2,
    useQuiescence: false,
    noiseCp: 50,
    recognizesShields: true,
    usesOpeningBook: false,
    abilityEnergyThreshold: 0.6,
    hasPhase2: false,
  },
  3: {
    tier: 3,
    id: 'tactico',
    label: 'Táctico',
    elo: 1550,
    depth: 3,
    useQuiescence: true,
    noiseCp: 25,
    recognizesShields: true,
    usesOpeningBook: false,
    abilityEnergyThreshold: 0.5,
    hasPhase2: false,
  },
  4: {
    tier: 4,
    id: 'comandante',
    label: 'Comandante',
    elo: 1800,
    depth: 3,
    useQuiescence: true,
    noiseCp: 10,
    recognizesShields: true,
    usesOpeningBook: true,
    abilityEnergyThreshold: 0.4,
    hasPhase2: false,
  },
  5: {
    tier: 5,
    id: 'gran_maestro',
    label: 'Gran Maestro',
    elo: 2050,
    depth: 4,
    useQuiescence: true,
    noiseCp: 0,
    recognizesShields: true,
    usesOpeningBook: true,
    abilityEnergyThreshold: 0.35,
    hasPhase2: false,
  },
  6: {
    tier: 6,
    id: 'arquitecto_supremo',
    label: 'Arquitecto Supremo',
    elo: 2250,
    depth: 4,
    useQuiescence: true,
    noiseCp: 0,
    recognizesShields: true,
    usesOpeningBook: true,
    abilityEnergyThreshold: 0.25,
    hasPhase2: true,
  },
};

export function mapDifficultyIdToTier(difficulty: DifficultyId): 1 | 2 | 3 | 4 | 5 | 6 {
  switch (difficulty) {
    case 'lvl1':
      return 1;
    case 'lvl2':
      return 2;
    case 'lvl3':
    case 'lvl4':
      return 3;
    case 'lvl5':
    case 'lvl6':
      return 4;
    case 'lvl7':
      return 5;
    case 'lvl8':
      return 6;
  }
}

export interface CampaignLevelBalance {
  chapter: 1 | 2 | 3;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  unlockedUnitsCount: number;
  aiTier: 1 | 2 | 3 | 4 | 5 | 6;
  elo: number;
  rivalInitialEnergy: number;
  isBoss: boolean;
  bossKingShield: number;
}

export const CAMPAIGN_LEVEL_BALANCE: CampaignLevelBalance[] = [
  1, 2, 3,
].flatMap((ch) =>
  ([1, 2, 3, 4, 5, 6] as const).map((lvl) => {
    const chapter = ch as 1 | 2 | 3;
    const isBoss = lvl === 6;
    const aiTier: 1 | 2 | 3 | 4 | 5 | 6 =
      chapter === 1
        ? lvl <= 2
          ? 1
          : lvl <= 4
          ? 2
          : 3
        : chapter === 2
        ? lvl <= 2
          ? 3
          : lvl <= 5
          ? 4
          : 5
        : lvl <= 5
        ? 5
        : 6;
    const eloMap: Record<number, number> = { 1: 950, 2: 1050, 3: 1250, 4: 1450, 5: 1650, 6: chapter === 1 ? 1850 : chapter === 2 ? 2050 : 2250 };
    return {
      chapter,
      level: lvl,
      unlockedUnitsCount: lvl,
      aiTier,
      elo: eloMap[lvl],
      rivalInitialEnergy: lvl === 1 ? 3 : 2 + Math.floor(lvl / 2),
      isBoss,
      bossKingShield: isBoss ? 1 : 0,
    };
  })
);

export interface V6TowerFloorBalance {
  floor: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  stratumTitle: string;
  bossName: string;
  faction: V6FactionId;
  aiTier: 1 | 2 | 3 | 4 | 5 | 6;
  elo: number;
  enemyPerkCount: number;
  enemyPerks?: readonly string[];
  nodeType: 'standard' | 'miniboss' | 'altar' | 'elite' | 'guard' | 'final_boss';
  rewardSummary: string;
  modifierSummary: string;
}

export const V6_TOWER_FLOORS: V6TowerFloorBalance[] = [
  {
    floor: 1,
    stratumTitle: 'Estrato 01 · Umbral de Basalto',
    bossName: 'Centinela de Vanguardia',
    faction: 'horizonte',
    aiTier: 1,
    elo: 950,
    enemyPerkCount: 0,
    nodeType: 'standard',
    rewardSummary: 'Recompensa garantida: 1 Perk táctico',
    modifierSummary: 'Despliegue estándar de reconocimiento. Sin modificadores hostiles.',
  },
  {
    floor: 2,
    stratumTitle: 'Estrato 02 · Pasarela Orbital',
    bossName: 'Operador Vector',
    faction: 'horizonte',
    aiTier: 2,
    elo: 1250,
    enemyPerkCount: 0,
    nodeType: 'standard',
    rewardSummary: 'Recompensa garantida: 1 Perk táctico',
    modifierSummary: 'El rival evalúa escudos activos y protege sus piezas menores.',
  },
  {
    floor: 3,
    stratumTitle: 'Estrato 03 · Bastión del Juramento',
    bossName: 'Alcaide de Hierro',
    faction: 'valdris',
    aiTier: 3,
    elo: 1450,
    enemyPerkCount: 1,
    enemyPerks: ['velo_soberano'],
    nodeType: 'miniboss',
    rewardSummary: 'Minijefe: 1 Perk + Restauración de 1 pieza perdida',
    modifierSummary: 'Minijefe con 1 Perk enemigo activo visible en el HUD.',
  },
  {
    floor: 4,
    stratumTitle: 'Estrato 04 · Cámara de Obsidiana',
    bossName: 'Mariscal de Ceniza',
    faction: 'valdris',
    aiTier: 3,
    elo: 1600,
    enemyPerkCount: 1,
    enemyPerks: ['bastion_mamposteria'],
    nodeType: 'standard',
    rewardSummary: 'Recompensa garantida: 1 Perk táctico',
    modifierSummary: 'Las Torres enemigas inician con 1 carga de Escudo funcional.',
  },
  {
    floor: 5,
    stratumTitle: 'Estrato 05 · Altar de Reliquias',
    bossName: 'Inquisidor Solar',
    faction: 'valdris',
    aiTier: 4,
    elo: 1750,
    enemyPerkCount: 1,
    enemyPerks: ['inercia_tactica'],
    nodeType: 'altar',
    rewardSummary: 'Altar de Reliquias: Selección mejorada de Perks',
    modifierSummary: 'Nexo energético: +1 Energía inicial para ambos comandantes.',
  },
  {
    floor: 6,
    stratumTitle: 'Estrato 06 · Nido de Quitina',
    bossName: 'Progenie Abisal',
    faction: 'xylar',
    aiTier: 4,
    elo: 1900,
    enemyPerkCount: 2,
    enemyPerks: ['impacto_sismico', 'tactica_de_desgaste'],
    nodeType: 'elite',
    rewardSummary: 'Élite: Recompensa doble de selección de Perks',
    modifierSummary: 'Élite con 2 Perks enemigos activos y presión central.',
  },
  {
    floor: 7,
    stratumTitle: 'Estrato 07 · Guardia del Éter',
    bossName: 'Ejecutora Prime',
    faction: 'horizonte',
    aiTier: 5,
    elo: 2050,
    enemyPerkCount: 2,
    enemyPerks: ['lente_refractaria', 'linea_de_fuego'],
    nodeType: 'guard',
    rewardSummary: 'Preparación final: 1 Perk de alta sinergia',
    modifierSummary: 'Gran Maestro con libro ECO y cálculo limpio sin ruido.',
  },
  {
    floor: 8,
    stratumTitle: 'Estrato 08 · Trono del Arquitecto',
    bossName: 'Arquitecto del Éter',
    faction: 'xylar',
    aiTier: 6,
    elo: 2250,
    enemyPerkCount: 3,
    enemyPerks: ['velo_soberano', 'bastion_mamposteria', 'furia_del_ultimo_bastion'],
    nodeType: 'final_boss',
    rewardSummary: 'Victoria de Incursión · Maestría Suprema',
    modifierSummary: 'Jefe Final con 3 Perks activos y Fase 2 automática bajo 50% de material.',
  },
];
