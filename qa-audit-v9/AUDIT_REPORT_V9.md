# Aether Chess · Auditoría v9

## Recuperación

La rama comienza en `d5a4887`, el último respaldo disponible de `feat/aether-chess-v4-figma-brand` y `feat/codex-engine-audio`. Contiene `AscensionTowerView.tsx` y las reglas de Velo Soberano. La carpeta de Antigravity del Victus15 quedó inaccesible. La captura del usuario muestra también `kingdom.part.tsx` y `piece-builder.part.ts`, archivos ausentes en el respaldo.

## Cambios

- Lobby de 32 piezas apoyadas sobre un pedestal biselado. Iluminación neutra, inlay de oro viejo y carga bajo demanda.
- Campaña con curvas de nivel, rutas y nodos legibles por facción, informes de misión, fichas de unidad y transición de capítulo que se puede omitir.
- Duelo con configuración accesible desde el lobby, ejército rival y luz de arena en la previsualización.
- Armero con 18 siluetas de facción, 36 SVG de marfil y obsidiana, fichas de lore y demostraciones 3D con el controlador de efectos del juego.
- Torre con selección de perks al acabar el combate, semilla persistente, exclusión por piezas vivas y estado de reroll guardado.
- Rutas relativas para modelos, sprites, audio y el motor. GitHub Pages mantiene los archivos de compilaciones recientes para las pestañas con HTML en caché.
- Seis fondos WebP visibles desde HTML y escenas 3D transparentes. El lobby, la campaña y el armero conservan el fondo si WebGL falla. La partida pasa a 2D en ese caso.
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

## Comprobaciones de interacción y publicación

- Chromium verificó cambios de capítulo, transiciones del mapa, una demostración del armero y controles de lobby y Torre. Los reajustes de Armero y Torre volvieron a pasar en 1366×768 con 0 desbordamientos, 0 emojis y controles de 2 px.
- Se jugó una coronación a Dama y un mate real con respuestas de IA reproducibles. Durante el mate, Escape dejó activa la cinemática y el resumen apareció al terminar.
- Se comprobaron el HUD 3D y 2D y las 32 piezas SVG erguidas. La medición en reposo con SwiftShader tomó tres cuadros con 3938.73 ms de media y 7916.30 ms de máximo. La meta de 33 ms queda por verificar con una GPU real.
- `node scripts/verify-published-backgrounds.mjs` verifica los seis WebP, las rutas bajo el prefijo de Pages y una partida en modo 2D con WebGL deshabilitado.

## Empaquetado Windows

- `release/win-unpacked/Aether Chess Factions.exe`
- `release/Aether Chess Factions Setup 1.1.0.exe`

El juego se empaqueta para x64. El instalador NSIS se generó sin firma digital. El paquete de escritorio incluye los cinco EXR 4K, la textura de pizarra disponible y las piezas originales. La instalación y el rendimiento sobre Windows físico quedan por verificar.

## Fondos en GitHub Pages

La versión `b714381` se verificó en la dirección pública. Chromium decodificó los seis WebP con WebGL deshabilitado. Se revisaron el lobby, los tres capítulos de campaña, el armero y la apertura del tablero 2D alternativo.

- [Lobby con WebGL](fondo-lobby-webgl.png)
- [Campaña al desactivar WebGL](fondo-campana-sin-webgl.png)
