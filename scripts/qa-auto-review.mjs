import fs from 'node:fs';
import path from 'node:path';

function loadEnvKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  for (const envFile of ['.env.local', '.env']) {
    const p = path.resolve(envFile);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^['"]|['"]$/g, '');
    }
  }
  return '';
}

const targetArg = process.argv[2]?.trim();
const SHOTS_DIR = targetArg ? path.resolve(targetArg) : path.resolve('qa-audit-v8');
const API_KEY = loadEnvKey();

if (!API_KEY) {
  console.error(
    'Missing GEMINI_API_KEY. Set $env:GEMINI_API_KEY="..." or add GEMINI_API_KEY=... to .env.local'
  );
  process.exit(1);
}

const pngFiles = fs.existsSync(SHOTS_DIR)
  ? fs
      .readdirSync(SHOTS_DIR)
      .filter((f) => f.toLowerCase().endsWith('.png'))
      .sort()
  : [];

if (pngFiles.length === 0) {
  console.error(`No PNG screenshots found in ${SHOTS_DIR}`);
  process.exit(1);
}

const parts = [
  {
    text: `Eres el auditor visual QA de AETHER CHESS: FACTIONS (Sistema A-C / v1.1).
Revisa estas ${pngFiles.length} capturas 1920x1080 en orden (${pngFiles.join(', ')}):
- Verifica estética A-C / v1.1 (#121417, #1A1D23, #2A2F3A, #F4F1EA, #C8963E), cero emojis Unicode y cero texto recortado.
- Verifica que el Lobby tenga salón 3D visible sin intersecciones ni props flotando.
- Verifica Campaña, Armero, Torre de Ascensión, HUD 3D y Tablero 2D.

Si todo está correcto, responde exactamente "QA_PASS" seguido de un resumen breve.
Si hay defectos visuales, lístalos con precisión y redacta al final un bloque "## PROMPT PARA ANTIGRAVITY" listo para ejecutar automáticamente.`,
  },
];

for (const f of pngFiles) {
  const full = path.join(SHOTS_DIR, f);
  parts.push({
    inline_data: {
      mime_type: 'image/png',
      data: fs.readFileSync(full).toString('base64'),
    },
  });
}

const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
const res = await fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ contents: [{ parts }] }),
});

if (!res.ok) {
  console.error('Gemini API error:', res.status, await res.text());
  process.exit(1);
}

const json = await res.json();
const report =
  json.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') ??
  'Empty response';
const outReport = path.join(SHOTS_DIR, 'gemini-audit.md');
fs.writeFileSync(outReport, report, 'utf8');
console.log(report);
console.log(`\nSAVED_GEMINI_AUDIT: ${outReport}`);
