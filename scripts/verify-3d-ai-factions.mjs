import { chromium } from 'playwright';

const URL = 'http://localhost:5173/';
const OUT_CLASSIC =
  'C:/Users/james/.gemini/antigravity/brain/7972c700-1e7b-4938-9d35-fbeab230c9f3/verify_3d_ai_classic.png';
const OUT_FACTION =
  'C:/Users/james/.gemini/antigravity/brain/7972c700-1e7b-4938-9d35-fbeab230c9f3/verify_3d_ai_faction.png';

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
const glbResponses = new Map();

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('response', (res) => {
  const url = res.url();
  if (res.status() >= 400) {
    failedHttp.push(`${res.status()} ${url}`);
  }
  if (url.includes('/assets/models/')) {
    const file = url.split('/assets/models/')[1];
    glbResponses.set(file, res.status());
  }
});

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Siguiente/i }).waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(500);

// Test Case 1: Default Duelo vs IA (AI = Clásico (Normal))
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(500);
await page.getByRole('button', { name: /^JUGAR$/i }).click();
await page.waitForTimeout(2600);

const classicBodyText = await page.locator('body').innerText();
const hasClassicHud = classicBodyText.includes('Clásico');
const classicModelsOk = [
  'classic_king.glb',
  'classic_queen.glb',
  'classic_knight.glb',
  'classic_pawn.glb',
].every((m) => glbResponses.get(m) === 200);

await page.screenshot({ path: OUT_CLASSIC });

// Test Case 2: Switch to AI WITH Faction (Medieval)
await page.getByRole('button', { name: /Facciones/i }).click();
await page.waitForTimeout(500);
await page.getByRole('button', { name: /^Medieval$/i }).click();
await page.waitForTimeout(250);
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(500);
await page.getByRole('button', { name: /^JUGAR$/i }).click();
await page.waitForTimeout(2600);

const factionBodyText = await page.locator('body').innerText();
const hasMedievalHud = factionBodyText.includes('Reino Medieval');
const medievalModelsOk = [
  'medieval_king.glb',
  'medieval_queen.glb',
  'medieval_knight.glb',
  'medieval_pawn.glb',
].every((m) => glbResponses.get(m) === 200);

await page.screenshot({ path: OUT_FACTION });

console.log(
  JSON.stringify(
    {
      hasClassicHud,
      classicModelsOk,
      hasMedievalHud,
      medievalModelsOk,
      glbLoadedCount: glbResponses.size,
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
  !hasClassicHud ||
  !classicModelsOk ||
  !hasMedievalHud ||
  !medievalModelsOk ||
  consoleErrors.length > 0 ||
  pageErrors.length > 0 ||
  failedHttp.length > 0
) {
  process.exit(1);
}
