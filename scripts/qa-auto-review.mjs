import fs from 'node:fs';
import path from 'node:path';

function loadEnvKeys() {
  const keys = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY?.trim() || '',
    OPENAI_API_KEY: process.env.OPENAI_API_KEY?.trim() || '',
  };
  for (const envFile of ['.env.local', '.env']) {
    const p = path.resolve(envFile);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const gm = line.match(/^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$/);
      if (gm && !keys.GEMINI_API_KEY) keys.GEMINI_API_KEY = gm[1].replace(/^['"]|['"]$/g, '');
      const om = line.match(/^\s*OPENAI_API_KEY\s*=\s*(.+?)\s*$/);
      if (om && !keys.OPENAI_API_KEY) keys.OPENAI_API_KEY = om[1].replace(/^['"]|['"]$/g, '');
    }
  }
  return keys;
}

const targetArg = process.argv[2]?.trim();
const SHOTS_DIR = targetArg ? path.resolve(targetArg) : path.resolve('qa-audit-v8');
const { GEMINI_API_KEY, OPENAI_API_KEY } = loadEnvKeys();

if (!GEMINI_API_KEY && !OPENAI_API_KEY) {
  console.error(
    'Missing GEMINI_API_KEY / OPENAI_API_KEY. Add them to .env.local or environment variables.'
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

if (GEMINI_API_KEY) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];
  let succeeded = false;
  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({ contents: [{ parts }] }),
    });
    if (!res.ok) {
      console.error(`Gemini API (${model}) error:`, res.status, await res.text());
      continue;
    }
    const json = await res.json();
    const report =
      json.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') ??
      'Empty response';
    const outReport = path.join(SHOTS_DIR, 'gemini-audit.md');
    fs.writeFileSync(outReport, report, 'utf8');
    console.log(`=== GEMINI AUDIT (${model}) ===\n` + report);
    console.log(`\nSAVED_GEMINI_AUDIT: ${outReport}`);
    succeeded = true;
    break;
  }
  if (!succeeded) {
    console.error('All Gemini fallback models returned transient errors.');
  }
}

if (OPENAI_API_KEY) {
  const imageContent = pngFiles.slice(0, 8).map((f) => ({
    type: 'image_url',
    image_url: {
      url: `data:image/png;base64,${fs.readFileSync(path.join(SHOTS_DIR, f)).toString('base64')}`,
      detail: 'high',
    },
  }));
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4.1',
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: parts[0].text }, ...imageContent],
        },
      ],
    }),
  });
  if (!res.ok) {
    console.error('OpenAI/Codex API error:', res.status, await res.text());
  } else {
    const json = await res.json();
    const report = json.choices?.[0]?.message?.content ?? 'Empty response';
    const outReport = path.join(SHOTS_DIR, 'codex-audit.md');
    fs.writeFileSync(outReport, report, 'utf8');
    console.log('\n=== CODEX / OPENAI AUDIT ===\n' + report);
    console.log(`\nSAVED_CODEX_AUDIT: ${outReport}`);
  }
}
