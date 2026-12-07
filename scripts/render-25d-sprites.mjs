import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT_ROOT = path.resolve('public/assets/pieces-25d');

const PIECE_MAP = [
  { name: 'pawn', code: 'P' },
  { name: 'rook', code: 'R' },
  { name: 'knight', code: 'N' },
  { name: 'bishop', code: 'B' },
  { name: 'queen', code: 'Q' },
  { name: 'king', code: 'K' },
];

async function main() {
  const browser = await chromium.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
  });

  const page = await browser.newPage({
    viewport: { width: 512, height: 512 },
    deviceScaleFactor: 2,
  });

  await page.goto('http://localhost:5173/render-25d.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__RENDER_READY__ === true, { timeout: 20000 });

  for (const faction of ['future', 'medieval', 'alien']) {
    const dir = path.join(OUT_ROOT, faction);
    fs.mkdirSync(dir, { recursive: true });
    for (const piece of PIECE_MAP) {
      for (const color of ['w', 'b']) {
        const dataUrl = await page.evaluate(
          ({ f, p, c }) => window.renderPiece25D(f, p, c),
          { f: faction, p: piece.name, c: color }
        );
        const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
        const outPath = path.join(dir, `${color}${piece.code}.png`);
        fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
        const sz = fs.statSync(outPath).size;
        console.log(`Rendered ${faction}/${color}${piece.code}.png (${sz} bytes)`);
      }
    }
  }

  await browser.close();
  console.log('RENDER_36_SPRITES_25D_COMPLETE');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
