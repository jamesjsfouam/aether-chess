import fs from 'node:fs';
import path from 'node:path';

const SHOTS = [
  { file: '01-lobby.png', title: '01 · Lobby 3D + Rail A-C v1.1', focus: 'Cuarto 3D cálido, rail 300px, placas de facción y botón Oro Viejo #C8963E' },
  { file: '02-campana.png', title: '02 · Campaña Narrativa + MegaKits', focus: 'Fondo 3D por capítulo, mapa de 6 nodos y dossier de unidad' },
  { file: '03-hud-3d.png', title: '03 · HUD Competitivo 3D', focus: 'Barra superior 52px, columna izquierda 260px, rail derecho 360px, cero calaveras/over-bloom' },
  { file: '04-habilidad-activa.png', title: '04 · Habilidad Activa 3D + Kenney VFX', focus: 'Sprites Kenney, láser/portales/cúpula reales sobre el tablero' },
  { file: '05-mate-3d.png', title: '05 · Jaque Mate 3D sobre Tablero Real', focus: 'Cero pantalla negra, ataque por rol y destrucción física del Rey' },
  { file: '06-tablero-2d.png', title: '06 · Tablero 2D Unificado A-C v1.1', focus: 'Piezas derechas, mismo marco editorial v1.1, sin flechas automáticas' },
];

export function buildQaGalleryHtml(targetDir = path.resolve('qa-screenshots')) {
  fs.mkdirSync(targetDir, { recursive: true });
  const cardsHtml = SHOTS.map((s) => {
    const imgPath = path.join(targetDir, s.file);
    const b64 = fs.existsSync(imgPath)
      ? `data:image/png;base64,${fs.readFileSync(imgPath).toString('base64')}`
      : s.file;
    return `
      <article class="card" onclick="openLightbox('${s.title}', '${b64}')">
        <div class="thumb-wrap">
          <img src="${b64}" alt="${s.title}" loading="lazy" />
        </div>
        <div class="meta">
          <h2>${s.title}</h2>
          <p>${s.focus}</p>
        </div>
      </article>`;
  }).join('\n');

  const auditPrompt = `Audita estas 6 capturas 1920x1080 de AETHER CHESS: FACTIONS (Sistema A-C / v1.1):
1. 01-lobby.png: ¿Se ve el cuarto 3D cálido con tablero y piezas nítidas sin fondo vacío ni cajas tapando el centro?
2. 02-campana.png: ¿Se distinguen los módulos MegaKit 3D detrás del mapa de campaña?
3. 03-hud-3d.png: ¿Las piezas blancas Marfil (#F4F1EA) tienen relieves sin over-bloom y sin calaveras flotantes? ¿El HUD respeta barra 52px + col izq 260px + rail der 360px?
4. 04-habilidad-activa.png: ¿Se ven VFX 3D reales y sprites Kenney en lugar de discos planos?
5. 05-mate-3d.png: ¿El remate ocurre sobre el tablero real con destrucción del Rey y cero pantalla negra?
6. 06-tablero-2d.png: ¿El tablero 2D conserva el mismo marco v1.1 con todas las piezas derechas?

Devuelve ÚNICAMENTE una lista numerada de bugs visuales concretos encontrados y el prompt exacto de corrección para Antigravity.`;

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AETHER CHESS · QA Visual Gallery (A-C / v1.1)</title>
  <style>
    :root { --bg: #121417; --raised: #1A1D23; --border: #2A2F3A; --text: #F4F1EA; --muted: #94A3B8; --gold: #C8963E; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); font-family: Inter, system-ui, sans-serif; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 24px; border-bottom: 1px solid var(--border); background: var(--raised); }
    h1 { margin: 0; font-size: 16px; letter-spacing: 0.04em; }
    .sub { color: var(--muted); font-size: 12px; font-family: ui-monospace, monospace; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    button { cursor: pointer; border-radius: 2px; border: 1px solid var(--border); background: var(--bg); color: var(--text); padding: 10px 14px; font-size: 12px; font-weight: 600; }
    button.primary { background: var(--gold); color: var(--bg); border-color: var(--gold); }
    main { display: grid; grid-template-columns: repeat(auto-fit, minmax(460px, 1fr)); gap: 16px; padding: 20px 24px; }
    .card { border: 1px solid var(--border); border-radius: 2px; background: var(--raised); overflow: hidden; cursor: zoom-in; transition: border-color .15s; }
    .card:hover { border-color: var(--muted); }
    .thumb-wrap { aspect-ratio: 16 / 9; background: #0b0d10; overflow: hidden; }
    .thumb-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .meta { padding: 12px 14px; border-top: 1px solid var(--border); }
    .meta h2 { margin: 0 0 4px; font-size: 14px; }
    .meta p { margin: 0; font-size: 12px; color: var(--muted); line-height: 1.4; }
    .prompt-box { margin: 0 24px 24px; padding: 14px; border: 1px solid var(--border); border-radius: 2px; background: var(--raised); }
    .prompt-box pre { margin: 8px 0 0; white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 12px; color: var(--muted); }
    .lightbox { position: fixed; inset: 0; background: rgba(10,12,16,.94); display: none; align-items: center; justify-content: center; flex-direction: column; padding: 24px; z-index: 50; }
    .lightbox.open { display: flex; }
    .lightbox img { max-width: 96vw; max-height: 86vh; border: 1px solid var(--border); }
    .lightbox-title { margin-top: 10px; font-size: 13px; color: var(--text); font-family: ui-monospace, monospace; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>AETHER CHESS: FACTIONS · QA GALLERY</h1>
      <div class="sub">1920x1080 · Generado: ${new Date().toISOString()}</div>
    </div>
    <div class="actions">
      <button class="primary" onclick="copyPrompt()">Copiar Prompt para Gemini</button>
    </div>
  </header>

  <main>${cardsHtml}</main>

  <section class="prompt-box">
    <strong style="font-size:12px;">PROMPT DE AUDITORÍA PARA GEMINI:</strong>
    <pre id="auditPrompt">${auditPrompt}</pre>
  </section>

  <div id="lb" class="lightbox" onclick="this.classList.remove('open')">
    <img id="lbImg" src="" alt="" />
    <div id="lbTitle" class="lightbox-title"></div>
  </div>

  <script>
    function openLightbox(title, src) {
      document.getElementById('lbImg').src = src;
      document.getElementById('lbTitle').textContent = title;
      document.getElementById('lb').classList.add('open');
    }
    function copyPrompt() {
      navigator.clipboard.writeText(document.getElementById('auditPrompt').textContent);
      alert('Prompt copiado. Arrastra las 6 capturas a Gemini y pega el prompt.');
    }
  </script>
</body>
</html>`;

  const outFile = path.join(targetDir, 'index.html');
  fs.writeFileSync(outFile, html, 'utf8');
  // Also mirror to public/qa-gallery.html so it is accessible on localhost:5173/qa-gallery.html
  fs.writeFileSync(path.resolve('public', 'qa-gallery.html'), html, 'utf8');
  console.log(`QA_GALLERY_READY: ${outFile} & http://localhost:5173/qa-gallery.html`);
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  buildQaGalleryHtml();
}
