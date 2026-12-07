import fs from 'node:fs';
import path from 'node:path';

const versionTag = process.argv[2]?.trim();
const SHOTS_DIR = versionTag ? path.resolve('qa-screenshots', versionTag) : path.resolve('qa-screenshots');
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error('Missing GEMINI_API_KEY env var. Run: $env:GEMINI_API_KEY="..."; npm.cmd run qa:review');
  process.exit(1);
}

const files = [
  '01-lobby.png',
  '02-campana.png',
  '03-hud-3d.png',
  '04-habilidad-activa.png',
  '05-mate-3d.png',
  '06-tablero-2d.png',
];

const parts = [
  {
    text: `Eres el auditor visual QA de AETHER CHESS: FACTIONS (Sistema A-C / v1.1).
Revisa estas 6 capturas 1920x1080 en orden:
1. 01-lobby.png: Cuarto 3D cálido, rail izquierdo 300px, placas de facción y botón #C8963E.
2. 02-campana.png: Fondo MegaKit 3D por capítulo, mapa de 6 nodos y dossier.
3. 03-hud-3d.png: Piezas blancas nítidas sin over-bloom, sin calaveras flotantes, HUD 52px + 260px + 360px.
4. 04-habilidad-activa.png: VFX 3D reales y sprites Kenney sobre el tablero.
5. 05-mate-3d.png: Jaque mate 3D sobre tablero real con destrucción del Rey (cero pantalla negra).
6. 06-tablero-2d.png: Tablero 2D unificado dentro del marco A-C / v1.1 con piezas derechas.

Si todo está correcto, responde "QA_PASS" seguido de un resumen breve. Si hay defectos visuales, lístalos y redacta al final un bloque "## PROMPT PARA ANTIGRAVITY" listo para pegar.`,
  },
];

for (const f of files) {
  const full = path.join(SHOTS_DIR, f);
  if (!fs.existsSync(full)) continue;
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
const report = json.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') ?? 'Empty response';
const outReport = path.join(SHOTS_DIR, 'gemini-audit.md');
fs.writeFileSync(outReport, report, 'utf8');
console.log(report);
console.log(`\nSAVED_GEMINI_AUDIT: ${outReport}`);
