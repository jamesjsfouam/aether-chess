import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

export async function withAetherBrowser(run) {
  const server = process.env.AETHER_URL ? null : await preview({
    preview: { host: '127.0.0.1', port: 4177, strictPort: true },
    logLevel: 'error',
  });
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    await run(browser, process.env.AETHER_URL || 'http://127.0.0.1:4177/');
  } finally {
    await browser?.close();
    if (server) await new Promise((resolve) => server.httpServer.close(resolve));
  }
}

export async function configureRendering(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('aether_chess_settings_v1', JSON.stringify({ graphicsQuality: 'power_saver' }));
  });
}

if (new URL(import.meta.url).pathname === process.argv[1]) {
  await withAetherBrowser(async (browser, url) => {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await configureRendering(page);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && /THREE\.WebGLProgram|Shader Error/.test(message.text())) errors.push(message.text());
    });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    for (const viewport of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
      await page.setViewportSize(viewport);
      for (const label of [/Campaña narrativa/, /Duelo táctico vs IA/, /Ascensión roguelike/, /Puzzles tácticos/, /Armero y archivo/]) {
        const button = page.getByRole('button', { name: label });
        const bounds = await button.boundingBox();
        assert(bounds && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height);
      }
    }
    console.log('Selector visible en tres resoluciones.');
    await page.getByRole('button', { name: /Campaña narrativa/ }).click();
    await page.getByRole('heading', { name: 'Protocolo Horizonte' }).waitFor();
    assert.equal(await page.getByRole('button', { name: /, misión \d:/ }).count(), 18);
    await page.getByRole('button', { name: /Protocolo Horizonte, misión 2:/ }).click();
    assert(await page.getByRole('button', { name: /Completa la misión anterior/ }).isDisabled());
    await page.getByRole('button', { name: 'Volver al menú' }).click();

    await page.getByRole('button', { name: /Armero y archivo/ }).click();
    await page.getByRole('button', { name: 'Ver modelo 3D' }).click();
    await page.locator('[aria-label="Modelo 3D interactivo"] canvas').waitFor();
    await page.getByRole('button', { name: 'Volver al menú' }).click();

    console.log('Campaña y armero interactivo verificados.');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByLabel('Rival').selectOption('alien');
    await page.getByRole('button', { name: /Duelo táctico vs IA/ }).click();
    const enemyAsset = page.waitForResponse((response) =>
      response.url().includes('/assets/models/alien_king.glb') && response.request().method() === 'GET');
    await page.getByRole('button', { name: /^Jugar$/ }).evaluate((button) => button.click());
    assert.equal((await enemyAsset).status(), 200);
    console.log('GLB del rival cargado.');
    await page.locator('#aether-board-stage canvas').waitFor({ timeout: 30000 });
    for (const arena of ['Ciudadela Orbital', 'Obsidiana', 'Nido Alien', 'Archivo Cuántico', 'Forja Estelar']) {
      await page.getByTitle(`Escenario: ${arena}`).evaluate((button) => button.click());
      assert(await page.locator('#aether-board-stage canvas').isVisible());
    }
    assert.deepEqual(errors, []);
    console.log('Hub 1280×720, 1440×900 y 1920×1080, campaña, armero GLB y cinco arenas 3D verificados.');
  });
}
