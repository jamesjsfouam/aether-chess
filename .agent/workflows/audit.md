---
description: Ejecuta compilación TypeScript, optimización SVG, auditoría cero emojis, verificación de assets y prueba visual en navegador.
---

# Workflow `/audit` — Auditoría Completa de Calidad

0. **Conformidad con `DESIGN.md`:**
   - Verifica que los colores, superficies (`#302e2b` / `#262421` / `#12151c`), tipografía `tabular-nums` y los 10 badges de `MoveClassificationBadges.tsx` coinciden con `DESIGN.md`.

1. **Chequeo de Tipos y Build:**
   - Ejecuta `npx.cmd tsc --noEmit` y `npm.cmd run build`.
   - Si hay errores de tipos o de bundling, corrígelos antes de continuar.

2. **Optimización de SVGs:**
   - Ejecuta `npm.cmd run optimize:svg` sobre `public/assets/pieces` usando `svgo.config.mjs` (preservando IDs de gradientes).

3. **Auditoría Cero Emojis:**
   - Verifica que `src/` e `index.html` tengan `0` emojis Unicode.

4. **Verificación de Assets y Navegador:**
   - Asegura que el servidor Vite esté corriendo en `http://localhost:5173`.
   - Usa `/browser` (o Playwright MCP) para comprobar carga HTTP 200 de todos los `.svg`, cero errores en consola y contraste Blanco vs Negro en 2D y 3D en `1440x900` y vista móvil.
