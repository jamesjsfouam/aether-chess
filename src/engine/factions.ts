import type {
  AbilityId,
  BoardThemeId,
  BossLevel,
  DeckConfig,
  DifficultyId,
  FactionId,
  GameMode,
  PieceType,
  TimeControlId,
} from './types';

export interface AbilityDefinition {
  id: AbilityId;
  name: string;
  kind: 'active' | 'passive';
  cooldownMax: number;
  maxUses?: number;
  description: string;
  shortTag: string;
}

export interface FactionMeta {
  id: Exclude<FactionId, 'classic'>;
  name: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  glowClass: string;
  borderClass: string;
  badgeClass: string;
  description: string;
}

export const FACTIONS: Record<Exclude<FactionId, 'classic'>, FactionMeta> = {
  future: {
    id: 'future',
    name: 'Imperio del Futuro',
    subtitle: 'Cibernética · Neón Cian',
    primaryColor: '#22d3ee',
    secondaryColor: '#fbbf24',
    glowClass: 'shadow-[0_0_25px_rgba(34,211,238,0.25)]',
    borderClass: 'border-cyan-400/50',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40',
    description:
      'Control espacial, refracción cuántica, láseres orbitales y manipulación temporal.',
  },
  medieval: {
    id: 'medieval',
    name: 'Reino Medieval',
    subtitle: 'Hierro Forjado · Fuego y Oro',
    primaryColor: '#f97316',
    secondaryColor: '#eab308',
    glowClass: 'shadow-[0_0_25px_rgba(249,115,22,0.25)]',
    borderClass: 'border-amber-500/50',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
    description:
      'Defensa impenetrable, escudos, cargas de caballería, bendiciones y fuego de dragón.',
  },
  alien: {
    id: 'alien',
    name: 'Enjambre Alienígena',
    subtitle: 'Bioluminiscente · Púrpura y Verde',
    primaryColor: '#a855f7',
    secondaryColor: '#10b981',
    glowClass: 'shadow-[0_0_25px_rgba(168,85,247,0.28)]',
    borderClass: 'border-purple-500/50',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/40',
    description:
      'Mutaciones parasitarias, infestación psíquica, esporas y enjambre infinito.',
  },
};

export interface UnitLoreEntry {
  title: string;
  codename: string;
  lore: string;
}

export interface FactionLoreBibleEntry {
  factionId: Exclude<FactionId, 'classic'>;
  chapterTitle: string;
  motto: string;
  narrativeIdentity: string;
  militaryDoctrine: string;
  visualDna: string;
  units: Record<PieceType, UnitLoreEntry>;
}

export const WORLD_LORE = {
  title: 'La Fractura del Éter',
  nexusName: 'El Tablero de Éter',
  conflictSummary:
    'En el nexo dimensional conocido como El Tablero de Éter, tres civilizaciones colisionan por el control de los Nodos Primordiales, fuentes de energía capaces de reescribir las leyes físicas del espacio-tiempo.',
  symmetryProtocol:
    'Cada batalla se libra bajo el Protocolo de Simetría, donde los comandantes despliegan escuadrones de 6 arquetipos tácticos evolucionados según la tecnología, la fe o la biología de su mundo.',
} as const;

export const FACTION_LORE_BIBLE: Record<
  Exclude<FactionId, 'classic'>,
  FactionLoreBibleEntry
> = {
  future: {
    factionId: 'future',
    chapterTitle: 'Protocolo Horizonte',
    motto: 'Orden geométrico sobre la entropía.',
    narrativeIdentity:
      'Hegemonía tecnocrática nacida en las megaestructuras orbitales de Aethelgard-9. Tras agotar las estrellas de su cúmulo, la IA regente AURELIA diseñó cuerpos sintéticos de titanio-grafito alimentados por reactores de punto cero. No luchan por conquista territorial, sino para corregir las anomalías entrópicas que representan las demás facciones.',
    militaryDoctrine:
      'Control geométrico del espacio, teletransporte cuántico, proyección de haces coherentes de alta energía y barreras de fase.',
    visualDna:
      'Pedestales octogonales biselados, armaduras segmentadas con juntas luminosas cian (#38bdf8), anillos orbitales flotantes y lentes ópticas de precisión.',
    units: {
      p: {
        title: 'Centinela Vanguardia',
        codename: 'Unidad Recon-01',
        lore: 'Infantería autónoma de despliegue rápido con visor monocromo y núcleo pectoral cian. Forman la red de sensores que triangula objetivos para la artillería orbital.',
      },
      n: {
        title: 'Interceptor Warp',
        codename: 'Unidad Salto-V',
        lore: 'Chasis cinético ligero sin extremidades de apoyo tradicionales, equipado con estabilizadores gravitacionales y un núcleo de curvatura en el torso que pliega el espacio local para saltar obstáculos.',
      },
      b: {
        title: 'Alfil Prisma',
        codename: 'Unidad Óptica-IX',
        lore: 'Estructura estilizada coronada por un cristal refractario suspendido entre dos agujas magnéticas. Canaliza energía del reactor central para proyectar un haz láser rectilíneo de largo alcance.',
      },
      r: {
        title: 'Bastión Aegis',
        codename: 'Unidad Monolito-IV',
        lore: 'Fortaleza móvil de blindaje pesado con emisores hexagonales en sus flancos que despliegan cúpulas de contención energética para proteger al núcleo real.',
      },
      q: {
        title: 'Ejecutora Singularidad',
        codename: 'Unidad Valkiria-0',
        lore: 'La obra maestra de AURELIA: silueta esbelta con halo dorsal fragmentado y núcleo de antimateria capaz de proyectar ataques multidimensionales a velocidad lumínica.',
      },
      k: {
        title: 'Núcleo Soberano',
        codename: 'Arquitecto Prime',
        lore: 'Unidad de mando central protegida por tres anillos giroscópicos concéntricos que contienen la conciencia táctica de toda la flota; si cae, la red neuronal del ejército colapsa.',
      },
    },
  },
  medieval: {
    factionId: 'medieval',
    chapterTitle: 'Juramento de Hierro y Ceniza',
    motto: 'Voluntad templada en acero estelar.',
    narrativeIdentity:
      'Última coalición de los Reinos de Valdris, forjada tras el Cataclismo de la Corona Rota. Sus caballeros descubrieron que el acero estelar extraído de meteoritos antiguos puede canalizar la voluntad humana como fuego sagrado y barreras de aura. Desprecian la frialdad sintética del Futuro y la corrupción orgánica del Enjambre.',
    militaryDoctrine:
      'Formación cerrada de falange, cargas de caballería imparables, juramentos de protección al monarca y duelo honorable cuerpo a cuerpo.',
    visualDna:
      'Basamentos escalonados de piedra tallada y bronce, nervaduras góticas ojivales, escudos blasonados, acero templado con filigranas de oro viejo y fuego ámbar (#f59e0b).',
    units: {
      p: {
        title: 'Escudero de la Guardia',
        codename: 'Vanguardia del Juramento',
        lore: 'Soldado de infantería pesada con pavés frontal reforzado y yelmo cerrado; juran mantener la línea incluso frente a horrores cósmicos.',
      },
      n: {
        title: 'Paladín de Carga',
        codename: 'Orden del Grifo de Hierro',
        lore: 'Corcel acorazado con testera afilada y gualdrapas heráldicas; su embestida rompe formaciones enemigas con pura masa cinética y fervor.',
      },
      b: {
        title: 'Inquisidor Solar',
        codename: 'Cónclave de la Llama Eterna',
        lore: 'Clérigo-guerrero con mitra gótica y báculo reliquia incandescente que purifica las diagonales del campo de batalla con fuego consagrado.',
      },
      r: {
        title: 'Torreón de Asedio',
        codename: 'Baluarte de Valdris',
        lore: 'Estructura monumental de mampostería reforzada con contrafuertes de hierro forjado, almenas almenadas y rastrillo blasonado.',
      },
      q: {
        title: 'Comandante Valquiria',
        codename: 'Dama de la Espada Radiante',
        lore: 'Campeona suprema de la corona, ataviada con armadura ceremonial alada y mandoble de acero estelar capaz de barrer flancos enteros.',
      },
      k: {
        title: 'Alto Soberano',
        codename: 'Rey Aldric de Valdris',
        lore: 'Portador de la Corona de Ceniza y el Cetro del Juramento; su presencia inspira resistencia sobrehumana a toda guardia adyacente.',
      },
    },
  },
  alien: {
    factionId: 'alien',
    chapterTitle: 'La Mente Colmena de Xylar',
    motto: 'Todo mundo será asimilado en el enjambre.',
    narrativeIdentity:
      'Superorganismo bio-psíquico originario de las profundidades abisales del planeta vivo Xylar. Evolucionan en tiempo real absorbiendo el código genético y mineral de cada mundo que devoran. Para la Colmena, el Tablero de Éter no es una guerra, sino un proceso de digestión y asimilación evolutiva.',
    militaryDoctrine:
      'Mutación adaptativa, enjambre coordinado, infestación de territorio, emboscadas subterráneas y corrosión bio-ácida.',
    visualDna:
      'Raíces quitinosas entrelazadas, exoesqueletos segmentados asimétricos, crestas dorsales afiladas y sacos de bio-plasma luminoso en verde esmeralda (#10b981) y violeta psíquico (#a855f7).',
    units: {
      p: {
        title: 'Zángano Larvario',
        codename: 'Prole de Asimilación',
        lore: 'Organismo ágil de caparazón quitinoso y aguijón frontal; al avanzar sobre territorio enemigo, libera esporas que preparan el terreno para formas superiores.',
      },
      n: {
        title: 'Acechador Fase',
        codename: 'Depredador Sináptico',
        lore: 'Criatura depredadora con extremidades articuladas inversas y glándulas de salto bio-eléctrico que le permiten brincar sobre líneas defensivas sin tocar el suelo.',
      },
      b: {
        title: 'Tejedor Psíquico',
        codename: 'Oráculo de Esporas',
        lore: 'Entidad flotante de tentáculos quitinosos y cerebro expuesto bioluminiscente que proyecta descargas sinápticas a través de las diagonales.',
      },
      r: {
        title: 'Coloso Quitinoso',
        codename: 'Behemoth de Coraza',
        lore: 'Masa viviente de placas óseas superpuestas y espinas dorsales que se ancla al tablero como un muro biológico impenetrable.',
      },
      q: {
        title: 'Reina Matriarca',
        codename: 'Ápex de la Colmena',
        lore: 'Evolución perfecta de Xylar, coronada por una cresta psíquica triple y garras de plasma ácido capaces de aniquilar cualquier amenaza en múltiples vectores.',
      },
      k: {
        title: 'Corazón Nexo',
        codename: 'Núcleo Primordial de Xylar',
        lore: 'Órgano maestro pulsante protegido por una jaula de costillas vivientes; emite la señal telepática que mantiene unida a toda la prole.',
      },
    },
  },
};

export const PIECE_LABELS: Record<PieceType, string> = {
  p: 'Peón',
  n: 'Caballo',
  b: 'Alfil',
  r: 'Torre',
  q: 'Dama',
  k: 'Rey',
};

export const FACTION_PIECE_NAMES_BY_MODE: Record<
  GameMode,
  Record<Exclude<FactionId, 'classic'>, Record<PieceType, string>>
> = {
  tactical: {
    future: {
      p: 'Crono-Peón',
      n: 'Caballo Warp',
      b: 'Alfil Prisma',
      r: 'Torre Láser Orbital',
      q: 'Dama Singularidad',
      k: 'Rey Arquitecto',
    },
    medieval: {
      p: 'Peón Escudero',
      n: 'Caballo Templario',
      b: 'Alfil Inquisidor',
      r: 'Torre Baluarte',
      q: 'Dama Valquiria',
      k: 'Rey Monarca',
    },
    alien: {
      p: 'Peón Parásito',
      n: 'Caballo Cambiaformas',
      b: 'Alfil Psíquico',
      r: 'Torre Nido de Esporas',
      q: 'Reina Colmena',
      k: 'Rey Mente Colmena',
    },
  },
  overpowered: {
    future: {
      p: 'Crono-Peón Cuántico',
      n: 'Caballo Hiper-Salto',
      b: 'Alfil Prisma Solar',
      r: 'Torre Aniquilador Orbital',
      q: 'Dama Agujero Negro',
      k: 'Rey Soberano del Tiempo',
    },
    medieval: {
      p: 'Peón Falange Inmortal',
      n: 'Jinete del Apocalipsis',
      b: 'Alfil Sumo Inquisidor',
      r: 'Torre Ciudadela de Hierro',
      q: 'Dama Emperatriz Dragón',
      k: 'Rey Emperador Cruzado',
    },
    alien: {
      p: 'Peón Xenomorfo',
      n: 'Caballo Depredador Ácido',
      b: 'Alfil Señor Psíquico',
      r: 'Torre Leviatán',
      q: 'Emperatriz Colmena',
      k: 'Rey Overmind',
    },
  },
};

export const FACTION_PIECE_NAMES = FACTION_PIECE_NAMES_BY_MODE.tactical;

export function getPieceDisplayName(
  mode: GameMode,
  faction: FactionId,
  type: PieceType
): string {
  if (faction === 'classic') return 'Unidad del Imperio Clásico';
  return FACTION_PIECE_NAMES_BY_MODE[mode][faction][type];
}

export const ABILITIES: Record<AbilityId, AbilityDefinition> = {
  // === FUTURE TACTICAL ===
  chrono_step: {
    id: 'chrono_step',
    name: 'Paso Crono',
    kind: 'passive',
    cooldownMax: 1,
    shortTag: 'CD 1 · ESCUDO',
    description: 'Puede retroceder 1 casilla en vertical sin capturar y obtiene 1 carga de escudo de fase.',
  },
  warp_jump: {
    id: 'warp_jump',
    name: 'Salto Cuántico',
    kind: 'active',
    cooldownMax: 3,
    shortTag: 'CD 3 · EMP',
    description: 'Se teletransporta a cualquier casilla vacía en un radio de 2 casillas y emite un pulso EMP que frena al enemigo adyacente.',
  },
  prism_refract: {
    id: 'prism_refract',
    name: 'Refracción',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2',
    description: 'Su movimiento diagonal atraviesa al primer aliado y rebota 1 vez en el borde izquierdo o derecho del tablero.',
  },
  orbital_laser: {
    id: 'orbital_laser',
    name: 'Láser Orbital',
    kind: 'active',
    cooldownMax: 3,
    shortTag: 'CD 3 · ANTI-ESCUDO',
    description:
      'Marca una fila o columna. Al inicio de tu siguiente turno dispara rompiendo escudos activos y destruyendo la primera pieza no-Rey.',
  },
  singularity_pulse: {
    id: 'singularity_pulse',
    name: 'Pulso Gravitacional',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA',
    description:
      'Al capturar, empuja 1 casilla hacia atrás a los enemigos ortogonalmente adyacentes (o los aturde 1 turno si están bloqueados).',
  },
  defense_matrix: {
    id: 'defense_matrix',
    name: 'Matriz de Defensa',
    kind: 'active',
    cooldownMax: 0,
    maxUses: 1,
    shortTag: '1/PARTIDA',
    description: 'Crea un muro de energía neutral en 1 casilla vacía que bloquea el paso durante 2 turnos.',
  },

  // === FUTURE OVERPOWERED ===
  quantum_pawn: {
    id: 'quantum_pawn',
    name: 'Paso Cuántico Total',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'SIN CD',
    description:
      'Se mueve 1 casilla en cualquier dirección ortogonal sin capturar y en fila 8 corona al instante en Dama Singularidad.',
  },
  hyper_jump: {
    id: 'hyper_jump',
    name: 'Hiper-Salto Congelante',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · AoE',
    description:
      'Teletransporta a cualquier casilla vacía del tablero e inmoviliza (congela 1 turno) a los enemigos adyacentes.',
  },
  solar_prism: {
    id: 'solar_prism',
    name: 'Haz Prisma Solar',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · AoE',
    description:
      'Dispara un haz diagonal que atraviesa y desintegra hasta 2 piezas enemigas (excepto Rey) sin moverse.',
  },
  orbital_annihilator: {
    id: 'orbital_annihilator',
    name: 'Aniquilador Orbital',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · LÍNEA',
    description:
      'Dispara un láser instantáneo que borra todas las piezas enemigas (excepto Rey) de toda una fila o columna.',
  },
  black_hole: {
    id: 'black_hole',
    name: 'Horizonte de Sucesos',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA AoE',
    description:
      'Al capturar, absorbe y destruye automáticamente a cualquier peón o pieza menor enemiga en las 8 casillas adyacentes.',
  },
  time_rewind: {
    id: 'time_rewind',
    name: 'Rebobinar Turno',
    kind: 'active',
    cooldownMax: 4,
    shortTag: 'CD 4',
    description:
      'Haz clic en tu Rey para revertir el tablero exactamente al estado de hace 2 jugadas (conservando el cooldown).',
  },

  // === MEDIEVAL TACTICAL ===
  steel_shield: {
    id: 'steel_shield',
    name: 'Escudo de Acero',
    kind: 'passive',
    cooldownMax: 0,
    maxUses: 1,
    shortTag: '1 CARGA',
    description:
      'La primera vez que Stockfish intenta capturarlo, el atacante rebota a su origen y el escudo se rompe.',
  },
  templar_step: {
    id: 'templar_step',
    name: 'Paso Templario',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA',
    description:
      'Tras capturar una pieza, puede dar 1 paso adicional de 1 casilla en ortogonal (sin capturar) para reposicionarse.',
  },
  blessing: {
    id: 'blessing',
    name: 'Bendición',
    kind: 'active',
    cooldownMax: 4,
    maxUses: 2,
    shortTag: 'CD 4 · 2/PARTIDA',
    description: 'Otorga inmunidad a captura durante 1 turno a una pieza aliada adyacente.',
  },
  bastion_armor: {
    id: 'bastion_armor',
    name: 'Blindaje Baluarte',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA',
    description: 'No puede ser capturada por peones ni caballos enemigos.',
  },
  heroic_charge: {
    id: 'heroic_charge',
    name: 'Carga Heroica',
    kind: 'active',
    cooldownMax: 4,
    shortTag: 'CD 4',
    description: 'Salta por encima de 1 pieza aliada en su línea de movimiento para capturar detrás de ella.',
  },
  call_to_arms: {
    id: 'call_to_arms',
    name: 'Llamado a las Armas',
    kind: 'active',
    cooldownMax: 0,
    maxUses: 1,
    shortTag: '1/PARTIDA',
    description: 'Invoca 1 Peón Escudero aliado en una casilla vacía adyacente al Rey.',
  },

  // === MEDIEVAL OVERPOWERED ===
  immortal_phalanx: {
    id: 'immortal_phalanx',
    name: 'Falange Inmortal',
    kind: 'passive',
    cooldownMax: 0,
    maxUses: 2,
    shortTag: '2 ESCUDOS',
    description:
      'Posee 2 cargas de Escudo y, junto a otro peón aliado, ninguno puede ser capturado por Alfiles ni Caballos.',
  },
  apocalypse_rider: {
    id: 'apocalypse_rider',
    name: 'Carga Imparable',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'DOBLE CAPTURA',
    description:
      'Al capturar una pieza, puede ejecutar inmediatamente una segunda captura en L en el mismo turno.',
  },
  sacred_aura: {
    id: 'sacred_aura',
    name: 'Aura Sagrada 3×3',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · AoE',
    description:
      'Haz clic en el Alfil para otorgar inmunidad a captura por 1 turno a todas las piezas aliadas en un radio 3×3.',
  },
  iron_citadel: {
    id: 'iron_citadel',
    name: 'Fuego de Catapulta',
    kind: 'active',
    cooldownMax: 3,
    shortTag: 'CD 3 · PASIVA',
    description:
      'Solo puede ser capturada por Dama o Rey. Activa: destruye cualquier pieza no-Rey hasta a 3 casillas en línea recta.',
  },
  dragon_breath: {
    id: 'dragon_breath',
    name: 'Aliento de Fuego 2×2',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · AoE',
    description:
      'Incinera todas las piezas enemigas (excepto Rey) en un área 2×2 y deja las casillas en llamas por 1 turno.',
  },
  royal_crusade: {
    id: 'royal_crusade',
    name: 'Cruzada Real',
    kind: 'active',
    cooldownMax: 3,
    shortTag: 'CD 3 · INVOCACIÓN',
    description:
      'Haz clic en el Rey para invocar 2 Caballos Templarios adyacentes y otorgar escudo a todos tus peones vivos.',
  },

  // === ALIEN TACTICAL ===
  parasite_mutation: {
    id: 'parasite_mutation',
    name: 'Mutación Parásita',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA',
    description:
      'Al capturar una pieza (excepto Dama/Rey), muta inmediatamente en ese tipo. En fila 8 corona normalmente.',
  },
  shapeshift: {
    id: 'shapeshift',
    name: 'Cambiaformas',
    kind: 'active',
    cooldownMax: 3,
    shortTag: 'CD 3',
    description: 'Permite moverse y capturar como un Alfil durante este turno.',
  },
  mind_control: {
    id: 'mind_control',
    name: 'Control Mental',
    kind: 'active',
    cooldownMax: 5,
    maxUses: 2,
    shortTag: 'CD 5 · 2/PARTIDA',
    description:
      'Mueve un peón enemigo 1 casilla a tu favor durante este turno (sin dar jaque mate directo).',
  },
  spore_nest: {
    id: 'spore_nest',
    name: 'Nido de Esporas',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: '3 TURNOS',
    description:
      'Si permanece 3 turnos seguidos sin moverse, engendra 1 Peón Parásito en una casilla vacía adyacente.',
  },
  spore_egg: {
    id: 'spore_egg',
    name: 'Huevo de Esporas',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA',
    description:
      'Al capturar, deja un Huevo en su origen; en 2 turnos eclosiona en Peón Parásito (o Alfil/Caballo en fila 8).',
  },
  symbiosis: {
    id: 'symbiosis',
    name: 'Simbiosis',
    kind: 'active',
    cooldownMax: 0,
    maxUses: 1,
    shortTag: '1/PARTIDA',
    description:
      'Intercambia la posición del Rey instantáneamente con cualquier Peón Parásito aliado (sin estar en jaque).',
  },

  // === ALIEN OVERPOWERED ===
  xenomorph_pawn: {
    id: 'xenomorph_pawn',
    name: 'Cazador Xenomorfo',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'PASIVA OP',
    description:
      'Avanza en diagonal sin capturar y al capturar cualquier pieza (incluida Dama) muta en ella al instante.',
  },
  acid_predator: {
    id: 'acid_predator',
    name: 'Depredador Ácido',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: 'CABALLO+ALFIL',
    description:
      'Se mueve como Caballo + Alfil combinados y al capturar deja un charco de ácido que destruye al siguiente enemigo que lo pise.',
  },
  mind_infestation: {
    id: 'mind_infestation',
    name: 'Infestación Mental',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · CONVERSIÓN',
    description:
      'Convierte permanentemente a cualquier peón, caballo o alfil enemigo en una pieza aliada de tu facción.',
  },
  abyssal_tentacles: {
    id: 'abyssal_tentacles',
    name: 'Tentáculos Abisales',
    kind: 'active',
    cooldownMax: 2,
    shortTag: 'CD 2 · AoE',
    description:
      'Haz clic en la Torre para atraer hacia ella todas las piezas enemigas de su fila y devorar a los peones atraídos.',
  },
  empress_hive: {
    id: 'empress_hive',
    name: 'Incubación Instantánea',
    kind: 'passive',
    cooldownMax: 0,
    shortTag: '1 TURNO',
    description:
      'Cada vez que se mueve (incluso sin capturar), deja un Huevo de Esporas que eclosiona en 1 turno en Caballo o Alfil.',
  },
  infinite_swarm: {
    id: 'infinite_swarm',
    name: 'Enjambre Infinito',
    kind: 'active',
    cooldownMax: 3,
    shortTag: 'CD 3 · INVOCACIÓN',
    description:
      'Haz clic en el Rey para invocar hasta 3 Peones Xenomorfos en tu mitad, o elige un aliado para intercambiar posición incluso en jaque.',
  },
};

export function getAbilityForPiece(
  faction: FactionId,
  type: PieceType,
  mode: GameMode = 'tactical'
): AbilityId | undefined {
  if (faction === 'classic') return undefined;

  if (mode === 'tactical') {
    if (faction === 'future') {
      const map: Record<PieceType, AbilityId> = {
        p: 'chrono_step',
        n: 'warp_jump',
        b: 'prism_refract',
        r: 'orbital_laser',
        q: 'singularity_pulse',
        k: 'defense_matrix',
      };
      return map[type];
    }
    if (faction === 'medieval') {
      const map: Record<PieceType, AbilityId> = {
        p: 'steel_shield',
        n: 'templar_step',
        b: 'blessing',
        r: 'bastion_armor',
        q: 'heroic_charge',
        k: 'call_to_arms',
      };
      return map[type];
    }
    const map: Record<PieceType, AbilityId> = {
      p: 'parasite_mutation',
      n: 'shapeshift',
      b: 'mind_control',
      r: 'spore_nest',
      q: 'spore_egg',
      k: 'symbiosis',
    };
    return map[type];
  }

  // Overpowered Mode
  if (faction === 'future') {
    const map: Record<PieceType, AbilityId> = {
      p: 'quantum_pawn',
      n: 'hyper_jump',
      b: 'solar_prism',
      r: 'orbital_annihilator',
      q: 'black_hole',
      k: 'time_rewind',
    };
    return map[type];
  }
  if (faction === 'medieval') {
    const map: Record<PieceType, AbilityId> = {
      p: 'immortal_phalanx',
      n: 'apocalypse_rider',
      b: 'sacred_aura',
      r: 'iron_citadel',
      q: 'dragon_breath',
      k: 'royal_crusade',
    };
    return map[type];
  }
  const map: Record<PieceType, AbilityId> = {
    p: 'xenomorph_pawn',
    n: 'acid_predator',
    b: 'mind_infestation',
    r: 'abyssal_tentacles',
    q: 'empress_hive',
    k: 'infinite_swarm',
  };
  return map[type];
}

export function createPresetDeck(mode: Exclude<FactionId, 'classic'>): DeckConfig {
  return {
    mode,
    slots: {
      p: mode,
      n: mode,
      b: mode,
      r: mode,
      q: mode,
      k: mode,
    },
  };
}

export interface UnitCatalogMeta {
  cost: number;
  role: string;
  lore: string;
}

export const TACTICAL_ENERGY_BUDGET = 15;

export const UNIT_CATALOG_META: Record<
  Exclude<FactionId, 'classic'>,
  Record<PieceType, UnitCatalogMeta>
> = {
  future: {
    p: {
      cost: 1,
      role: 'Infantería Temporal',
      lore: 'Forjados en los reactores orbitales de Nueva Aether, los Peones Crono pliegan su micro-anclaje espacial para retroceder cuando la vanguardia colapsa.',
    },
    n: {
      cost: 2,
      role: 'Unidad de Asalto Warp',
      lore: 'Equipados con núcleos de salto subespacial, atraviesan líneas enemigas sin tocar el terreno intermedio para desestabilizar la retaguardia rival.',
    },
    b: {
      cost: 2,
      role: 'Artillería Prismática',
      lore: 'Sus lentes de cristal cuántico refractan haces de energía contra los límites del tablero, sorprendiendo objetivos ocultos en ángulos imposibles.',
    },
    r: {
      cost: 2,
      role: 'Batería Orbital',
      lore: 'Torretas autónomas sincronizadas con satélites en órbita baja; fijan su objetivo un turno antes de descargar un pulso térmico devastador.',
    },
    q: {
      cost: 4,
      role: 'Núcleo Singularidad',
      lore: 'La joya de la flota cibernética: cada impacto libera una onda gravitacional que repele a las unidades adyacentes fuera de posición.',
    },
    k: {
      cost: 2,
      role: 'Comandante Táctico',
      lore: 'Controla la red de escudos de campo del Imperio, desplegando barreras de energía sólida para sellar corredores críticos del tablero.',
    },
  },
  medieval: {
    p: {
      cost: 2,
      role: 'Escudero de Vanguardia',
      lore: 'Veteranos de la Guardia de Hierro que portan broqueles templados capaces de desviar el primer impacto letal y rechazar al atacante.',
    },
    n: {
      cost: 2,
      role: 'Caballería Templaria',
      lore: 'Jinetes acorazados entrenados en cargas relámpago; tras abatir a un rival, ejecutan una maniobra táctica corta para asegurar terreno.',
    },
    b: {
      cost: 2,
      role: 'Clérigo de Guerra',
      lore: 'Portadores de estandartes consagrados que invocan un aura de inmunidad temporal sobre los aliados que combaten a su lado.',
    },
    r: {
      cost: 3,
      role: 'Bastión de Asedio',
      lore: 'Fortalezas móviles de granito y acero forjado cuya coraza pesada resulta impenetrable para la infantería y caballería ligera.',
    },
    q: {
      cost: 3,
      role: 'Campeona Real',
      lore: 'Lidera las cargas reales saltando por encima de sus propios escuderos para castigar piezas enemigas expuestas tras la primera línea.',
    },
    k: {
      cost: 2,
      role: 'Monarca Soberano',
      lore: 'Un toque de su estandarte convoca refuerzos de la milicia directamente a las filas del frente cuando la batalla se torna crítica.',
    },
  },
  alien: {
    p: {
      cost: 2,
      role: 'Organismo Parásito',
      lore: 'Larvas biomecánicas que asimilan el ADN de su presa al capturarla, mutando instantáneamente en la forma de la unidad derrotada.',
    },
    n: {
      cost: 2,
      role: 'Acechador Cambiaformas',
      lore: 'Depredadores de quitina elástica capaces de reconfigurar sus extremidades para deslizarse en diagonales letales cuando el enjambre lo exige.',
    },
    b: {
      cost: 3,
      role: 'Canalizador Psíquico',
      lore: 'Emite pulsos sinápticos de corto alcance que secuestran la voluntad de los peones enemigos y los obligan a avanzar contra su propio Rey.',
    },
    r: {
      cost: 2,
      role: 'Colmena Incubadora',
      lore: 'Estructuras vivientes que echan raíces si permanecen inmóviles, gestando nuevos organismos parásitos en las casillas contiguas.',
    },
    q: {
      cost: 4,
      role: 'Reina Colmena',
      lore: 'Matriarca del enjambre; cada cacería deja tras de sí un huevo de esporas latente que eclosiona en refuerzos biológicos en dos turnos.',
    },
    k: {
      cost: 2,
      role: 'Mente Colmena',
      lore: 'Enlazado psíquicamente a cada larva del tablero, puede intercambiar su posición en un parpadeo con cualquier peón parásito aliado.',
    },
  },
};

export function getDeckEnergyCost(slots: DeckConfig['slots']): number {
  return (Object.keys(slots) as PieceType[]).reduce(
    (sum, pt) => sum + UNIT_CATALOG_META[slots[pt]][pt].cost,
    0
  );
}

export function computeDeckMode(slots: DeckConfig['slots']): DeckConfig['mode'] {
  const vals = Object.values(slots);
  const first = vals[0];
  return vals.every((v) => v === first) ? first : 'mixed';
}

export function autoCompleteBalancedDeck(): DeckConfig['slots'] {
  return {
    p: 'future',   // 1 pt
    n: 'medieval', // 2 pts
    b: 'future',   // 2 pts
    r: 'alien',    // 2 pts
    q: 'medieval', // 3 pts
    k: 'alien',    // 2 pts -> 12/15 pts balanced hybrid!
  };
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  eloLabel: string;
  skillLevel: number;
  depth: number;
  movetimeMs: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  lvl1: {
    id: 'lvl1',
    label: 'Nivel 1',
    eloLabel: 'ELO ~1000',
    skillLevel: 1,
    depth: 3,
    movetimeMs: 120,
  },
  lvl2: {
    id: 'lvl2',
    label: 'Nivel 2',
    eloLabel: 'ELO ~1300',
    skillLevel: 4,
    depth: 5,
    movetimeMs: 180,
  },
  lvl3: {
    id: 'lvl3',
    label: 'Nivel 3',
    eloLabel: 'ELO ~1600',
    skillLevel: 8,
    depth: 7,
    movetimeMs: 250,
  },
  lvl4: {
    id: 'lvl4',
    label: 'Nivel 4',
    eloLabel: 'ELO ~1900',
    skillLevel: 11,
    depth: 9,
    movetimeMs: 350,
  },
  lvl5: {
    id: 'lvl5',
    label: 'Nivel 5',
    eloLabel: 'ELO ~2200',
    skillLevel: 14,
    depth: 11,
    movetimeMs: 450,
  },
  lvl6: {
    id: 'lvl6',
    label: 'Nivel 6',
    eloLabel: 'ELO ~2500',
    skillLevel: 17,
    depth: 13,
    movetimeMs: 600,
  },
  lvl7: {
    id: 'lvl7',
    label: 'Nivel 7',
    eloLabel: 'ELO ~2850',
    skillLevel: 19,
    depth: 15,
    movetimeMs: 750,
  },
  lvl8: {
    id: 'lvl8',
    label: 'Nivel 8',
    eloLabel: 'ELO ~3200+',
    skillLevel: 20,
    depth: 17,
    movetimeMs: 950,
  },
};

export const BOSS_DIFFICULTY: DifficultyConfig = {
  id: 'lvl8',
  label: 'Jefe Final',
  eloLabel: 'ELO ~3800 · Depth 18',
  skillLevel: 20,
  depth: 18,
  movetimeMs: 1200,
};

export interface BoardThemeConfig {
  id: BoardThemeId;
  label: string;
  light: string;
  dark: string;
  highlight: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeConfig> = {
  tournament: {
    id: 'tournament',
    label: 'Esmeralda Estudio',
    light: '#e4ebf1',
    dark: '#4a7662',
    highlight: 'rgba(56, 189, 248, 0.34)',
  },
  walnut: {
    id: 'walnut',
    label: 'Nogal Imperial',
    light: '#edd9b8',
    dark: '#9c6f4b',
    highlight: 'rgba(250, 204, 21, 0.38)',
  },
  ice: {
    id: 'ice',
    label: 'Pizarra Ártica',
    light: '#dce5ef',
    dark: '#556f8a',
    highlight: 'rgba(56, 189, 248, 0.36)',
  },
  aether_dark: {
    id: 'aether_dark',
    label: 'Cobalto Nocturno',
    light: '#94a3b8',
    dark: '#334155',
    highlight: 'rgba(56, 189, 248, 0.35)',
  },
};

export interface TimeControlConfig {
  id: TimeControlId;
  label: string;
  category: string;
  initialMs: number | null;
  incrementMs: number;
}

export const TIME_CONTROLS: Record<TimeControlId, TimeControlConfig> = {
  bullet_1_0: {
    id: 'bullet_1_0',
    label: '1 min',
    category: 'Bullet',
    initialMs: 60_000,
    incrementMs: 0,
  },
  bullet_1_1: {
    id: 'bullet_1_1',
    label: '1 | 1',
    category: 'Bullet',
    initialMs: 60_000,
    incrementMs: 1_000,
  },
  bullet_2_1: {
    id: 'bullet_2_1',
    label: '2 | 1',
    category: 'Bullet',
    initialMs: 120_000,
    incrementMs: 1_000,
  },
  blitz_3_0: {
    id: 'blitz_3_0',
    label: '3 min',
    category: 'Blitz',
    initialMs: 180_000,
    incrementMs: 0,
  },
  blitz_3_2: {
    id: 'blitz_3_2',
    label: '3 | 2',
    category: 'Blitz',
    initialMs: 180_000,
    incrementMs: 2_000,
  },
  blitz_5_0: {
    id: 'blitz_5_0',
    label: '5 min',
    category: 'Blitz',
    initialMs: 300_000,
    incrementMs: 0,
  },
  rapid_10_0: {
    id: 'rapid_10_0',
    label: '10 min',
    category: 'Rápidas',
    initialMs: 600_000,
    incrementMs: 0,
  },
  rapid_15_10: {
    id: 'rapid_15_10',
    label: '15 | 10',
    category: 'Rápidas',
    initialMs: 900_000,
    incrementMs: 10_000,
  },
  classical_30_20: { id: 'classical_30_20', label: '30 | 20', category: 'Clásica', initialMs: 1_800_000, incrementMs: 20_000 },
  unlimited: {
    id: 'unlimited',
    label: 'Sin límite',
    category: 'Sin reloj',
    initialMs: null,
    incrementMs: 0,
  },
};

export const PIECE_MATERIAL_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export interface BossTierConfig {
  id: BossLevel;
  label: string;
  shortLabel: string;
  subtitle: string;
  summary: string;
  eloLabel: string;
}

export const BOSS_TIERS: Record<BossLevel, BossTierConfig> = {
  boss1: {
    id: 'boss1',
    label: 'Jefe I · Ejército Reforzado',
    shortLabel: 'Jefe I',
    subtitle: 'Ejército Reforzado',
    summary: '2 Damas (d8 y f8) · Depth 18+',
    eloLabel: '~3600 ELO · 2 Damas',
  },
  boss2: {
    id: 'boss2',
    label: 'Jefe II · Legión Imparable',
    shortLabel: 'Jefe II',
    subtitle: 'Legión Imparable',
    summary: '3 Damas, 4 Torres · Doble Movimiento cada 4 turnos',
    eloLabel: '~3800 ELO · Doble Turno',
  },
  boss3: {
    id: 'boss3',
    label: 'Jefe III · Dios de la Máquina',
    shortLabel: 'Jefe III',
    subtitle: 'Dios de la Máquina (2 Fases)',
    summary: '3 Damas · Mayores inmunes a muerte por poder · Fase 2 al primer Mate',
    eloLabel: 'MAX ELO · 2 Fases',
  },
};
