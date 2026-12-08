import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const address = process.env.AETHER_URL ?? 'http://localhost:3000/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
});
const page = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  reducedMotion: 'reduce',
  ignoreHTTPSErrors: process.env.AETHER_TEST_PROXY === '1',
});

await page.addInitScript(() => {
  localStorage.setItem('aether_chess_settings_v1', JSON.stringify({ musicMuted: true, sfxMuted: true }));
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
    if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') return null;
    return getContext.call(this, kind, ...options);
  };
});

async function verifyBackdrop(scene) {
  const element = page.locator(`[data-scenery="${scene}"] img`);
  await element.waitFor({ state: 'visible' });
  const actual = await element.evaluate(async (image) => {
    await image.decode();
    return { width: image.naturalWidth, visible: Number(getComputedStyle(image).opacity) > 0, url: image.currentSrc };
  });
  assert(actual.width >= 1000 && actual.visible);
  assert.equal(new URL(actual.url).pathname, new URL(`assets/backdrops/${scene}.webp`, address).pathname);
}

async function open(name) {
  const control = page.getByRole('button', { name }).first();
  await control.waitFor();
  await control.evaluate((element) => element.click());
}

try {
  await page.goto(address, { waitUntil: 'domcontentloaded' });
  await verifyBackdrop('studio');
  for (const id of ['orbital', 'obsidian', 'hive', 'quantum', 'forge']) {
    const resource = new URL(`assets/backdrops/${id}.webp`, address).href;
    const file = await page.evaluate(async (url) => {
      const response = await fetch(url);
      return { ok: response.ok, status: response.status, type: response.headers.get('content-type') };
    }, resource);
    assert(file.ok, `${id}: HTTP ${file.status}`);
    assert.match(file.type, /^image\/webp/);
  }
  await open(/^Campaña/);
  await verifyBackdrop('orbital');
  await open(/^Capítulo 2/);
  await page.getByTestId('chapter-intro-sequence').waitFor({ state: 'hidden' });
  await verifyBackdrop('obsidian');
  await open(/^Capítulo 3/);
  await page.getByTestId('chapter-intro-sequence').waitFor({ state: 'hidden' });
  await verifyBackdrop('hive');
  if (process.env.AETHER_AUDIT_SCREENSHOT) {
    mkdirSync('qa-audit-v9', { recursive: true });
    await page.screenshot({ path: 'qa-audit-v9/fondo-campana-sin-webgl.png' });
  }
  await open(/^Volver$/);
  await open(/^Armero/);
  await verifyBackdrop('studio');
  await open(/^Volver$/);
  await open(/^Iniciar partida/);
  await page.locator('[data-square="e2"]').waitFor();
  console.log('Seis fondos decodificados, rutas válidas y partida 2D disponible sin WebGL.');
} finally {
  await browser.close();
}
