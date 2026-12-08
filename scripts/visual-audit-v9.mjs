import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

const dir = 'qa-audit-v9';
const mode = process.env.AETHER_AUDIT_START_AT;
const matchOnly = mode === 'match';
const compactViewsOnly = mode === 'compact';
const shotTimeout = 18000;
mkdirSync(dir, { recursive: true });
const server = process.env.AETHER_URL ? null : await preview({
  build: { outDir: process.env.AETHER_WEB_DIR ?? 'dist' },
  preview: { host: '127.0.0.1', port: 4179, strictPort: true },
  logLevel: 'error',
});
const url = process.env.AETHER_URL ?? 'http://127.0.0.1:4179/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: process.env.AETHER_USE_GPU ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const report = { renderer: process.env.AETHER_USE_GPU ? 'GPU del dispositivo' : 'SwiftShader', views: [], shots: [], errors: [], frame: null };
const full = { width: 1920, height: 1080 };
const compact = { width: 1366, height: 768 };
const page = await browser.newPage({ viewport: full, reducedMotion: 'reduce' });
const cdp = await page.context().newCDPSession(page);
page.setDefaultTimeout(35000);
page.on('pageerror', (error) => report.errors.push(error.message));
page.on('response', (response) => {
  if (response.status() >= 400 && /\/assets\/(models|pieces|arenas|hdri|textures)\//.test(response.url())) {
    report.errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
  }
});
await page.addInitScript(() => {
  localStorage.setItem('aether_chess_settings_v1', JSON.stringify({ graphicsQuality: 'power_saver', musicMuted: true, sfxMuted: true }));
});

function button(name) {
  return page.getByRole('button', { name }).first();
}

async function open(name) {
  const control = button(name);
  await control.waitFor({ state: 'visible' });
  assert(await control.isEnabled(), `Disabled control: ${name}`);
  // Dispatch from the page to avoid idle WebGL frames delaying pointer acknowledgement.
  await control.evaluate((element) => element.click());
}

async function inspect(label) {
  const results = await page.evaluate(() => {
    const visible = (element) => {
      const bounds = element.getBoundingClientRect();
      return bounds.width > 0 && bounds.height > 0 && bounds.bottom > 0 && bounds.top < innerHeight &&
        getComputedStyle(element).visibility === 'visible';
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const overflow = new Set();
    let emojiCount = 0;
    let text;
    while ((text = walker.nextNode())) {
      const parent = text.parentElement;
      const value = text.textContent?.trim();
      if (!parent || !value || parent.matches('script, style, option') || !visible(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const boxes = Array.from(range.getClientRects());
      if (!boxes.length) continue;
      emojiCount += [...value.matchAll(/\p{Extended_Pictographic}/gu)].length;
      const bounds = parent.getBoundingClientRect();
      const style = getComputedStyle(parent);
      if (bounds.left < -1 || bounds.right > innerWidth + 1 ||
          ((style.overflowX === 'hidden' || style.overflowX === 'clip') && parent.scrollWidth > parent.clientWidth + 1) ||
          boxes.some((box) => box.width > 0 && (box.left < -1 || box.right > innerWidth + 1))) overflow.add(value);
    }
    const controls = [...document.querySelectorAll('button, select, input')].filter(visible);
    const radius = controls.filter((element) => getComputedStyle(element).borderTopLeftRadius !== '2px')
      .map((element) => element.getAttribute('aria-label') || element.textContent?.trim() || element.tagName);
    return { viewport: `${innerWidth}×${innerHeight}`, emojiCount, overflow: [...overflow], radius };
  });
  report.views.push({ label, ...results });
  console.log(label, results.viewport, `emojis=${results.emojiCount} overflow=${results.overflow.length} radius=${results.radius.length}`);
}

async function shoot(filename, label, both = true) {
  await page.evaluate(() => document.fonts.ready);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  writeFileSync(`${dir}/${filename}`, Buffer.from(data, 'base64'));
  report.shots.push(filename);
  await inspect(label);
  if (both) {
    await page.setViewportSize(compact);
    await page.waitForTimeout(350);
    await inspect(label);
    await page.setViewportSize(full);
  }
}

async function readyCanvas() {
  await page.locator('canvas').first().waitFor();
  await page.waitForTimeout(1150);
}

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await button(/^Iniciar partida/).waitFor();
  if (!matchOnly && !compactViewsOnly) {
    await readyCanvas();
    await shoot('01-lobby-estudio-3d-v1.1.png', 'Lobby Horizonte');
    await button(/^02 · VALDRIS/i).click();
    await readyCanvas();
    await shoot('02-lobby-faccion-valdris-v1.1.png', 'Lobby Valdris');
    await button(/^03 · XYLAR/i).click();
    await readyCanvas();
    await shoot('03-lobby-faccion-xylar-v1.1.png', 'Lobby Xylar');
    await button(/^Campaña/i).click();
    await readyCanvas();
    await shoot('04-campana-topografica-v1.1.png', 'Campaña');
    for (const faction of ['VALDRIS', 'XYLAR']) {
      await page.getByRole('button', { name: new RegExp(`^Capítulo [123] · ${faction}$`, 'i') }).click();
      await page.getByTestId('chapter-intro-sequence').waitFor({ state: 'hidden', timeout: 9000 });
      assert.equal(await page.getByRole('button', { name: /^Misión \d/ }).count(), 6);
      await inspect(`Campaña ${faction}`);
    }
    await button(/^Volver$/).click();
    await button(/^Duelo vs IA/).click();
    await readyCanvas();
    await shoot('05-duelo-ia-setup-v1.1.png', 'Duelo');
    await button('Volver al menú').click();
    await button(/^Armero/).click();
    await readyCanvas();
    await shoot('06-armero-visor-3d-v1.1.png', 'Armero');
    await button(/Probar habilidad en visor/).click();
    await page.waitForTimeout(180);
    await shoot('09-habilidad-3d-visor.png', 'Habilidad en armero', false);
    await button(/^Volver$/).click();
    await button(/^Ascensión/).click();
    await readyCanvas();
    await shoot('10-torre-ascension-y-perks-v1.1.png', 'Torre');
    await button(/Salir de la Torre/).click();
  }
  if (compactViewsOnly) {
    await page.setViewportSize(compact);
    await open(/^Armero/);
    await readyCanvas();
    await inspect('Armero');
    await open(/^Volver$/);
    await open(/^Ascensión/);
    await readyCanvas();
    await inspect('Torre');
  } else {
    await open(/^Iniciar partida/);
    const loading = page.getByTestId('match-loading-screen');
    await loading.waitFor({ timeout: 15000 });
    const loadingAudit = await loading.evaluate((element) => {
      const first = element.querySelector('[aria-valuenow]')?.getAttribute('aria-valuenow');
      return { initiallyVisible: element.getBoundingClientRect().height > 0, first };
    });
    assert(loadingAudit.initiallyVisible);
    await shoot('07-carga-monotona-arena.png', 'Carga', false);
    await loading.waitFor({ state: 'hidden' });
    await page.locator('#aether-board-stage canvas').first().waitFor();
    await page.waitForTimeout(650);
    await shoot('08-hud-partida-3d-v1.1.png', 'HUD 3D');
    report.frame = await page.evaluate(() => new Promise((resolve) => {
      const samples = [];
      let prev = 0;
      const deadline = performance.now() + 1200;
      function tick(now) {
        if (prev) samples.push(now - prev);
        prev = now;
        if (samples.length < 3 || now < deadline) requestAnimationFrame(tick);
        else resolve({ samples: samples.length, meanMs: samples.reduce((a, b) => a + b, 0) / samples.length, maxMs: Math.max(...samples) });
      }
      requestAnimationFrame(tick);
    }));
    await open(/2D Táctico|Vista 2D/i);
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll('[data-square] img')];
      return images.length === 32 && images.every((part) => part.complete && part.naturalWidth > 0);
    }, undefined, { timeout: shotTimeout });
    const upright = await page.locator('[data-square] img').evaluateAll((pieces) =>
      pieces.length === 32 && pieces.every((image) => image.complete && image.naturalWidth > 0 &&
        (getComputedStyle(image).transform === 'none' || new DOMMatrix(getComputedStyle(image).transform).d > 0)));
    assert(upright, '32 piezas con imagen cargada y orientación vertical');
    await shoot('12-tablero-2d-v1.1.png', 'HUD 2D');
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await open(/^Armero/);
    await open(/^Ejecuciones$/);
    await open(/Probar Cinemática Jaque Mate 3D/i);
    await page.getByTestId('checkmate-execution-player').waitFor();
    await page.locator('#aether-board-stage canvas').waitFor();
    await page.waitForTimeout(450);
    if (await page.getByTestId('checkmate-execution-player').isVisible()) {
      await shoot('11-mate-3d-demostracion.png', 'Demostración de mate', false);
    }
  }
} finally {
  writeFileSync(`${dir}/${mode ? `visual-v9-${mode}` : 'visual-v9'}.json`, `${JSON.stringify(report, null, 2)}\n`);
  await browser.close();
  if (server) await new Promise((resolve) => server.httpServer.close(resolve));
}
assert.deepEqual(report.errors, []);
if (process.env.AETHER_USE_GPU && report.frame) assert(report.frame.maxMs < 33, 'Frame time exceeds 33 ms');
for (const result of report.views) {
  assert.equal(result.emojiCount, 0, result.label);
  assert.deepEqual(result.overflow, [], result.label);
  assert.deepEqual(result.radius, [], result.label);
}
