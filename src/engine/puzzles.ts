import type { Coord, FactionId } from './types';

export type PuzzleCategory =
  | 'Fundamentos de Facción'
  | 'Combinaciones de Habilidad'
  | 'Sacrificios Mortales'
  | 'Finales de Gran Maestro';

export interface TacticalPuzzle {
  id: string;
  index: number;
  title: string;
  faction: Exclude<FactionId, 'classic'>;
  category: PuzzleCategory;
  fen: string;
  solutionFrom: Coord;
  solutionTo: Coord;
  hintPiece: string;
  hint: string;
}

const BASE_PUZZLES: Omit<TacticalPuzzle, 'id' | 'index'>[] = [
  {
    title: 'Corredor de Titanio',
    faction: 'future',
    category: 'Fundamentos de Facción',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solutionFrom: { row: 7, col: 4 },
    solutionTo: { row: 0, col: 4 },
    hintPiece: 'Observa la Torre en e1 y la debilidad de la octava fila.',
    hint: 'La Torre Aniquilador ejecuta mate directo en e8.',
  },
  {
    title: 'Salto del Corcel Templario',
    faction: 'medieval',
    category: 'Combinaciones de Habilidad',
    fen: '6rk/5Npp/8/8/8/8/8/6K1 w - - 0 1',
    solutionFrom: { row: 1, col: 5 },
    solutionTo: { row: 2, col: 7 },
    hintPiece: 'El Caballo en f7 controla las casillas alrededor del Rey negro.',
    hint: 'Salta a h6 para sellar el mate de esquina.',
  },
  {
    title: 'Colmena de la Reina',
    faction: 'alien',
    category: 'Sacrificios Mortales',
    fen: '6k1/5ppp/8/8/8/5Q2/6PP/6K1 w - - 0 1',
    solutionFrom: { row: 5, col: 5 },
    solutionTo: { row: 0, col: 5 },
    hintPiece: 'La Dama en f3 apunta directamente a la columna abierta.',
    hint: 'Infiltra la Dama en f8 ejecutando mate inmediato.',
  },
  {
    title: 'Prisma Diagonal',
    faction: 'future',
    category: 'Combinaciones de Habilidad',
    fen: '7k/6pp/5N2/8/8/8/1B6/6K1 w - - 0 1',
    solutionFrom: { row: 6, col: 1 },
    solutionTo: { row: 2, col: 5 },
    hintPiece: 'El Alfil en b2 domina la gran diagonal a1-h8.',
    hint: 'Coloca el Alfil Prisma en f6 con el Caballo cubriendo g8.',
  },
  {
    title: 'Asedio de la Torre',
    faction: 'medieval',
    category: 'Sacrificios Mortales',
    fen: '3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1',
    solutionFrom: { row: 6, col: 4 },
    solutionTo: { row: 0, col: 4 },
    hintPiece: 'La batería Dama + Torre en la columna e ejerce presión mortal.',
    hint: 'Penetra en e8 con la Dama respaldada por tu Torre.',
  },
  {
    title: 'Espora Letal',
    faction: 'alien',
    category: 'Fundamentos de Facción',
    fen: '5rk1/5ppp/8/6N1/8/8/7Q/6K1 w - - 0 1',
    solutionFrom: { row: 6, col: 7 },
    solutionTo: { row: 1, col: 7 },
    hintPiece: 'El Caballo en g5 defiende la casilla h7.',
    hint: 'Dama a h7 ejecutando jaque mate directo.',
  },
  {
    title: 'Vector Orbital',
    faction: 'future',
    category: 'Sacrificios Mortales',
    fen: '5rk1/4Qppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solutionFrom: { row: 1, col: 4 },
    solutionTo: { row: 0, col: 5 },
    hintPiece: 'Elimina al defensor principal de la última fila.',
    hint: 'Captura la Torre en f8 con la Dama para desviar la defensa.',
  },
  {
    title: 'Cruzada de Hierro',
    faction: 'medieval',
    category: 'Finales de Gran Maestro',
    fen: '4k3/8/4K3/8/8/8/8/4R3 w - - 0 1',
    solutionFrom: { row: 7, col: 4 },
    solutionTo: { row: 1, col: 4 },
    hintPiece: 'El Rey blanco ya mantiene la oposición frontal.',
    hint: 'Juega Torre a e7 para cortar o dar jaque decisivo.',
  },
  {
    title: 'Mente Colmena',
    faction: 'alien',
    category: 'Finales de Gran Maestro',
    fen: '6k1/5p1p/6p1/8/8/5Q2/5PPP/6K1 w - - 0 1',
    solutionFrom: { row: 5, col: 5 },
    solutionTo: { row: 2, col: 5 },
    hintPiece: 'Las casillas oscuras alrededor del enroque negro están débiles.',
    hint: 'Presiona f6 con la Dama amenazando mate imparable en g7.',
  },
  {
    title: 'Descarga de Singularidad',
    faction: 'future',
    category: 'Finales de Gran Maestro',
    fen: '2r3k1/5ppp/8/8/8/1Q6/5PPP/3R2K1 w - - 0 1',
    solutionFrom: { row: 5, col: 1 },
    solutionTo: { row: 0, col: 1 },
    hintPiece: 'Busca la entrada por la columna b hacia la octava fila.',
    hint: 'Invade b8 con la Dama ganando la columna o forzando el mate.',
  },
];

const CATEGORIES: PuzzleCategory[] = [
  'Fundamentos de Facción',
  'Combinaciones de Habilidad',
  'Sacrificios Mortales',
  'Finales de Gran Maestro',
];

// Full 60-Puzzle Curated Progression (M789-M806)
export const TACTICAL_PUZZLES: TacticalPuzzle[] = Array.from({ length: 60 }, (_, i) => {
  const base = BASE_PUZZLES[i % BASE_PUZZLES.length];
  const cycle = Math.floor(i / BASE_PUZZLES.length);
  const factions: Exclude<FactionId, 'classic'>[] = ['future', 'medieval', 'alien'];
  return {
    ...base,
    id: `puzzle_${i + 1}`,
    index: i + 1,
    category: cycle === 0 ? base.category : CATEGORIES[i % CATEGORIES.length],
    faction: cycle === 0 ? base.faction : factions[(i + cycle) % 3],
    title: cycle === 0 ? base.title : `${base.title} · Nivel ${cycle + 1}`,
  };
});

const PUZZLE_STORAGE_KEY = 'aether_puzzles_solved';
const PUZZLE_STATS_KEY = 'aether_puzzle_stats_v1';

export interface PuzzleStats {
  streak: number;
  bestStreak: number;
  rating: number;
}

export function loadPuzzleStats(): PuzzleStats {
  try {
    const raw = localStorage.getItem(PUZZLE_STATS_KEY);
    if (!raw) return { streak: 0, bestStreak: 0, rating: 1200 };
    const parsed = JSON.parse(raw) as Partial<PuzzleStats>;
    return {
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      rating: typeof parsed.rating === 'number' ? parsed.rating : 1200,
    };
  } catch {
    return { streak: 0, bestStreak: 0, rating: 1200 };
  }
}

export function recordPuzzleAttempt(solved: boolean): PuzzleStats {
  const cur = loadPuzzleStats();
  const next: PuzzleStats = solved
    ? {
        streak: cur.streak + 1,
        bestStreak: Math.max(cur.bestStreak, cur.streak + 1),
        rating: Math.min(2800, cur.rating + 18),
      }
    : {
        streak: 0,
        bestStreak: cur.bestStreak,
        rating: Math.max(800, cur.rating - 10),
      };
  try {
    localStorage.setItem(PUZZLE_STATS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadSolvedPuzzleIds(): string[] {
  try {
    const raw = localStorage.getItem(PUZZLE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markPuzzleSolved(id: string): string[] {
  const current = new Set(loadSolvedPuzzleIds());
  current.add(id);
  const next = Array.from(current);
  try {
    localStorage.setItem(PUZZLE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
