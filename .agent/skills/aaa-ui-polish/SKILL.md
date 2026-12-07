---
name: aaa-ui-polish
description: Guía de dirección de arte oscura AAA para Aether Chess: paleta editorial, tipografía tabular-nums, iconografía SVG personalizada y prohibición total de emojis Unicode.
---

# AAA UI Polish — Dirección de Arte y Cero Emojis

> **Fuente única de verdad visual:** Consulta siempre `DESIGN.md` en la raíz del proyecto antes de modificar colores, tipografías, superficies del tablero o badges de clasificación.

## 1. Regla Crítica: Cero Emojis Unicode
- Queda **estrictamente prohibido** usar emojis Unicode (coronas, rayos, espadas, robots, llamas, advertencias, etc.) en cualquier archivo `.ts`, `.tsx`, `.css` o `.html`, incluyendo botones, títulos, tooltips, notificaciones y logs del historial de jugadas.
- Toda la iconografía del sistema debe provenir de `src/components/icons/CustomIcons.tsx` (trazo geométrico fino `strokeWidth="1.75"`, esquinas angulares y degradados SVG integrados) o iconos vectoriales de `lucide-react`.

## 2. Paleta Editorial Oscura y Profundidad
- **Superficies base:** `#121417` / `#16181d` / `#262421` con bordes sutiles `#3c3a37` o `border-white/10`.
- **Paneles HUD:** Usar la clase `.hud-panel` y encabezados `.font-display`.
- **Degradados atmosféricos por facción:**
  - *Imperio del Futuro:* Cian / azul orbital (`#38bdf8`, `#06b6d4`).
  - *Reino Medieval:* Oro / ámbar templario (`#fbbf24`, `#f97316`).
  - *Enjambre Alienígena:* Esmeralda / violeta bio-luminiscente (`#34d399`, `#a855f7`).
- **Relojes y contadores:** Siempre usar `tabular-nums` (`font-mono tabular-nums`) para evitar saltos horizontales al descontar segundos o décimas.
