import assert from 'node:assert/strict';
import { configureRendering, withAetherBrowser } from './verify-3d-ai-factions.mjs';

await withAetherBrowser(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  // Fix the AI replies for Scholar's Mate. The application still validates each reply
  // with its normal engine and the human plays from the regular 2D board.
  await page.addInitScript(() => {
    localStorage.setItem('aether_view_mode', '2d');
    const NativeWorker = window.Worker;
    const opening = [
      [{ row: 1, col: 4 }, { row: 3, col: 4 }, 'e7e5'],
      [{ row: 0, col: 1 }, { row: 2, col: 2 }, 'b8c6'],
      [{ row: 0, col: 6 }, { row: 2, col: 5 }, 'g8f6'],
    ];
    let turns = 0;
    window.Worker = class extends NativeWorker {
      postMessage(request, transfer) {
        if (!request?.state?.board || request.state.turn !== 'b' || turns >= opening.length) {
          return transfer ? super.postMessage(request, transfer) : super.postMessage(request);
        }
        const [from, to, bestUci] = opening[turns++];
        const data = { id: request.id, bestMove: { from, to }, bestUci, evalCp: 0,
          mateIn: null, depth: 1, nodes: 1, nps: 1000, elapsedMs: 1, tacticalNote: null };
        const respond = () => this.dispatchEvent(new MessageEvent('message', { data }));
        if (turns === 1) {
          window.addEventListener('release-first-reply', respond, { once: true });
        } else {
          setTimeout(respond, 80);
        }
      }
    };
  });

  await configureRendering(page);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Duelo táctico vs IA/ }).click();
  await page.getByRole('button', { name: /^Jugar$/ }).click();
  await page.locator('[data-square="e2"]').waitFor({ timeout: 30000 });
  const square = (name) => page.locator(`[data-square="${name}"]`);
  const move = async (from, to) => {
    await square(from).click();
    await square(to).click();
  };
  const boardHasPiece = async (name) => {
    await square(name).locator('img').first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(150);
  };

  await move('e2', 'e4');
  await page.evaluate(async () => {
    document.querySelector('[data-square="f1"]').click();
    await new Promise((resolve) => setTimeout(resolve, 55));
    document.querySelector('[data-square="c4"]').click();
    await new Promise((resolve) => setTimeout(resolve, 160));
    if (!document.querySelector('[data-square="c4"] .ring-sky-300')) throw new Error('El premovimiento no quedó en cola');
    window.dispatchEvent(new Event('release-first-reply'));
  });
  await boardHasPiece('c4');
  await boardHasPiece('c6');
  console.log('Premovimiento aplicado después de la respuesta de IA.');
  await move('d1', 'h5');
  await boardHasPiece('f6');
  await move('h5', 'f7');

  const cinematic = page.getByTestId('checkmate-execution-player');
  await cinematic.waitFor({ timeout: 10000 });
  assert.equal(await page.getByRole('button', { name: /Revancha/ }).count(), 0);
  await page.keyboard.press('Escape');
  assert(await cinematic.isVisible());
  await cinematic.waitFor({ state: 'hidden', timeout: 15000 });
  await page.getByRole('button', { name: /Revancha/ }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Premovimiento legal reproducido y jaque mate con cinemática completa antes del resumen.');
});
