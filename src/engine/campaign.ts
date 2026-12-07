import type { ArenaEnvironmentId, DeckConfig, DifficultyId, FactionId, PieceType, RelicId } from './types';

export const TOWER_FLOOR_COUNT = 10;
export type TowerFloor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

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
  { floor: 8, title: 'Sala de aceleración', bossName: 'Prefecto Vector', faction: 'future', difficulty: 'lvl7', isBossOverpowered: false, ruleSummary: 'El Imperio anticipa intercambios y aprovecha los finales abiertos.' },
  { floor: 9, title: 'Víspera del asedio', bossName: 'Mariscal del Velo', faction: 'medieval', difficulty: 'lvl8', isBossOverpowered: false, ruleSummary: 'El último destacamento del Reino busca convertir cualquier ventaja.' },
  {
    floor: 10,
    title: 'Piso 10 · El Arquitecto Supremo',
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
  currentFloor: TowerFloor;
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
    if (!parsed || !TOWER_FLOORS.some(({ floor }) => floor === parsed.currentFloor) || !parsed.deck) return null;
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

interface MissionText {
  title: string;
  unitLore: string;
  briefing: string;
  enemy: string;
  dialogue: readonly [opening: string, capture: string, check: string];
}

interface StoryChapter {
  faction: StoryFaction;
  title: string;
  synopsis: string;
  rival: StoryFaction;
  arena: ArenaEnvironmentId;
  finaleArena: ArenaEnvironmentId;
  missions: readonly MissionText[];
}

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    faction: 'future', title: 'Protocolo Horizonte', rival: 'medieval', arena: 'orbital', finaleArena: 'obsidian',
    synopsis: 'Una falla temporal parte el Archivo en seis futuros incompatibles. El Imperio necesita atravesar el cordón medieval antes de que la única ruta de evacuación desaparezca.',
    missions: [
      { title: 'Señal de retorno', unitLore: 'Los Crono-Peones fueron los primeros en regresar de la falla. Su retroceso les permite ceder terreno sin abandonar un archivo de tiempo.', briefing: 'Gana el duelo. Amenaza el centro con dos peones y conserva una ruta de retroceso.', enemy: 'Vigía del Cordón', dialogue: ['Esta puerta se cerró hace tres inviernos.', 'Habéis encontrado una brecha.', 'No daré la orden de retirada.'] },
      { title: 'La órbita baja', unitLore: 'El Caballo Warp nació como transporte de rescate. Usa su salto para cruzar la línea que fijaron los Crono-Peones y el pulso para frenar la respuesta.', briefing: 'Gana el duelo. Salta cerca de una pieza que defienda el centro para poder disputarlo.', enemy: 'Mariscal de la Puerta', dialogue: ['Mi línea no ha perdido un solo paso.', 'Cubrid el espacio que dejó mi escolta.', 'El patio sigue bajo nuestro mando.'] },
      { title: 'Cristal de deriva', unitLore: 'El Alfil Prisma recupera mensajes refractados. Los peones fijan diagonales y el Caballo Warp distrae al defensor del borde.', briefing: 'Gana el duelo. Abre una diagonal hacia el borde antes de activar Refracción.', enemy: 'Custodia del Reflejo', dialogue: ['Aquí todo rayo devuelve una deuda.', 'La señal atravesó el espejo.', 'Sellad la cámara del archivo.'] },
      { title: 'Ventana de disparo', unitLore: 'La Torre Orbital fue una baliza de navegación. El Prisma conduce al rival hacia las columnas que la torre puede fijar con su láser.', briefing: 'Gana el duelo. Fija una columna donde desviar al bloqueador deje al rival sin defensa.', enemy: 'Capitán del Umbral', dialogue: ['La pista se sostiene mientras yo esté aquí.', 'Una de mis rutas de salida ha caído.', 'Abortad el traslado, defended el trono.'] },
      { title: 'Masa crítica', unitLore: 'La Dama Singularidad estabilizó una estación entera. Coordina sus empujes con el láser orbital para separar a un defensor de su línea.', briefing: 'Gana el duelo. Busca una captura que desplace al protector de la entrada.', enemy: 'Regente de la Frontera', dialogue: ['Contendré la tormenta en este patio.', 'Habéis roto la formación de hierro.', 'Si cedo, no quedará frontera.'] },
      { title: 'Horizonte cero', unitLore: 'El soberano aprendió a levantar muros sobre instantes vacíos. La Matriz permite ganar el tiempo que necesitan la Torre y la Dama para cerrar rutas.', briefing: 'Vence a la comandante en su santuario. Reserva el muro para interponerlo durante un jaque o proteger la columna de salida.', enemy: 'Mariscal Sideria', dialogue: ['La frontera protege a quienes dejasteis atrás.', 'Ahora entiendo por qué cruzasteis.', 'Abrid el corredor. Aún quedan civiles.'] },
    ],
  },
  {
    faction: 'medieval', title: 'Juramento de Hierro y Ceniza', rival: 'alien', arena: 'obsidian', finaleArena: 'hive',
    synopsis: 'La ceniza de la Forja guarda las voces de un reino extinto. El pacto de custodia se rompe cuando la colmena empieza a responder con los nombres de sus muertos.',
    missions: [
      { title: 'La primera vigilia', unitLore: 'Los Escuderos llevan placas forjadas con nombres de los ausentes. Usa su primera carga para sostener la avanzada.', briefing: 'Gana el duelo. Disputa el centro con los peones que conservan escudo.', enemy: 'Eco de la Caldera', dialogue: ['Hemos oído esos nombres antes.', 'Ese silencio no estaba en el pacto.', 'No nos quitéis la última voz.'] },
      { title: 'Pasos de hierro', unitLore: 'Los Caballeros Templarios se entrenan para seguir avanzando después del choque. Los escuderos mantienen abierto el paso de retorno.', briefing: 'Gana el duelo. Planea el segundo paso del Templario antes de su primera captura.', enemy: 'Guardia de Quitina', dialogue: ['Cada pisada revela vuestro flanco.', 'No contábamos con un segundo paso.', 'Retened la entrada a la crisálida.'] },
      { title: 'El coro de las brasas', unitLore: 'Los Alfiles bendicen armaduras con ceniza de la Forja. Una bendición cubre al Caballero cuando gana una casilla que aún no puede defender.', briefing: 'Gana el duelo. Protege al aliado que pueda sostener una diagonal o interceptar un jaque.', enemy: 'Voz del Coro', dialogue: ['Vuestros rezos encuentran respuesta aquí.', 'Una parte del coro se ha apagado.', 'Escuchad antes de dar el golpe.'] },
      { title: 'Mampostería viva', unitLore: 'Las Torres Baluarte conservan antiguos bastiones. Un alfil protege su despliegue mientras la infantería enemiga pierde rutas de ataque.', briefing: 'Gana el duelo. Usa la torre como ancla de una columna abierta.', enemy: 'Alcaide Muda', dialogue: ['Mis muros cambian con cada amanecer.', 'La torre ha encontrado un cimiento firme.', 'Sostened el arco interior.'] },
      { title: 'Juramento de ascua', unitLore: 'La Dama del reino reunió a las casas tras la primera caída. Combina sus amenazas de largo alcance con una torre que corte la retirada.', briefing: 'Gana el duelo. Separa al comandante de su escolta antes de comprometer la Dama.', enemy: 'Custodio del Horno', dialogue: ['También nosotros juramos custodiar la ceniza.', 'Esa pieza guardaba nuestra tregua.', 'Llevad la memoria donde pueda respirarse.'] },
      { title: 'La ceniza habla', unitLore: 'El Monarca Escudero conserva el derecho de llamar a la leva. Invoca un peón para cubrir el espacio que necesita la Dama al cerrar el duelo.', briefing: 'Derrota a la regente de la Colmena. Reserva una casilla adyacente para la leva.', enemy: 'Regente Umbral', dialogue: ['La memoria no reconoce vuestro blasón.', 'Ya conozco el precio de ese juramento.', 'Llevaos las voces. Dejadnos escuchar.'] },
    ],
  },
  {
    faction: 'alien', title: 'La Mente Colmena de Xylar', rival: 'future', arena: 'hive', finaleArena: 'quantum',
    synopsis: 'Xylar despierta en el Archivo Cuántico. Sus esporas guardan copias de criaturas perdidas y el Imperio prepara un reinicio que borraría esa memoria.',
    missions: [
      { title: 'La cáscara rota', unitLore: 'Los Peones Parásitos recuerdan las formas que capturan. Déjalos cerca de una unidad menor cuya silueta pueda abrir otra ruta.', briefing: 'Gana el duelo. Usa una captura de mutación para cambiar el control del centro.', enemy: 'Técnica del Reinicio', dialogue: ['El espécimen ha atravesado el sello.', 'La muestra ha cambiado de forma.', 'Aislad el registro, el núcleo está expuesto.'] },
      { title: 'Forma prestada', unitLore: 'El Caballo Cambiaformas adopta una firma diagonal cuando necesita escapar de sensores. Los peones mutados cubren las casillas que deja.', briefing: 'Gana el duelo. Cambia de forma cuando el salto tradicional no pueda disputar una diagonal.', enemy: 'Cazador de Firmas', dialogue: ['Ya tengo vuestra trayectoria.', 'Mi predicción no reconoce esa forma.', 'Recalculad la defensa desde el centro.'] },
      { title: 'Un pensamiento ajeno', unitLore: 'El Alfil Psíquico conversa con redes ajenas. Puede desviar un peón rival hacia una casilla preparada por el Caballo o la infantería.', briefing: 'Gana el duelo. Desplaza al peón que bloquee tu vía principal sin exponer a Xylar.', enemy: 'Analista de Contención', dialogue: ['El pensamiento ajeno no cruza este filtro.', 'La patrulla se ha vuelto contra su ruta.', 'Desconectad el enlace del comandante.'] },
      { title: 'Nido sin testigos', unitLore: 'Las Torres Nido arraigan si se mantienen quietas. Los Alfiles mantienen la distancia para que el nido conserve espacio donde brotar.', briefing: 'Gana el duelo. Deja a la Torre un espacio libre y fija al rival lejos del nido.', enemy: 'Celador de Semillas', dialogue: ['Ese crecimiento no consta en el plano.', 'Una espora alcanzó el corredor.', 'Proteged el tablero de control.'] },
      { title: 'La última copia', unitLore: 'La Dama Colmena protege reservas genéticas con cada captura. El nido y los cambiaformas dan tiempo a las esporas para eclosionar.', briefing: 'Gana el duelo. Considera qué casilla quedará disponible para eclosionar antes de capturar.', enemy: 'Prefecta del Archivo', dialogue: ['Queda una sola copia y es propiedad del Archivo.', 'Habéis salvado un fragmento del registro.', 'El borrado ya no puede retirarse.'] },
      { title: 'Xylar recuerda', unitLore: 'Xylar puede intercambiar su posición con un peón de confianza. Conserva un peón libre para que la simbiosis cambie el frente sin dejar al rey expuesto.', briefing: 'Vence al comandante del Archivo. Mantén preparada una casilla de intercambio segura.', enemy: 'Director Ápex', dialogue: ['Ejecutaré el reinicio aunque tenga que perder mi memoria.', 'La copia ya eligió sobrevivir.', 'Que el Archivo recuerde vuestro nombre.'] },
    ],
  },
];

export const STORY_MISSIONS = STORY_CHAPTERS.flatMap((chapter, chapterIndex) =>
  chapter.missions.map((mission, index) => ({
    ...mission,
    id: chapterIndex * STORY_ROLES.length + index + 1,
    level: index + 1,
    faction: chapter.faction,
    rival: index === 0 ? 'classic' as const : chapter.rival,
    arena: index === 5 ? chapter.finaleArena : chapter.arena,
    difficulty: (['lvl1', 'lvl2', 'lvl3', 'lvl4', 'lvl5', 'lvl7'] as const)[index],
    unlockedRoles: STORY_ROLES.slice(0, index + 1),
    unlockedRole: STORY_ROLES[index],
  }))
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
