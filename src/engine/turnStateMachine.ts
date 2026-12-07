import { isKingInCheck } from './chessRules';
import { boardToFEN, hasBothKings, validateFideFEN } from './fen';
import type { GameState } from './types';

export type TurnPhase =
  | 'IDLE'
  | 'PLAYER_ACTION'
  | 'ABILITY_RESOLUTION'
  | 'END_OF_PLAYER_TURN_TICK'
  | 'FEN_SERIALIZATION'
  | 'AI_THINKING';

export function validateAndSerializeTurnFEN(state: GameState): {
  valid: boolean;
  fen: string;
  reason?: string;
} {
  if (!hasBothKings(state.board)) {
    return { valid: false, fen: '', reason: 'Falta uno de los Reyes en el tablero.' };
  }
  if (state.status !== 'playing' && state.status !== 'check') {
    return { valid: false, fen: '', reason: `Partida finalizada (${state.status}).` };
  }
  if (state.turn === 'b' && isKingInCheck(state, 'w')) {
    return { valid: false, fen: '', reason: 'FEN inválido: el Rey blanco está en jaque durante el turno negro.' };
  }

  const fen = boardToFEN(state);
  // Symbiosis can legally move a pawn to the king's back rank in the native engine.
  const fideCheck = validateFideFEN(fen, true);
  if (!fideCheck.valid) {
    return { valid: false, fen: '', reason: fideCheck.reason };
  }
  return { valid: true, fen };
}
