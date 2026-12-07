import assert from 'node:assert/strict';
import { createServer } from 'vite';

const square = (name) => ({ row: 8 - Number(name[1]), col: name.charCodeAt(0) - 97 });
const has = (targets, name) => targets.some((target) => {
  const point = target.to ?? target;
  const expected = square(name);
  return point.row === expected.row && point.col === expected.col;
});

const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { createPresetDeck } = await server.ssrLoadModule('/src/engine/factions.ts');
  const {
    createInitialGameState, makePiece, getPinAttackers, getLegalMovesForSquare,
    getAllLegalMoves, getAbilityTargets, executeMove, executeActiveAbility, isKingInCheck,
    detonatePendingLasers,
  } = await server.ssrLoadModule('/src/engine/chessRules.ts');

  const deck = createPresetDeck('future');
  const story = await server.ssrLoadModule('/src/engine/campaign.ts');

  function position(placements, turn = 'w') {
    const state = createInitialGameState(deck);
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.boardHistory = [];
    state.rewindHistory = [];
    state.positionCounts = {};
    state.turn = turn;
    for (const [name, color, type, abilityId, overrides] of placements) {
      const { row, col } = square(name);
      state.board[row][col] = {
        ...makePiece(color, type, deck, name, state.gameMode),
        abilityId, hasMoved: false, ...overrides,
      };
    }
    return state;
  }

  const wk = ['e1', 'w', 'k'];
  const bk = ['a8', 'b', 'k'];
  const moves = (state, from) => getLegalMovesForSquare(state, square(from));
  const abilities = (state, from) => getAbilityTargets(state, square(from));
  const cases = [];

  function check(name, run) {
    run();
    cases.push(name);
  }

  for (const [type, attacker, blocker, stays, leaves, blockerType] of [
    ['r', 'e8', 'e2', 'e3', 'd2', 'r'],
    ['b', 'h4', 'f2', 'g3', 'g1', 'b'],
    ['q', 'b4', 'd2', 'c3', 'c2', 'q'],
  ]) {
    check(`clavada por ${type}`, () => {
      const state = position([wk, bk, [attacker, 'b', type], [blocker, 'w', blockerType]]);
      assert.deepEqual(getPinAttackers(state, square(blocker)), [square(attacker)]);
      assert(!has(moves(state, blocker), leaves));
      assert(has(moves(state, blocker), stays));
      assert(has(moves(state, blocker), attacker));
      assert.equal(executeMove(state, { from: square(blocker), to: square(leaves) }), state);
    });
  }

  check('Alfil Prisma y ataque directo con bloqueador propio', () => {
    const state = position([wk, bk, ['h4', 'b', 'b', 'solar_prism'], ['f2', 'w', 'b']]);
    assert.deepEqual(getPinAttackers(state, square('f2')), [square('h4')]);
    assert(!has(moves(state, 'f2'), 'g1'));
    assert(has(moves(state, 'f2'), 'h4'));
    const pawnShield = position([wk, bk, ['h4', 'b', 'b', 'solar_prism'], ['f2', 'w', 'p']]);
    assert.deepEqual(getPinAttackers(pawnShield, square('f2')), [square('h4')]);
    assert(!has(moves(pawnShield, 'f2'), 'f3'));
  });

  check('láser fijado: clavada, salida, interposición, captura y emisor neutralizado', () => {
    const state = position([wk, bk, ['e7', 'b', 'b'], ['e2', 'w', 'r'], ['a2', 'w', 'r'], ['b7', 'w', 'r']]);
    const from = square('e7');
    state.pendingLasers = [{
      id: 'beam', casterId: state.board[from.row][from.col].id, from, direction: { dr: 1, dc: 0 },
      lineSquares: ['e6', 'e5', 'e4', 'e3', 'e2', 'e1'].map(square),
    }];
    assert(!isKingInCheck(state, 'w'));
    assert.deepEqual(getPinAttackers(state, square('e2')), [from]);
    assert(!has(moves(state, 'e2'), 'd2'));
    assert(has(moves(state, 'e2'), 'e3'));
    state.board[6][4] = null;
    assert(isKingInCheck(state, 'w'));
    assert(has(moves(state, 'e1'), 'f1'));
    assert(has(moves(state, 'a2'), 'e2'));
    assert(has(moves(state, 'b7'), 'e7'));
    assert(!has(moves(state, 'a2'), 'a3'));
    for (const move of getAllLegalMoves(state, 'w')) {
      assert(!isKingInCheck(executeMove(state, move), 'w'));
    }
    state.board[from.row][from.col].frozenTurns = 1;
    assert(!isKingInCheck(state, 'w'));
    const cancelled = detonatePendingLasers(state);
    assert.equal(cancelled.detonated, false);
    assert.equal(cancelled.state.pendingLasers.length, 0);
    assert.equal(state.pendingLasers.length, 1);
  });

  check('rey no puede capturar una pieza defendida', () => {
    const state = position([wk, bk, ['e2', 'b', 'p'], ['e8', 'b', 'r']]);
    assert(!has(moves(state, 'e1'), 'e2'));
  });

  for (const [type, squareName, enemyKing] of [['p', 'e3', bk], ['n', 'g4', bk], ['k', 'e3', null]]) {
    check(`rey no entra en casilla controlada por ${type}`, () => {
      const state = position([wk, ...(enemyKing ? [enemyKing] : []), [squareName, 'b', type]]);
      assert(!has(moves(state, 'e1'), 'f2'));
    });
  }

  check('enroque impedido desde jaque', () => {
    const state = position([wk, bk, ['h1', 'w', 'r'], ['e8', 'b', 'r']]);
    assert(!moves(state, 'e1').some((move) => move.isCastle));
  });

  check('muro que expira deja descubierto al rey negro', () => {
    const state = position([wk, ['e8', 'b', 'k'], ['e2', 'w', 'r'], ['a7', 'b', 'p']], 'b');
    state.hazards = [{ id: 'wall', ...square('e6'), kind: 'energy_wall', turnsRemaining: 1 }];
    assert(!isKingInCheck(state, 'b'));
    assert.equal(moves(state, 'a7').length, 0);
  });

  for (const file of ['f', 'g']) {
    check(`enroque con ${file}1 amenazada`, () => {
      const state = position([wk, bk, ['h1', 'w', 'r'], [file + '8', 'b', 'r']]);
      assert(!moves(state, 'e1').some((move) => move.isCastle));
      assert.equal(executeMove(state, { from: square('e1'), to: square('g1'), isCastle: 'K' }), state);
    });
  }
  check('enroque limpio mueve las dos piezas', () => {
    const state = position([wk, bk, ['h1', 'w', 'r']]);
    const castle = moves(state, 'e1').find((move) => move.isCastle === 'K');
    assert(castle);
    const next = executeMove(state, castle);
    assert.equal(next.board[7][6]?.type, 'k');
    assert.equal(next.board[7][5]?.type, 'r');
  });

  check('captura al paso que descubre jaque por la fila', () => {
    const state = position([['h5', 'w', 'k'], bk, ['a5', 'b', 'r'], ['g5', 'w', 'p'], ['f5', 'b', 'p']]);
    state.enPassantTarget = square('f6');
    assert(!has(moves(state, 'g5'), 'f6'));
    state.board[3][0] = null;
    assert(moves(state, 'g5').some((move) => move.isEnPassant));
  });

  check('un escudo impide que la captura retire a la pieza que da jaque', () => {
    const state = position([wk, ['e8', 'b', 'k'], ['e2', 'w', 'r', undefined, { shieldCharges: 1 }], ['a2', 'b', 'r']], 'b');
    assert(isKingInCheck(state, 'b'));
    assert(!has(moves(state, 'a2'), 'e2'));
    assert.equal(state.board[6][4].shieldCharges, 1);
    state.board[6][4].shieldCharges = 0;
    assert(has(moves(state, 'a2'), 'e2'));
  });

  check('Salto Warp clavado, con salida válida si neutraliza al emisor', () => {
    const state = position([wk, bk, ['e4', 'b', 'r'], ['e2', 'w', 'n', 'warp_jump']]);
    assert(!has(abilities(state, 'e2'), 'd2'));
    assert(has(abilities(state, 'e2'), 'e3'));
    assert(has(abilities(state, 'e2'), 'd3'));
    assert.equal(executeActiveAbility(state, square('e2'), square('d2')), state);
    const snapshot = JSON.stringify(state);
    assert(!isKingInCheck(executeActiveAbility(state, square('e2'), square('d3')), 'w'));
    assert.equal(JSON.stringify(state), snapshot);
  });

  check('Aliento de Dragón que elimina un bloqueador y descubre jaque', () => {
    const state = position([wk, bk, ['e8', 'b', 'r'], ['e3', 'b', 'n'], ['h4', 'w', 'q', 'dragon_breath']]);
    assert(!has(abilities(state, 'h4'), 'd3'));
    assert.equal(executeActiveAbility(state, square('h4'), square('d3')), state);
  });

  check('Matriz de Defensa interpone un muro durante jaque', () => {
    const state = position([['e1', 'w', 'k', 'defense_matrix'], bk, ['e8', 'b', 'r']]);
    assert(isKingInCheck(state, 'w'));
    assert(has(abilities(state, 'e1'), 'e2'));
    assert(!has(abilities(state, 'e1'), 'd2'));
    const next = executeActiveAbility(state, square('e1'), square('e2'));
    assert(!isKingInCheck(next, 'w'));
    assert.equal(next.hazards.length, 1);
    assert.equal(state.hazards.length, 0);
  });

  check('18 misiones desbloquean las seis piezas por capítulo', () => {
    assert.equal(story.STORY_MISSIONS.length, 18);
    for (const mission of story.STORY_MISSIONS) {
      const state = createInitialGameState(createPresetDeck(mission.faction), 'tactical', 'boss1', undefined, mission.rival, mission.unlockedRoles);
      const white = state.board.flat().filter((piece) => piece?.color === 'w');
      for (const piece of white) {
        const unlocked = mission.unlockedRoles.includes(piece.type);
        assert.equal(piece.faction, unlocked ? mission.faction : 'classic');
        assert.equal(Boolean(piece.abilityId), unlocked);
      }
      assert.equal(new Set(white.filter((piece) => piece.faction === mission.faction).map((piece) => piece.type)).size, mission.level);
    }
    assert.equal(story.TOWER_FLOORS.length, 10);
    assert(story.TOWER_FLOORS.at(-1).isBossOverpowered);
  });

  const { validateAndSerializeTurnFEN } = await server.ssrLoadModule('/src/engine/turnStateMachine.ts');
  check('Simbiosis no bloquea el turno de IA si deja un peón en la primera fila', () => {
    const state = position([['e1', 'w', 'k', 'symbiosis'], bk, ['d2', 'w', 'p'], ['g8', 'b', 'r']]);
    const next = executeActiveAbility(state, square('e1'), square('d2'));
    assert.equal(next.board[7][4]?.type, 'p');
    assert.equal(next.turn, 'b');
    assert(validateAndSerializeTurnFEN(next).valid);
  });

  const puzzleModule = await server.ssrLoadModule('/src/engine/puzzles.ts');
  check('60 posiciones de puzle únicas con soluciones verificadas por el motor', () => {
    const { TACTICAL_PUZZLES, createPuzzlePosition } = puzzleModule;
    assert.equal(new Set(TACTICAL_PUZZLES.map((puzzle) => puzzle.fen)).size, 60);
    for (const puzzle of TACTICAL_PUZZLES) {
      const state = createPuzzlePosition(puzzle);
      if (puzzle.objective === 'ability') {
        const next = executeActiveAbility(state, puzzle.solutionFrom, puzzle.solutionTo);
        assert.notEqual(next, state, puzzle.title);
        assert(!isKingInCheck(next, 'w'), puzzle.title);
      } else {
        const mates = getAllLegalMoves(state, 'w').filter((move) => executeMove(state, move).status === 'checkmate');
        assert.equal(mates.length, 1, puzzle.fen);
        assert.deepEqual(mates[0].from, puzzle.solutionFrom);
        assert.deepEqual(mates[0].to, puzzle.solutionTo);
      }
    }
  });

  for (const name of cases) console.log(`OK  ${name}`);
  console.log(`${cases.length} casos de legalidad verificados.`);
} finally {
  await server.close();
}
