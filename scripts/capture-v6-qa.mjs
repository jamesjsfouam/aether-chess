import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'qa-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });
const BASE_URL = 'http://localhost:5173/';

async function captureCdp(page, cdp, filename) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const out = path.join(OUT_DIR, filename);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`SAVED: ${out} (${fs.statSync(out).size} bytes)`);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });

  try {
    // 1. v6-01-torre-ascension-v1.1.png
    {
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      await page.getByRole('button', { name: /Ascensión/i }).first().click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(3200);
      await captureCdp(page, cdp, 'v6-01-torre-ascension-v1.1.png');
      await page.close();
    }

    // 2. v6-02-selector-perks-piezas-vivas.png
    {
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await page.goto(`${BASE_URL}?qaPerks=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      await page.getByRole('button', { name: /Ascensión/i }).first().click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(3000);
      await captureCdp(page, cdp, 'v6-02-selector-perks-piezas-vivas.png');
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
