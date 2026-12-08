import type { SurvivingRoster } from '../game/perksEngine';
import type { ArenaEnvironmentId, DeckConfig, DifficultyId, FactionId, PieceType, RelicId } from './types';

// The playable tower and its 3D progression map both contain eight strata.
export const TOWER_FLOOR_COUNT = 8;
export type TowerFloor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface TowerFloorConfig {
  floor: TowerFloor;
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
  { floor: 5, title: 'La costura del tiempo', bossName: 'Vigía de Cuarzo', faction: 'future', difficulty: 'lvl5', isBossOverpowered: false, ruleSummary: 'Combate de maniobra con el Imperio del Futuro.' },
  { floor: 6, title: 'Puertas de la Forja', bossName: 'Guardiana de la Brasa', faction: 'medieval', difficulty: 'lvl6', isBossOverpowered: false, ruleSummary: 'La campeona del Reino disputa cada columna abierta.' },
  { floor: 7, title: 'Las cámaras del eco', bossName: 'Capataz de Quitina', faction: 'alien', difficulty: 'lvl6', isBossOverpowered: false, ruleSummary: 'La Colmena presiona el centro y castiga la falta de desarrollo.' },
  { floor: 8, title: 'Piso 8 · Trono del Arquitecto', bossName: 'Arquitecto del Éter', faction: 'alien', difficulty: 'lvl8', isBossOverpowered: true, ruleSummary: 'Jefe final del recorrido; en modo infinito, cada ciclo aumenta la presión de la IA.' },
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
  currentFloor: number;
  runMode?: 'campaign' | 'infinite';
  seed?: string;
  survivingRoster?: SurvivingRoster;
  draftReroll?: number;
  clearedFloors: number[];
  deck: DeckConfig;
  maxBudget: number;
  relics: RelicId[];
  overpoweredSlots: Partial<Record<PieceType, boolean>>;
  pendingRelicDraft: boolean;
  activePerks?: Record<string, number>;
  perkRerollsRemaining?: number;
  masteryPoints?: number;
  selectedNodeKind?: 'standard' | 'elite' | 'sanctuary';
  stats: {
    brilliantMoves: number;
    totalKills: number;
    abilitiesUsed: number;
  };
}

export function createCampaignRun(deck: DeckConfig, runMode: 'campaign' | 'infinite' = 'campaign'): CampaignRunState {
  const seed = `AC-${Math.floor(Math.random() * 100000).toString().padStart(5, '0')}`;
  return {
    currentFloor: 1,
    runMode,
    clearedFloors: [],
    seed,
    deck,
    maxBudget: 15,
    relics: [],
    overpoweredSlots: {},
    pendingRelicDraft: false,
    stats: { brilliantMoves: 0, totalKills: 0, abilitiesUsed: 0 },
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
    if (!parsed || !Number.isInteger(parsed.currentFloor) || parsed.currentFloor < 1 || !parsed.deck) return null;
    if (parsed.runMode !== 'infinite') {
      parsed.runMode = 'campaign';
      parsed.currentFloor = Math.min(TOWER_FLOOR_COUNT, parsed.currentFloor);
    }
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
  const allIds: RelicId[] = ['fractured_chronometer', 'vanguard_aegis', 'tactical_siphon', 'cross_recruitment', 'energy_reserve'];
  const unowned = allIds.filter((id) => !owned.includes(id));
  const pool = unowned.length >= 3 ? [...unowned] : [...allIds];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

const STORY_ROLES = ['p', 'n', 'b', 'r', 'q', 'k'] as const;

type StoryFaction = Exclude<FactionId, 'classic'>;

export interface MissionUnitDossier {
  unitName: string;
  codename: string;
  history: string;
  tacticalSummary: string;
  synergyTip: string;
}

export interface MissionDialogues {
  onMatchStart: string;
  onPlayerAbilityUsed: string;
  onFirstMajorCapture: string;
  onEnemyInCheck: string;
  onVictory: string;
  onDefeat: string;
}

interface MissionText {
  title: string;
  subtitle: string;
  unitLore: string;
  briefing: string;
  prologue: readonly [string, string, string];
  unitDossier: MissionUnitDossier;
  enemy: string;
  dialogues: MissionDialogues;
}

interface StoryChapter {
  faction: StoryFaction;
  title: string;
  motto: string;
  synopsis: string;
  rival: StoryFaction;
  arena: ArenaEnvironmentId;
  midArena: ArenaEnvironmentId;
  finaleArena: ArenaEnvironmentId;
  missions: readonly MissionText[];
}

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    faction: 'future',
    title: 'Protocolo Horizonte',
    motto: 'Orden geométrico sobre la entropía.',
    rival: 'medieval',
    arena: 'orbital',
    midArena: 'quantum',
    finaleArena: 'obsidian',
    synopsis:
      'Una fractura temporal divide El Tablero de Éter en seis líneas incompatibles. AURELIA autoriza el despliegue escalonado del Protocolo Horizonte para estabilizar el nexo frente a los Reinos de Valdris.',
    missions: [
      {
        title: 'La Primera Chispa',
        subtitle: 'Sector Perimetral Alpha · Ciudadela Orbital',
        unitLore:
          'Los Centinelas Vanguardia (Recon-01) fueron los primeros en regresar de la falla con núcleos pectoral cian capaces de revertir pasos temporales.',
        briefing:
          'Despliega tu vanguardia convencional y utiliza el Paso Crono de los peones para controlar el centro sin quedar expuesto.',
        prologue: [
          'En el sector perimetral de El Tablero de Éter, los sensores de Aethelgard-9 detectaron la primera distorsión entrópica proveniente de la Corona Rota.',
          'El Protocolo de Simetría impide desplegar la flota pesada de golpe; solo las unidades de reconocimiento ligero pueden cruzar el umbral inicial sin colapsar la métrica local.',
          'El Alto Mando de AURELIA autoriza la activación de la Unidad Recon-01: los Crono-Peones, cuya matriz pectoral cian permite retroceder un paso en el tiempo para sostener el frente.',
        ],
        unitDossier: {
          unitName: 'Centinela Vanguardia',
          codename: 'Unidad Recon-01',
          history:
            'Infantería autónoma de titanio-grafito diseñada para triangular coordenadas orbitales bajo fuego intenso.',
          tacticalSummary:
            'Paso Crono (Pasiva): Puede retroceder 1 casilla en vertical sin capturar y obtiene 1 carga de escudo de fase.',
          synergyTip:
            'Avanza dos peones en pareja para disputar el centro; si uno queda atacado, repliega con Paso Crono manteniendo la cadena.',
        },
        enemy: 'Vigía del Cordón',
        dialogues: {
          onMatchStart: 'Esta puerta se cerró hace tres inviernos. Ningún autómata cruzará el umbral.',
          onPlayerAbilityUsed: 'Están retrocediendo sobre sus propias huellas... esa anomalía no estaba en los mapas.',
          onFirstMajorCapture: 'Habéis encontrado una brecha en nuestra primera línea.',
          onEnemyInCheck: 'Guardias, cerrad el acceso al trono. No daré la orden de retirada.',
          onVictory: 'El perímetro ha caído. La red de sensores de AURELIA ya ilumina el siguiente sector.',
          onDefeat: 'La entropía selló el corredor antes de completar la triangulación.',
        },
      },
      {
        title: 'Maniobra de Flanco',
        subtitle: 'Corredor Gravitacional · Órbita Baja',
        unitLore:
          'El Interceptor Warp (Salto-V) pliega el espacio local mediante estabilizadores gravitacionales para sortear líneas defensivas cerradas.',
        briefing:
          'Combina la red de Crono-Peones con el salto de fase y pulso EMP del Caballo Warp para desarticular la vanguardia enemiga.',
        prologue: [
          'Superado el primer cordón, las murallas de acero estelar de Valdris bloquean el corredor gravitacional hacia los Nodos Primordiales.',
          'Los vehículos convencionales quedarían atrapados frente a las picas medievales. AURELIA libera los planos de curvatura de la Unidad Salto-V.',
          'Equipados con núcleos warp en el torso y visor óptico cian, los Caballos Warp saltan sobre líneas cerradas y congelan piezas adyacentes al aterrizar.',
        ],
        unitDossier: {
          unitName: 'Interceptor Warp',
          codename: 'Unidad Salto-V',
          history:
            'Chasis cinético ligero sin extremidades tradicionales, nacido para rescates en campos de escombros orbitales.',
          tacticalSummary:
            'Salto Warp EMP: Ejecuta saltos tácticos en L y emite una descarga electromagnética que inmoviliza amenazas cercanas.',
          synergyTip:
            'Usa a los Crono-Peones para fijar los peones rivales y lanza al Caballo Warp detrás de su estructura defensiva.',
        },
        enemy: 'Mariscal de la Puerta',
        dialogues: {
          onMatchStart: 'Mi línea no ha perdido un solo paso desde el Cataclismo. Adelante, máquinas.',
          onPlayerAbilityUsed: '¡Ha desaparecido del aire y golpeado desde la retaguardia! Cubrid los flancos.',
          onFirstMajorCapture: 'Habéis quebrado la escolta del bastión.',
          onEnemyInCheck: 'El patio sigue bajo nuestro mando. Reagrupaos junto al estandarte.',
          onVictory: 'Corredor asegurado. Los estabilizadores de Salto-V abren paso hacia la cámara óptica.',
          onDefeat: 'La falange de Valdris resistió el asalto relámpago.',
        },
      },
      {
        title: 'Vectores de Poder',
        subtitle: 'Cámara de Refracción · Archivo Cuántico',
        unitLore:
          'El Alfil Prisma (Óptica-IX) suspende un cristal refractario entre dos agujas magnéticas para proyectar haces láser diagonales.',
        briefing:
          'Abre diagonales limpias y activa Refracción Prismática para atravesar defensores y castigar la retaguardia rival.',
        prologue: [
          'Dentro del Archivo Cuántico, los escudos reflectantes de Valdris desvían los ataques frontales de nuestra vanguardia.',
          'Para cortar las líneas de suministro diagonales, AURELIA autoriza el despliegue de la Unidad Óptica-IX: el Alfil Prisma.',
          'Su cristal central canaliza energía de punto cero en haces coherentes capaces de doblar su trayectoria sobre objetivos bloqueados.',
        ],
        unitDossier: {
          unitName: 'Alfil Prisma',
          codename: 'Unidad Óptica-IX',
          history:
            'Unidad de artillería óptica calibrada para operar en cámaras de espejos cuánticos sin pérdida de potencia.',
          tacticalSummary:
            'Refracción Prismática: Proyecta un rayo coherente diagonal con capacidad de rebote o penetración táctica.',
          synergyTip:
            'Mientras el Caballo Warp distrae un flanco, alinea el Alfil Prisma sobre la diagonal mayor del Rey enemigo.',
        },
        enemy: 'Custodia del Reflejo',
        dialogues: {
          onMatchStart: 'Aquí todo rayo devuelve una deuda. Vuestros sensores se cegarán en esta cámara.',
          onPlayerAbilityUsed: '¡La señal atravesó el espejo! Sus haces ignoran nuestra cobertura.',
          onFirstMajorCapture: 'Habéis quebrado uno de los pilares de la custodia.',
          onEnemyInCheck: 'Sellad la cámara del archivo. No dejéis que el prisma apunte al soberano.',
          onVictory: 'Vectores calibrados. La red óptica ya enlaza directamente con nuestra artillería orbital.',
          onDefeat: 'Los espejos de Valdris dispersaron el haz antes de fijar al objetivo.',
        },
      },
      {
        title: 'Muros Inquebrantables',
        subtitle: 'Plataforma de Asedio · Ciudadela Orbital',
        unitLore:
          'El Bastión Aegis (Monolito-IV) despliega emisores hexagonales en sus flancos y fija columnas enteras bajo fuego láser orbital.',
        briefing:
          'Fija una columna abierta con la Torre Láser Orbital y coordina con el Alfil Prisma para atrapar al defensor.',
        prologue: [
          'A medio camino del santuario real, las líneas enemigas se atrincheran tras columnas fortificadas imposibles de romper con piezas menores.',
          'Es momento de desplegar el blindaje pesado de la Unidad Monolito-IV: la Torre Láser Orbital.',
          'Sus cuatro aletas hidráulicas anclan la plataforma mientras el núcleo superior marca columnas enteras para el impacto orbital.',
        ],
        unitDossier: {
          unitName: 'Bastión Aegis',
          codename: 'Unidad Monolito-IV',
          history:
            'Fortaleza móvil de contención diseñada originalmente para proteger reactores de punto cero en Aethelgard-9.',
          tacticalSummary:
            'Láser Orbital: Bloquea una línea ortogonal telegrapheada que desintegra objetivos enemigos al detonar.',
          synergyTip:
            'Combina el láser de la Torre en la columna abierta con un jaque lateral del Caballo Warp para impedir la huida.',
        },
        enemy: 'Capitán del Umbral',
        dialogues: {
          onMatchStart: 'La pista se sostiene mientras yo esté aquí. Ninguna torre móvil moverá este umbral.',
          onPlayerAbilityUsed: 'Alerta de bombardeo orbital en la columna... ¡apartad las tropas de esa línea!',
          onFirstMajorCapture: 'Una de mis rutas de salida ha caído bajo vuestro fuego.',
          onEnemyInCheck: 'Abortad el traslado, defended el trono a toda costa.',
          onVictory: 'Umbral despejado. Solo queda la guardia personal antes del núcleo del santuario.',
          onDefeat: 'El bombardeo no bastó para derribar las murallas del umbral.',
        },
      },
      {
        title: 'La Heraldo Suprema',
        subtitle: 'Antecámara del Nexo · Archivo Cuántico',
        unitLore:
          'La Ejecutora Singularidad (Valkiria-0) porta un halo dorsal fragmentado y núcleo de antimateria para alterar la gravedad del tablero.',
        briefing:
          'Usa el Pulso de Singularidad de la Dama junto al fuego cruzado de Torre y Alfil para fracturar la guardia real.',
        prologue: [
          'Las lecturas de energía indican que el comandante rival concentra todas sus reservas ante la puerta del Nodo Primordial.',
          'AURELIA desbloquea el protocolo ofensivo supremo: la Unidad Valkiria-0, obra maestra de la ingeniería de antimateria.',
          'Con su anillo orbital dorado y núcleo gravitacional, la Dama Singularidad manipula la posición de las piezas cercanas en un instante.',
        ],
        unitDossier: {
          unitName: 'Ejecutora Singularidad',
          codename: 'Unidad Valkiria-0',
          history:
            'Prototipo único construido alrededor de un micro-agujero negro estabilizado; su mera presencia curva la luz ambiental.',
          tacticalSummary:
            'Pulso de Singularidad: Genera un vórtice gravitacional que desplaza o castiga piezas enemigas en su radio.',
          synergyTip:
            'Usa el Pulso de Singularidad para atraer defensores hacia la línea del Láser Orbital de tu Torre.',
        },
        enemy: 'Regente de la Frontera',
        dialogues: {
          onMatchStart: 'Contendré la tormenta en este patio aunque tenga que fundir mi propia armadura.',
          onPlayerAbilityUsed: 'La gravedad misma se dobla ante esa Dama... ¡mantened la formación!',
          onFirstMajorCapture: 'Habéis roto la formación de hierro.',
          onEnemyInCheck: 'Si cedo, no quedará frontera para proteger a los nuestros.',
          onVictory: 'La antecámara está libre. El Núcleo Soberano desciende para el duelo definitivo.',
          onDefeat: 'La Regente resistió la singularidad y cerró la antecámara.',
        },
      },
      {
        title: 'Soberanía Total',
        subtitle: 'Santuario de Obsidiana · Duelo de Comandantes',
        unitLore:
          'El Núcleo Soberano (Arquitecto Prime) integra tres anillos giroscópicos concéntricos que despliegan la Matriz de Defensa absoluta.',
        briefing:
          'Comanda el ejército completo del Imperio del Futuro y derrota a la Mariscal Sideria en el Santuario de Obsidiana.',
        prologue: [
          'Has alcanzado el Santuario de Obsidiana, donde la Mariscal Sideria del Reino Medieval custodia el primer Nodo Primordial.',
          'Por primera vez en la campaña, el Protocolo de Simetría permite el despliegue íntegro de las 6 unidades del Protocolo Horizonte.',
          'El Arquitecto Prime entra en el tablero para dirigir la Matriz de Defensa y sellar la victoria de AURELIA.',
        ],
        unitDossier: {
          unitName: 'Núcleo Soberano',
          codename: 'Arquitecto Prime',
          history:
            'Nodo móvil de mando que alberga una fracción consciente de AURELIA dentro de tres anillos giroscópicos cian.',
          tacticalSummary:
            'Matriz de Defensa: Levanta barreras tácticas que protegen al Rey y bloquean líneas de jaque críticas.',
          synergyTip:
            'Reserva la Matriz de Defensa para neutralizar el contraataque enemigo mientras Dama y Torre ejecutan el mate.',
        },
        enemy: 'Mariscal Sideria',
        dialogues: {
          onMatchStart: 'La frontera protege a quienes dejasteis atrás. Demuestra si tu orden merece este Nodo.',
          onPlayerAbilityUsed: 'Una matriz impenetrable... ahora entiendo por qué cruzasteis la falla.',
          onFirstMajorCapture: 'Mi guardia cae, pero nuestro juramento sigue en pie.',
          onEnemyInCheck: 'Abrid el corredor si caigo. Aún quedan civiles al otro lado.',
          onVictory: 'Nodo Primordial estabilizado. Capítulo I completado: el Protocolo Horizonte prevalece.',
          onDefeat: 'La Mariscal Sideria protegió el santuario. Reagrupa la flota e inténtalo de nuevo.',
        },
      },
    ],
  },
  {
    faction: 'medieval',
    title: 'Juramento de Hierro y Ceniza',
    motto: 'Voluntad templada en acero estelar.',
    rival: 'alien',
    arena: 'obsidian',
    midArena: 'forge',
    finaleArena: 'hive',
    synopsis:
      'La ceniza de la Forja guarda las voces de Valdris. Cuando la Mente Colmena de Xylar intenta asimilar el santuario, el Rey Aldric reúne a sus órdenes paso a paso.',
    missions: [
      {
        title: 'La Primera Chispa',
        subtitle: 'Muralla Exterior · Santuario de Obsidiana',
        unitLore:
          'Los Escuderos de la Guardia portan pavés frontal de acero estelar con el blasón de Valdris para resistir el primer impacto.',
        briefing:
          'Mantén la línea frontal usando el Escudo de Acero de los peones para absorber el primer intento de captura.',
        prologue: [
          'Las antorchas del Santuario de Obsidiana titilan ante un murmullo subterráneo: las esporas de Xylar están emergiendo bajo las losas antiguas.',
          'El Rey Aldric ordena contener la brecha antes de que la colmena alcance la armería real.',
          'Los primeros en responder al toque de corneta son los Escuderos de la Guardia, armados con escudos forjados en acero meteorítico.',
        ],
        unitDossier: {
          unitName: 'Escudero de la Guardia',
          codename: 'Vanguardia del Juramento',
          history:
            'Infantería pesada cuyos escudos llevan grabados los nombres de quienes cayeron en el Cataclismo de la Corona Rota.',
          tacticalSummary:
            'Escudo de Acero (Pasiva): La primera vez que una pieza rival intenta capturar al peón, rebota y el escudo se rompe.',
          synergyTip:
            'Coloca dos Escuderos en casillas centrales clave para forzar al rival a gastar dos tiempos si desea abrir la posición.',
        },
        enemy: 'Eco de la Caldera',
        dialogues: {
          onMatchStart: 'Hemos oído esos nombres antes. Pronto vuestro acero será quitina nuestra.',
          onPlayerAbilityUsed: '¡Nuestras garras rebotaron contra su escudo dorado! Reforzad el ataque.',
          onFirstMajorCapture: 'Ese silencio no estaba en el pacto de la colmena.',
          onEnemyInCheck: 'No nos quitéis la última voz del nido.',
          onVictory: 'La muralla exterior resiste. Las caballerizas de hierro abren sus portones.',
          onDefeat: 'La vanguardia fue superada por la marea larvaria.',
        },
      },
      {
        title: 'Maniobra de Flanco',
        subtitle: 'Calzada de Ceniza · Santuario de Obsidiana',
        unitLore:
          'El Paladín de Carga (Orden del Grifo de Hierro) viste testera dorada y ejecuta un paso templario adicional tras golpear.',
        briefing:
          'Aprovecha el Paso Templario del Caballo tras capturar o avanzar para encadenar amenazas dobles en el mismo flanco.',
        prologue: [
          'La infestación avanza por los flancos de la Calzada de Ceniza buscando rodear a nuestros escuderos.',
          'La Orden del Grifo de Hierro recibe autorización para cabalgar fuera de la fortaleza.',
          'Con sus gualdrapas heráldicas y testera afilada, el Caballo Templario rompe líneas enemigas y reposiciona tras cada carga.',
        ],
        unitDossier: {
          unitName: 'Paladín de Carga',
          codename: 'Orden del Grifo de Hierro',
          history:
            'Caballeros juramentados que templan sus monturas con ceniza sagrada para no vacilar ante horrores abisales.',
          tacticalSummary:
            'Paso Templario: Tras ejecutar su salto en L, puede realizar 1 paso ortogonal táctico adicional.',
          synergyTip:
            'Apoya la carga del Paladín sobre las casillas protegidas por los Escuderos de la Guardia.',
        },
        enemy: 'Guardia de Quitina',
        dialogues: {
          onMatchStart: 'Cada pisada de vuestro hierro revela vuestro flanco a la colmena.',
          onPlayerAbilityUsed: '¡No contábamos con un segundo paso tras la carga! Cerrad las filas.',
          onFirstMajorCapture: 'La coraza ha cedido ante el acero estelar.',
          onEnemyInCheck: 'Retened la entrada a la crisálida a toda costa.',
          onVictory: 'Flanco purgado. El cónclave de la llama se suma a la marcha.',
          onDefeat: 'Los acechadores de Xylar interceptaron la carga de caballería.',
        },
      },
      {
        title: 'Vectores de Poder',
        subtitle: 'Atrio de la Forja · Forja Estelar',
        unitLore:
          'El Inquisidor Solar (Cónclave de la Llama Eterna) porta mitra gótica y báculo con gema ámbar para bendecir a sus aliados.',
        briefing:
          'Usa la Bendición del Alfil Inquisidor para volver inmune a una pieza clave en territorio hostil.',
        prologue: [
          'Dentro de la Forja Estelar, las esporas psíquicas oscurecen las diagonales y amenazan con corromper a nuestros paladines.',
          'El Cónclave de la Llama Eterna envía a sus Inquisidores Solares para consagrar el campo de batalla.',
          'Su báculo reliquia proyecta fuego ámbar que otorga inmunidad temporal a los campeones de Valdris.',
        ],
        unitDossier: {
          unitName: 'Inquisidor Solar',
          codename: 'Cónclave de la Llama Eterna',
          history:
            'Clérigos-guerreros que custodian la llama primordial capaz de purificar cualquier corrupción orgánica.',
          tacticalSummary:
            'Bendición Solar: Otorga inmunidad temporal a una pieza aliada para sostener diagonales o ataques decisivos.',
          synergyTip:
            'Bendice al Caballo Templario antes de lanzarlo al corazón del campamento enemigo.',
        },
        enemy: 'Voz del Coro',
        dialogues: {
          onMatchStart: 'Vuestros rezos encuentran eco aquí, pero la mente colmena nunca duerme.',
          onPlayerAbilityUsed: '¡Esa luz ámbar quema nuestras esporas! No podemos tocar a su campeón.',
          onFirstMajorCapture: 'Una parte del coro sináptico se ha apagado.',
          onEnemyInCheck: 'Escuchad la colmena antes de dar el golpe final.',
          onVictory: 'Las diagonales arden con fuego consagrado. Llegan los ingenieros de asedio.',
          onDefeat: 'La penumbra del coro apagó la llama del cónclave.',
        },
      },
      {
        title: 'Muros Inquebrantables',
        subtitle: 'Crisol de Hierro · Forja Estelar',
        unitLore:
          'El Torreón de Asedio (Baluarte de Valdris) combina mampostería reforzada y rastrillo de oro viejo para anclar columnas enteras.',
        briefing:
          'Despliega la Torre Baluarte con armadura reforzada para dominar las columnas abiertas y frenar la infestación.',
        prologue: [
          'Ante los hornos centrales de la Forja Estelar, los colosos de Xylar intentan aplastar nuestra línea de suministros.',
          'Los maestros constructores despliegan el Torreón de Asedio: torres blindadas de hierro forjado y almenas doradas.',
          'Su blindaje de bastión resiste asaltos directos mientras corta la retirada del enemigo.',
        ],
        unitDossier: {
          unitName: 'Torreón de Asedio',
          codename: 'Baluarte de Valdris',
          history:
            'Estructuras móviles heredadas de los antiguos sitios contra los titanes de ceniza.',
          tacticalSummary:
            'Armadura de Bastión: Refuerza la resistencia de la Torre y consolida columnas abiertas con inmunidad táctica.',
          synergyTip:
            'Ancla la Torre Baluarte en una columna abierta y protégela con una Bendición del Inquisidor Solar.',
        },
        enemy: 'Alcaide Muda',
        dialogues: {
          onMatchStart: 'Mis muros orgánicos cambian con cada amanecer. Vuestra piedra se quebrará.',
          onPlayerAbilityUsed: 'La torre ha echado raíces de hierro... no podemos perforar su flanco.',
          onFirstMajorCapture: 'Habéis derribado una de las cámaras de incubación.',
          onEnemyInCheck: 'Sostened el arco interior, que no avance el baluarte.',
          onVictory: 'El Crisol es nuestro. La campeona suprema de la corona entra en liza.',
          onDefeat: 'La marea quitinosa rodeó los contrafuertes del torreón.',
        },
      },
      {
        title: 'La Heraldo Suprema',
        subtitle: 'Puerta del Nido · Nido Alien',
        unitLore:
          'La Comandante Valquiria lleva armadura alada y mandoble de acero estelar para ejecutar Cargas Heroicas devastadoras.',
        briefing:
          'Desata la Carga Heroica de la Dama Valquiria para romper las defensas biológicas antes de que eclosionen.',
        prologue: [
          'Con la Forja asegurada, el ejército de Valdris desciende hacia la boca del Nido Alienígena.',
          'Al frente cabalga la Comandante Valquiria, Dama de la Espada Radiante, cuya hoja de acero estelar corta la quitina como pergamino.',
          'Su Carga Heroica le permite atravesar el tablero con ímpetu imparable.',
        ],
        unitDossier: {
          unitName: 'Comandante Valquiria',
          codename: 'Dama de la Espada Radiante',
          history:
            'Campeona invicta de las siete casas de Valdris tras el Cataclismo de la Corona Rota.',
          tacticalSummary:
            'Carga Heroica: Potencia el avance y la capacidad de ruptura de la Dama en un golpe decisivo.',
          synergyTip:
            'Usa la Torre Baluarte para cortar la columna de escape del Rey rival antes de lanzar la Carga Heroica.',
        },
        enemy: 'Custodio del Horno',
        dialogues: {
          onMatchStart: 'También nosotros custodiamos la memoria de la ceniza. No pasaréis de esta puerta.',
          onPlayerAbilityUsed: '¡Ese mandoble radiante parte la coraza de nuestros guardianes!',
          onFirstMajorCapture: 'Esa pieza guardaba nuestra tregua ancestral.',
          onEnemyInCheck: 'Cerrad las compuertas del nido... ¡la Valquiria está sobre nosotros!',
          onVictory: 'Las puertas del nido han caído. El Rey Aldric reclama el duelo final.',
          onDefeat: 'La Valquiria quedó atrapada entre esporas antes de cerrar el golpe.',
        },
      },
      {
        title: 'Soberanía Total',
        subtitle: 'Cámara de la Colmena · Nido Alien',
        unitLore:
          'El Alto Soberano (Rey Aldric de Valdris) porta la Corona de Ceniza y convoca refuerzos mediante Llamada a las Armas.',
        briefing:
          'Dirige al ejército medieval completo y derrota a la Regente Umbral invocando refuerzos en el momento justo.',
        prologue: [
          'En el corazón bioluminiscente del Nido Alien, la Regente Umbral protege el segundo Nodo Primordial.',
          'El Rey Aldric de Valdris toma el mando directo con toda la fuerza del Juramento de Hierro y Ceniza.',
          'Cuando el duelo alcance su clímax, su Cetro del Juramento podrá invocar un Escudero adicional junto al trono.',
        ],
        unitDossier: {
          unitName: 'Alto Soberano',
          codename: 'Rey Aldric de Valdris',
          history:
            'Último monarca heredero de la Corona Rota, cuya voluntad mantiene encendida la llama de Valdris.',
          tacticalSummary:
            'Llamada a las Armas: Invoca un peón aliado en una casilla libre adyacente para sellar defensas o rematar.',
          synergyTip:
            'Reserva Llamada a las Armas para cubrir una casilla crítica mientras la Dama Valquiria cierra el mate.',
        },
        enemy: 'Regente Umbral',
        dialogues: {
          onMatchStart: 'La memoria de Xylar no reconoce vuestro blasón, Rey Aldric. Aquí seréis asimilados.',
          onPlayerAbilityUsed: '¡Ha convocado un nuevo escudero de la nada! La voluntad de ese rey es férrea.',
          onFirstMajorCapture: 'Ya conozco el precio de ese juramento de hierro.',
          onEnemyInCheck: 'Llevaos las voces de la ceniza... pero dejadnos escuchar el nido.',
          onVictory: 'Segundo Nodo Primordial consagrado. Capítulo II completado: Valdris prevalece.',
          onDefeat: 'La Regente Umbral impuso el silencio de la colmena sobre el Rey Aldric.',
        },
      },
    ],
  },
  {
    faction: 'alien',
    title: 'La Mente Colmena de Xylar',
    motto: 'Todo mundo será asimilado en el enjambre.',
    rival: 'future',
    arena: 'hive',
    midArena: 'orbital',
    finaleArena: 'quantum',
    synopsis:
      'Xylar despierta frente al reinicio del Archivo Cuántico. Desde el fondo abisal hasta el núcleo de AURELIA, el superorganismo evoluciona pieza a pieza para sobrevivir.',
    missions: [
      {
        title: 'La Primera Chispa',
        subtitle: 'Fosa Bioluminiscente · Nido Alien',
        unitLore:
          'El Zángano Larvario (Prole de Asimilación) absorbe el código genético de cada pieza menor que devora para mutar.',
        briefing:
          'Despliega tu prole larvaria y utiliza la Mutación Parásita para adaptar tus peones tras capturar.',
        prologue: [
          'En las fosas abisales de El Tablero de Éter, la Mente Colmena detecta las sondas de borrado enviadas por AURELIA.',
          'El Protocolo de Simetría restringe inicialmente la biomasa disponible; solo las larvas más rápidas pueden emerger a la superficie.',
          'Los Peones Parásitos inician la asimilación: su aguijón frontal y bio-vesículas verdes transforman cada baja en evolución directa.',
        ],
        unitDossier: {
          unitName: 'Zángano Larvario',
          codename: 'Prole de Asimilación',
          history:
            'Primera casta de Xylar, capaz de reescribir su propio exoesqueleto al ingerir materia rival.',
          tacticalSummary:
            'Mutación Parásita (Pasiva): Potencia la evolución del peón al capturar y prepara el terreno biológico.',
          synergyTip:
            'Busca intercambios en el centro donde tus Peones Parásitos puedan mutar y abrir nuevas líneas.',
        },
        enemy: 'Técnica del Reinicio',
        dialogues: {
          onMatchStart: 'El espécimen ha atravesado el sello de contención. Iniciando protocolo de purga.',
          onPlayerAbilityUsed: '¡La muestra ha mutado tras la captura! Recalculando parámetros.',
          onFirstMajorCapture: 'Pérdida de unidad registrada en el perímetro.',
          onEnemyInCheck: 'Aislad el registro, el núcleo de mando está expuesto.',
          onVictory: 'Sello superado. La biomasa asciende hacia los conductos de salto.',
          onDefeat: 'La purga de contención neutralizó a la primera prole.',
        },
      },
      {
        title: 'Maniobra de Flanco',
        subtitle: 'Túneles Sinápticos · Nido Alien',
        unitLore:
          'El Acechador Fase (Depredador Sináptico) alterna entre salto en L y movimiento diagonal gracias a su modo Cambiaformas.',
        briefing:
          'Activa Cambiaformas en el Caballo Alienígena para alternar su firma de movimiento y sorprender la defensa.',
        prologue: [
          'Las patrullas predictivas del Imperio del Futuro mapean cada salto convencional desde el Nido Alien.',
          'Para burlar sus algoritmos, Xylar despierta a los Acechadores Fase: depredadores de nodos dorsales violeta y verde.',
          'Al activar Cambiaformas, estas criaturas cambian su anatomía de salto por vectores diagonales impredecibles.',
        ],
        unitDossier: {
          unitName: 'Acechador Fase',
          codename: 'Depredador Sináptico',
          history:
            'Cazadores nocturnos de Xylar cuyas glándulas bio-eléctricas alteran su propia densidad sináptica.',
          tacticalSummary:
            'Cambiaformas: Alterna el patrón de movimiento entre salto en L y desplazamiento diagonal de Alfil.',
          synergyTip:
            'Activa Cambiaformas cuando el tablero se abra y necesites proyectar presión diagonal inesperada.',
        },
        enemy: 'Cazador de Firmas',
        dialogues: {
          onMatchStart: 'Ya tengo vuestra trayectoria predictiva al 99.4%. No tenéis escapatoria.',
          onPlayerAbilityUsed: '¡Anomalía! Mi predicción no reconoce esa firma diagonal en un caballo.',
          onFirstMajorCapture: 'Habéis eludido los sensores de flanco.',
          onEnemyInCheck: 'Recalculad la defensa desde el centro de inmediato.',
          onVictory: 'Sensores burlados. Los oráculos psíquicos despiertan en la colmena.',
          onDefeat: 'El algoritmo predictivo cerró todas las rutas del acechador.',
        },
      },
      {
        title: 'Vectores de Poder',
        subtitle: 'Anillo Exterior · Ciudadela Orbital',
        unitLore:
          'El Tejedor Psíquico (Oráculo de Esporas) proyecta descargas sinápticas capaces de tomar el control mental de peones rivales.',
        briefing:
          'Utiliza el Control Mental del Alfil Psíquico para volver a la infantería enemiga contra su propio bando.',
        prologue: [
          'La colmena ha alcanzado el anillo exterior de la Ciudadela Orbital, donde escuadrones de Centinelas vigilan los accesos.',
          'La fuerza bruta alertaría a toda la flota; Xylar libera al Tejedor Psíquico para infiltrarse en sus redes.',
          'Coronado por un cristal violeta entre costillas quitinosas, este Alfil toma el control mental de los peones enemigos.',
        ],
        unitDossier: {
          unitName: 'Tejedor Psíquico',
          codename: 'Oráculo de Esporas',
          history:
            'Conductos telepáticos flotantes que traducen la voluntad de Xylar en impulsos bio-eléctricos.',
          tacticalSummary:
            'Control Mental: Toma el mando de un peón enemigo para moverlo a conveniencia de la Colmena.',
          synergyTip:
            'Desvía un peón enemigo que bloqueaba tu diagonal para abrir paso directo al Acechador Fase.',
        },
        enemy: 'Analista de Contención',
        dialogues: {
          onMatchStart: 'El pensamiento ajeno no cruza este cortafuegos neuronal.',
          onPlayerAbilityUsed: '¡La patrulla se ha vuelto contra su propia ruta! Interceptad al oráculo.',
          onFirstMajorCapture: 'Cortafuegos comprometido en el sector diagonal.',
          onEnemyInCheck: 'Desconectad el enlace del comandante antes de la asimilación.',
          onVictory: 'Red infiltrada. Es hora de sembrar nidos permanentes en la plataforma.',
          onDefeat: 'El cortafuegos bloqueó el enlace sináptico del Tejedor.',
        },
      },
      {
        title: 'Muros Inquebrantables',
        subtitle: 'Bahía de Reactores · Ciudadela Orbital',
        unitLore:
          'El Coloso Quitinoso (Behemoth de Coraza) ancla sus costillas óseas al suelo para generar Nidos de Esporas vivos.',
        briefing:
          'Establece un Nido de Esporas con la Torre Alienígena para convertir casillas vacías en refuerzos del enjambre.',
        prologue: [
          'En la bahía de reactores orbitales, el Imperio intenta rodear nuestras fuerzas con fuego cruzado.',
          'Xylar responde con los Colosos Quitinosos: fortalezas vivientes recubiertas de placas óseas y cuatro nervaduras bioluminiscentes.',
          'Al arraigarse, estas Torres implantan huevos de esporas que eclosionan en nuevos peones tras pocos turnos.',
        ],
        unitDossier: {
          unitName: 'Coloso Quitinoso',
          codename: 'Behemoth de Coraza',
          history:
            'Organismos de asedio capaces de convertir metal frío en sustrato fértil para la prole de Xylar.',
          tacticalSummary:
            'Nido de Esporas: Implanta huevos bio-orgánicos en el tablero que eclosionan generando refuerzos.',
          synergyTip:
            'Planta esporas en casillas protegidas mientras el Tejedor Psíquico distrae a las piezas mayores rivales.',
        },
        enemy: 'Celador de Semillas',
        dialogues: {
          onMatchStart: 'Ese crecimiento orgánico no consta en el plano de la estación. Esterilizad la bahía.',
          onPlayerAbilityUsed: '¡Una espora alcanzó el corredor de energía! Contened la eclosión.',
          onFirstMajorCapture: 'Habéis consumido uno de los nodos de contención.',
          onEnemyInCheck: 'Proteged el tablero de control de la bahía.',
          onVictory: 'Bahía infestada. La Reina Matriarca desciende para reclamar el Archivo.',
          onDefeat: 'Los esterilizadores limpiaron el nido antes de su eclosión.',
        },
      },
      {
        title: 'La Heraldo Suprema',
        subtitle: 'Bóveda de Datos · Archivo Cuántico',
        unitLore:
          'La Reina Matriarca (Ápex de la Colmena) despliega su cresta psíquica triple y siembra huevos de esporas letales tras cada avance.',
        briefing:
          'Combina la presión total de la Reina Colmena con los Nidos de Esporas y Acechadores para desbordar al rival.',
        prologue: [
          'Solo una bóveda separa a la Mente Colmena del núcleo central del Archivo Cuántico, donde aguarda el botón de reinicio.',
          'Xylar desata su evolución ápex: la Reina Matriarca, coronada por espinas bioluminiscentes y glándulas de bio-plasma.',
          'Cada captura y huevo sembrado multiplica la presencia biológica del enjambre sobre el tablero.',
        ],
        unitDossier: {
          unitName: 'Reina Matriarca',
          codename: 'Ápex de la Colmena',
          history:
            'Vértice evolutivo de Xylar que coordina ataques multidimensionales y siembra esporas de élite.',
          tacticalSummary:
            'Huevo de Esporas: Despliega esporas tácticas en el corazón del tablero para multiplicar tus piezas.',
          synergyTip:
            'Asegura casillas libres cerca del campamento enemigo para que las esporas eclosionen apoyando el mate.',
        },
        enemy: 'Prefecta del Archivo',
        dialogues: {
          onMatchStart: 'Queda una sola copia del registro y es propiedad del Archivo. Retroceded.',
          onPlayerAbilityUsed: '¡La Matriarca está sembrando el núcleo mismo! Activad las defensas.',
          onFirstMajorCapture: 'Habéis salvado un fragmento del registro genético.',
          onEnemyInCheck: 'El borrado ya no puede retirarse... ¡proteged el acceso central!',
          onVictory: 'Bóveda asimilada. El Corazón Nexo entra en el Archivo Cuántico.',
          onDefeat: 'La Prefecta selló la bóveda antes de que la Matriarca completara el asedio.',
        },
      },
      {
        title: 'Soberanía Total',
        subtitle: 'Núcleo Primordial · Archivo Cuántico',
        unitLore:
          'El Corazón Nexo (Núcleo Primordial de Xylar) late dentro de una jaula de costillas vivientes y ejecuta Simbiosis con su prole.',
        briefing:
          'Comanda el Enjambre Alienígena al completo y derrota al Director Ápex usando Simbiosis para proteger el núcleo.',
        prologue: [
          'Has llegado al centro absoluto del Archivo Cuántico, donde el Director Ápex intenta borrar la memoria genética de Xylar.',
          'Con el Protocolo de Simetría completo, las seis castas de la Colmena rodean el último Nodo Primordial.',
          'El Corazón Nexo entra en batalla: su habilidad de Simbiosis le permite intercambiar posición con un peón aliado en el momento decisivo.',
        ],
        unitDossier: {
          unitName: 'Corazón Nexo',
          codename: 'Núcleo Primordial de Xylar',
          history:
            'Órgano maestro telepático cuya supervivencia garantiza la inmortalidad evolutiva de toda la especie.',
          tacticalSummary:
            'Simbiosis: Intercambia la posición del Rey con un peón aliado para evadir amenazas y abrir líneas.',
          synergyTip:
            'Mantén un Peón Parásito avanzado y seguro para usar Simbiosis si el enemigo concentra sus torres.',
        },
        enemy: 'Director Ápex',
        dialogues: {
          onMatchStart: 'Ejecutaré el reinicio aunque tenga que perder mi propia memoria sintética.',
          onPlayerAbilityUsed: '¡El núcleo cambió de cuerpo con su prole! Nuestros cálculos de mate fallaron.',
          onFirstMajorCapture: 'La copia biológica ya eligió sobrevivir.',
          onEnemyInCheck: 'Que el Archivo recuerde vuestro nombre... si logra sobrevivir.',
          onVictory: 'Tercer Nodo Primordial asimilado. Capítulo III completado: Xylar es eterno.',
          onDefeat: 'El reinicio borró la incursión del enjambre. Despierta de nuevo en la colmena.',
        },
      },
    ],
  },
];

export const STORY_MISSIONS = STORY_CHAPTERS.flatMap((chapter, chapterIndex) =>
  chapter.missions.map((mission, index) => {
    const unlockedPieceTypes = STORY_ROLES.slice(0, index + 1);
    const arena =
      index === 5 ? chapter.finaleArena : index >= 2 && index <= 4 ? chapter.midArena : chapter.arena;
    return {
      ...mission,
      id: chapterIndex * STORY_ROLES.length + index + 1,
      level: index + 1,
      faction: chapter.faction,
      chapterTitle: chapter.title,
      chapterMotto: chapter.motto,
      rival: index === 0 ? ('classic' as const) : chapter.rival,
      arena,
      difficulty: (['lvl1', 'lvl2', 'lvl3', 'lvl4', 'lvl5', 'lvl7'] as const)[index],
      unlockedRoles: unlockedPieceTypes,
      unlockedPieceTypes,
      unlockedRole: STORY_ROLES[index],
    };
  })
);

export type StoryMission = typeof STORY_MISSIONS[number];

const STORY_STORAGE_KEY = 'aether_chess_story_progress_v1';

export function loadStoryProgress(): number {
  try {
    const cleared = Number(localStorage.getItem(STORY_STORAGE_KEY));
    return Number.isInteger(cleared) && cleared >= 0 ? Math.min(cleared, STORY_MISSIONS.length) : 0;
  } catch {
    return 0;
  }
}

export function saveStoryProgress(cleared: number): void {
  try {
    localStorage.setItem(STORY_STORAGE_KEY, String(cleared));
  } catch {
    // Persistence can be unavailable in private browsing.
  }
}
