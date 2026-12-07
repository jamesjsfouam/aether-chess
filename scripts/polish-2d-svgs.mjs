import fs from 'fs';
import path from 'path';

const PIECES_DIR = path.join(process.cwd(), 'public', 'assets', 'pieces');
const BASE_DIR = path.join(PIECES_DIR, 'base');

const PIECE_CODES = ['P', 'N', 'B', 'R', 'Q', 'K'];
const COLORS = ['w', 'b'];

let updatedCount = 0;

// 1. Upgrade the 12 classic Staunton SVGs from base/
for (const color of COLORS) {
  for (const code of PIECE_CODES) {
    const filename = `${color}${code}.svg`;
    const srcPath = path.join(BASE_DIR, filename);
    const outPath = path.join(PIECES_DIR, filename);
    let svg = fs.readFileSync(srcPath, 'utf8');

    // Remove light-only color-scheme
    svg = svg.replace(/\s*style="color-scheme:light only"/g, '');

    if (color === 'w') {
      const grad =
        '<defs><linearGradient id="neo-w" x1="0%" y1="0%" x2="100%" y2="100%">' +
        '<stop offset="0%" stop-color="#ffffff"/>' +
        '<stop offset="55%" stop-color="#f1f5f9"/>' +
        '<stop offset="100%" stop-color="#cbd5e1"/>' +
        '</linearGradient></defs>';
      svg = svg.replace(/(<svg[^>]*>)/, `$1${grad}`);
      svg = svg.replace(/fill="#fff"/g, 'fill="url(#neo-w)"');
      svg = svg.replace(/stroke="#000"/g, 'stroke="#0f172a"');
      svg = svg.replace(/fill="#000"/g, 'fill="#0f172a"');
      svg = svg.replace(/stroke-width="1\.5"/g, 'stroke-width="1.8"');
    } else {
      const grad =
        '<defs><linearGradient id="neo-b" x1="0%" y1="0%" x2="100%" y2="100%">' +
        '<stop offset="0%" stop-color="#3b4758"/>' +
        '<stop offset="45%" stop-color="#1e293b"/>' +
        '<stop offset="100%" stop-color="#090d16"/>' +
        '</linearGradient></defs>';
      svg = svg.replace(/(<svg[^>]*>)/, `$1${grad}`);
      svg = svg.replace(/fill="#000"/g, 'fill="url(#neo-b)"');
      svg = svg.replace(/stroke="#000"/g, 'stroke="#020617"');
      svg = svg.replace(/#ececec/gi, '#cbd5e1');
      svg = svg.replace(/stroke-width="1\.5"/g, 'stroke-width="1.8"');
    }

    if (!svg.includes('<svg') || svg.trim().length < 50) {
      throw new Error(`Invalid SVG output for ${outPath}`);
    }
    fs.writeFileSync(outPath, svg, 'utf8');
    updatedCount++;
  }
}

// 2. Boost White-vs-Black contrast on the 36 faction SVGs
const FACTIONS = ['future', 'medieval', 'alien'];
for (const faction of FACTIONS) {
  for (const color of COLORS) {
    for (const code of PIECE_CODES) {
      const filename = `${color}${code}.svg`;
      const filePath = path.join(PIECES_DIR, faction, filename);
      let svg = fs.readFileSync(filePath, 'utf8');

      if (color === 'w') {
        if (faction === 'future') {
          svg = svg.replace(/stop-color="#64748b"/g, 'stop-color="#cbd5e1"');
          svg = svg.replace(/stop-color="#334155"/g, 'stop-color="#94a3b8"');
        } else if (faction === 'medieval') {
          svg = svg.replace(/stop-color="#57431d"/g, 'stop-color="#a16207"');
          svg = svg.replace(/stop-color="#9e8042"/g, 'stop-color="#eab308"');
          svg = svg.replace(/stop-color="#e2d1a0"/g, 'stop-color="#fef08a"');
          svg = svg.replace(/stop-color="#fefce8"/g, 'stop-color="#ffffff"');
        } else if (faction === 'alien') {
          svg = svg.replace(/stop-color="#94a3b8"/g, 'stop-color="#cbd5e1"');
          svg = svg.replace(/stop-color="#475569"/g, 'stop-color="#94a3b8"');
        }
      }

      svg = svg.replace(/stroke-width="1\.5"/g, 'stroke-width="1.8"');

      if (!svg.includes('<svg') || svg.trim().length < 50) {
        throw new Error(`Invalid SVG output for ${filePath}`);
      }
      fs.writeFileSync(filePath, svg, 'utf8');
      updatedCount++;
    }
  }
}

console.log(`POLISHED_SVG_COUNT: ${updatedCount}`);
