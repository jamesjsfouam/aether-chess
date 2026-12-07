---
name: svg-sculptor
description: Estándar de estudio AAA para crear, editar u optimizar piezas SVG de Aether Chess con silueta Staunton clásica, iluminación direccional a 45 grados, oclusión ambiental y paleta dual Blanco vs Negro.
---

# SVG Sculptor — Arte Vectorial Escultórico para Aether Chess

## Reglas Obligatorias de Diseño Vectorial
1. **Silueta Staunton Clásica Inequívoca:**
   - Todo peón, caballo, alfil, torre, dama y rey debe conservar la silueta reconocible de torneo (`viewBox="0 0 45 45"`), basada en proporciones Staunton limpias.
   - Prohibido apilar formas primitivas crudas (rectángulos/círculos sin bisel ni unión orgánica) o usar filtros `<feGaussianBlur>` borrosos baratos.
2. **Iluminación Direccional a 45° y Oclusión Ambiental:**
   - Usa `<linearGradient x1="0%" y1="0%" x2="100%" y2="100%">` con al menos 4 stops para simular luz clave superior-izquierda, tono medio, sombra profunda y rebote en la base.
   - Añade líneas internas de oclusión (`stroke-width="0.7"` a `0.9"`) en cuellos, coronas y ranuras de armadura.
   - Usa `<clipPath>` cuando un detalle interno (visores, núcleos energéticos, grabados) deba quedar contenido exactamente dentro de la silueta principal.
3. **Paleta Dual Obligatoria (`w*.svg` vs `b*.svg`) e IDs Únicos:**
   - **Ejército Blanco (`wP..wK.svg`):** Cuerpo en marfil / titanio claro / plata luminosa (`#f8fafc` a `#cbd5e1`), contorno oscuro nítido (`#0f172a`) y acentos luminosos de facción.
   - **Ejército Negro (`bP..bK.svg`):** Cuerpo en obsidiana / grafito oscuro (`#475569` -> `#1e293b` -> `#0f172a` -> `#090d16`), contorno claro metálico (`#cbd5e1` / `#94a3b8`) para resaltar sobre casillas oscuras (`#739552`), y acentos intensos/carmesí/neón.
   - Todos los `<linearGradient>` y `<clipPath>` de piezas negras deben llevar sufijo único por color (ej. `id="fq-body-b"`) para evitar colisiones en el DOM.
4. **Optimización Post-Exportación:**
   - Después de exportar desde Figma, Recraft o Illustrator, ejecuta `npm run optimize:svg` (usa `svgo.config.mjs` con `cleanupIds: false` y `removeViewBox: false`) y verifica que `Piece3DRenderer.tsx` resuelva `/assets/pieces/<faction>/<color><PIECE>.svg`.
