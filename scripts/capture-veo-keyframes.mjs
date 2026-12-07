import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT_DIR = path.resolve('public/assets/cinematics/keyframes');

const FACTIONS = ['future', 'medieval', 'alien'];
const PIECES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
  });

  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });

  await page.goto('http://localhost:5173/render-veo-arena.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__VEO_ARENA_READY__ === true, { timeout: 25000 });

  for (const faction of FACTIONS) {
    for (const piece of PIECES) {
      const dataUrl = await page.evaluate(
        ({ f, p }) => window.renderKeyframe(f, p),
        { f: faction, p: piece }
      );
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      const outPath = path.join(OUT_DIR, `${faction}_${piece}_start.png`);
      fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
      console.log(`Captured ${faction}_${piece}_start.png (${fs.statSync(outPath).size} bytes)`);
    }
  }

  await browser.close();
  console.log('VEO3_18_KEYFRAMES_CAPTURED_SUCCESSFULLY');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
