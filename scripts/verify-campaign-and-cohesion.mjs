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

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Campaña narrativa/i }).waitFor({ state: 'visible', timeout: 15000 });
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT_DIR}/qa_hub_1920.png` });

// 1. Check Armory 3D/2D & Lore Bible at 1920x1080
await page.getByRole('button', { name: /Armero y archivo/i }).click();
await page.waitForTimeout(450);
await page.getByRole('button', { name: /Ver modelo 3D/i }).click();
await page.waitForTimeout(900);
const armoryText = await page.locator('body').innerText();
const armoryHasLoreBible = armoryText.includes('Doctrina (') && /unidad/i.test(armoryText);
await page.screenshot({ path: `${OUT_DIR}/qa_armory_1920.png` });

await page.getByRole('button', { name: /Volver al menú/i }).click();
await page.waitForTimeout(400);

// 2. Open Story Campaign at 1440x900
await page.setViewportSize({ width: 1440, height: 900 });
await page.getByRole('button', { name: /Campaña narrativa/i }).click();
try {
  await page.getByTestId('campaign-conduit-map').waitFor({ state: 'visible', timeout: 10000 });
} catch (err) {
  console.error('BODY_AT_FAIL:', await page.locator('body').innerText());
  console.error('CONSOLE_AT_FAIL:', consoleErrors);
  console.error('PAGE_ERR_AT_FAIL:', pageErrors);
  throw err;
}
await page.waitForTimeout(500);

// Switch to Chapter II to trigger ChapterIntroSequence
await page.getByRole('button', { name: /Juramento de Hierro y Ceniza/i }).click();
await page.waitForTimeout(350);
const chapterIntroVisible = await page.getByTestId('chapter-intro-sequence').isVisible();
await page.screenshot({ path: `${OUT_DIR}/qa_chapter_intro_1440.png` });

// Skip ChapterIntroSequence with ESC or wait
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

// Switch back to Chapter I (unlocked mission 1) and verify UnitUnlockShowcase
await page.getByRole('button', { name: /Protocolo Horizonte/i }).click();
await page.waitForTimeout(300);
await page.keyboard.press('Escape');
await page.waitForTimeout(500);

const showcaseVisible = await page.getByTestId('unit-unlock-showcase').isVisible();
const conduitVisible = await page.getByTestId('campaign-conduit-map').isVisible();
await page.screenshot({ path: `${OUT_DIR}/qa_story_map_1440.png` });

// 3. Launch Story Mission 1 & check CampaignClashBanner + 3D match at 1280x720
await page.setViewportSize({ width: 1280, height: 720 });
await page.getByRole('button', { name: /Iniciar Duelo de Campaña/i }).click();
await page.waitForTimeout(1900);
const clashBannerVisible = await page.getByTestId('campaign-clash-banner').isVisible();
await page.screenshot({ path: `${OUT_DIR}/qa_campaign_match_1280.png` });

console.log(
  JSON.stringify(
    {
      armoryHasLoreBible,
      chapterIntroVisible,
      showcaseVisible,
      conduitVisible,
      clashBannerVisible,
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
  !armoryHasLoreBible ||
  !chapterIntroVisible ||
  !showcaseVisible ||
  !conduitVisible ||
  !clashBannerVisible ||
  consoleErrors.length > 0 ||
  pageErrors.length > 0 ||
  failedHttp.length > 0
) {
  process.exit(1);
}
