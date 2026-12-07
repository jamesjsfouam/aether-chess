import React, { useState } from 'react';
import { BookOpen, Eye, Keyboard, Sparkles, X, Zap } from 'lucide-react';

interface Props {
  onClose: () => void;
}

type GuideTab = 'powers' | 'blindness' | 'brilliant' | 'controls';

export const HowToPlayModal: React.FC<Props> = ({ onClose }) => {
  const [tab, setTab] = useState<GuideTab>('powers');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-md border border-[#3c3a37] bg-[#262421] p-5 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[#3c3a37] pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#a3d160]" />
            <h2 className="text-base font-extrabold uppercase tracking-wider text-white">
              Cómo Jugar — Aether Chess: Factions
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[#989590] hover:bg-[#363430] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 border-b border-[#3c3a37] pb-3">
          {[
            { id: 'powers' as GuideTab, label: 'Poderes', icon: Zap },
            { id: 'blindness' as GuideTab, label: 'Stockfish', icon: Eye },
            { id: 'brilliant' as GuideTab, label: 'Brillantes !!', icon: Sparkles },
            { id: 'controls' as GuideTab, label: 'Controles', icon: Keyboard },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 px-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#81b64c] border-b-2 border-[#45753c] text-[#111b0d]'
                    : 'bg-[#1e1d1a] text-[#989590] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-3 text-xs leading-relaxed text-slate-300 pr-1">
          {tab === 'powers' && (
            <>
              <p>
                Cada una de tus <strong>6 clases de piezas</strong> (Peón, Caballo, Alfil, Torre,
                Dama y Rey) posee una habilidad pasiva o activa según la facción elegida.
              </p>
              <div className="rounded-xl border border-[#272b33] bg-[#121417] p-3 space-y-1.5">
                <div className="font-bold text-emerald-400">Badges sobre las piezas:</div>
                <p>
                  • Un <span className="inline-block h-2 w-2 rounded-full bg-sky-400 align-middle" />{' '}
                  punto luminoso en la esquina inferior derecha indica que la pieza tiene su poder activo disponible. Haz clic en la pieza y presiona{' '}
                  <strong>ACTIVAR HABILIDAD</strong> en el panel derecho.
                </p>
                <p>
                  • Los círculos negros con borde naranja (<strong>3, 2, 1</strong>) muestran los
                  turnos de recarga restantes.
                </p>
                <p>
                  • En <strong>Modo Overpowered</strong>, los enfriamientos se reducen, los poderes
                  afectan áreas (AoE) y Stockfish activa su modo <strong>Jefe Final</strong>.
                </p>
              </div>
            </>
          )}

          {tab === 'blindness' && (
            <>
              <p>
                Stockfish 19 calcula sus jugadas usando el <strong>FEN estándar FIDE</strong>: en su
                mente, todas las piezas son normales y no sabe que tienes escudos, portales ni huevos
                de esporas.
              </p>
              <div className="rounded-xl border border-[#272b33] bg-[#121417] p-3 space-y-1.5">
                <div className="font-bold text-amber-300">Las dos barras de evaluación:</div>
                <p>
                  • <strong>LO QUE CREE STOCKFISH:</strong> Muestra su confianza basada en material
                  clásico. Si cree que va ganando, verás su puntuación en verde.
                </p>
                <p>
                  • <strong>LO QUE DE VERDAD PASA:</strong> Calcula tu ventaja real sumando tus
                  escudos activos, habilidades listas, huevos y obstáculos en el tablero.
                </p>
                <p>
                  • <strong>Mini-tablero "Lo que ve Stockfish":</strong> Te muestra exactamente las
                  piezas clásicas que el motor está leyendo.
                </p>
              </div>
            </>
          )}

          {tab === 'brilliant' && (
            <>
              <p>
                Las insignias <strong>!! BRILLIANT</strong> no se regalan por usar botones de poder.
                Solo aparecen cuando realizas un <strong>sacrificio táctico real</strong> en una
                jugada normal:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Dejas una pieza (Caballo, Alfil, Torre o Dama) atacada por una pieza enemiga de
                  menor valor o entregas calidad intencionalmente.
                </li>
                <li>
                  Stockfish confirma que tu evaluación no cae y que mantienes ventaja ganadora o
                  fuerzas jaque mate.
                </li>
                <li>
                  Cuando ocurre, se activa la cinemática estilo <em>Chess Edit</em> (zoom sobre la
                  casilla, <em>hit-stop</em> de 80ms, sacudida de cámara y destello cian).
                </li>
              </ul>
            </>
          )}

          {tab === 'controls' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[#272b33] bg-[#121417] p-3">
                <div className="font-bold text-white mb-1">Ratón</div>
                <p>• Clic o arrastrar y soltar para mover piezas.</p>
                <p>• Clic derecho + arrastrar para dibujar flechas tácticas.</p>
              </div>
              <div className="rounded-xl border border-[#272b33] bg-[#121417] p-3">
                <div className="font-bold text-white mb-1">Teclado</div>
                <p>• <strong>Esc</strong>: Cancelar selección o habilidad.</p>
                <p>• <strong>M</strong>: Silenciar / activar audio.</p>
                <p>• <strong>← / →</strong>: Navegar historial PGN.</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-md bg-[#81b64c] border-b-[3px] border-[#45753c] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#111b0d] hover:bg-[#a3d160] cursor-pointer"
          >
            ¡Entendido!
          </button>
        </div>
      </div>
    </div>
  );
};
