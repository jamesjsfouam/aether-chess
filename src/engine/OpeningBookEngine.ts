import { coordsToUci } from './fen';
import type { FactionId, LegalMove } from './types';

export interface OpeningLine {
  name: string;
  moves: string[];
  preferredFaction: FactionId;
}

// 64 Curated Real Chess Opening Lines (M681-M695)
export const OPENING_BOOK: OpeningLine[] = [
  { name: 'Siciliana Najdorf', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'a7a6'], preferredFaction: 'future' },
  { name: 'Siciliana Dragón', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'g7g6'], preferredFaction: 'alien' },
  { name: 'Siciliana Clásica', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'b8c6'], preferredFaction: 'medieval' },
  { name: 'Siciliana Scheveningen', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'e7e6'], preferredFaction: 'future' },
  { name: 'Siciliana Sveshnikov', moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'e7e5'], preferredFaction: 'alien' },
  { name: 'Siciliana Taimanov', moves: ['e2e4', 'c7c5', 'g1f3', 'e7e6', 'd2d4', 'c5d4', 'f3d4', 'b8c6'], preferredFaction: 'future' },
  { name: 'Siciliana Kan', moves: ['e2e4', 'c7c5', 'g1f3', 'e7e6', 'd2d4', 'c5d4', 'f3d4', 'a7a6'], preferredFaction: 'alien' },
  { name: 'Siciliana Dragón Acelerado', moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g7g6'], preferredFaction: 'alien' },
  { name: 'Siciliana Alapin', moves: ['e2e4', 'c7c5', 'c2c3', 'd7d5', 'e4d5', 'd8d5', 'd2d4', 'g8f6'], preferredFaction: 'medieval' },
  { name: 'Siciliana Cerrada', moves: ['e2e4', 'c7c5', 'b1c3', 'b8c6', 'g2g3', 'g7g6', 'f1g2', 'f8g7'], preferredFaction: 'future' },
  { name: 'Siciliana Moscú', moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'f1b5', 'c8d7'], preferredFaction: 'medieval' },
  { name: 'Siciliana Rossolimo', moves: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'f1b5', 'g7g6'], preferredFaction: 'future' },
  { name: 'Ruy López Morphy', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7'], preferredFaction: 'medieval' },
  { name: 'Ruy López Berlín', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6', 'e1g1', 'f6e4'], preferredFaction: 'future' },
  { name: 'Ruy López Marshall', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5'], preferredFaction: 'medieval' },
  { name: 'Ruy López Cambio', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6', 'd7c6'], preferredFaction: 'medieval' },
  { name: 'Ruy López Chigorin', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6'], preferredFaction: 'medieval' },
  { name: 'Ruy López Breyer', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'b7b5'], preferredFaction: 'future' },
  { name: 'Italiana Giuoco Piano', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d3', 'd7d6'], preferredFaction: 'medieval' },
  { name: 'Italiana Dos Caballos', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8e7'], preferredFaction: 'medieval' },
  { name: 'Italiana Gambito Evans', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4', 'c5b4'], preferredFaction: 'medieval' },
  { name: 'Escocesa Clásica', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'f8c5'], preferredFaction: 'medieval' },
  { name: 'Escocesa Mieses', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6'], preferredFaction: 'future' },
  { name: 'Petrov Clásica', moves: ['e2e4', 'e7e5', 'g1f3', 'g8f6', 'f3e5', 'd7d6', 'e5f3', 'f6e4'], preferredFaction: 'future' },
  { name: 'Petrov Nimzowitsch', moves: ['e2e4', 'e7e5', 'g1f3', 'g8f6', 'd2d4', 'f6e4', 'f1d3', 'd7d5'], preferredFaction: 'future' },
  { name: 'Viena Clásica', moves: ['e2e4', 'e7e5', 'b1c3', 'g8f6', 'f1c4', 'f6e4'], preferredFaction: 'medieval' },
  { name: 'Gambito de Rey Aceptado', moves: ['e2e4', 'e7e5', 'f2f4', 'e5f4', 'g1f3', 'g7g5'], preferredFaction: 'alien' },
  { name: 'Philidor Hanham', moves: ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'g8f6', 'b1c3', 'b8d7'], preferredFaction: 'medieval' },
  { name: 'Francesa Winawer', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'f8b4', 'e4e5', 'c7c5'], preferredFaction: 'future' },
  { name: 'Francesa Tarrasch', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1d2', 'g8f6', 'e4e5', 'f6d7'], preferredFaction: 'medieval' },
  { name: 'Francesa Avance', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4e5', 'c7c5', 'c2c3', 'b8c6'], preferredFaction: 'medieval' },
  { name: 'Francesa Cambio', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4d5', 'e6d5', 'g1f3', 'g8f6'], preferredFaction: 'classic' },
  { name: 'Francesa Rubinstein', moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'b8d7'], preferredFaction: 'future' },
  { name: 'Caro-Kann Clásica', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'c8f5'], preferredFaction: 'medieval' },
  { name: 'Caro-Kann Avance', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5', 'c8f5', 'g1f3', 'e7e6'], preferredFaction: 'future' },
  { name: 'Caro-Kann Panov', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4d5', 'c6d5', 'c2c4', 'g8f6'], preferredFaction: 'future' },
  { name: 'Caro-Kann Tartakower', moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'g8f6'], preferredFaction: 'alien' },
  { name: 'Escandinava Qa5', moves: ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5', 'd2d4', 'g8f6'], preferredFaction: 'medieval' },
  { name: 'Escandinava Nf6', moves: ['e2e4', 'd7d5', 'e4d5', 'g8f6', 'd2d4', 'f6d5', 'g1f3', 'c8g4'], preferredFaction: 'alien' },
  { name: 'Alekhine Cuatro Peones', moves: ['e2e4', 'g8f6', 'e4e5', 'f6d5', 'd2d4', 'd7d6', 'c2c4', 'd5b6'], preferredFaction: 'alien' },
  { name: 'Pirc Austriaca', moves: ['e2e4', 'd7d6', 'd2d4', 'g8f6', 'b1c3', 'g7g6', 'f2f4', 'f8g7'], preferredFaction: 'alien' },
  { name: 'Moderna Robatsch', moves: ['e2e4', 'g7g6', 'd2d4', 'f8g7', 'b1c3', 'd7d6', 'g1f3', 'g8f6'], preferredFaction: 'alien' },
  { name: 'Gambito de Dama Declinado', moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c1g5', 'f8e7'], preferredFaction: 'medieval' },
  { name: 'Gambito de Dama Aceptado', moves: ['d2d4', 'd7d5', 'c2c4', 'd5c4', 'g1f3', 'g8f6', 'e2e3', 'e7e6'], preferredFaction: 'future' },
  { name: 'Defensa Eslava', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'd5c4'], preferredFaction: 'medieval' },
  { name: 'Defensa Semi-Eslava', moves: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'e7e6'], preferredFaction: 'medieval' },
  { name: 'Gambito de Dama Tarrasch', moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'c7c5', 'c4d5', 'e6d5'], preferredFaction: 'future' },
  { name: 'Catalana Abierta', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3', 'd7d5', 'f1g2', 'd5c4'], preferredFaction: 'future' },
  { name: 'Catalana Cerrada', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3', 'd7d5', 'f1g2', 'f8e7'], preferredFaction: 'future' },
  { name: 'India de Rey Mar del Plata', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8'], preferredFaction: 'alien' },
  { name: 'India de Rey Sämisch', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'f2f3', 'e8g8'], preferredFaction: 'medieval' },
  { name: 'India de Rey Fianchetto', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'g1f3', 'f8g7', 'g2g3', 'e8g8'], preferredFaction: 'future' },
  { name: 'Nimzo-India Rubinstein', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'e2e3', 'e8g8'], preferredFaction: 'future' },
  { name: 'Nimzo-India Sämisch', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'a2a3', 'b4c3'], preferredFaction: 'medieval' },
  { name: 'India de Dama', moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g1f3', 'b7b6', 'g2g3', 'c8b7'], preferredFaction: 'future' },
  { name: 'Grünfeld Cambio', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'd7d5', 'c4d5', 'f6d5', 'e2e4', 'd5c3'], preferredFaction: 'future' },
  { name: 'Grünfeld Rusa', moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'd7d5', 'g1f3', 'f8g7', 'd1b3', 'd5c4'], preferredFaction: 'alien' },
  { name: 'Benoni Moderna', moves: ['d2d4', 'g8f6', 'c2c4', 'c7c5', 'd4d5', 'e7e6', 'b1c3', 'e6d5'], preferredFaction: 'alien' },
  { name: 'Gambito Benko', moves: ['d2d4', 'g8f6', 'c2c4', 'c7c5', 'd4d5', 'b7b5', 'c4b5', 'a7a6'], preferredFaction: 'alien' },
  { name: 'Holandesa Leningrado', moves: ['d2d4', 'f7f5', 'g2g3', 'g8f6', 'f1g2', 'g7g6', 'g1f3', 'f8g7'], preferredFaction: 'alien' },
  { name: 'Sistema Londres', moves: ['d2d4', 'd7d5', 'g1f3', 'g8f6', 'c1f4', 'e7e6', 'e2e3', 'f8d6'], preferredFaction: 'medieval' },
  { name: 'Inglesa Simétrica', moves: ['c2c4', 'c7c5', 'b1c3', 'b8c6', 'g2g3', 'g7g6', 'f1g2', 'f8g7'], preferredFaction: 'future' },
  { name: 'Inglesa Siciliana Invertida', moves: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g1f3', 'b8c6', 'g2g3', 'd7d5'], preferredFaction: 'future' },
  { name: 'Apertura Réti', moves: ['g1f3', 'd7d5', 'c2c4', 'e7e6', 'g2g3', 'g8f6', 'f1g2', 'f8e7'], preferredFaction: 'future' },
];

export function pickOpeningBookMove(
  moveHistoryUci: string[],
  legalMoves: LegalMove[],
  faction: FactionId
): { move: LegalMove; openingName: string } | null {
  if (moveHistoryUci.length >= 10 || legalMoves.length === 0) return null;

  const ply = moveHistoryUci.length;
  const candidates: { line: OpeningLine; move: LegalMove; weight: number }[] = [];

  for (const line of OPENING_BOOK) {
    if (line.moves.length <= ply) continue;
    let matches = true;
    for (let i = 0; i < ply; i++) {
      if (line.moves[i] !== moveHistoryUci[i]) {
        matches = false;
        break;
      }
    }
    if (!matches) continue;

    const nextUci = line.moves[ply];
    const legal = legalMoves.find((m) => coordsToUci(m.from, m.to, m.promotion) === nextUci);
    if (!legal) continue;

    candidates.push({
      line,
      move: legal,
      weight: line.preferredFaction === faction ? 3 : 1,
    });
  }

  if (candidates.length === 0) return null;

  const totalWeight = candidates.reduce((s, c) => s + c.weight, 0);
  let r = Math.random() * totalWeight;
  for (const c of candidates) {
    r -= c.weight;
    if (r <= 0) {
      return { move: c.move, openingName: c.line.name };
    }
  }
  return { move: candidates[0].move, openingName: candidates[0].line.name };
}
