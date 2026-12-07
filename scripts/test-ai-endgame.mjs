import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

function sq(algebraic) {
  const col = algebraic.charCodeAt(0) - 97;
  const row = 8 - Number(algebraic[1]);
  return { row, col };
}

function makeUnit(id, color, type, faction = 'classic') {
  return {
    id,
    color,
    type,
    faction,
    cooldown: 0,
    blessedTurns: 0,
    frozenTurns: 0,
    stationaryTurns: 0,
    shapeshiftActive: false,
    refractActive: false,
    heroicChargeActive: false,
    hasMoved: true,
  };
}

function buildEndgameState(baseState, placements, turn = 'b', preHistoryBoards = []) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  placements.forEach((p, idx) => {
    const { row, col } = sq(p.at);
    board[row][col] = makeUnit(`${p.color}_${p.type}_${idx}`, p.color, p.type);
  });

  const clone = (b) => b.map((r) => r.map((c) => (c ? { ...c } : null)));
  return {
    ...baseState,
    board,
    boardHistory: [...preHistoryBoards.map(clone), clone(board)],
    positionCounts: {},
    rewindHistory: [],
    turn,
    enPassantTarget: null,
    halfmoveClock: 0,
    fullmoveNumber: 40,
    sporeEggs: [],
    hazards: [],
    pendingLasers: [],
    pendingBonusMove: null,
    moveHistory: [],
    status: 'playing',
    winner: null,
    lastMove: null,
    lastEvent: null,
  };
}

export async function runAiEndgameSuite() {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  try {
    const [engineMod, rulesMod, factionsMod, zobristMod] = await Promise.all([
      server.ssrLoadModule('/src/engine/AetherEngine.worker.ts'),
      server.ssrLoadModule('/src/engine/chessRules.ts'),
      server.ssrLoadModule('/src/engine/factions.ts'),
      server.ssrLoadModule('/src/engine/zobrist.ts'),
    ]);

    const { runAetherSearch } = engineMod;
    const { createInitialGameState, executeMove } = rulesMod;
    const { createPresetDeck } = factionsMod;
    const { buildPositionHistoryHashes, computeZobristHash } = zobristMod;

    const baseState = createInitialGameState(createPresetDeck('future'), 'tactical');

    // Case 5 pre-history board: simulates White King having just moved from d3 -> e3 while Black Queen is on d6
    // so moving Qd6-c6-d6 would trigger a repetition trap unless AetherEngine avoids it!
    const preBoard5 = Array.from({ length: 8 }, () => Array(8).fill(null));
    preBoard5[sq('d6').row][sq('d6').col] = makeUnit('b_k_0', 'b', 'k');
    preBoard5[sq('c6').row][sq('c6').col] = makeUnit('b_q_1', 'b', 'q');
    preBoard5[sq('e5').row][sq('e5').col] = makeUnit('b_n_2', 'b', 'n');
    preBoard5[sq('e3').row][sq('e3').col] = makeUnit('w_k_3', 'w', 'k');

    const cases = [
      {
        name: '1. Dama + Torre + Alfil vs Rey',
        placements: [
          { color: 'b', type: 'k', at: 'e6' },
          { color: 'b', type: 'q', at: 'd6' },
          { color: 'b', type: 'r', at: 'a7' },
          { color: 'b', type: 'b', at: 'c6' },
          { color: 'w', type: 'k', at: 'e4' },
        ],
        preHistory: [],
      },
      {
        name: '2. Dos Torres + Caballo vs Rey',
        placements: [
          { color: 'b', type: 'k', at: 'e7' },
          { color: 'b', type: 'r', at: 'a8' },
          { color: 'b', type: 'r', at: 'h7' },
          { color: 'b', type: 'n', at: 'd6' },
          { color: 'w', type: 'k', at: 'd4' },
        ],
        preHistory: [],
      },
      {
        name: '3. Dama + Alfil + Caballo vs Rey',
        placements: [
          { color: 'b', type: 'k', at: 'c6' },
          { color: 'b', type: 'q', at: 'b6' },
          { color: 'b', type: 'b', at: 'f6' },
          { color: 'b', type: 'n', at: 'd5' },
          { color: 'w', type: 'k', at: 'e4' },
        ],
        preHistory: [],
      },
      {
        name: '4. Dos Torres vs Rey (Escala Clásica)',
        placements: [
          { color: 'b', type: 'k', at: 'g7' },
          { color: 'b', type: 'r', at: 'a7' },
          { color: 'b', type: 'r', at: 'b6' },
          { color: 'w', type: 'k', at: 'e4' },
        ],
        preHistory: [],
      },
      {
        name: '5. Dama + Caballo vs Rey (Trampa de Repetición)',
        placements: [
          { color: 'b', type: 'k', at: 'd6' },
          { color: 'b', type: 'q', at: 'c6' },
          { color: 'b', type: 'n', at: 'e5' },
          { color: 'w', type: 'k', at: 'e3' },
        ],
        preHistory: [preBoard5],
      },
    ];

    console.log('=== AETHER ENGINE ENDGAME CONVERSION SUITE (5 POSITIONS) ===');
    let allPassed = true;
    let reqId = 1;

    for (const tc of cases) {
      let state = buildEndgameState(baseState, tc.placements, 'b', tc.preHistory);
      const visitedHashes = new Map();
      const initHash = computeZobristHash(state);
      visitedHashes.set(initHash, 1);

      let aiMoves = 0;
      const moveLog = [];
      let maxVisits = 1;

      while (aiMoves < 18 && state.status !== 'checkmate' && state.status !== 'stalemate' && state.status !== 'draw') {
        const diff = state.turn === 'b' ? 'lvl4' : 'lvl3';
        const res = runAetherSearch({
          id: reqId++,
          state,
          difficulty: diff,
          isBossMode: false,
          positionHistory: buildPositionHistoryHashes(state),
        });
        if (!res.bestMove) break;

        if (state.turn === 'b') aiMoves += 1;
        moveLog.push(`${state.turn}:${res.bestUci}`);
        state = executeMove(state, res.bestMove);

        const h = computeZobristHash(state);
        const count = (visitedHashes.get(h) ?? 0) + 1;
        visitedHashes.set(h, count);
        if (count > maxVisits) maxVisits = count;
      }

      const ok =
        state.status === 'checkmate' &&
        state.winner === 'b' &&
        aiMoves < 18 &&
        maxVisits === 1;
      if (!ok) allPassed = false;

      console.log(
        `${ok ? '[PASS]' : '[FAIL]'} ${tc.name} -> status=${state.status}, aiMoves=${aiMoves}, maxPosVisits=${maxVisits}`
      );
      if (!ok) {
        console.log(`       Trace: ${moveLog.join(' ')}`);
      }
    }

    if (!allPassed) {
      throw new Error('AI_ENDGAME_SUITE_FAILED');
    }
    console.log('AI_ENDGAME_CONVERSION_SUITE: 5/5 PASS (< 18 moves, 0 repetitions)');
  } finally {
    await server.close();
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  runAiEndgameSuite().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
