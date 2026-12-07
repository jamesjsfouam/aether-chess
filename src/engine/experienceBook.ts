import { coordsToUci } from './fen';
import type { Board, Color, GameState } from './types';

export interface ExperienceMoveStat {
  wins: number;
  losses: number;
  draws: number;
}

export type ExperienceBookData = Record<string, Record<string, ExperienceMoveStat>>;

const STORAGE_KEY = 'aether_chess_experience_book_v1';
const MAX_POSITIONS = 2500;

export function computeBoardSignature(board: Board, turn: Color): string {
  return (
    turn +
    ':' +
    board
      .map((row) => row.map((p) => (p ? `${p.color}${p.type}` : '.')).join(''))
      .join('/')
  );
}

export function loadExperienceBook(): ExperienceBookData {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ExperienceBookData;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveExperienceBook(book: ExperienceBookData): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const keys = Object.keys(book);
    if (keys.length > MAX_POSITIONS) {
      const trimmed: ExperienceBookData = {};
      for (const k of keys.slice(keys.length - MAX_POSITIONS)) {
        trimmed[k] = book[k];
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(book));
  } catch {
    // Ignore storage quota errors
  }
}

export function getExperienceBonusesForState(
  state: GameState,
  bookOverride?: ExperienceBookData
): Record<string, number> {
  const book = bookOverride ?? loadExperienceBook();
  const sig = computeBoardSignature(state.board, state.turn);
  const entries = book[sig];
  if (!entries) return {};

  const bonuses: Record<string, number> = {};
  for (const [uci, stat] of Object.entries(entries)) {
    const net = stat.wins - stat.losses + stat.draws * 0.15;
    const cp = Math.max(-90, Math.min(110, Math.round(net * 18)));
    if (cp !== 0) {
      bonuses[uci] = cp;
    }
  }
  return bonuses;
}

export function recordMatchIntoExperienceBook(
  state: GameState,
  bookOverride?: ExperienceBookData
): ExperienceBookData {
  const book = bookOverride ?? loadExperienceBook();
  const { moveHistory, boardHistory, winner } = state;
  const maxLearnPlies = Math.min(moveHistory.length, boardHistory.length - 1, 40);

  for (let i = 0; i < maxLearnPlies; i++) {
    const mv = moveHistory[i];
    const prevBoard = boardHistory[i];
    if (!mv || !prevBoard || !mv.from || !mv.to) continue;

    const sig = computeBoardSignature(prevBoard, mv.color);
    const uci = coordsToUci(mv.from, mv.to);
    if (!book[sig]) book[sig] = {};
    if (!book[sig][uci]) book[sig][uci] = { wins: 0, losses: 0, draws: 0 };

    if (winner === null) {
      book[sig][uci].draws += 1;
    } else if (winner === mv.color) {
      book[sig][uci].wins += 1;
    } else {
      book[sig][uci].losses += 1;
    }
  }

  if (!bookOverride) {
    saveExperienceBook(book);
  }
  return book;
}

export function getExperienceBookStats(): { positions: number; moveEntries: number } {
  const book = loadExperienceBook();
  const positions = Object.keys(book).length;
  let moveEntries = 0;
  for (const pos of Object.values(book)) {
    moveEntries += Object.keys(pos).length;
  }
  return { positions, moveEntries };
}
