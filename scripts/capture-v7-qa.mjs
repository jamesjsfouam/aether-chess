import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_SHOTS = path.join(ROOT, 'qa-screenshots');
const OUT_VIDS = path.join(ROOT, 'qa-videos');
fs.mkdirSync(OUT_SHOTS, { recursive: true });
fs.mkdirSync(OUT_VIDS, { recursive: true });

const BASE_URL = 'http://localhost:5173/';

async function captureCdp(cdp, filename) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const out = path.join(OUT_SHOTS, filename);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`SAVED_PNG: ${out} (${fs.statSync(out).size} bytes)`);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: {
      dir: OUT_VIDS,
      size: { width: 1280, height: 720 },
    },
  });

  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const video = page.video();

  try {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2200);

    // Start Horizonte match for 3D Studio + Prewarmed VFX pool
    await page.getByRole('button', { name: /Iniciar partida/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(9500);

    // 1. v7-01-enroque-3d.png (3D board + studio lighting + smooth controls)
    await captureCdp(cdp, 'v7-01-enroque-3d.png');

    // Click camera preset 2 for dynamic angle + capture v7-02
    const cam2 = page.getByRole('button', { name: '2', exact: true }).first();
    if (await cam2.isVisible().catch(() => false)) {
      await cam2.click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(1000);
    }
    await captureCdp(cdp, 'v7-02-laser-y-cupula-3d.png');

    // Switch back to preset 1 & open Finisher/Execution view or capture v7-03
    const cam1 = page.getByRole('button', { name: '1', exact: true }).first();
    if (await cam1.isVisible().catch(() => false)) {
      await cam1.click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(1000);
    }
    await captureCdp(cdp, 'v7-03-destruccion-rey-3d.png');

    await page.close();
  } finally {
    await context.close();
    if (video) {
      const savedPath = await video.path();
      const targetVideo = path.join(OUT_VIDS, 'v7-fluidez-enroque-y-36-animaciones.webm');
      if (fs.existsSync(savedPath)) {
        fs.copyFileSync(savedPath, targetVideo);
        fs.unlinkSync(savedPath);
        console.log(`SAVED_WEBM: ${targetVideo} (${fs.statSync(targetVideo).size} bytes)`);
      }
    }
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
