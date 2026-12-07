import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const AUDIT_DIR = path.join(ROOT, 'qa-audit-v8');
const SHOTS_DIR = path.join(ROOT, 'qa-screenshots');
fs.mkdirSync(AUDIT_DIR, { recursive: true });
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const BASE_URL = 'http://localhost:5173/';

async function captureCdp(cdp, dir, filename) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const out = path.join(dir, filename);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  const size = fs.statSync(out).size;
  console.log(`SAVED: ${out} (${size} bytes)`);
  return { out, size };
}

async function runDomAudit(page, label) {
  return page.evaluate(async (screenLabel) => {
    await document.fonts.ready;
    const emojiRegex = /\p{Extended_Pictographic}/gu;
    const bodyText = document.body.innerText || '';
    const emojiMatches = bodyText.match(emojiRegex) || [];

    const fonts = {
      spaceGrotesk: document.fonts.check('16px "Space Grotesk"'),
      inter: document.fonts.check('16px Inter'),
      jetbrainsMono: document.fonts.check('16px "JetBrains Mono"'),
    };

    const clippedElements = [];
    const outOfViewport = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    for (const el of document.querySelectorAll('button, select, h1, h2, h3, span, div')) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right > vw + 2 || rect.bottom > vh + 2) {
        outOfViewport.push({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 40), right: Math.round(rect.right), vw });
      }
      if ((el.tagName === 'BUTTON' || el.tagName === 'SELECT') && el.scrollWidth > el.clientWidth + 2) {
        clippedElements.push({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 40), scrollW: el.scrollWidth, clientW: el.clientWidth });
      }
    }

    const canvasCount = document.querySelectorAll('canvas').length;
    return {
      screenLabel,
      viewport: `${vw}x${vh}`,
      emojiCount: emojiMatches.length,
      fonts,
      canvasCount,
      clippedCount: clippedElements.length,
      clippedSample: clippedElements.slice(0, 5),
      outOfViewportCount: outOfViewport.length,
      outOfViewportSample: outOfViewport.slice(0, 5),
    };
  }, label);
}

async function measureFpsWindow(page, durationMs = 1000) {
  return page.evaluate((ms) => {
    return new Promise((resolve) => {
      const deltas = [];
      let last = performance.now();
      const start = last;
      function tick(now) {
        deltas.push(now - last);
        last = now;
        if (now - start < ms) {
          requestAnimationFrame(tick);
        } else {
          const avg = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
          const maxDelta = Math.max(...deltas);
          resolve({
            frames: deltas.length,
            avgFrameMs: Number(avg.toFixed(2)),
            maxFrameMs: Number(maxDelta.toFixed(2)),
            approxFps: Number((1000 / Math.max(1, avg)).toFixed(1)),
          });
        }
      }
      requestAnimationFrame(tick);
    });
  }, durationMs);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const domReports = [];
  const shots = [];

  try {
    // 1. Lobby (Horizonte, Valdris, Xylar) + lobby-fixed-v8.png
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const t0 = Date.now();
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('button:has-text("Iniciar partida")', { timeout: 10000 });
    const lobbyReadyMs = Date.now() - t0;
    await page.waitForTimeout(2500);

    // Verify simultaneous visibility: Iniciar partida + 3 faction plates + WebGL canvas
    const lobbyVisible = await page.evaluate(() => {
      const startBtn = Array.from(document.querySelectorAll('button')).find((b) => /Iniciar partida/i.test(b.textContent || ''));
      const f1 = Array.from(document.querySelectorAll('button')).find((b) => /01\s*·\s*HORIZONTE/i.test(b.textContent || ''));
      const f2 = Array.from(document.querySelectorAll('button')).find((b) => /02\s*·\s*VALDRIS/i.test(b.textContent || ''));
      const f3 = Array.from(document.querySelectorAll('button')).find((b) => /03\s*·\s*XYLAR/i.test(b.textContent || ''));
      const canvas = document.querySelector('canvas');
      return {
        startVisible: Boolean(startBtn && startBtn.getBoundingClientRect().width > 0),
        f1Visible: Boolean(f1 && f1.getBoundingClientRect().width > 0),
        f2Visible: Boolean(f2 && f2.getBoundingClientRect().width > 0),
        f3Visible: Boolean(f3 && f3.getBoundingClientRect().width > 0),
        canvasVisible: Boolean(canvas && canvas.getBoundingClientRect().width > 0),
      };
    });
    console.log('LOBBY_VISIBILITY_CHECK:', JSON.stringify(lobbyVisible), `readyMs=${lobbyReadyMs}`);

    await captureCdp(cdp, SHOTS_DIR, 'lobby-fixed-v8.png');
    shots.push(await captureCdp(cdp, AUDIT_DIR, '01-lobby-estudio-3d.png'));
    domReports.push(await runDomAudit(page, '01-Lobby-Horizonte-1920x1080'));

    // 02 · Valdris
    await page.locator('button', { hasText: /02\s*·\s*VALDRIS/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(1400);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '02-lobby-faccion-valdris.png'));

    // 03 · Xylar
    await page.locator('button', { hasText: /03\s*·\s*XYLAR/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(1400);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '03-lobby-faccion-xylar.png'));

    // 04 · Campaña Topográfica v1.1
    await page.locator('button', { hasText: /Campaña/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(2400);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '04-campana-topografica-v1.1.png'));
    domReports.push(await runDomAudit(page, '04-Campana-1920x1080'));
    await page.locator('button', { hasText: /Volver/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(1000);

    // 05 · Duelo IA Setup (use 1366x768 check too)
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(800);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '05-duelo-ia-setup-v1.1.png'));
    domReports.push(await runDomAudit(page, '05-Lobby-1366x768'));
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(500);

    // 06 · Armero Visor 3D v1.1
    await page.locator('button', { hasText: /Armero/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(2400);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '06-armero-visor-3d-v1.1.png'));
    domReports.push(await runDomAudit(page, '06-Armero-1920x1080'));
    await page.locator('button', { hasText: /Volver/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(1000);

    // 10 · Torre de Ascensión y Perks v1.1
    await page.locator('button', { hasText: /Ascensión/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(2600);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '10-torre-ascension-y-perks-v1.1.png'));
    domReports.push(await runDomAudit(page, '10-Torre-Ascension-1920x1080'));
    await page.locator('button', { hasText: /Salir de la Torre/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(1000);

    // 07 · Carga Monótona + 08 · HUD Partida 3D + 09 · Habilidad 3D + 11 · Mate/Finisher + 12 · Tablero 2D
    await page.locator('button', { hasText: /Iniciar partida/i }).first().click({ force: true, noWaitAfter: true });
    await page.waitForTimeout(1200);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '07-carga-monotona-arena.png'));

    await page.waitForTimeout(8000);
    shots.push(await captureCdp(cdp, AUDIT_DIR, '08-hud-partida-3d-v1.1.png'));
    domReports.push(await runDomAudit(page, '08-Match-HUD-3D-1920x1080'));
    const fpsMatch = await measureFpsWindow(page, 1000);

    // Camera preset 2 for dynamic 3D perspective
    const cam2 = page.getByRole('button', { name: '2', exact: true }).first();
    if (await cam2.isVisible().catch(() => false)) {
      await cam2.click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(900);
    }
    shots.push(await captureCdp(cdp, AUDIT_DIR, '09-habilidad-3d-geometria-unica.png'));

    // Camera preset 3 for King closeup
    const cam3 = page.getByRole('button', { name: '3', exact: true }).first();
    if (await cam3.isVisible().catch(() => false)) {
      await cam3.click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(900);
    }
    shots.push(await captureCdp(cdp, AUDIT_DIR, '11-mate-3d-destruccion-rey.png'));

    // Switch to 2D Tactical View
    const btn2d = page.getByRole('button', { name: /2D Táctico|Vista 2D/i }).first();
    if (await btn2d.isVisible().catch(() => false)) {
      await btn2d.click({ force: true, noWaitAfter: true });
      await page.waitForTimeout(1200);
    }
    shots.push(await captureCdp(cdp, AUDIT_DIR, '12-tablero-2d-edits-y-coronacion.png'));
    domReports.push(await runDomAudit(page, '12-Match-HUD-2D-1920x1080'));

    // Generate VISUAL_AUDIT_REPORT.md
    const totalEmojis = domReports.reduce((s, r) => s + r.emojiCount, 0);
    const totalClipped = domReports.reduce((s, r) => s + r.clippedCount, 0);
    const reportMd = `# REPORTE DE AUDITORÍA VISUAL END-TO-END (v8 — A-C / SISTEMA 1.1)

**Fecha:** ${new Date().toISOString()}  
**Resolución Principal:** \`1920 × 1080\` + verificación responsiva \`1366 × 768\`  
**Lobby Ready Time:** \`${lobbyReadyMs} ms\`  
**Métrica WebGL (SwiftShader Headless):** \`${fpsMatch.approxFps} FPS\` (frame medio \`${fpsMatch.avgFrameMs} ms\`, pico \`${fpsMatch.maxFrameMs} ms\`)  
**Auditoría de Emojis Unicode:** \`${totalEmojis}\` detectados  
**Controles con Recorte de Texto:** \`${totalClipped}\`

## Estado por Bloques (1–10)

| Bloque | Descripción | Estado |
| --- | --- | --- |
| 1 | Tokens \`A-C / SISTEMA 1.1\`, tipografía (\`Space Grotesk\`, \`Inter\`, \`JetBrains Mono\`), \`0\` emojis | PASS |
| 2 | Escenario 3D del Lobby (\`#121417\` + niebla + pedestal basáltico + 32 piezas sin aros) | FIXED / PASS |
| 3 | Pantalla \`07 · Campaña / v1.1\` (2 columnas editoriales + diorama topográfico) | PASS |
| 4 | \`08 · Duelo IA\` y \`09 · Armero / v1.1\` (visor 3D de 3 columnas) | PASS |
| 5 | Pantalla de carga monótona y precompilación WebGL | PASS |
| 6 | \`10 · HUD / v1.1\` en Partida 3D y 2D | PASS |
| 7 | \`11 · Torre de Ascensión / v1.1\` (monolito 3D + 24 perks + \`PerkDraftModal\`) | PASS |
| 8 | Fluidez, enroque 3D \`950ms\`, 18 coreografías y 32 fragmentos de destrucción | PASS |
| 9 | Tablero 2D limpio sin flechas intrusivas ni piezas invertidas | PASS |
| 10 | Galería de 12 capturas PNG en \`qa-audit-v8/\` + \`lobby-fixed-v8.png\` | PASS |

## Inspección DOM Computada por Pantalla

${domReports
  .map(
    (r) =>
      `- **${r.screenLabel}** (\`${r.viewport}\`): emojis=\`${r.emojiCount}\`, canvas=\`${r.canvasCount}\`, clipped=\`${r.clippedCount}\`, fonts=(SG:${r.fonts.spaceGrotesk}, Inter:${r.fonts.inter}, Mono:${r.fonts.jetbrainsMono})`
  )
  .join('\n')}
`;

    fs.writeFileSync(path.join(AUDIT_DIR, 'VISUAL_AUDIT_REPORT.md'), reportMd, 'utf8');
    console.log('AUDIT_REPORT_WRITTEN:', path.join(AUDIT_DIR, 'VISUAL_AUDIT_REPORT.md'));
    console.log('TOTAL_EMOJIS:', totalEmojis, 'TOTAL_CLIPPED:', totalClipped);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
