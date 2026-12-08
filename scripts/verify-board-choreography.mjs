import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { getBoardChoreography, sampleBoardPose } from '../src/components/fx/BoardChoreography.ts';

const poses = new Set();
for (const family of ['future', 'medieval', 'alien']) {
  for (const type of ['p', 'n', 'b', 'r', 'q', 'k']) {
    const profile = getBoardChoreography(family, type);
    const samples = Array.from({ length: 21 }, (_, i) => sampleBoardPose(profile, i / 20, true));
    assert.equal(samples[0].along, 0);
    assert.equal(samples.at(-1).along, 1);
    for (const sample of samples) {
      assert(Object.values(sample).every(Number.isFinite));
      assert(sample.lift >= 0 && sample.lift <= 2.4);
    }
    poses.add(JSON.stringify(samples));
  }
}
assert.equal(poses.size, 18);
const software = process.env.WEBGL === '1';
const args = software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-webgl'];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args });
try {
  const page = await browser.newPage({ viewport: software ? {width: 1120, height: 760} : {width:390,height:844} });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.env.AETHER_URL ?? 'http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  const open = (locator) => locator.evaluate((element) => element.click());
  await open(page.getByRole('button', { name: /^Armero/ }));
  await open(page.getByRole('button', { name: 'Animaciones en tablero' }));
  const canvas = page.locator('.board-motion-stage canvas');
  if (software) {
    await canvas.waitFor();
    await page.waitForResponse(r => r.url().includes('future_king.glb?sculpt=2'), {timeout:4500}).catch(()=>{});
    if (process.env.AETHER_SHOT) await page.screenshot({ path: process.env.AETHER_SHOT, timeout: 60000 });
  } else {
    assert.equal(await page.locator('.board-motion-diagram img').count(), 32);
  }
  let total = 0;
  for (const family of ['future','medieval','alien']) {
    await page.getByLabel('Facción', {exact:true}).selectOption(family);
    for (const role of software ? ['Caballo'] : ['Peón','Caballo','Alfil','Torre','Dama','Rey']) {
      await open(page.getByRole('button', { name: role, exact: true }));
      for (const action of software ? ['capture'] : ['move','capture']) {
        await page.getByLabel('Acción', {exact:true}).selectOption(action);
        if (!software) assert.equal(await page.locator('.board-motion-diagram img').count(), 32);
        const play = page.getByRole('button', {name:'Reproducir',exact:true});
        assert(await play.isEnabled(), `${family}/${role}/${action} is legal`);
        await open(play);
        await page.locator('.board-motion-stage[data-position="played"]').waitFor();
        if (!software) assert.equal(await page.locator('.board-motion-diagram img').count(), action === 'capture' ? 31 : 32);
        await open(page.getByRole('button', { name: 'Reiniciar', exact: true }));
        total++;
      }
    }
  }
  if (software) {
    await page.getByLabel('Acción', { exact: true }).selectOption('mate');
    await open(page.getByRole('button', { name: 'Reproducir', exact: true }));
    await page.locator('.board-motion-stage[data-position="played"] canvas').waitFor();
    await page.waitForTimeout(3600);
    const render = await page.evaluate(() => window.__AETHER_GL_INFO__()?.render);
    assert(render?.triangles > 0);
  }
  assert.deepEqual(errors, []);
  console.log(`${software ? 'WebGL' : '2D fallback'}: ${total} animations exercised, no page errors`);
} finally { await browser.close(); }
