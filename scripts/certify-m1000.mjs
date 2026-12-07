import { chromium } from 'playwright';

const ARTIFACT_DIR = 'C:/Users/james/.gemini/antigravity/brain/7972c700-1e7b-4938-9d35-fbeab230c9f3';

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
});

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
const failedHttp = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('CONSOLE: ' + m.text());
});
page.on('pageerror', (e) => errors.push('PAGE: ' + e.message));
page.on('response', (res) => {
  if (res.status() >= 400 && res.url().startsWith('http://localhost:5173')) {
    failedHttp.push(`${res.status()} ${res.url()}`);
  }
});

// 1. Multi-resolution zero-scrollbar audit (M917-M928)
const resolutions = [
  { width: 2560, height: 1080 },
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
];
const resResults = [];
await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1800);

for (const r of resolutions) {
  await page.setViewportSize(r);
  await page.waitForTimeout(250);
  const dims = await page.evaluate(() => ({
    iw: window.innerWidth,
    ih: window.innerHeight,
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
  }));
  resResults.push({ ...r, ...dims, ok: dims.sw <= dims.iw && dims.sh <= dims.ih });
}
console.log('RESOLUTIONS:', JSON.stringify(resResults));

await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${ARTIFACT_DIR}/m1000_menu.png` });

// 2. Verify Puzzles (60) and Mastery/Achievements (36) modals
await page.getByRole('button', { name: /Puzzles \(60\)/i }).click();
await page.waitForTimeout(400);
const puzzlesVisible = await page.getByText('60 Puzzles Tácticos de Facciones').isVisible();
await page.keyboard.press('Escape');
await page.locator('div.fixed button').first().click().catch(() => {});
await page.waitForTimeout(250);

// Close if still open via X button
if (await page.getByText('60 Puzzles Tácticos de Facciones').isVisible().catch(() => false)) {
  await page.locator('div.fixed svg.lucide-x').locator('..').click();
}
await page.waitForTimeout(250);

await page.getByRole('button', { name: /Hazañas \(36\)/i }).click();
await page.waitForTimeout(400);
const masteryVisible = await page.getByText(/36 Hazañas/i).isVisible();
await page.locator('div.fixed svg.lucide-x').locator('..').click();
await page.waitForTimeout(250);
console.log('MODALS:', JSON.stringify({ puzzlesVisible, masteryVisible }));

// 3. Verify Branching Roguelike Tower Map
await page.getByRole('button', { name: /Ascensión Roguelike/i }).click();
await page.waitForTimeout(250);
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(350);
await page.getByRole('button', { name: /ENTRAR A LA TORRE/i }).click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${ARTIFACT_DIR}/m1000_roguelike.png` });
const hasBranchNodes = await page.getByText(/Asalto Élite/i).isVisible();
console.log('ROGUELIKE_BRANCHING:', hasBranchNodes);

await page.getByRole('button', { name: /Lobby/i }).click();
await page.waitForTimeout(400);

// 4. Enter 3D Match & Test 5 Arenas + Camera Presets 1-5
await page.getByRole('button', { name: /Duelo vs IA/i }).click();
await page.waitForTimeout(250);
await page.getByRole('button', { name: /Siguiente/i }).click();
await page.waitForTimeout(350);
await page.getByRole('button', { name: /JUGAR/i }).click();
await page.waitForTimeout(2800);

await page.getByRole('button', { name: /Archivo Cuántico/i }).click();
await page.waitForTimeout(1800);
await page.screenshot({ path: `${ARTIFACT_DIR}/m1000_quantum.png` });

await page.getByRole('button', { name: /Forja Estelar/i }).click();
await page.waitForTimeout(1800);
await page.screenshot({ path: `${ARTIFACT_DIR}/m1000_forge.png` });

// Test camera presets 2, 4, 1
await page.keyboard.press('2');
await page.waitForTimeout(450);
await page.keyboard.press('4');
await page.waitForTimeout(450);
await page.keyboard.press('1');
await page.waitForTimeout(450);

// 5. 15-Cycle Rematch + View Switch GPU Memory Audit (M953-M964)
const glBaseline = await page.evaluate(() => window.__AETHER_GL_INFO__?.() ?? null);
for (let i = 0; i < 15; i++) {
  await page.getByRole('button', { name: /Nueva/i }).click();
  await page.waitForTimeout(120);
}
await page.getByRole('button', { name: /2D Táctico/i }).click();
await page.waitForTimeout(600);
await page.getByRole('button', { name: /3D Estudio/i }).click();
await page.waitForTimeout(1200);
const glAfter15 = await page.evaluate(() => window.__AETHER_GL_INFO__?.() ?? null);

console.log('GL_BASELINE:', JSON.stringify(glBaseline));
console.log('GL_AFTER_15:', JSON.stringify(glAfter15));
console.log('ERRORS:', JSON.stringify(errors));
console.log('FAILED_HTTP:', JSON.stringify(failedHttp));

await browser.close();
if (errors.length > 0 || failedHttp.length > 0) {
  process.exit(1);
}
