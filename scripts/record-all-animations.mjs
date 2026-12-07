import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = 'http://localhost:5173/';
const OUT_DIR = path.resolve('qa-videos');
fs.mkdirSync(OUT_DIR, { recursive: true });

const BROWSER_EXE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LAUNCH_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--no-sandbox',
];

// Project 3D board square (row 0..7, col 0..7) to 1920x1080 screen pixel for cameraPreset 1 (0, 9.0, 8.8) -> (0, 0, 0), fov 42
function projectBoardSquare1080p(row, col) {
  const wx = col - 3.5;
  const wy = 0.05;
  const wz = row - 3.5;
  const cx = 0;
  const cy = 9.0;
  const cz = 8.8;

  // Forward vector from camera to origin
  const fLen = Math.hypot(-cx, -cy, -cz);
  const fx = -cx / fLen;
  const fy = -cy / fLen;
  const fz = -cz / fLen;

  // Right = normalize(cross(forward, worldUp(0,1,0)))
  let rx = fy * 0 - fz * 1;
  let ry = fz * 0 - fx * 0;
  let rz = fx * 1 - fy * 0;
  const rLen = Math.hypot(rx, ry, rz);
  rx /= rLen;
  ry /= rLen;
  rz /= rLen;

  // Camera Up = cross(right, forward)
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

async function recordClip(filename, fn) {
  const target = path.join(OUT_DIR, filename);
  if (fs.existsSync(target) && fs.statSync(target).size > 100000 && !filename.startsWith('v4-06-')) {
    console.log(`KEEP_RECENT: ${target} (${fs.statSync(target).size} bytes)`);
    return;
  }
  const browser = await chromium.launch({
    executablePath: BROWSER_EXE,
    headless: true,
    args: LAUNCH_ARGS,
  });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 1920, height: 1080 },
    },
  });
  const page = await context.newPage();
  const startMs = Date.now();

  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Campaña narrativa/i }).waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(1500);
    await fn(page);
    await page.waitForTimeout(1500);
  } finally {
    const video = page.video();
    await context.close();
    const durationSec = Number(((Date.now() - startMs) / 1000).toFixed(1));
    if (video) {
      const target = path.join(OUT_DIR, filename);
      if (fs.existsSync(target)) fs.unlinkSync(target);
      await video.saveAs(target);
      const rawPath = await video.path();
      if (rawPath && rawPath !== target && fs.existsSync(rawPath)) {
        try {
          fs.unlinkSync(rawPath);
        } catch {
          // Ignore cleanup lock
        }
      }
      const bytes = fs.existsSync(target) ? fs.statSync(target).size : 0;
      console.log(`RECORDED: ${target} (${bytes} bytes, ~${durationSec}s)`);
    }
    await browser.close();
  }
}

async function clickBoard3DSquare(page, row, col) {
  const pt = projectBoardSquare1080p(row, col);
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(320);
}

// 1. Lobby (Figma Brand Manual) & Animated Campaign
await recordClip('v4-01-lobby-marca-figma-y-campana.webm', async (page) => {
  await page.getByRole('button', { name: /02 · VALDRIS/i }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /03 · XYLAR/i }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /01 · HORIZONTE/i }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /Campaña narrativa/i }).click();
  await page.getByTestId('campaign-conduit-map').waitFor({ state: 'visible', timeout: 25000 });
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: /Juramento de Hierro y Ceniza/i }).click();
  await page.waitForTimeout(2100);
  await page.getByRole('button', { name: /Protocolo Horizonte/i }).click();
  await page.waitForTimeout(2100);
});

// 2. MatchLoadingScreen & 3D Arena Entries (no intermediate VS screen)
await recordClip('v4-02-carga-y-entradas-arenas.webm', async (page) => {
  await page.getByRole('button', { name: /Duelo táctico vs IA/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Iniciar partida/i }).click({ force: true });
  await page.waitForTimeout(4500);
  await page.getByTitle('Escenario: Obsidiana').click({ force: true });
  await page.waitForTimeout(2600);
  await page.getByTitle('Escenario: Colmena').click({ force: true });
  await page.waitForTimeout(2600);
  await page.getByTitle('Escenario: Archivo').click({ force: true });
  await page.waitForTimeout(2200);
});

// 3. Chess.com Pro HUD & 3D Piece Locomotion across Factions
await recordClip('v4-03-hud-chesscom-y-piezas-3d-nitidas.webm', async (page) => {
  await page.getByRole('button', { name: /Duelo táctico vs IA/i }).click();
  await page.waitForTimeout(300);
  await page.locator('select').nth(2).selectOption('medieval');
  await page.getByRole('button', { name: /Iniciar partida/i }).click({ force: true });
  await page.waitForTimeout(4500);

  // Pawn e2 -> e4
  await clickBoard3DSquare(page, 6, 4);
  await clickBoard3DSquare(page, 4, 4);
  await page.waitForTimeout(1400);

  // Knight g1 -> f3 (parabolic leap)
  await clickBoard3DSquare(page, 7, 6);
  await clickBoard3DSquare(page, 5, 5);
  await page.waitForTimeout(1400);

  // Bishop f1 -> c4
  await clickBoard3DSquare(page, 7, 5);
  await clickBoard3DSquare(page, 4, 2);
  await page.waitForTimeout(1400);

  // Castle e1 -> g1 (King + Rook)
  await clickBoard3DSquare(page, 7, 4);
  await clickBoard3DSquare(page, 7, 6);
  await page.waitForTimeout(1500);
});

// 4. Active 3D Abilities & Boss Phase 2
await recordClip('v4-04-habilidades-3d-reales-y-fase2.webm', async (page) => {
  await page.getByRole('button', { name: /Duelo táctico vs IA/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Iniciar partida/i }).click({ force: true });
  await page.waitForTimeout(4500);

  // Advance Pawn e2 -> e4 so Bishop c1 / Knight g1 has open targets
  await clickBoard3DSquare(page, 6, 4);
  await clickBoard3DSquare(page, 4, 4);
  await page.waitForTimeout(1400);

  // Trigger Knight Warp / Bishop Prism ability in 3D HUD if available
  await clickBoard3DSquare(page, 7, 6);
  await page.waitForTimeout(500);
  const activateBtn = page.getByRole('button', { name: /Activar/i });
  if (await activateBtn.isVisible().catch(() => false)) {
    await activateBtn.click().catch(() => {});
    await page.waitForTimeout(1400);
  }

  // Open Armory & Trigger Boss Phase 2 Totem Overload
  await page.getByRole('button', { name: /^Menú$/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Armero y archivo/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Ejecuciones/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Probar Cinemática Tótem Fase 2/i }).click();
  await page.waitForTimeout(2600);
});

// 5. Promotion & 3D Checkmate Executions (Horizonte, Valdris, Xylar)
await recordClip('v4-05-coronacion-y-mate-3d-destruccion.webm', async (page) => {
  await page.getByRole('button', { name: /Armero y archivo/i }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: /Ejecuciones/i }).click();
  await page.waitForTimeout(450);

  // Horizonte Checkmate (on real 3D board, auto-returns to FinisherGalleryModal after 3.5s)
  await page.getByRole('button', { name: /Probar Cinemática Jaque Mate 3D/i }).click();
  await page.waitForTimeout(4200);

  // Valdris Checkmate (Queen finisher in FinisherGalleryModal)
  const modal = page.locator('.fixed.inset-0.z-50');
  await modal.waitFor({ state: 'visible', timeout: 40000 });
  await modal.locator('div.grid button').nth(10).click();
  await page.waitForTimeout(300);
  await modal.getByRole('button', { name: /Probar Cinemática Jaque Mate 3D/i }).click();
  await page.waitForTimeout(4200);

  // Xylar Checkmate (Queen finisher in FinisherGalleryModal)
  await modal.waitFor({ state: 'visible', timeout: 40000 });
  await modal.locator('div.grid button').nth(16).click();
  await page.waitForTimeout(300);
  await modal.getByRole('button', { name: /Probar Cinemática Jaque Mate 3D/i }).click();
  await page.waitForTimeout(4200);
});

// 6. 2D Tactical Edits, Check, Zoom Punch & Post-Game
await recordClip('v4-06-tablero-2d-edits-zoom-y-coronacion.webm', async (page) => {
  await page.getByRole('button', { name: /Duelo táctico vs IA/i }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Iniciar partida/i }).click({ force: true });
  await page.waitForTimeout(4500);

  await page.getByRole('button', { name: /2D Táctico/i }).click({ force: true });
  await page.waitForTimeout(800);

  async function move2D(fromSq, toSq) {
    await page.locator(`[data-square="${fromSq}"]`).click();
    await page.waitForTimeout(200);
    await page.locator(`[data-square="${toSq}"]`).click();
    await page.waitForTimeout(1200);
  }

  await move2D('e2', 'e4');
  await move2D('f1', 'c4');
  await move2D('d1', 'h5');
  await move2D('c4', 'f7');

  await page.getByRole('button', { name: /Rendirse/i }).click();
  await page.waitForTimeout(1400);
});

console.log('ALL_6_QA_VIDEOS_RECORDED_SUCCESSFULLY');
