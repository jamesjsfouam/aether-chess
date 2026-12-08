# Aether Chess · Auditoría v9

## Recuperación

La rama comienza en `d5a4887`, el último respaldo disponible de `feat/aether-chess-v4-figma-brand` y `feat/codex-engine-audio`. Contiene `AscensionTowerView.tsx` y las reglas de Velo Soberano. La carpeta de Antigravity del Victus15 quedó inaccesible. La captura del usuario muestra también `kingdom.part.tsx` y `piece-builder.part.ts`, archivos ausentes en el respaldo.

## Cambios

- Lobby de 32 piezas apoyadas sobre un pedestal biselado. Iluminación neutra, inlay de oro viejo y carga bajo demanda.
- Campaña con curvas de nivel, rutas y nodos legibles por facción, informes de misión, fichas de unidad y transición de capítulo que se puede omitir.
- Duelo con configuración accesible desde el lobby, ejército rival y luz de arena en la previsualización.
- Armero con 18 siluetas de facción, 36 SVG de marfil y obsidiana, fichas de lore y demostraciones 3D con el controlador de efectos del juego.
- Torre con selección de perks al acabar el combate, semilla persistente, exclusión por piezas vivas y estado de reroll guardado.
- Rutas de recursos relativas para servir modelos, sprites, audio y el motor desde GitHub Pages y Electron.
- Cinco HDRI EXR originales y la textura difusa de pizarra 4K en el perfil local de escritorio. El sitio web usa las luces HDR de 1K del repositorio.
- El resumen del mate espera el final de la cinemática. La opción de omitir se reserva para las demostraciones del armero.

## Comprobaciones del motor

| Comprobación | Resultado |
| --- | --- |
| `node scripts/audit-18-models.mjs` | 18/18 GLB con base y=0 |
| `npm run test:legality` | 22 escenarios de legalidad y soluciones de 60 puzles |
| `node scripts/test-engine-and-balance.mjs` | Cinco bloques de motor, escudos y perks |
| `npm run test:balance` | Seis cruces heurísticos y cinco finales jugados por la IA |
| `npx tsc --noEmit` y `npm run build` | Código de salida 0 |

## Alcance del control visual

Se inspeccionan controles, texto y capturas con Chromium y SwiftShader en 1920×1080 y 1366×768. Esta máquina renderiza WebGL por software. Los tiempos registrados son de este entorno y no certifican 60 FPS en una GPU de Windows. La auditoría de GLB calcula la base de cada escena completa. La inspección de submallas y la correspondencia exacta con las láminas de Figma necesitan sus fuentes de referencia.
