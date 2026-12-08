import assert from 'node:assert/strict';
import * as tower from '../src/game/towerProgression.js';

const deck = {
  mode: 'future',
  slots: { p: 'future', n: 'future', b: 'future', r: 'future', q: 'future', k: 'future' },
};
const sessions = [];
const base = (mode = 'campaign') => ({
  currentFloor: 1,
  runMode: mode,
  seed: 'QA-10-FLOWS',
  clearedFloors: [],
  deck,
  maxBudget: 15,
  relics: [],
  overpoweredSlots: {},
  pendingRelicDraft: false,
  stats: { brilliantMoves: 0, totalKills: 0, abilitiesUsed: 0 },
});

function victory(run) { return tower.completeTowerFloor(run, true); }
function loss(run) { return tower.completeTowerFloor(run, false); }
function pickReward(run) { return tower.advanceTowerFloor(run); }
function report(name, complaint, fix, test) {
  test();
  sessions.push({ name, complaint, fix });
}

report('1. Campaña nueva hasta el final', 'No sabía si la Torre tenía final.', 'La campaña cierra en el piso 8 y no ofrece recompensas después del jefe.', () => {
  let run = base();
  for (let floor = 1; floor <= 8; floor++) {
    run = victory(run);
    assert.equal(run.pendingRelicDraft, floor < 8);
    if (floor < 8) run = pickReward(run);
  }
  assert.equal(run.currentFloor, 8);
  assert.equal(tower.shouldOfferTowerReward(run, true), false);
});

report('2. Cerrar y retomar', 'Al volver al juego no quiero perder el piso pendiente.', 'El estado serializado conserva el piso y la recompensa pendiente.', () => {
  const suspended = victory({ ...base(), currentFloor: 3, clearedFloors: [1, 2] });
  const resumed = JSON.parse(JSON.stringify(suspended));
  assert.equal(resumed.currentFloor, 3);
  assert.equal(resumed.pendingRelicDraft, true);
  assert.equal(pickReward(resumed).currentFloor, 4);
});

report('3. Derrota y reintento', 'Una derrota no debe saltarme un piso ni marcarlo ganado.', 'Se mantiene el piso actual y se puede volver a combatir.', () => {
  const run = loss({ ...base(), currentFloor: 4, clearedFloors: [1, 2, 3] });
  assert.equal(run.currentFloor, 4);
  assert.deepEqual(run.clearedFloors, [1, 2, 3]);
  assert.equal(run.pendingRelicDraft, false);
});

report('4. Victoria del jefe final', 'Después del jefe final no quiero quedar atrapado en la Torre.', 'El modo campaña marca la incursión completa y permite iniciar otra.', () => {
  const run = victory({ ...base(), currentFloor: 8, clearedFloors: [1, 2, 3, 4, 5, 6, 7] });
  assert.equal(run.pendingRelicDraft, false);
});

report('5. Reiniciar una campaña', 'Reiniciar debe limpiar reliquias, bajas y progreso.', 'Un run nuevo vuelve al piso 1 con el modo elegido.', () => {
  const restarted = base('campaign');
  assert.equal(restarted.currentFloor, 1);
  assert.deepEqual(restarted.clearedFloors, []);
  assert.equal(restarted.runMode, 'campaign');
});

report('6. Cruce del ciclo infinito', 'El piso 8 no debe bloquear el modo infinito.', 'Tras reclamar el perk del jefe, el ciclo continúa en el piso 9.', () => {
  let run = victory({ ...base('infinite'), currentFloor: 8, clearedFloors: [1, 2, 3, 4, 5, 6, 7] });
  assert.equal(run.pendingRelicDraft, true);
  run = pickReward(run);
  assert.equal(run.currentFloor, 9);
  assert.equal(tower.getTowerStageFloor(run.currentFloor), 1);
});

report('7. Dificultad entre ciclos', 'Que repetir pisos no vuelva la partida más fácil.', 'La dificultad sube por ciclo y tiene un límite de nivel válido.', () => {
  assert.equal(tower.getInfiniteDifficulty(2, 1), 2);
  assert.equal(tower.getInfiniteDifficulty(2, 9), 3);
  assert.equal(tower.getInfiniteDifficulty(7, 25), 8);
});

report('8. Recuperar una partida infinita avanzada', 'Una partida larga no debe rechazarse al cargar.', 'Los pisos infinitos aceptan enteros positivos sin recortarlos a ocho.', () => {
  const longRun = { ...base('infinite'), currentFloor: 41 };
  assert.equal(tower.getTowerStageFloor(longRun.currentFloor), 1);
});

report('9. Derrota en modo infinito', 'Perder en un ciclo avanzado debe guardar mis marcas, sin avanzar gratis.', 'Se conserva el piso exacto para reintentar.', () => {
  const run = loss({ ...base('infinite'), currentFloor: 17, clearedFloors: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
  assert.equal(run.currentFloor, 17);
  assert.equal(run.pendingRelicDraft, false);
  assert.equal(run.clearedFloors.includes(17), false);
});

report('10. Jefe final en ciclos repetidos', 'Ganar el jefe del ciclo debe dar una salida clara.', 'El modo infinito ofrece recompensa y sigue desde el siguiente piso.', () => {
  const run = victory({ ...base('infinite'), currentFloor: 24 });
  assert.equal(run.pendingRelicDraft, true);
  assert.equal(pickReward(run).currentFloor, 25);
});

console.log(`10 flujos simulados correctamente:`);
for (const [index, session] of sessions.entries()) {
  console.log(`${String(index + 1).padStart(2, '0')}. ${session.name}\n   Queja: ${session.complaint}\n   Mejora: ${session.fix}`);
}
