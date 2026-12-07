import { createInitialGameState, isKingInCheck, makePiece } from './chessRules';
import { createPresetDeck, PIECE_LABELS } from './factions';
import { coordsToSquare, uciToCoords } from './fen';
import type { Coord, FactionId, GameMode, GameState, PieceType } from './types';

export type PuzzleCategory =
  | 'Fundamentos de Facción'
  | 'Combinaciones de Habilidad'
  | 'Redes de Mate'
  | 'Finales de Gran Maestro';

export interface TacticalPuzzle {
  id: string;
  index: number;
  title: string;
  faction: Exclude<FactionId, 'classic'>;
  category: PuzzleCategory;
  fen: string;
  objective: 'mate' | 'ability';
  mode: GameMode;
  solutionFrom: Coord;
  solutionTo: Coord;
  hintPiece: string;
  hint: string;
}

type PuzzleFaction = Exclude<FactionId, 'classic'>;

const UNIQUE_MATES: ReadonlyArray<readonly [PuzzleFaction, string, string, PieceType]> = [
  ['future', '4BK2/7k/3N4/6p1/8/1n6/2R5/8 w - - 0 1', 'c2h2', 'r'],
  ['future', '4B1k1/8/7K/8/8/8/1Q6/8 w - - 0 1', 'b2g7', 'q'],
  ['future', '8/4p3/8/8/5N2/7R/2R5/1K2k2n w - - 0 1', 'h3h1', 'r'],
  ['future', '8/8/7N/8/8/1BR4K/8/7k w - - 0 1', 'c3c1', 'r'],
  ['future', '2B4k/8/7K/2Q5/8/1n5p/8/8 w - - 0 1', 'c5f8', 'q'],
  ['future', '8/8/8/8/6R1/4N3/4K1R1/7k w - - 0 1', 'g4h4', 'r'],
  ['future', '8/6B1/6n1/R7/8/6K1/1N5p/7k w - - 0 1', 'a5a1', 'r'],
  ['future', '4Q3/k7/8/K7/8/6B1/8/8 w - - 0 1', 'e8b8', 'q'],
  ['future', 'k7/4R3/pK6/N7/8/R7/5n2/8 w - - 0 1', 'e7e8', 'r'],
  ['future', 'N6k/8/7K/8/8/8/3R4/8 w - - 0 1', 'd2d8', 'r'],
  ['future', '8/8/6Q1/3B4/k7/1pK5/3n4/8 w - - 0 1', 'g6a6', 'q'],
  ['future', '8/8/8/1R6/4R3/4K3/7N/4k3 w - - 0 1', 'b5b1', 'r'],
  ['future', 'R7/8/3B4/4NK1k/5n2/8/8/8 w - - 0 1', 'a8h8', 'r'],
  ['future', '8/7Q/4B3/8/8/7K/8/7k w - - 0 1', 'h7b1', 'q'],
  ['future', '6R1/8/7K/1R6/7k/1n5p/2N5/8 w - - 0 1', 'b5h5', 'r'],
  ['future', '5K1k/8/8/R7/8/8/4B3/8 w - - 0 1', 'a5h5', 'r'],
  ['future', '5k2/8/5K2/8/6p1/3n3B/8/2Q5 w - - 0 1', 'c1c8', 'q'],
  ['future', '8/3R4/8/8/8/1K6/8/k4N2 w - - 0 1', 'd7d1', 'r'],
  ['medieval', '2B5/4R3/8/k1K5/8/8/p4n2/8 w - - 0 1', 'e7a7', 'r'],
  ['medieval', '1k6/8/K7/8/1B6/8/3Q4/8 w - - 0 1', 'd2d8', 'q'],
  ['medieval', 'k7/p7/K7/8/8/8/R6R/1n4N1 w - - 0 1', 'h2h8', 'r'],
  ['medieval', '7k/8/7K/1R6/8/4B3/8/8 w - - 0 1', 'b5b8', 'r'],
  ['medieval', '8/2n5/B2Q4/8/8/7K/6p1/7k w - - 0 1', 'd6h2', 'q'],
  ['medieval', '3k4/R7/8/2K2R2/8/8/8/7N w - - 0 1', 'f5f8', 'r'],
  ['medieval', '8/1Rn5/p7/8/kB6/8/K3N3/8 w - - 0 1', 'e2c3', 'n'],
  ['medieval', '1B6/8/1Q6/8/8/7K/8/7k w - - 0 1', 'b6b1', 'q'],
  ['medieval', '4k3/6R1/4p1N1/6K1/8/3n4/5R2/8 w - - 0 1', 'f2f8', 'r'],
  ['medieval', 'k7/2K5/8/8/4NB2/3R4/8/8 w - - 0 1', 'd3a3', 'r'],
  ['medieval', '2K5/k7/6B1/8/p7/2Q5/8/7n w - - 0 1', 'c3a5', 'q'],
  ['medieval', '8/8/8/8/6N1/2K1R3/8/2k5 w - - 0 1', 'e3e1', 'r'],
  ['medieval', '7N/6R1/8/7n/B6p/7k/8/7K w - - 0 1', 'a4d7', 'b'],
  ['medieval', '8/8/8/2B5/8/3Q4/8/2k2K2 w - - 0 1', 'c5a3', 'b'],
  ['medieval', '6n1/8/8/7p/2R5/1N2R3/7k/5K2 w - - 0 1', 'c4h4', 'r'],
  ['medieval', 'k7/7R/K5B1/8/8/1N6/8/8 w - - 0 1', 'h7h8', 'r'],
  ['medieval', '8/4Q3/8/5B2/K7/8/8/k7 w - - 0 1', 'e7a3', 'q'],
  ['medieval', '3R2R1/7N/8/8/k1K5/8/8/8 w - - 0 1', 'd8a8', 'r'],
  ['alien', '7R/8/8/8/8/7p/1n3B1k/5KN1 w - - 0 1', 'h8h3', 'r'],
  ['alien', '7k/3Q4/8/7K/4B3/8/8/8 w - - 0 1', 'd7h7', 'q'],
  ['alien', '8/4N3/3n4/p7/8/8/2RR4/k2K4 w - - 0 1', 'c2c1', 'r'],
  ['alien', '8/8/8/3N4/6B1/7K/2R5/7k w - - 0 1', 'c2c1', 'r'],
  ['alien', 'n7/7p/1Q1B4/8/8/7K/8/7k w - - 0 1', 'b6b1', 'q'],
  ['alien', 'N7/8/8/1R6/8/K6R/8/k7 w - - 0 1', 'h3h1', 'r'],
  ['alien', '3B4/8/8/8/1N6/1K2R3/p7/k7 w - - 0 1', 'e3e1', 'r'],
  ['alien', '6Q1/5B2/8/8/8/K7/8/k7 w - - 0 1', 'g8g1', 'q'],
  ['alien', '4R3/6R1/8/8/N7/7k/8/3n3K w - - 0 1', 'e8h8', 'r'],
  ['alien', '2R5/4N3/8/8/8/8/8/kBK5 w - - 0 1', 'c8a8', 'r'],
  ['alien', '8/4n3/6B1/1Q6/K7/8/8/k7 w - - 0 1', 'b5b1', 'q'],
  ['alien', '8/8/4R2N/8/7K/8/2R5/7k w - - 0 1', 'e6e1', 'r'],
  ['alien', '8/7p/1n6/1B6/8/1N5K/2R5/7k w - - 0 1', 'c2c1', 'r'],
  ['alien', '8/8/8/8/8/8/6Q1/3Bk2K w - - 0 1', 'g2e2', 'q'],
  ['alien', '4k2n/R7/8/1RK5/8/5p2/1N6/8 w - - 0 1', 'b5b8', 'r'],
  ['alien', '7k/8/3R3K/8/8/8/8/5BN1 w - - 0 1', 'd6d8', 'r'],
  ['alien', '8/8/5B2/p7/k7/6Q1/2K5/7n w - - 0 1', 'g3b3', 'q'],
  ['alien', '8/2R5/8/8/K7/2N5/5R2/k7 w - - 0 1', 'f2a2', 'r'],
];

const ABILITY_PUZZLES: ReadonlyArray<readonly [PuzzleFaction, string, string, GameMode, string, string, string]> = [
  ['future', 'k7/8/8/8/4r3/8/4N3/4K3 w - - 0 1', 'e2d3', 'tactical', 'Pulso en la línea', 'El Caballo Warp cubre al rey. Su pulso puede congelar a la torre cuando aterriza junto a ella.', 'Activa Warp y salta a d3.'],
  ['future', 'k3r3/8/8/8/8/8/8/4K3 w - - 0 1', 'e1e2', 'tactical', 'Matriz de emergencia', 'El rey dispone de una carga de Matriz de Defensa. Intercala un muro situado junto al rey.', 'Activa Matriz de Defensa en e2.'],
  ['medieval', '1k4r1/8/8/8/8/8/8/6K1 w - - 0 1', 'g1g2', 'tactical', 'La leva del bastión', 'El rey puede llamar a un Escudero para bloquear la columna g.', 'Invoca un peón en g2 con Llamado a las Armas.'],
  ['medieval', '2R1r3/8/k7/8/8/8/8/4K3 w - - 0 1', 'c8e8', 'overpowered', 'La catapulta de hierro', 'La torre de c8 puede neutralizar al atacante sin cambiar de casilla.', 'Usa Fuego de Catapulta sobre e8.'],
  ['alien', 'k5r1/8/8/8/8/8/5P2/6K1 w - - 0 1', 'g1f2', 'tactical', 'Cambio de huésped', 'Al rey le queda una carga de Simbiosis. Un aliado ocupa la salida segura.', 'Intercambia al rey de g1 por el peón de f2.'],
  ['alien', 'k7/8/8/8/2B5/5n2/8/4K3 w - - 0 1', 'c4f3', 'overpowered', 'Lealtad de la colmena', 'Neutraliza el jaque del caballo cambiando su bando con tu Alfil.', 'Usa Infestación Mental sobre f3.'],
];

function mateTitle(type: PieceType, destination: Coord) {
  return `${PIECE_LABELS[type]} · ${coordsToSquare(destination)}`;
}

export const TACTICAL_PUZZLES: TacticalPuzzle[] = [
  ...UNIQUE_MATES.map(([faction, fen, uci, type], i): Omit<TacticalPuzzle, 'index'> => {
    const solution = uciToCoords(uci)!;
    const category = i % 18 < 6 ? 'Fundamentos de Facción'
      : i % 18 < 12 ? 'Redes de Mate' : 'Finales de Gran Maestro';
    return {
      id: `mate_${faction}_${i % 18 + 1}`,
      title: `Mate en uno · ${i % 18 + 1}`,
      faction, category, fen, objective: 'mate', mode: 'tactical',
      solutionFrom: solution.from, solutionTo: solution.to,
      hintPiece: `Busca el jaque decisivo con ${PIECE_LABELS[type].toLowerCase()} desde ${coordsToSquare(solution.from)}.`,
      hint: mateTitle(type, solution.to),
    };
  }),
  ...ABILITY_PUZZLES.map(([faction, fen, uci, mode, title, hintPiece, hint], i): Omit<TacticalPuzzle, 'index'> => {
    const solution = uciToCoords(uci)!;
    return {
      id: `ability_${i + 1}`, faction, fen, title, hintPiece, hint, mode,
      category: 'Combinaciones de Habilidad', objective: 'ability',
      solutionFrom: solution.from, solutionTo: solution.to,
    };
  }),
].map((puzzle, i) => ({ ...puzzle, index: i + 1 }));

export function createPuzzlePosition(puzzle: TacticalPuzzle): GameState {
  const deck = createPresetDeck(puzzle.faction);
  const state = createInitialGameState(deck, puzzle.mode);
  state.board = puzzle.fen.split(' ')[0].split('/').map((rank, row) => {
    let col = 0;
    return [...rank].flatMap((char) => {
      const empty = Number(char);
      if (empty) {
        col += empty;
        return Array<null>(empty).fill(null);
      }
      const piece = makePiece(char === char.toUpperCase() ? 'w' : 'b', char.toLowerCase() as PieceType, deck, `puzzle_${row}_${col++}`, puzzle.mode);
      piece.hasMoved = true;
      return [piece];
    });
  });
  state.boardHistory = [];
  state.positionCounts = {};
  state.rewindHistory = [];
  state.status = isKingInCheck(state, 'w') ? 'check' : 'playing';
  return state;
}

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
