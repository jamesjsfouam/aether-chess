import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { buildQaGalleryHtml } from './generate-qa-gallery.mjs';

const URL = 'http://localhost:5173/';
const versionTag = process.argv[2]?.trim();
const OUT_DIR = versionTag ? path.resolve('qa-screenshots', versionTag) : path.resolve('qa-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const BROWSER_EXE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LAUNCH_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--no-sandbox',
];

async function isServerUp() {
  try {
    const res = await fetch(URL);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureDevServer() {
  if (await isServerUp()) return null;
  console.log('Starting Vite dev server on :5173...');
  const child = spawn('npm.cmd', ['run', 'dev', '--', '--port', '5173'], {
    stdio: 'ignore',
    shell: true,
    detached: false,
  });
  for (let i = 0; i < 40; i++) {
    if (await isServerUp()) return child;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Vite dev server did not start within 20s');
}

// Project 3D board square (row 0..7, col 0..7) to 1920x1080 screen pixel inside center stage
function projectBoardSquare1080p(row, col) {
  const wx = col - 3.5;
  const wy = 0.05;
  const wz = row - 3.5;
  const cx = 0;
  const cy = 9.0;
  const cz = 8.8;

  const fLen = Math.hypot(-cx, -cy, -cz);
  const fx = -cx / fLen;
  const fy = -cy / fLen;
  const fz = -cz / fLen;

  let rx = fy * 0 - fz * 1;
  let ry = fz * 0 - fx * 0;
  let rz = fx * 1 - fy * 0;
  const rLen = Math.hypot(rx, ry, rz);
  rx /= rLen;
  ry /= rLen;
  rz /= rLen;

  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  const dx = wx - cx;
  const dy = wy - cy;
  const dz = wz - cz;

  const camX = dx * rx + dy * ry + dz * rz;
  const camY = dx * ux + dy * uy + dz * uz;
  const camZ = dx * fx + dy * fy + dz * fz;

  const aspect = 1300 / 1028;
  const tanHalfFov = Math.tan((42 * Math.PI) / 360);
  const ndcX = camX / (camZ * tanHalfFov * aspect);
  const ndcY = camY / (camZ * tanHalfFov);

  return {
    x: 260 + (ndcX * 0.5 + 0.5) * 1300,
    y: 52 + (-ndcY * 0.5 + 0.5) * 1028,
  };
}

async function clickBoard3DSquare(page, row, col) {
  const pt = projectBoardSquare1080p(row, col);
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(320);
}

async function saveShot(page, filename) {
  const target = path.join(OUT_DIR, filename);
  await page.screenshot({ path: target, type: 'png', timeout: 60000 });
  const bytes = fs.statSync(target).size;
  console.log(`SAVED_SCREENSHOT: ${target} (${bytes} bytes)`);
}

const serverProc = await ensureDevServer();
const browser = await chromium.launch({
  executablePath: BROWSER_EXE,
  headless: true,
  args: LAUNCH_ARGS,
});

const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
});
const page = await context.newPage();

const quickMode = versionTag === 'verify-lobby-campaign';
const v11Mode = versionTag === 'verify-v1.1';

try {
  // 01-lobby
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /^Campaña/i }).waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(4000);
  await saveShot(page, v11Mode ? '01-lobby-v1.1.png' : quickMode ? '01-lobby-v1.1-fixed.png' : '01-lobby.png');

  // 02-campana
  await page.getByRole('button', { name: /^Campaña/i }).click({ force: true, noWaitAfter: true });
  await page.getByTestId('campaign-conduit-map').waitFor({ state: 'visible', timeout: 25000 });
  await page.waitForTimeout(3000);
  await saveShot(page, v11Mode ? '02-campana-v1.1.png' : quickMode ? '02-campana-v1.1-figma.png' : '02-campana.png');

  if (v11Mode) {
    // 03-armero-v1.1.png
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /^Armero/i }).waitFor({ state: 'visible', timeout: 20000 });
    await page.getByRole('button', { name: /^Armero/i }).click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(4500);
    await saveShot(page, '03-armero-v1.1.png');
  } else if (!quickMode) {
    // 03-hud-3d.png
    await page.getByRole('button', { name: /Volver/i }).click({ force: true });
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: /Iniciar partida/i }).click({ force: true });
    await page.waitForTimeout(5500);
    await saveShot(page, '03-hud-3d.png');

    // 04-habilidad-activa.png
    await clickBoard3DSquare(page, 6, 4);
    await clickBoard3DSquare(page, 4, 4);
    await page.waitForTimeout(1400);
    await clickBoard3DSquare(page, 7, 6);
    await page.waitForTimeout(500);
    const activateBtn = page.getByRole('button', { name: /Activar/i });
    if (await activateBtn.isVisible().catch(() => false)) {
      await activateBtn.click({ force: true }).catch(() => {});
      await page.waitForTimeout(350);
    }
    await saveShot(page, '04-habilidad-activa.png');
    await page.waitForTimeout(800);

    // 05-mate-3d.png
    await page.getByRole('button', { name: /^Menú$/i }).click({ force: true });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /^Armero/i }).click({ force: true });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Ejecuciones/i }).click({ force: true });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Probar Cinemática Jaque Mate 3D/i }).click({ force: true });
    await page.waitForTimeout(1600);
    await saveShot(page, '05-mate-3d.png');
    await page.waitForTimeout(3000);

    // 06-tablero-2d.png
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Iniciar partida/i }).waitFor({ state: 'visible', timeout: 20000 });
    await page.getByRole('button', { name: /Iniciar partida/i }).click({ force: true });
    await page.waitForTimeout(4500);
    await page.getByRole('button', { name: /2D Táctico/i }).click({ force: true });
    await page.waitForTimeout(800);
    await page.locator('[data-square="e2"]').click();
    await page.waitForTimeout(180);
    await page.locator('[data-square="e4"]').click();
    await page.waitForTimeout(1100);
    await page.locator('[data-square="f1"]').click();
    await page.waitForTimeout(180);
    await page.locator('[data-square="c4"]').click();
    await page.waitForTimeout(600);
    await saveShot(page, '06-tablero-2d.png');
  }
} finally {
  await context.close();
  await browser.close();
  if (serverProc) serverProc.kill();
}

buildQaGalleryHtml(OUT_DIR);
console.log(`ALL_6_QA_SCREENSHOTS_CAPTURED -> ${OUT_DIR}`);
