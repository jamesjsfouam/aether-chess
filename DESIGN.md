# DESIGN.md — AETHER CHESS: FACTIONS

> **Sistema de Diseño Oficial (Estándar `awesome-design-md` / Stitch)**  
> Fuente única de verdad visual para UI, tablero competitivo, iconografía vectorial, piezas duales y cinemáticas.

---

## 1. Visual Theme & Atmosphere
- **Identidad:** Estudio competitivo AAA oscuro (*Chess.com* Dark Workspace + *Valorant* / *Hearthstone* / *TFT* Game UI/UX + precisión geométrica *Linear* / *Raycast*).
- **Regla de Jerarquía Visual 60 / 30 / 10:**
  - **`60%` Superficies Neutras Desaturadas:** Pizarra mate (`#16181d`) y carbón cálido (`#1e2026`), nunca negro puro (`#000000`) ni neón en fondos.
  - **`30%` Contenedores Estructurales:** Textura sutil de grano/ruido (*noise overlay* al `3%`), biseles físicos superiores (`1px solid rgba(255, 255, 255, 0.12)`) y sombras de contacto reales.
  - **`10%` Color de Acento:** Reservado exclusivamente para el llamado a la acción principal, turnos activos y alertas críticas.
- **Principios de Game UX:**
  - *Regla de los 3 Segundos:* El jugador identifica de inmediato: (1) qué ocurre, (2) qué puede hacer ahora y (3) cuál es la acción principal.
  - *Feedback Táctil y Anticipación:* Micro-elevación (`translateY(-2px)`), respuesta sonora sutil al *hover*/*click* y estados claros de cooldown.
  - *Zero Text Walls:* Iconografía SVG geométrica (`CustomIcons.tsx`), barras visuales y `tabular-nums` en lugar de párrafos densos.
- **Cero Emojis Unicode:** Prohibición estricta en toda la aplicación. Toda iconografía usa SVG geométricos en `src/components/icons/CustomIcons.tsx` y `src/components/icons/MoveClassificationBadges.tsx`.

---

## 2. Color Palette & Roles

### Superficies Base
| Token | Hex / Valor | Uso |
| --- | --- | --- |
| `bg-abyssal` | `#090b0f` | Canvas base y fondo arquitectónico |
| `bg-workspace` | `#302e2b` | Área principal de trabajo estilo Chess.com |
| `bg-panel-primary` | `#12151c` / `#262421` | Sidebars, `PlayerBar`, lista PGN |
| `bg-panel-elevated` | `#191e28` / `#21201d` | Paneles inset, modales y tarjetas |
| `border-subtle` | `rgba(255, 255, 255, 0.08)` / `#3c3a37` | Separadores y bordes técnicos `1px` |
| `cta-primary` | `#81b64c` (lip `#457524`) | Botones principales de acción |

### Tablero Competitivo & Alertas
| Token | Valor |
| --- | --- |
| **Chess.com Classic Green** | Claro `#ebecd0` · Oscuro `#739552` · Último mov. `rgba(245, 246, 130, 0.50)` |
| **Lichess Brown Wood** | Claro `#f0d9b5` · Oscuro `#b58863` · Último mov. `rgba(155, 199, 0, 0.41)` |
| **Lichess Slate Blue** | Claro `#dee3e6` · Oscuro `#8ca2ad` · Último mov. `rgba(20, 85, 150, 0.35)` |
| **Aether Dark Tournament** | Claro `#3c424d` · Oscuro `#232730` · Último mov. `rgba(56, 189, 248, 0.25)` |
| **Alerta Jaque (`+`)** | `#ef4444` (línea táctica + pulso carmesí) |
| **Jugada Brillante (`!!`)** | `#1baca6` / `#00f0ff` |

### Tokens de Facción
- **Imperio del Futuro:** Primario `#38bdf8` · Acento `#0284c7`
- **Reino Medieval:** Primario `#f59e0b` · Acento `#b45309`
- **Enjambre Alienígena:** Primario `#10b981` · Acento `#7c3aed`

---

## 3. Typography Rules
- **Encabezados y UI:** `Space Grotesk` / `Inter` (`.font-display` para títulos de sección y overlays).
- **Datos Numéricos y Relojes:** `JetBrains Mono` / `font-mono` con **`font-variant-numeric: tabular-nums`** obligatorio en relojes, energía (`X / 15`), evaluación del motor (`cp`) y coordenadas (`10px` bold en el borde interno de las casillas con color inverso al de la casilla).

---

## 4. Component Stylings
- **Botones Primarios:** Fondo `#81b64c`, borde inferior 3D `border-b-[3px] border-[#457524]`, hover `#a3d160`, active `translate-y-0.5`, disabled `opacity-40 cursor-not-allowed`.
- **Tarjetas del Armero Táctico (PvZ):** Fondo `#16181d`, borde `1px` reactivo a la facción, transición `layoutId` en Framer Motion al equipar en las 6 ranuras superiores (`[PEÓN | CABALLO | ALFIL | TORRE | DAMA | REY]`).
- **Badges de Cooldown / Escudo:** Pastillas compactas en esquinas inferiores sin obstruir la silueta Staunton de la pieza.

---

## 5. Layout Principles
- **Protagonismo del Tablero:** Relación `1:1`, altura objetivo `~80vh` en escritorio (`1440x900`).
- **Lobby Progresivo:** Flujo de 2 pasos (Modo/Tiempo -> Armero Táctico 15E) + `VSScreen` 3D antes de entrar al tablero.
- **Escala de Espaciado:** Múltiplos base de `4px` y `8px` (`gap-2`, `gap-3`, `p-4`, `p-5`).

---

## 6. Depth & Elevation
- **Capas:**
  1. `z-0`: Escenario 3D vivo (`LobbyStage3D`) / `AtmosphericBackdrop`.
  2. `z-10`: Tablero y HUD principal (`.hud-panel` con *rim light* superior de `1px`).
  3. `z-20..40`: Partículas Canvas (`CinematicEffectsLayer`), badges de clasificación y drag fantasma.
  4. `z-50`: Overlays modales (`TotemPhase2Overlay`, `CheckmateOverlay`, `RelicDraftModal`).

---

## 7. Do's and Don'ts
- **DO:** Usar siluetas base inmutables en `public/assets/pieces/base/` con paleta dual Blanco (marfil/titanio `#f8fafc`–`#cbd5e1`, contorno `#0f172a`) vs. Negro (obsidiana `#475569`–`#090d16`, contorno metálico `#cbd5e1`) e IDs de `<linearGradient>` únicos (`-b`).
- **DON'T:** Nunca insertar emojis Unicode, rasters borrosos ni compartir IDs de gradiente entre piezas blancas y negras.

---

## 8. Responsive Behavior
- **Escritorio (`1440x900`):** Grid de 2 columnas (Tablero `~80vh` + `PlayerBar` superior/inferior a la izquierda; `RightSidebar` con historial PGN y mente de `AetherEngine` a la derecha).
- **Móvil (`390x844`):** Columna única vertical manteniendo visibles relojes, controles de vista (`2D Táctico` / `3D Estudio` / `Cámara Libre`) e historial.

---

## 9. Agent Prompt Guide
- Antes de modificar UI o piezas, lee `DESIGN.md`, `.agent/skills/aaa-ui-polish/SKILL.md` y `.agent/skills/svg-sculptor/SKILL.md`.
- Verifica siempre `npm run optimize:svg`, `npx tsc --noEmit`, `npm run build` y `ZERO-EMOJI AUDIT COUNT: 0`.

---

## 10. Chess Competitive Surface & Move Classification Specification

### Jerarquía de Superficies Chess.com & Geometría Lichess
- Workspace `#302e2b`, listas/sidebars `#262421`, paneles inset `#21201d`, CTA `#81b64c` (`#457524` lip).
- Tablero `1:1` (`~80vh`), coordenadas `10px` en esquinas internas de borde, puntos centrales (`28%` diámetro) para casillas vacías y anillos (`border-4` / `2px`) para capturas legales.

### Los 10 Badges SVG de Clasificación (`src/components/icons/MoveClassificationBadges.tsx`, `viewBox="0 0 32 32"`)
1. **Brilliant (`brilliant`)** — `#1baca6`, glifo `!!` + anillo especular.
2. **Great Move (`great`)** — `#5c8bb0`, glifo `!`.
3. **Best Move (`best`)** — `#96bc4b`, estrella geométrica de 5 puntas.
4. **Excellent (`excellent`)** — `#96bc4b`, vector *check* geométrico.
5. **Good (`good`)** — `#95af8a`, *check* minimalista.
6. **Book Move (`book`)** — `#a88865`, vector geométrico de libro abierto.
7. **Inaccuracy (`inaccuracy`)** — `#f7c631`, glifo `?!`.
8. **Mistake (`mistake`)** — `#e6912c`, glifo `?`.
9. **Miss (`miss`)** — `#ff7769`, cruz geométrica `X`.
10. **Blunder (`blunder`)** — `#ca3431`, glifo `??`.
