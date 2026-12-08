import assert from 'node:assert/strict';
import path from 'node:path';
import { createServer } from 'vite';

const ROOT = process.cwd();
const vite = await createServer({
  root: ROOT,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

async function loadBundle() {
  const balanceConfig = await vite.ssrLoadModule(path.join(ROOT, 'src/config/balanceConfig.ts'));
  const perksCatalog = await vite.ssrLoadModule(path.join(ROOT, 'src/data/perksCatalog.ts'));
  const perksEngine = await vite.ssrLoadModule(path.join(ROOT, 'src/game/perksEngine.ts'));
  const chessEngine = await vite.ssrLoadModule(path.join(ROOT, 'src/game/chessEngine.ts'));
  const aiEngine = await vite.ssrLoadModule(path.join(ROOT, 'src/game/aiEngine.ts'));
  return {
    ...balanceConfig,
    ...perksCatalog,
    ...perksEngine,
    ...chessEngine,
    ...aiEngine,
  };
}

try {
  const mod = await loadBundle();
  const {
    createV6InitialMatchState,
    createTacticalContext,
    resolveTurnPipeline,
    applyMatchStartPerksToBoard,
    getPerkEffectiveValue,
    ENERGY_ECONOMY,
    getCaptureEnergyGain,
    getTacticalAbilityCost,
    applyTacticalStun,
    createInitialTowerRunState,
    applyPerkSelection,
    rollPerkChoices,
    PERKS_CATALOG,
    PERKS_BY_ID,
    V6_TOWER_FLOORS,
    getAll18AbilityEntries,
    evaluatePosition,
    findBestAIMove,
    evaluateTacticalResources,
    AI_DIFFICULTY_PROFILES,
  } = mod;

  // TEST 1: Escudo Funcional (bloquea captura, consume carga 1->0, sobrevive y atacante rebota)
  {
    const state = createV6InitialMatchState('medieval');
    // Setup clean board: White King e1, Black King e8, White Knight f3, Black Pawn g5 with shieldCharges=1
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        state.board[r][c] = null;
      }
    }
    state.board[7][4] = {
      id: 'w_k',
      color: 'w',
      type: 'k',
      faction: 'medieval',
      cooldown: 0,
      hasMoved: false,
    };
    state.board[0][4] = {
      id: 'b_k',
      color: 'b',
      type: 'k',
      faction: 'classic',
      cooldown: 0,
      hasMoved: false,
    };
    state.board[5][5] = {
      id: 'w_n_f3',
      color: 'w',
      type: 'n',
      faction: 'medieval',
      cooldown: 0,
      hasMoved: false,
    };
    state.board[3][6] = {
      id: 'b_p_g5',
      color: 'b',
      type: 'p',
      faction: 'classic',
      cooldown: 0,
      shieldCharges: 1,
      hasMoved: false,
    };
    state.turn = 'w';

    const ctx = createTacticalContext();
    const res = resolveTurnPipeline(
      state,
      { from: { row: 5, col: 5 }, to: { row: 3, col: 6 } },
      ctx
    );

    assert.equal(res.accepted, true, 'El ataque contra pieza escudada debe resolverse como rebote');
    assert.equal(res.shieldBlocked, true, 'Debe emitir shieldBlocked=true');
    assert.ok(res.notation?.includes('[ESCUDO]'), 'La notación debe registrar [ESCUDO]');
    assert.equal(res.state.board[3][6]?.id, 'b_p_g5', 'La pieza defensora debe sobrevivir en su casilla');
    assert.equal(res.state.board[3][6]?.shieldCharges, 0, 'El escudo debe consumirse de 1 -> 0');
    assert.equal(res.state.board[5][5]?.id, 'w_n_f3', 'El atacante debe rebotar a su casilla de origen');
    assert.equal(res.state.turn, 'b', 'El turno debe avanzar tras el rebote');
    console.log('PASS TEST 1: Escudo Funcional (1 -> 0, rebote al origen y [ESCUDO]).');
  }

  // TEST 2: Unicidad de Perks
  {
    let run = createInitialTowerRunState('horizonte', 'TEST-UNIQUE');
    run = applyPerkSelection(run, 'egida_vanguardia');
    run = applyPerkSelection(run, 'forja_de_reliquias');
    run = applyPerkSelection(run, 'lente_refractaria');

    for (let i = 0; i < 40; i++) {
      const choices = rollPerkChoices(run);
      const ids = choices.map((c) => c.perk.id);
      assert.ok(!ids.includes('egida_vanguardia'), 'egida_vanguardia es único y no debe repetirse');
      assert.ok(!ids.includes('forja_de_reliquias'), 'forja_de_reliquias es único y no debe repetirse');
      assert.ok(!ids.includes('lente_refractaria'), 'lente_refractaria es único y no debe repetirse');
      assert.equal(choices.length, 4, 'forja_de_reliquias debe mostrar 4 opciones');
    }
    console.log('PASS TEST 2: Unicidad de Perks y Forja de Reliquias (4 opciones).');
  }

  // TEST 3: Acumulación de Perks hasta maxStacks y exclusión posterior
  {
    let run = createInitialTowerRunState('valdris', 'TEST-STACK');
    run = applyPerkSelection(run, 'bastion_mamposteria');
    assert.equal(run.activePerks.bastion_mamposteria, 1);
    run = applyPerkSelection(run, 'bastion_mamposteria');
    assert.equal(run.activePerks.bastion_mamposteria, 2);
    run = applyPerkSelection(run, 'bastion_mamposteria');
    assert.equal(run.activePerks.bastion_mamposteria, 3);
    // Attempting a 4th stack must cap at maxStacks = 3
    run = applyPerkSelection(run, 'bastion_mamposteria');
    assert.equal(run.activePerks.bastion_mamposteria, 3);

    for (let i = 0; i < 40; i++) {
      const choices = rollPerkChoices(run);
      const ids = choices.map((c) => c.perk.id);
      assert.ok(
        !ids.includes('bastion_mamposteria'),
        'bastion_mamposteria en maxStacks (3/3) no debe volver a salir'
      );
    }
    console.log('PASS TEST 3: Acumulación de Perks (x1 -> x2 -> x3) y exclusión en tope.');
  }

  // TEST 4: Filtro por Piezas Vivas (0 Alfiles y 0 Caballos -> 0 perks de Alfil o Caballo)
  {
    const run = createInitialTowerRunState('xylar', 'TEST-ROSTER');
    run.survivingRoster = {
      pawn: 6,
      knight: 0,
      bishop: 0,
      rook: 2,
      queen: 1,
      king: 1,
    };

    for (let i = 0; i < 50; i++) {
      const choices = rollPerkChoices(run);
      for (const c of choices) {
        assert.notEqual(c.perk.scope, 'knight', 'No debe ofrecer perks de Caballo con 0 vivos');
        assert.notEqual(c.perk.scope, 'bishop', 'No debe ofrecer perks de Alfil con 0 vivos');
      }
    }
    console.log('PASS TEST 4: Filtro por Piezas Vivas (0 Alfiles / 0 Caballos excluidos).');
  }

  // TEST 5: Equilibrio de IA, 18 habilidades, 25 perks y valoración de escudos
  {
    assert.equal(PERKS_CATALOG.length, 25, 'El catálogo debe tener exactamente 25 perks');
    const abilities = getAll18AbilityEntries();
    assert.equal(abilities.length, 18, 'balanceConfig debe definir exactamente 18 habilidades');
    for (const ab of abilities) {
      assert.ok(ab.energyCost >= 2 && ab.energyCost <= 6, `Costo calibrado en ${ab.id}`);
      assert.ok(ab.cooldownMax >= 3 && ab.cooldownMax <= 7, `CD calibrado en ${ab.id}`);
    }
    assert.equal(Object.keys(AI_DIFFICULTY_PROFILES).length, 6, 'Debe haber 6 perfiles de IA');

    const unshielded = createV6InitialMatchState('horizonte');
    const shielded = createV6InitialMatchState('horizonte');
    shielded.board[7][3].shieldCharges = 1; // White Queen shielded

    const evalUnshielded = evaluatePosition(unshielded, 'w', { recognizesShields: true });
    const evalShielded = evaluatePosition(shielded, 'w', { recognizesShields: true });
    assert.equal(
      evalShielded - evalUnshielded,
      160,
      'Un escudo en Dama debe sumar exactamente +160 cp en evaluatePosition'
    );

    const searchRes = findBestAIMove(unshielded, 2);
    assert.ok(searchRes.move !== null, 'La IA Nivel 2 debe devolver una jugada legal válida');
    console.log('PASS TEST 5: Equilibrio de 18 habilidades, 25 perks e IA consciente de escudos (+160 cp).');
  }

  const { createInitialGameState, executeMove, getAllLegalMoves, projectSearchMove, skipBonusMove } = await vite.ssrLoadModule(
    path.join(ROOT, 'src/engine/chessRules.ts')
  );
  const play = (state, fromRow, fromCol, toRow, toCol) => {
    const next = executeMove(state, {
      from: { row: fromRow, col: fromCol },
      to: { row: toRow, col: toCol },
    });
    assert.ok(next !== state, `Jugada rechazada: ${fromRow},${fromCol} → ${toRow},${toCol}`);
    return next;
  };
  const position = (perks, pieces, blackPerks = {}) => {
    const state = createV6InitialMatchState('future');
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const [color, type, row, col] of [['w', 'k', 7, 4], ['b', 'k', 0, 4], ...pieces]) {
      state.board[row][col] = { id: `${row},${col}`, color, type, faction: 'classic', cooldown: 0, hasMoved: false };
    }
    return applyMatchStartPerksToBoard(state, createTacticalContext(perks, blackPerks));
  };

  for (const perk of PERKS_CATALOG) {
    let run = createInitialTowerRunState('horizonte', perk.id);
    assert.equal(getPerkEffectiveValue(perk.id, 0), 0, perk.id);
    for (let stack = 1; stack <= perk.maxStacks; stack++) {
      run = applyPerkSelection(run, perk.id);
      assert.equal(run.activePerks[perk.id], stack, perk.id);
      assert.equal(getPerkEffectiveValue(perk.id, stack), perk.baseValue + (stack - 1) * perk.stepValue, perk.id);
    }
    assert.equal(applyPerkSelection(run, perk.id), run, perk.id);
  }

  {
    const state = position({ lente_refractaria: 1, tactica_de_desgaste: 1 }, [
      ['w', 'b', 6, 0], ['w', 'p', 5, 1],
    ], { velo_soberano: 1 });
    const next = play(state, 6, 0, 2, 4);
    assert.equal(next.board[2][4]?.type, 'b');
    assert.equal(next.board[5][1]?.type, 'p');
    assert.equal(next.turn, 'b');
    assert.equal(next.moveHistory.length, 1);
    assert.equal(next.boardHistory.length, state.boardHistory.length + 1);
    const checking = position({ tactica_de_desgaste: 1 }, [['w', 'r', 3, 0]], { velo_soberano: 1 });
    const check = play(checking, 3, 0, 3, 4);
    assert.equal(check.status, 'check');
    assert.equal(check.tacticalContext.energy.b, Math.max(0,
      checking.tacticalContext.energy.b - getPerkEffectiveValue('tactica_de_desgaste', 1)));
    assert.equal(check.tacticalContext.veloSoberanoUsed.b, true);
  }

  {
    const state = position({ flanqueo_relampago: 1, impacto_sismico: 1 }, [
      ['w', 'n', 5, 5], ['b', 'p', 3, 6], ['b', 'p', 2, 5],
    ]);
    const afterCapture = play(state, 5, 5, 3, 6);
    assert.equal(afterCapture.turn, 'w');
    assert.equal(afterCapture.board[2][5].frozenTurns, 1);
    assert.equal(afterCapture.tacticalContext.energy.w,
      state.tacticalContext.energy.w + getCaptureEnergyGain('p'));
    for (const next of [play(afterCapture, 3, 6, 3, 7), skipBonusMove(afterCapture)]) {
      assert.equal(next.turn, 'b');
      assert.equal(next.pendingBonusMove, null);
      assert.equal(next.tacticalContext.pendingKnightFlank, null);
      assert.equal(next.tacticalContext.energy.w,
        afterCapture.tacticalContext.energy.w + ENERGY_ECONOMY.perTurnCompleted);
      assert.equal(getAllLegalMoves(next, 'b').some((move) => move.from.row === 2 && move.from.col === 5), false);
    }
  }

  {
    const state = position({ marcha_forzada: 1 }, [['w', 'p', 4, 1]]);
    const next = play(state, 4, 1, 3, 1);
    assert.equal(next.tacticalContext.energy.w,
      state.tacticalContext.energy.w + ENERGY_ECONOMY.perTurnCompleted + getPerkEffectiveValue('marcha_forzada', 1));
  }

  {
    const state = position({
      egida_vanguardia: 1, bastion_mamposteria: 2, corona_de_singularidad: 1,
      inercia_tactica: 2, eco_de_apertura: 1, presencia_de_mando: 1,
    }, [['w', 'p', 6, 4], ['w', 'r', 7, 0], ['w', 'q', 7, 3]]);
    assert.equal(state.board[6][4].shieldCharges, 1);
    assert.equal(state.board[7][0].shieldCharges, 2);
    assert.equal(state.board[7][3].cooldown, 0);
    assert.equal(state.tacticalContext.energy.w,
      ENERGY_ECONOMY.initialEnergy + getPerkEffectiveValue('inercia_tactica', 2));
    const queen = state.board[7][3];
    assert.equal(getTacticalAbilityCost(state.tacticalContext, queen),
      getTacticalAbilityCost(createTacticalContext(), queen) - 2);
    assert.equal(applyTacticalStun(state, { row: 6, col: 4 }), false);
    assert.equal(applyTacticalStun(state, { row: 6, col: 4 }), true);
  }

  {
    const state = position({ decreto_real: 1, protocolo_de_reciclaje: 1 }, [
      ['w', 'r', 7, 0], ['w', 'n', 4, 2], ['b', 'r', 1, 2], ['b', 'p', 2, 4],
    ]);
    const swapped = play(state, 7, 4, 7, 0);
    assert.equal(swapped.board[7][0]?.type, 'k');
    assert.equal(swapped.board[7][4]?.type, 'r');
    assert.equal(swapped.tacticalContext.royalDecreeUsed.w, true);
    assert.equal(getAllLegalMoves(swapped, 'w').some((move) => move.tacticalAction === 'royal_decree'), false);
    const captured = play(swapped, 1, 2, 4, 2);
    assert.deepEqual(captured.tacticalContext.recycledReserve.w, ['n']);
    const deployed = play(captured, 7, 0, 7, 2);
    assert.equal(deployed.board[7][0]?.type, 'k');
    assert.equal(deployed.board[7][2]?.type, 'n');
    assert.deepEqual(deployed.tacticalContext.recycledReserve.w, []);
    assert.equal(deployed.tacticalContext.energy.w,
      captured.tacticalContext.energy.w - 3 + ENERGY_ECONOMY.perTurnCompleted);
  }

  {
    const state = position({}, [['w', 'p', 6, 0], ['b', 'p', 1, 7]]);
    const legal = getAllLegalMoves(state, state.turn);
    const expectedElo = [950, 1250, 1550, 1800, 2050, 2250];
    for (const [index, elo] of expectedElo.entries()) {
      const result = findBestAIMove(state, index + 1, {}, () => 0.5);
      assert.equal(result.profile.elo, elo);
      assert.ok(result.evaluatedNodes > 0);
      assert.ok(legal.some((move) => JSON.stringify(move) === JSON.stringify(result.move)), `Elo ${elo}`);
    }
  }

  {
    const perk = PERKS_BY_ID.velo_soberano;
    assert.equal(perk.scope, 'king');
    assert.equal(perk.stacking, 'unique');
    assert.equal(perk.maxStacks, 1);
    const run = createInitialTowerRunState('valdris', 'VELO');
    run.activePerks = Object.fromEntries(PERKS_CATALOG.filter((p) => p.id !== perk.id)
      .map((p) => [p.id, p.maxStacks]));
    assert.ok(rollPerkChoices(run).some((choice) => choice.perk.id === perk.id));
    const withoutKing = { ...run, survivingRoster: { ...run.survivingRoster, king: 0 } };
    assert.ok(rollPerkChoices(withoutKing).every((choice) => choice.perk.id !== perk.id));
    const picked = applyPerkSelection(run, perk.id);
    assert.equal(applyPerkSelection(picked, perk.id), picked);
    assert.ok(rollPerkChoices(picked).every((choice) => choice.perk.id !== perk.id));

    const state = position({}, [['w', 'r', 3, 0], ['w', 'r', 2, 0]], { velo_soberano: 1 });
    const check = play(state, 3, 0, 3, 4);
    assert.equal(check.status, 'check');
    assert.equal(check.board[0][4].shieldCharges, 1);
    assert.equal(check.tacticalContext.veloSoberanoUsed.b, true);
    assert.equal(state.tacticalContext.veloSoberanoUsed.b, false);
    const escaped = play(check, 0, 4, 0, 5);
    escaped.board[0][5].shieldCharges = 0;
    const secondCheck = play(escaped, 2, 0, 2, 5);
    assert.equal(secondCheck.status, 'check');
    assert.equal(secondCheck.board[0][5].shieldCharges, 0);
    const fresh = applyMatchStartPerksToBoard(state, createTacticalContext({}, { velo_soberano: 1 }));
    assert.equal(play(fresh, 3, 0, 3, 4).board[0][4].shieldCharges, 1);
  }

  {
    const deck = createV6InitialMatchState('future').deck;
    for (const floor of V6_TOWER_FLOORS) {
      const match = createInitialGameState(deck, 'tactical', 'boss1', {
        floor: floor.floor, relics: [], activePerks: { egida_vanguardia: 1 },
      });
      const enemyPerks = match.tacticalContext.activePerks.b;
      assert.equal(Object.keys(enemyPerks).length, floor.enemyPerkCount);
      assert.ok(Object.keys(enemyPerks).every((id) => PERKS_BY_ID[id]));
      assert.equal(match.board[6][0].shieldCharges, 1);
      if (floor.floor === 4) assert.equal(match.board[0][0].shieldCharges, 1);
      if (floor.floor === 8) assert.ok(match.bossInitialMaterial > 0);
    }

    const state = position({}, [['w', 'r', 5, 0], ['b', 'p', 2, 0], ['b', 'q', 1, 6]]);
    state.bossInitialMaterial = 2000;
    state.board[1][6].cooldown = 2;
    state.board[5][0].cooldown = 2;
    const equal = play(state, 5, 0, 4, 0);
    assert.equal(equal.bossPhase, 1, 'Al 50% exacto sigue en fase 1');
    const capture = { from: { row: 5, col: 0 }, to: { row: 2, col: 0 } };
    const next = play(state, 5, 0, 2, 0);
    const projected = projectSearchMove(state, capture);
    for (const result of [next, projected]) {
      assert.equal(result.bossPhase, 2);
      assert.equal(result.tacticalContext.energy.b, state.tacticalContext.energy.b + 2);
      assert.equal(result.board[1][6].cooldown, 1);
      assert.equal(result.board[2][0].cooldown, 2);
      assert.equal(result.board[0][4].cooldown, 0);
    }
    assert.equal(next.lastEvent.type, 'boss_phase2');
    const withoutBonus = {
      ...projected,
      board: projected.board.map((rank) => rank.map((piece) => piece?.id === state.board[1][6].id
        ? { ...piece, cooldown: 2 } : piece)),
      tacticalContext: { ...projected.tacticalContext, energy: { ...projected.tacticalContext.energy, b: state.tacticalContext.energy.b } },
    };
    assert.ok(evaluateTacticalResources(projected) < evaluateTacticalResources(withoutBonus));
    const { runAetherSearch } = await vite.ssrLoadModule(path.join(ROOT, 'src/engine/AetherEngine.worker.ts'));
    const reply = runAetherSearch({ id: 1, state: next, difficulty: 'lvl2', isBossMode: true });
    assert.ok(getAllLegalMoves(next, 'b').some((move) => JSON.stringify(move) === JSON.stringify(reply.bestMove)));
    assert.equal(state.bossPhase, 1);
    assert.equal(state.board[1][6].cooldown, 2);
    const continued = play(next, 1, 6, 1, 7);
    assert.equal(continued.tacticalContext.energy.b, next.tacticalContext.energy.b + ENERGY_ECONOMY.perTurnCompleted);
    assert.equal(continued.board[1][7].cooldown, 1);
  }

  {
    for (const color of ['w', 'b']) {
      const row = color === 'w' ? 5 : 2;
      const opponent = color === 'w' ? 'b' : 'w';
      const state = position(color === 'w' ? { linea_de_fuego: 1 } : {}, [
        [color, 'r', row - 1, 0], [color, 'r', row, 1], [color, 'r', row, 6],
        [color, 'n', row + 1, 0], [opponent, 'p', 3, 7],
      ], color === 'b' ? { linea_de_fuego: 1 } : {});
      state.turn = color;
      state.tacticalContext.turnCount = color === 'w' ? 11 : 12;
      state.board[row][6].shieldCharges = 3;
      const early = { ...state, tacticalContext: { ...state.tacticalContext, turnCount: state.tacticalContext.turnCount - 2 } };
      assert.equal(play(early, row + 1, 0, row - 1, 1).board[row][1].shieldCharges, undefined);
      const blocked = { ...state, hazards: [{ kind: 'energy_wall', row, col: 3, turnsRemaining: 2 }] };
      assert.equal(play(blocked, row + 1, 0, row - 1, 1).board[row][1].shieldCharges, undefined);
      const linked = play(state, row + 1, 0, row - 1, 1);
      assert.equal(linked.board[row][1].shieldCharges, 1);
      assert.equal(linked.board[row][6].shieldCharges, 3);
      assert.equal(linked.board[row - 1][0].shieldCharges, undefined);
    }
  }

  console.log('ENGINE_AND_BALANCE_TESTS_PASSED');
} finally {
  await vite.close();
}
