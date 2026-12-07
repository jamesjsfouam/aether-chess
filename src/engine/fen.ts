import type { Board, Coord, GameState, PieceType } from './types';

const FILES = 'abcdefgh';

export function coordsToSquare(c: Coord): string {
  return `${FILES[c.col]}${8 - c.row}`;
}

export function squareToCoords(sq: string): Coord | null {
  if (!sq || sq.length < 2) return null;
  const col = FILES.indexOf(sq[0]);
  const rank = parseInt(sq[1], 10);
  if (col < 0 || col > 7 || Number.isNaN(rank) || rank < 1 || rank > 8) return null;
  return { row: 8 - rank, col };
}

export function coordsToUci(from: Coord, to: Coord, promotion?: PieceType): string {
  return `${coordsToSquare(from)}${coordsToSquare(to)}${promotion ? promotion : ''}`;
}

export function uciToCoords(uci: string): { from: Coord; to: Coord; promotion?: PieceType } | null {
  if (!uci || uci.length < 4) return null;
  const from = squareToCoords(uci.slice(0, 2));
  const to = squareToCoords(uci.slice(2, 4));
  if (!from || !to) return null;
  const promoChar = uci[4] as PieceType | undefined;
  const promotion =
    promoChar && ['q', 'r', 'b', 'n'].includes(promoChar) ? promoChar : undefined;
  return { from, to, promotion };
}

export function computeCastlingRights(board: Board): string {
  let rights = '';
  const wk = board[7][4];
  if (wk && wk.color === 'w' && wk.type === 'k' && !wk.hasMoved) {
    const wrK = board[7][7];
    if (wrK && wrK.color === 'w' && wrK.type === 'r' && !wrK.hasMoved) rights += 'K';
    const wrQ = board[7][0];
    if (wrQ && wrQ.color === 'w' && wrQ.type === 'r' && !wrQ.hasMoved) rights += 'Q';
  }
  const bk = board[0][4];
  if (bk && bk.color === 'b' && bk.type === 'k' && !bk.hasMoved) {
    const brK = board[0][7];
    if (brK && brK.color === 'b' && brK.type === 'r' && !brK.hasMoved) rights += 'k';
    const brQ = board[0][0];
    if (brQ && brQ.color === 'b' && brQ.type === 'r' && !brQ.hasMoved) rights += 'q';
  }
  return rights || '-';
}

export function hasBothKings(board: Board): boolean {
  let whiteKing = false;
  let blackKing = false;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p?.type === 'k') {
        if (p.color === 'w') whiteKing = true;
        if (p.color === 'b') blackKing = true;
      }
    }
  }
  return whiteKing && blackKing;
}

export function boardToFEN(state: GameState): string {
  const { board, turn, enPassantTarget, halfmoveClock, fullmoveNumber } = state;

  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let rowStr = '';
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          rowStr += String(empty);
          empty = 0;
        }
        const ch = p.type;
        rowStr += p.color === 'w' ? ch.toUpperCase() : ch.toLowerCase();
      }
    }
    if (empty > 0) rowStr += String(empty);
    rows.push(rowStr);
  }

  const castling = computeCastlingRights(board);

  let ep = '-';
  if (
    enPassantTarget &&
    (enPassantTarget.row === 2 || enPassantTarget.row === 5) &&
    board[enPassantTarget.row][enPassantTarget.col] === null
  ) {
    // Also verify an enemy pawn is adjacent to make EP valid for Stockfish
    const adjRow = enPassantTarget.row === 2 ? 3 : 4;
    const targetColor = turn;
    const hasAdjacentPawn =
      (enPassantTarget.col > 0 &&
        board[adjRow][enPassantTarget.col - 1]?.color === targetColor &&
        board[adjRow][enPassantTarget.col - 1]?.type === 'p') ||
      (enPassantTarget.col < 7 &&
        board[adjRow][enPassantTarget.col + 1]?.color === targetColor &&
        board[adjRow][enPassantTarget.col + 1]?.type === 'p');
    if (hasAdjacentPawn) {
      ep = coordsToSquare(enPassantTarget);
    }
  }

  const half = Math.max(0, Math.min(99, halfmoveClock));
  const full = Math.max(1, fullmoveNumber);

  return `${rows.join('/')} ${turn} ${castling} ${ep} ${half} ${full}`;
}

export function validateFideFEN(fen: string, allowBackRankPawns = false): { valid: boolean; reason?: string } {
  const parts = fen.trim().split(/\s+/);
  if (parts.length !== 6) {
    return { valid: false, reason: 'FEN inválido: debe tener 6 campos.' };
  }
  const [placement, side, castling, , halfStr, fullStr] = parts;
  if (side !== 'w' && side !== 'b') {
    return { valid: false, reason: 'FEN inválido: turno incorrecto.' };
  }
  const ranks = placement.split('/');
  if (ranks.length !== 8) {
    return { valid: false, reason: 'FEN inválido: debe tener 8 filas.' };
  }

  let whiteKings = 0;
  let blackKings = 0;
  const grid: string[][] = [];

  for (let r = 0; r < 8; r++) {
    const rowArr: string[] = [];
    for (const ch of ranks[r]) {
      if (ch >= '1' && ch <= '8') {
        const n = parseInt(ch, 10);
        for (let i = 0; i < n; i++) rowArr.push('');
      } else if ('pnbrqkPNBRQK'.includes(ch)) {
        if (!allowBackRankPawns && (r === 0 || r === 7) && (ch === 'p' || ch === 'P')) {
          return { valid: false, reason: `FEN inválido: peón ilegal en fila ${8 - r}.` };
        }
        if (ch === 'K') whiteKings += 1;
        if (ch === 'k') blackKings += 1;
        rowArr.push(ch);
      } else {
        return { valid: false, reason: `FEN inválido: carácter desconocido '${ch}'.` };
      }
    }
    if (rowArr.length !== 8) {
      return { valid: false, reason: `FEN inválido: longitud de fila ${8 - r} != 8.` };
    }
    grid.push(rowArr);
  }

  if (whiteKings !== 1 || blackKings !== 1) {
    return { valid: false, reason: `FEN inválido: Reyes K=${whiteKings}, k=${blackKings}.` };
  }

  if (castling !== '-') {
    if (castling.includes('K') && (grid[7][4] !== 'K' || grid[7][7] !== 'R')) {
      return { valid: false, reason: 'FEN inválido: derecho K sin Rey/Torre inicial.' };
    }
    if (castling.includes('Q') && (grid[7][4] !== 'K' || grid[7][0] !== 'R')) {
      return { valid: false, reason: 'FEN inválido: derecho Q sin Rey/Torre inicial.' };
    }
    if (castling.includes('k') && (grid[0][4] !== 'k' || grid[0][7] !== 'r')) {
      return { valid: false, reason: 'FEN inválido: derecho k sin Rey/Torre inicial.' };
    }
    if (castling.includes('q') && (grid[0][4] !== 'k' || grid[0][0] !== 'r')) {
      return { valid: false, reason: 'FEN inválido: derecho q sin Rey/Torre inicial.' };
    }
  }

  const half = parseInt(halfStr, 10);
  const full = parseInt(fullStr, 10);
  if (Number.isNaN(half) || half < 0 || Number.isNaN(full) || full < 1) {
    return { valid: false, reason: 'FEN inválido: contadores de movimiento inválidos.' };
  }

  return { valid: true };
}
