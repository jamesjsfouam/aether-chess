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

const consoleErrors = [];
const pageErrors = [];
const failedHttp = [];

const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('response', (res) => {
  if (res.status() >= 400) {
    failedHttp.push(`${res.status()} ${res.url()}`);
  }
});

// 1. 1920x1080 Lobby + Music control
await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Duelo táctico vs IA/i }).waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(500);
const lobbyMusicBtnVisible = await page.getByRole('button', { name: /Silenciar música|Activar música/i }).isVisible();

// 2. 1440x900 Enter 3D Duel -> Verify MatchLoadingScreen preloads before revealing 3D board
await page.setViewportSize({ width: 1440, height: 900 });
await page.getByRole('button', { name: /Duelo táctico vs IA/i }).click();
await page.waitForTimeout(300);
await page.getByRole('button', { name: /^Jugar$/i }).click();

await page.getByTestId('match-loading-screen').waitFor({ state: 'visible', timeout: 5000 });
const loadingScreenSeen = await page.getByTestId('match-loading-screen').isVisible();
await page.screenshot({ path: `${OUT_DIR}/qa_match_loading_1440.png` });

// Wait for MatchLoadingScreen + VSScreen to finish -> 3D Studio Board active
await page.waitForTimeout(4200);

// 3. 1280x720 Verify 3D Board HUD & Canvas
await page.setViewportSize({ width: 1280, height: 720 });
await page.waitForTimeout(600);
const studio3dVisible = await page.getByRole('button', { name: /3D Estudio/i }).isVisible();
await page.screenshot({ path: `${OUT_DIR}/qa_surgical_3d_1280.png` });

console.log(
  JSON.stringify(
    {
      lobbyMusicBtnVisible,
      loadingScreenSeen,
      studio3dVisible,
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
  !lobbyMusicBtnVisible ||
  !loadingScreenSeen ||
  !studio3dVisible ||
  consoleErrors.length > 0 ||
  pageErrors.length > 0 ||
  failedHttp.length > 0
) {
  process.exit(1);
}
