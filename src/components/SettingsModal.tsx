import React from 'react';
import { Keyboard, Music, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { BOARD_THEMES } from '../engine/factions';
import type { UserSettings } from '../engine/settings';
import type { BoardThemeId } from '../engine/types';

interface Props {
  settings: UserSettings;
  onChange: (next: UserSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({ settings, onChange, onClose }) => {
  const update = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div role="dialog" aria-modal="true" aria-label="Ajustes del juego" className="liquid-glass w-full max-w-lg rounded-2xl p-5 text-slate-200 shadow-2xl max-h-[85dvh] tabular-nums overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-base font-extrabold uppercase tracking-wider text-white">
              Ajustes del Juego
            </h2>
          </div>
          <button
            onClick={onClose}
              aria-label="Cerrar ajustes del juego"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Audio */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Audio y Música
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">
                  Efectos (SFX): {Math.round((settings.sfxMuted ? 0 : settings.sfxVolume) * 100)}%
                </span>
                <button
                  onClick={() => update('sfxMuted', !settings.sfxMuted)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  {settings.sfxMuted ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  )}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxMuted ? 0 : settings.sfxVolume}
                onChange={(e) => {
                  onChange({
                    ...settings,
                    sfxMuted: false,
                    sfxVolume: parseFloat(e.target.value),
                  });
                }}
                className="w-full accent-[#81b64c] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">
                  Música: {Math.round((settings.musicMuted ? 0 : settings.musicVolume) * 100)}%
                </span>
                <button
                  onClick={() => update('musicMuted', !settings.musicMuted)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  {settings.musicMuted ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Music className="h-4 w-4 text-emerald-400" />
                  )}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicMuted ? 0 : settings.musicVolume}
                onChange={(e) => {
                  onChange({
                    ...settings,
                    musicMuted: false,
                    musicVolume: parseFloat(e.target.value),
                  });
                }}
                className="w-full accent-[#81b64c] cursor-pointer"
              />
            </div>

            <label className="block text-xs text-slate-300">
              Interfaz: {Math.round(settings.hudVolume * 100)}%
              <input className="mt-1 w-full accent-[#81b64c]" type="range" min={0} max={1} step={0.05}
                value={settings.hudVolume} onChange={(event) => update('hudVolume', Number(event.target.value))} />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={settings.autoArena} onChange={(event) => update('autoArena', event.target.checked)} />
              Rotación automática de arenas
            </label>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-300">Pista Musical</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => update('musicTrack', 'tactical')}
                  className={`rounded px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    settings.musicTrack === 'tactical'
                      ? 'bg-[#81b64c] text-[#111b0d]'
                      : 'bg-[#232730] text-slate-400'
                  }`}
                >
                  Táctica Oscura
                </button>
                <button
                  onClick={() => update('musicTrack', 'arcade')}
                  className={`rounded px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    settings.musicTrack === 'arcade'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-[#232730] text-slate-400'
                  }`}
                >
                  Arcade Synth
                </button>
              </div>
            </div>
          </div>

          {/* Board Theme */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Tema del Tablero
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((tId) => {
                const t = BOARD_THEMES[tId];
                const active = settings.boardTheme === tId;
                return (
                  <button
                    key={tId}
                    onClick={() => update('boardTheme', tId)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition cursor-pointer ${
                      active
                        ? 'border-sky-400/60 bg-sky-500/15'
                        : 'border-white/10 bg-black/30 hover:border-white/25'
                    }`}
                  >
                    <div className="grid h-8 w-8 grid-cols-2 grid-rows-2 overflow-hidden rounded-sm border border-black/30">
                      <div style={{ backgroundColor: t.light }} />
                      <div style={{ backgroundColor: t.dark }} />
                      <div style={{ backgroundColor: t.dark }} />
                      <div style={{ backgroundColor: t.light }} />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-200">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2D Piece Render Style (Facciones Vector HD vs Staunton Clásico) */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Estilo de Piezas en Tablero 2D
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'faction_svg' as const, label: 'Facciones Vector HD' },
                { id: 'staunton_svg' as const, label: 'Torneo Staunton Clásico' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => update('pieceStyle2D', opt.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    settings.pieceStyle2D === opt.id
                      ? 'border-sky-400/60 bg-sky-500/15 text-white'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality Profile (M965-M976) */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Perfil Gráfico 3D (60 FPS)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: 'ultra' as const, label: 'Ultra' },
                { id: 'high' as const, label: 'Alta' },
                { id: 'medium' as const, label: 'Media' },
                { id: 'power_saver' as const, label: 'Ahorro' },
              ].map((q) => (
                <button
                  key={q.id}
                  onClick={() => update('graphicsQuality', q.id)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-bold transition cursor-pointer ${
                    settings.graphicsQuality === q.id
                      ? 'border-sky-400/60 bg-sky-500/20 text-white'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accessibility & Visual Toggles */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Visual y Accesibilidad
            </div>

            {[
              {
                key: 'showCoordinates' as const,
                label: 'Mostrar Coordenadas (a-h / 1-8)',
              },
              {
                key: 'showComicPops' as const,
                label: 'Textos Pop-Up Estilo Cómic',
              },
              {
                key: 'enableScreenShake' as const,
                label: 'Sacudida de Cámara (Screen Shake)',
              },
              {
                key: 'colorblindMode' as const,
                label: 'Modo Daltónico / Alto Contraste Geométrico',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between text-xs text-slate-300 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => update(item.key, e.target.checked)}
                  className="h-4 w-4 accent-[#81b64c] cursor-pointer"
                />
              </label>
            ))}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-300">Velocidad de Animación</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => update('animationSpeed', 'normal')}
                  className={`rounded px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    settings.animationSpeed === 'normal'
                      ? 'bg-[#81b64c] text-[#111b0d]'
                      : 'bg-[#232730] text-slate-400'
                  }`}
                >
                  Normal
                </button>
                <button
                  onClick={() => update('animationSpeed', 'fast')}
                  className={`rounded px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    settings.animationSpeed === 'fast'
                      ? 'bg-[#81b64c] text-[#111b0d]'
                      : 'bg-[#232730] text-slate-400'
                  }`}
                >
                  Rápida
                </button>
              </div>
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="rounded-xl border border-[#272b33] bg-[#121417] p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
              <Keyboard className="h-4 w-4 text-cyan-400" /> Atajos de Teclado
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <div>
                <kbd className="rounded bg-[#232730] px-1.5 py-0.5 font-mono text-white">Esc</kbd>{' '}
                Cancelar habilidad / cerrar
              </div>
              <div>
                <kbd className="rounded bg-[#232730] px-1.5 py-0.5 font-mono text-white">M</kbd>{' '}
                Silenciar / activar audio
              </div>
              <div>
                <kbd className="rounded bg-[#232730] px-1.5 py-0.5 font-mono text-white">← / →</kbd>{' '}
                Navegar historial PGN
              </div>
              <div>
                <kbd className="rounded bg-[#232730] px-1.5 py-0.5 font-mono text-white">Clic Der.</kbd>{' '}
                Dibujar flechas tácticas
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-[#81b64c] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#111b0d] hover:bg-[#91c45b] cursor-pointer"
          >
            Guardar y Continuar
          </button>
        </div>
      </div>
    </div>
  );
};
