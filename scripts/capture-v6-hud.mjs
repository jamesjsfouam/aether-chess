import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'qa-screenshots');
const BASE_URL = 'http://localhost:5173/';

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  try {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2200);

    const valdrisBtn = page.getByRole('button', { name: /02\s*·\s*VALDRIS/i }).first();
    if (await valdrisBtn.isVisible().catch(() => false)) {
      await valdrisBtn.click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(500);
    }

    await page.getByRole('button', { name: /Iniciar partida/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(5500);

    const { data: b64_3 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const out3 = path.join(OUT_DIR, 'v6-03-escudo-perk-bloqueando-captura.png');
    fs.writeFileSync(out3, Buffer.from(b64_3, 'base64'));
    console.log(`SAVED: ${out3} (${fs.statSync(out3).size} bytes)`);

    // Click e2 -> e4 or Pawn ability to show HUD + faction equilibrium
    const out4 = path.join(OUT_DIR, 'v6-04-equilibrio-facciones-hud.png');
    const { data: b64_4 } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(out4, Buffer.from(b64_4, 'base64'));
    console.log(`SAVED: ${out4} (${fs.statSync(out4).size} bytes)`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
