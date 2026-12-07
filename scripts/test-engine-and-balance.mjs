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
    createInitialTowerRunState,
    applyPerkSelection,
    rollPerkChoices,
    PERKS_CATALOG,
    getAll18AbilityEntries,
    evaluatePosition,
    findBestAIMove,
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

  // TEST 5: Equilibrio de IA, 18 habilidades, 24 perks y valoración de escudos
  {
    assert.equal(PERKS_CATALOG.length, 24, 'El catálogo debe tener exactamente 24 perks');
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
    console.log('PASS TEST 5: Equilibrio de 18 habilidades, 24 perks e IA consciente de escudos (+160 cp).');
  }

  console.log('ALL_5_ENGINE_AND_BALANCE_TESTS_PASSED');
} finally {
  await vite.close();
}
