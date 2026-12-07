import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'qa-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const BASE_URL = 'http://localhost:5173/';

async function enterTower(page) {
  await page.getByRole('button', { name: /Ascensión/i }).first().click({ force: true, noWaitAfter: true });
  await page.waitForTimeout(800);
  const enterBtn = page.getByRole('button', { name: /Entrar a la torre/i }).first();
  if (await enterBtn.isVisible().catch(() => false)) {
    await enterBtn.click({ force: true, noWaitAfter: true });
  }
  await page.waitForTimeout(2600);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });

  try {
    // 1. v6-01-torre-ascension-v1.1.png
    {
      const page = await context.newPage();
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      await enterTower(page);
      const out = path.join(OUT_DIR, 'v6-01-torre-ascension-v1.1.png');
      await page.screenshot({ path: out, timeout: 60000, animations: 'disabled' });
      console.log(`SAVED: ${out} (${fs.statSync(out).size} bytes)`);
      await page.close();
    }

    // 2. v6-02-selector-perks-piezas-vivas.png
    {
      const page = await context.newPage();
      await page.goto(`${BASE_URL}?qaPerks=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      await enterTower(page);
      const out = path.join(OUT_DIR, 'v6-02-selector-perks-piezas-vivas.png');
      await page.screenshot({ path: out, timeout: 60000, animations: 'disabled' });
      console.log(`SAVED: ${out} (${fs.statSync(out).size} bytes)`);
      await page.close();
    }

    // 3. v6-03-escudo-perk-bloqueando-captura.png & 4. v6-04-equilibrio-facciones-hud.png
    {
      const page = await context.newPage();
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      const valdrisBtn = page.getByRole('button', { name: /02\s*·\s*VALDRIS/i }).first();
      if (await valdrisBtn.isVisible().catch(() => false)) {
        await valdrisBtn.click({ noWaitAfter: true });
        await page.waitForTimeout(500);
      }
      await page.getByRole('button', { name: /Iniciar partida/i }).first().click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(4500);

      const out3 = path.join(OUT_DIR, 'v6-03-escudo-perk-bloqueando-captura.png');
      await page.screenshot({ path: out3, timeout: 60000, animations: 'disabled' });
      console.log(`SAVED: ${out3} (${fs.statSync(out3).size} bytes)`);

      const out4 = path.join(OUT_DIR, 'v6-04-equilibrio-facciones-hud.png');
      await page.screenshot({ path: out4, timeout: 60000, animations: 'disabled' });
      console.log(`SAVED: ${out4} (${fs.statSync(out4).size} bytes)`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
