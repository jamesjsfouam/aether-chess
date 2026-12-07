import type { DeckConfig, DifficultyId, FactionId, PieceType, RelicId } from './types';

export interface TowerFloorConfig {
  floor: 1 | 2 | 3 | 4 | 5;
  title: string;
  bossName: string;
  faction: FactionId;
  difficulty: DifficultyId;
  isBossOverpowered: boolean;
  ruleSummary: string;
}

export const TOWER_FLOORS: TowerFloorConfig[] = [
  {
    floor: 1,
    title: 'Piso 1 · La Vanguardia de Hierro',
    bossName: 'Centinela Clásico',
    faction: 'classic',
    difficulty: 'lvl2',
    isBossOverpowered: false,
    ruleSummary: 'IA Clásica (Profundidad 2) con 2 peones extra desplegados en el centro (d6 y e6).',
  },
  {
    floor: 2,
    title: 'Piso 2 · Bastión Inexpugnable',
    bossName: 'Alcaide Templario',
    faction: 'medieval',
    difficulty: 'lvl4',
    isBossOverpowered: false,
    ruleSummary: 'Ejército Medieval; sus 2 Torres iniciales comienzan con Escudo de Acero activo.',
  },
  {
    floor: 3,
    title: 'Piso 3 · Colmena Abisal',
    bossName: 'Progenie del Vacío',
    faction: 'alien',
    difficulty: 'lvl5',
    isBossOverpowered: false,
    ruleSummary: 'Ejército Alienígena; cada 4 turnos engendra una espora en una casilla vacía de su mitad.',
  },
  {
    floor: 4,
    title: 'Piso 4 · Núcleo Cibernético',
    bossName: 'Director Orbital',
    faction: 'future',
    difficulty: 'lvl6',
    isBossOverpowered: false,
    ruleSummary: 'Imperio del Futuro reforzado con 2 Damas iniciales (d8 y f8).',
  },
  {
    floor: 5,
    title: 'Piso 5 · El Arquitecto Supremo',
    bossName: 'Arquitecto Supremo',
    faction: 'classic',
    difficulty: 'lvl8',
    isBossOverpowered: true,
    ruleSummary: 'Jefe Final en Modo Overpowered: 3 Damas y Fase 2 al recibir el primer Jaque Mate.',
  },
];

export interface RelicDefinition {
  id: RelicId;
  name: string;
  rarity: 'Común' | 'Rara' | 'Mítica';
  lore: string;
  effectText: string;
}

export const RELICS: Record<RelicId, RelicDefinition> = {
  fractured_chronometer: { id: 'fractured_chronometer', name: 'Cronómetro Fracturado', rarity: 'Rara', lore: 'Engranaje cuántico recuperado de Nueva Aether.', effectText: 'Reduce en 1 turno el cooldown máximo de todas tus habilidades (mínimo 1).' },
  vanguard_aegis: { id: 'vanguard_aegis', name: 'Égida de Vanguardia', rarity: 'Común', lore: 'Reliquia templaria que templa la primera línea.', effectText: 'Todos tus peones comienzan cada piso con 1 carga de Escudo.' },
  tactical_siphon: { id: 'tactical_siphon', name: 'Sifón Táctico', rarity: 'Rara', lore: 'Condensador que recicla cada baja enemiga.', effectText: 'Cada captura reduce en 1 turno el cooldown de tu Dama o Torre.' },
  cross_recruitment: { id: 'cross_recruitment', name: 'Reclutamiento Cruzado', rarity: 'Mítica', lore: 'Protocolo prohibido de sobrecarga de élite.', effectText: 'Sustituye 1 unidad por su versión OVERPOWERED sin coste extra.' },
  energy_reserve: { id: 'energy_reserve', name: 'Reserva de Energía', rarity: 'Rara', lore: 'Célula auxiliar que expande el despliegue.', effectText: 'Aumenta en +3 puntos tu presupuesto máximo y reconfigura 1 ranura.' },
  chrono_core: { id: 'chrono_core', name: 'Crono-Núcleo', rarity: 'Mítica', lore: 'Núcleo temporal de la Ciudadela Orbital.', effectText: 'Capturar en casillas centrales reduce en 1 turno los cooldowns.' },
  obsidian_plate: { id: 'obsidian_plate', name: 'Armadura de Obsidiana', rarity: 'Común', lore: 'Placa volcánica tallada en el Santuario.', effectText: 'Tu primer peón bloquea una captura menor por piso.' },
  swarm_echo: { id: 'swarm_echo', name: 'Eco del Enjambre', rarity: 'Rara', lore: 'Espora resonante de la Colmena Abisal.', effectText: 'Invoca un peón parásito al sacrificar una pieza menor.' },
  prism_lens: { id: 'prism_lens', name: 'Lente de Prisma', rarity: 'Común', lore: 'Cristal óptico de alta precisión.', effectText: 'Amplía en +1 casilla el alcance de habilidades lineales.' },
  templar_banner: { id: 'templar_banner', name: 'Estandarte Templario', rarity: 'Común', lore: 'Insignia dorada de los caballeros de hierro.', effectText: 'Tus Caballos ganan +15% de impacto visual y prioridad táctica.' },
  void_carapace: { id: 'void_carapace', name: 'Caparazón del Vacío', rarity: 'Rara', lore: 'Quitina iridiscente de las profundidades.', effectText: 'Tu Rey inicia cada piso con 1 carga de Escudo.' },
  plasma_capacitor: { id: 'plasma_capacitor', name: 'Condensador de Plasma', rarity: 'Común', lore: 'Batería de pulso electromagnético.', effectText: 'Las habilidades de Torre recargan 1 turno más rápido tras capturar.' },
  royal_decree: { id: 'royal_decree', name: 'Decreto Real', rarity: 'Mítica', lore: 'Sello imperial del Monarca Supremo.', effectText: 'El Enroque otorga Escudo de Acero temporal al Rey.' },
  neural_synapse: { id: 'neural_synapse', name: 'Sinapsis Neural', rarity: 'Rara', lore: 'Enlace psíquico directo con la mente colmena.', effectText: 'Reduce en 1 el enfriamiento de Control Mental.' },
  stellar_anvil: { id: 'stellar_anvil', name: 'Yunque Estelar', rarity: 'Mítica', lore: 'Fragmento incandescente de la Forja Estelar.', effectText: 'Tus capturas de Dama generan una onda de choque expansiva.' },
  quantum_stabilizer: { id: 'quantum_stabilizer', name: 'Estabilizador Cuántico', rarity: 'Común', lore: 'Regulador del Archivo Cuántico.', effectText: 'Evita penalizaciones de primer turno en habilidades activas.' },
  solar_crown: { id: 'solar_crown', name: 'Corona Solar', rarity: 'Mítica', lore: 'Diadema forjada en plasma dorado.', effectText: 'Tu Dama comienza cada combate con habilidad lista.' },
  abyssal_chitin: { id: 'abyssal_chitin', name: 'Quitina Abisal', rarity: 'Común', lore: 'Exoesqueleto endurecido por presión extrema.', effectText: 'Tus Alfiles resisten el primer efecto de congelación.' },
  knight_spur: { id: 'knight_spur', name: 'Espuela de Salto', rarity: 'Común', lore: 'Propulsor cinético para saltos largos.', effectText: 'Los saltos de Caballo dejan estela y generan impulso extra.' },
  bishop_incense: { id: 'bishop_incense', name: 'Incienso Inquisidor', rarity: 'Común', lore: 'Esencia sagrada del bastión medieval.', effectText: 'Las bendiciones duran +1 turno adicional.' },
  rook_bastion: { id: 'rook_bastion', name: 'Baluarte Portátil', rarity: 'Rara', lore: 'Módulo de fortificación pesada.', effectText: 'Tus Torres reciben +1 carga de Escudo en la octava fila.' },
  queen_diadem: { id: 'queen_diadem', name: 'Diadema de Singularidad', rarity: 'Mítica', lore: 'Anillo gravitacional miniaturizado.', effectText: 'Tu Dama atrae el foco táctico en cada jaque.' },
  aether_battery: { id: 'aether_battery', name: 'Batería de Éter', rarity: 'Común', lore: 'Celda estándar de energía táctica.', effectText: '+1 de presupuesto táctico al iniciar cada piso.' },
  photon_mirror: { id: 'photon_mirror', name: 'Espejo Fotónico', rarity: 'Rara', lore: 'Reflector de haces orbitales.', effectText: 'Los láseres orbitales marcan objetivos con mayor claridad.' },
  blood_forged_blade: { id: 'blood_forged_blade', name: 'Hoja Forjada', rarity: 'Rara', lore: 'Acero templado en fuego de dragón.', effectText: 'Tus capturas en jaque otorgan +1 punto de maestría.' },
  hive_pheromone: { id: 'hive_pheromone', name: 'Feromona de Colmena', rarity: 'Común', lore: 'Señal bioquímica de coordinación.', effectText: 'Las esporas eclosionan 1 turno más rápido.' },
  time_anchor: { id: 'time_anchor', name: 'Ancla Temporal', rarity: 'Rara', lore: 'Dispositivo de retorno cronológico.', effectText: 'Tus Crono-Peones conservan movilidad en finales.' },
  kinetic_coil: { id: 'kinetic_coil', name: 'Bobina Cinética', rarity: 'Común', lore: 'Acelerador magnético de impacto.', effectText: 'Incrementa el impacto de fragmentación en capturas.' },
  runic_seal: { id: 'runic_seal', name: 'Sello Rúnico', rarity: 'Común', lore: 'Grabado antiguo de protección.', effectText: 'Protege a tu pieza más valiosa en el primer intercambio.' },
  singularity_shard: { id: 'singularity_shard', name: 'Fragmento de Singularidad', rarity: 'Mítica', lore: 'Esquirla pura del núcleo del Éter.', effectText: 'Potencia todas las habilidades de facción durante la incursión.' },
};

export interface CampaignRunState {
  currentFloor: 1 | 2 | 3 | 4 | 5;
  clearedFloors: number[];
  deck: DeckConfig;
  maxBudget: number;
  relics: RelicId[];
  overpoweredSlots: Partial<Record<PieceType, boolean>>;
  pendingRelicDraft: boolean;
  selectedNodeKind?: 'standard' | 'elite' | 'sanctuary';
  stats: {
    brilliantMoves: number;
    totalKills: number;
    abilitiesUsed: number;
  };
}

const CAMPAIGN_STORAGE_KEY = 'aether_chess_campaign_run_v1';

export function saveCampaignRun(run: CampaignRunState): void {
  try {
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage errors
  }
}

export function loadCampaignRun(): CampaignRunState | null {
  try {
    const raw = localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CampaignRunState;
    if (!parsed || typeof parsed.currentFloor !== 'number' || !parsed.deck) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearCampaignRun(): void {
  try {
    localStorage.removeItem(CAMPAIGN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function pickThreeRelics(owned: RelicId[]): RelicId[] {
  const allIds = Object.keys(RELICS) as RelicId[];
  const unowned = allIds.filter((id) => !owned.includes(id));
  const pool = unowned.length >= 3 ? [...unowned] : [...allIds];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}
