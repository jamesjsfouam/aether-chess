import {
  createInitialGameState,
  detonatePendingLasers,
  executeActiveAbility,
  executeMove,
  getAbilityTargets,
  getAllLegalMoves,
  isKingInCheck,
} from '../src/engine/chessRules';
import {
  UNIT_CATALOG_META,
  createPresetDeck,
  getDeckEnergyCost,
} from '../src/engine/factions';
import type { DeckConfig, GameMode, GameState, LegalMove, PieceType } from '../src/engine/types';

const PIECE_VAL: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function evalBoard(state: GameState): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      let v = PIECE_VAL[p.type];
      if (p.shieldCharges && p.shieldCharges > 0) v += 55 * p.shieldCharges;
      if (p.frozenTurns && p.frozenTurns > 0) v -= 65;
      // Central control bonus
      if (r >= 2 && r <= 5 && c >= 2 && c <= 5) v += 14;
      score += p.color === 'w' ? v : -v;
    }
  }
  return score;
}

function pickBestMove(state: GameState, depth: number, noise = 8): LegalMove | null {
  const moves = getAllLegalMoves(state, state.turn);
  if (moves.length === 0) return null;

  // Order captures first
  const ordered = [...moves].sort((a, b) => {
    const ca = state.board[a.to.row][a.to.col] ? PIECE_VAL[state.board[a.to.row][a.to.col]!.type] : 0;
    const cb = state.board[b.to.row][b.to.col] ? PIECE_VAL[state.board[b.to.row][b.to.col]!.type] : 0;
    return cb - ca;
  });

  const alphaBeta = (s: GameState, d: number, alpha: number, beta: number): number => {
    const mvs = getAllLegalMoves(s, s.turn);
    if (mvs.length === 0) {
      return isKingInCheck(s.board, s.turn, s.hazards) ? (s.turn === 'w' ? -15000 : 15000) : 0;
    }
    if (d <= 0) return evalBoard(s);

    const limited = mvs.slice(0, 16);
    if (s.turn === 'w') {
      let best = -999999;
      for (const mv of limited) {
        const child = executeMove(s, mv);
        const val = alphaBeta(child, d - 1, alpha, beta);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    } else {
      let best = 999999;
      for (const mv of limited) {
        const child = executeMove(s, mv);
        const val = alphaBeta(child, d - 1, alpha, beta);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (alpha >= beta) break;
      }
      return best;
    }
  };

  let bestMove = ordered[0];
  let bestScore = state.turn === 'w' ? -999999 : 999999;

  for (const mv of ordered.slice(0, 18)) {
    const child = executeMove(state, mv);
    const jitter = (Math.random() - 0.5) * noise;
    const sc = alphaBeta(child, depth - 1, -999999, 999999) + jitter;
    if (state.turn === 'w' ? sc > bestScore : sc < bestScore) {
      bestScore = sc;
      bestMove = mv;
    }
  }
  return bestMove;
}

interface MatchResult {
  winner: 'w' | 'b' | 'draw';
  turns: number;
  abilityKills: number;
  normalKills: number;
  abilitiesUsed: number;
}

function simulateMatch(
  whiteDeck: DeckConfig,
  blackFaction: 'medieval' | 'alien' | 'classic' | 'hybrid',
  gameMode: GameMode = 'tactical',
  maxPlies = 90
): MatchResult {
  let state = createInitialGameState(
    whiteDeck,
    gameMode,
    gameMode === 'overpowered' ? 'boss2' : 'boss1'
  );

  // Give Black its thematic faction identity & shields for Medieval/Alien/Hybrid tests
  if (blackFaction !== 'classic') {
    for (let r = 0; r <= 1; r++) {
      for (let c = 0; c < 8; c++) {
        const bp = state.board[r][c];
        if (!bp) continue;
        if (blackFaction === 'medieval') {
          bp.faction = 'medieval';
          if (bp.type === 'p') bp.shieldCharges = 1;
        } else if (blackFaction === 'alien') {
          bp.faction = 'alien';
        } else if (blackFaction === 'hybrid') {
          bp.faction = bp.type === 'p' || bp.type === 'r' ? 'medieval' : 'alien';
          if (bp.type === 'p') bp.shieldCharges = 1;
        }
      }
    }
  }

  for (let ply = 0; ply < maxPlies; ply++) {
    if (
      state.status === 'checkmate' ||
      state.status === 'stalemate' ||
      state.status === 'draw'
    ) {
      break;
    }

    if (state.turn === 'w' && state.pendingLasers.length > 0) {
      const det = detonatePendingLasers(state);
      state = det.state;
      if (
        state.status === 'checkmate' ||
        state.status === 'stalemate' ||
        state.status === 'draw'
      ) {
        break;
      }
    }

    // White AI triggers an active ability when it improves or maintains tactical position
    let usedAbility = false;
    if (state.turn === 'w' && Math.random() < 0.45) {
      const baseEval = evalBoard(state);
      let bestAbState: GameState | null = null;
      let bestAbScore = baseEval - 20;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const wp = state.board[r][c];
          if (wp && wp.color === 'w' && wp.cooldown === 0) {
            const targets = getAbilityTargets(state, { row: r, col: c });
            for (const t of targets.slice(0, 6)) {
              const afterAb = executeActiveAbility(state, { row: r, col: c }, t);
              if (afterAb !== state) {
                const sc = evalBoard(afterAb);
                if (sc > bestAbScore) {
                  bestAbScore = sc;
                  bestAbState = afterAb;
                }
              }
            }
          }
        }
      }
      if (bestAbState) {
        state = bestAbState;
        usedAbility = true;
      }
    }

    if (usedAbility) continue;

    const mv = pickBestMove(state, 2, 18);
    if (!mv) break;
    state = executeMove(state, mv);
  }

  let winner: 'w' | 'b' | 'draw' = 'draw';
  if (state.status === 'checkmate' && state.winner) {
    winner = state.winner;
  } else {
    // Adjudicate by material advantage at turn cap for clear win-rate signal
    const sc = evalBoard(state);
    if (sc > 120) winner = 'w';
    else if (sc < -120) winner = 'b';
  }

  return {
    winner,
    turns: state.fullmoveNumber,
    abilityKills: state.stats.abilityKills,
    normalKills: Math.max(0, state.stats.captures - state.stats.abilityKills),
    abilitiesUsed: state.stats.abilitiesUsed,
  };
}

function runSuite() {
  const futurePure = createPresetDeck('future');
  const techHybrid: DeckConfig = {
    mode: 'mixed',
    slots: {
      p: 'future',
      n: 'future',
      b: 'future',
      r: 'future',
      q: 'medieval',
      k: 'future',
    },
  };

  console.log('=== ENERGY COST CHECK ===');
  console.log('Future Pure Cost:', getDeckEnergyCost(futurePure.slots), '/ 15');
  console.log('Tech Hybrid Cost:', getDeckEnergyCost(techHybrid.slots), '/ 15');
  console.log('Future Unit Costs:', {
    p: UNIT_CATALOG_META.future.p.cost,
    n: UNIT_CATALOG_META.future.n.cost,
    b: UNIT_CATALOG_META.future.b.cost,
    r: UNIT_CATALOG_META.future.r.cost,
    q: UNIT_CATALOG_META.future.q.cost,
    k: UNIT_CATALOG_META.future.k.cost,
  });

  const groups: {
    label: string;
    deck: DeckConfig;
    opp: 'medieval' | 'alien' | 'classic' | 'hybrid';
    mode: GameMode;
  }[] = [
    { label: '1. Futuro Puro vs Medieval Puro', deck: futurePure, opp: 'medieval', mode: 'tactical' },
    { label: '2. Futuro Puro vs Alienígena Puro', deck: futurePure, opp: 'alien', mode: 'tactical' },
    { label: '3. Híbrido Tech vs Híbrido Meta (Med+Alien)', deck: techHybrid, opp: 'hybrid', mode: 'tactical' },
    { label: '4. Overpowered Futuro vs Jefe AetherEngine', deck: futurePure, opp: 'classic', mode: 'overpowered' },
  ];

  console.log('\n=== SIMULACIÓN DE 12 PARTIDAS IA VS IA ===');
  let totalMatches = 0;
  let totalWhiteWins = 0;

  for (const g of groups) {
    let wWins = 0;
    let bWins = 0;
    let draws = 0;
    let sumTurns = 0;
    let sumAbKills = 0;
    let sumNormKills = 0;
    let sumAbUsed = 0;

    for (let i = 0; i < 3; i++) {
      const res = simulateMatch(g.deck, g.opp, g.mode);
      totalMatches += 1;
      if (res.winner === 'w') {
        wWins += 1;
        totalWhiteWins += 1;
      } else if (res.winner === 'b') {
        bWins += 1;
      } else {
        draws += 1;
      }
      sumTurns += res.turns;
      sumAbKills += res.abilityKills;
      sumNormKills += res.normalKills;
      sumAbUsed += res.abilitiesUsed;
    }

    const winRate = ((wWins + draws * 0.5) / 3) * 100;
    console.log(
      `${g.label} | WinRate Futuro: ${winRate.toFixed(1)}% (${wWins}W-${bWins}L-${draws}D) | Prom Turnos: ${(
        sumTurns / 3
      ).toFixed(1)} | Bajas Hab: ${sumAbKills} vs Norm: ${sumNormKills} | Habs Usadas: ${sumAbUsed}`
    );
  }

  console.log(
    `\nTOTAL (${totalMatches} partidas): WinRate Global Futuro = ${((totalWhiteWins / totalMatches) * 100).toFixed(1)}%`
  );
}

runSuite();
