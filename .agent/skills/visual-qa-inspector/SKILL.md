---
name: visual-qa-inspector
description: Checklist automatizado de QA para compilar TypeScript, validar assets SVG en public/assets/, auditar cero emojis y revisar el juego en navegador a 1440x900 y vista móvil.
---

# Visual QA Inspector — Auditoría Técnica y Visual

## Checklist Obligatorio antes de Cerrar una Entrega
1. **Compilación y Tipos:**
   - Ejecutar `npx.cmd tsc --noEmit` y confirmar `0` errores.
   - Ejecutar `npm.cmd run build` y verificar generación limpia en `dist/`.
2. **Auditoría Cero Emojis:**
   - Escanear `src/**/*.{ts,tsx,css}` e `index.html` buscando rangos Unicode `U+1F300–U+1FAFF`, `U+2600–U+27BF`, `U+2300–U+23FF`; el conteo debe ser exactamente `0`.
3. **Integridad de Assets SVG:**
   - Confirmar que existen los 36 SVG de facción (`public/assets/pieces/{future,medieval,alien}/{w,b}{P,N,B,R,Q,K}.svg`) y los 12 clásicos (`{w,b}{P,N,B,R,Q,K}.svg`), y que todos responden HTTP 200 en Vite (`http://localhost:5173`).
4. **Inspección en Navegador (`/browser` o Playwright MCP):**
   - Verificar a `1440x900` (escritorio) y `390x844` (móvil):
     - Cero errores en consola y cero peticiones fallidas (`404`).
     - Contraste claro entre piezas Blancas y Negras tanto en 2D como en 3D sobre casillas claras (`#eeeed2`) y oscuras (`#769656`).
     - Flujo completo: Lobby -> Armero Táctico -> Campaña / Partida -> Jaque Mate sin captura del Rey.
