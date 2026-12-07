import type { FactionId } from './types';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  faction?: Exclude<FactionId, 'classic'>;
  category: 'Combate' | 'Maestría' | 'Campaña' | 'Puzzles';
}

// 36 Achievements (M807-M820)
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_blood', title: 'Primera Captura', description: 'Captura tu primera pieza enemiga en 3D Estudio.', category: 'Combate' },
  { id: 'first_victory', title: 'Bautismo Táctico', description: 'Gana tu primera partida contra AetherEngine IA.', category: 'Combate' },
  { id: 'future_commander', title: 'Comandante Orbital', description: 'Consigue una victoria con el Imperio del Futuro.', faction: 'future', category: 'Maestría' },
  { id: 'medieval_marshal', title: 'Mariscal de Hierro', description: 'Consigue una victoria con el Reino Medieval.', faction: 'medieval', category: 'Maestría' },
  { id: 'alien_overmind', title: 'Mente Colmena', description: 'Consigue una victoria con el Enjambre Alienígena.', faction: 'alien', category: 'Maestría' },
  { id: 'mixed_architect', title: 'Estratega Híbrido', description: 'Gana una partida con un Mazo Mixto personalizado.', category: 'Maestría' },
  { id: 'ability_tactician', title: 'Poder Desatado', description: 'Activa una habilidad especial de facción en combate.', category: 'Combate' },
  { id: 'orbital_strike', title: 'Fuego Orbital', description: 'Dispara el Láser Orbital con el Alfil o Torre del Futuro.', faction: 'future', category: 'Combate' },
  { id: 'shield_wall', title: 'Muro Templario', description: 'Resiste un ataque con el Escudo de Acero medieval.', faction: 'medieval', category: 'Combate' },
  { id: 'spore_swarm', title: 'Mutación Letal', description: 'Ejecuta una mutación o control mental alienígena.', faction: 'alien', category: 'Combate' },
  { id: 'checkmate_3d', title: 'Ejecución de Estudio', description: 'Completa un Jaque Mate en Modo 3D Estudio.', category: 'Combate' },
  { id: 'brilliant_move', title: 'Genio Táctico (!!)', description: 'Realiza una jugada clasificada como Brillante (!!).', category: 'Combate' },
  { id: 'tower_floor_1', title: 'Primer Peldaño', description: 'Supera el Piso 1 de la Ascensión Roguelike.', category: 'Campaña' },
  { id: 'tower_floor_3', title: 'Cazador de Reliquias', description: 'Alcanza el Piso 3 en la Torre del Éter.', category: 'Campaña' },
  { id: 'tower_champion', title: 'Conquistador del Éter', description: 'Derrota al Arquitecto Supremo en el Piso 5.', category: 'Campaña' },
  { id: 'puzzle_novice', title: 'Ojo Táctico', description: 'Resuelve 5 Puzzles Tácticos de Facciones.', category: 'Puzzles' },
  { id: 'puzzle_adept', title: 'Calculador Preciso', description: 'Resuelve 15 Puzzles Tácticos de Facciones.', category: 'Puzzles' },
  { id: 'puzzle_master', title: 'Gran Maestro de Puzzles', description: 'Completa los 60 Puzzles Tácticos.', category: 'Puzzles' },
  { id: 'arena_explorer', title: 'Arquitecto de Arenas', description: 'Combate en los 5 escenarios 3D de estudio.', category: 'Maestría' },
  { id: 'speed_blitz', title: 'Reflejos Blitz', description: 'Gana una partida en control de tiempo Blitz o Bullet.', category: 'Combate' },
  { id: 'overpowered_slayer', title: 'Caza-Jefes', description: 'Vence a Stockfish en modo Overpowered.', category: 'Combate' },
  { id: 'flawless_king', title: 'Rey Intocable', description: 'Gana sin perder tu Dama.', category: 'Maestría' },
  { id: 'knight_fork', title: 'Salto Cuántico', description: 'Ejecuta un ataque con Caballo en 3D.', category: 'Combate' },
  { id: 'grandmaster_10', title: 'Leyenda del Éter', description: 'Acumula 10 victorias totales en tu historial.', category: 'Maestría' },
  { id: 'quantum_scholar', title: 'Erudito Cuántico', description: 'Juega una partida en el Archivo Cuántico.', faction: 'future', category: 'Maestría' },
  { id: 'solar_smith', title: 'Herrero Estelar', description: 'Juega una partida en la Forja Estelar.', faction: 'medieval', category: 'Maestría' },
  { id: 'bullet_time_kill', title: 'Impacto en Cámara Lenta', description: 'Captura la Dama enemiga activando Bullet-Time 3D.', category: 'Combate' },
  { id: 'opening_theorist', title: 'Teórico de Aperturas', description: 'Completa una apertura clásica de 5 jugadas.', category: 'Maestría' },
  { id: 'relic_hoarder', title: 'Coleccionista de Reliquias', description: 'Equipa 4 reliquias simultáneas en una incursión.', category: 'Campaña' },
  { id: 'elite_challenger', title: 'Asalto de Élite', description: 'Elige y supera un nodo de Élite en la Torre.', category: 'Campaña' },
  { id: 'puzzle_streak_5', title: 'Racha Imparable', description: 'Alcanza una racha de 5 puzzles consecutivos.', category: 'Puzzles' },
  { id: 'puzzle_rating_1400', title: 'Maestro Táctico 1400', description: 'Alcanza 1400 de ELO en Puzzles Tácticos.', category: 'Puzzles' },
  { id: 'gm_analyzer', title: 'Analista Crítico', description: 'Revisa una partida en el Analizador Gran Maestro.', category: 'Maestría' },
  { id: 'retry_blunder', title: 'Segunda Oportunidad', description: 'Practica una variante desde el Analizador Post-Partida.', category: 'Maestría' },
  { id: 'camera_director', title: 'Director de Cámaras', description: 'Alterna entre las 5 cámaras preestablecidas 3D.', category: 'Maestría' },
  { id: 'aether_immortal', title: 'Inmortal de Aether', description: 'Desbloquea 20 hazañas tácticas en tu perfil.', category: 'Maestría' },
];

export interface CosmeticPrefs {
  trailStyle: 'faction' | 'plasma' | 'solar' | 'void';
  boardFinish: 'gloss' | 'matte' | 'obsidian' | 'crystal';
  commanderTitle: string;
}

const ACH_STORAGE_KEY = 'aether_achievements_v1';
const COSMETIC_STORAGE_KEY = 'aether_cosmetics_v1';

export function loadUnlockedAchievements(): string[] {
  try {
    const raw = localStorage.getItem(ACH_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function unlockAchievement(id: string): string[] {
  const current = new Set(loadUnlockedAchievements());
  current.add(id);
  const next = Array.from(current);
  try {
    localStorage.setItem(ACH_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadCosmeticPrefs(): CosmeticPrefs {
  try {
    const raw = localStorage.getItem(COSMETIC_STORAGE_KEY);
    if (!raw) {
      return { trailStyle: 'faction', boardFinish: 'gloss', commanderTitle: 'Comandante Táctico' };
    }
    const parsed = JSON.parse(raw) as Partial<CosmeticPrefs>;
    return {
      trailStyle: parsed.trailStyle ?? 'faction',
      boardFinish: parsed.boardFinish ?? 'gloss',
      commanderTitle: parsed.commanderTitle ?? 'Comandante Táctico',
    };
  } catch {
    return { trailStyle: 'faction', boardFinish: 'gloss', commanderTitle: 'Comandante Táctico' };
  }
}

export function saveCosmeticPrefs(prefs: CosmeticPrefs): void {
  try {
    localStorage.setItem(COSMETIC_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
