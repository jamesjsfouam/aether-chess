import { chromium } from 'playwright';

const URL = 'http://localhost:5173/';
const OUT_DIR = 'C:/Users/james/.gemini/antigravity/brain/7972c700-1e7b-4938-9d35-fbeab230c9f3';

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
  ],
});

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

const consoleErrors = [];
const pageErrors = [];
const failedHttp = [];

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('response', (res) => {
  if (res.status() >= 400) {
    failedHttp.push(`${res.status()} ${res.url()}`);
  }
});

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Siguiente/i }).waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(500);

// 1. Start a 2-player local match to deliver real Scholar's Mate in 4 moves
await page.getByRole('button', { name: /Local 2P/i }).click();
await page.waitForTimeout(200);
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: /^JUGAR$/i }).click();
await page.waitForTimeout(2200);

// Switch briefly to 2D Táctico to click exact coordinates for Scholar's Mate
await page.getByRole('button', { name: /2D Táctico/i }).click();
await page.waitForTimeout(400);

async function move2D(fromSq, toSq) {
  await page.locator(`[data-square="${fromSq}"]`).click();
  await page.waitForTimeout(140);
  await page.locator(`[data-square="${toSq}"]`).click();
  await page.waitForTimeout(220);
}

await move2D('e2', 'e4');
await move2D('e7', 'e5');
await move2D('f1', 'c4');
await move2D('b8', 'c6');
await move2D('d1', 'h5');
await move2D('g8', 'f6');

// Switch back to 3D Estudio before delivering the final Checkmate move, or deliver mate from 2D -> 3D cinematic mounts fullscreen regardless!
await page.getByRole('button', { name: /3D Estudio/i }).click();
await page.waitForTimeout(900);

// Switch to 2D just for the final h5 -> f7# click so coordinate targeting is 100% deterministic
await page.getByRole('button', { name: /2D Táctico/i }).click();
await page.waitForTimeout(250);
await move2D('h5', 'f7');

// Immediately check that fullscreen checkmate cinematic is active and post-game modal is blocked!
await page.waitForTimeout(1450);
const playerEl = page.getByTestId('checkmate-execution-player');
const playerVisible = await playerEl.isVisible();
const playerBox = await playerEl.boundingBox();
const playerZIndex = await playerEl.evaluate((el) => getComputedStyle(el).zIndex);
const isFullscreenZ =
  Boolean(playerBox) &&
  playerBox.width >= 1440 &&
  playerBox.height >= 900 &&
  playerZIndex === '9999';
const skipVisible = await page.getByTestId('skip-checkmate-cinematic').isVisible();
const modalBlockedDuringCinematic =
  (await page.getByRole('button', { name: /Revancha/i }).count()) === 0;

await page.screenshot({ path: `${OUT_DIR}/verify_checkmate_cinematic_fullscreen.png` });

// Wait for 3.5s cinematic to complete naturally and open CheckmateOverlay
await page.waitForTimeout(3000);
const cinematicClosedNaturally =
  (await page.getByTestId('checkmate-execution-player').count()) === 0;
const postGameModalOpened = await page.getByRole('button', { name: /Revancha/i }).isVisible();

// Switch to 3D mode check on Replay + ESC skip
await page.getByRole('button', { name: /Repetir Cinemática de Jaque Mate/i }).click();
await page.waitForTimeout(450);
const replayVisible = await page.getByTestId('checkmate-execution-player').isVisible();
const hudHiddenDuringReplay =
  (await page.getByRole('button', { name: /Ciudadela Orbital/i }).count()) === 0;
await page.keyboard.press('Escape');
await page.waitForTimeout(350);
const escSkippedToModal =
  (await page.getByTestId('checkmate-execution-player').count()) === 0 &&
  (await page.getByRole('button', { name: /Revancha/i }).isVisible());

// 2. Verify 3D Piece Visibility & Contrast across the 3 arenas (Orbital, Obsidiana, Nido Alien)
await page.getByRole('button', { name: /Nueva Partida/i }).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: /Duelo vs IA/i }).click();
await page.waitForTimeout(200);
await page.getByRole('button', { name: /^Alienígena$/i }).click();
await page.waitForTimeout(200);
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: /^JUGAR$/i }).click();
await page.waitForTimeout(2400);

// Ensure 3D Estudio mode is active
const switchTo3D = page.getByRole('button', { name: /3D Estudio/i });
if (await switchTo3D.isVisible()) {
  await switchTo3D.click();
  await page.waitForTimeout(800);
}

await page.getByRole('button', { name: /Ciudadela Orbital/i }).click();
await page.waitForTimeout(1100);
await page.screenshot({ path: `${OUT_DIR}/verify_3d_clarity_orbital.png` });

await page.getByRole('button', { name: /Obsidiana/i }).click();
await page.waitForTimeout(1100);
await page.screenshot({ path: `${OUT_DIR}/verify_3d_clarity_obsidian.png` });

await page.getByRole('button', { name: /Nido Alien/i }).click();
await page.waitForTimeout(1100);
await page.screenshot({ path: `${OUT_DIR}/verify_3d_clarity_hive.png` });

console.log(
  JSON.stringify(
    {
      playerVisible,
      isFullscreenZ,
      skipVisible,
      hudHiddenDuringReplay,
      modalBlockedDuringCinematic,
      cinematicClosedNaturally,
      postGameModalOpened,
      replayVisible,
      escSkippedToModal,
      consoleErrors,
      pageErrors,
      failedHttp,
    },
    null,
    2
  )
);

await browser.close();

if (
  !playerVisible ||
  !isFullscreenZ ||
  !skipVisible ||
  !hudHiddenDuringReplay ||
  !modalBlockedDuringCinematic ||
  !cinematicClosedNaturally ||
  !postGameModalOpened ||
  !replayVisible ||
  !escSkippedToModal ||
  consoleErrors.length > 0 ||
  pageErrors.length > 0 ||
  failedHttp.length > 0
) {
  process.exit(1);
}
