import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, Lightbulb, Puzzle, X } from 'lucide-react';
import {
  TACTICAL_PUZZLES,
  createPuzzlePosition,
  loadPuzzleStats,
  loadSolvedPuzzleIds,
  markPuzzleSolved,
  recordPuzzleAttempt,
  type PuzzleCategory,
  type PuzzleStats,
  type TacticalPuzzle,
} from '../engine/puzzles';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';
import { executeMove, executeActiveAbility, getStrictLegalMoves, isKingInCheck } from '../engine/chessRules';
import { coordsToSquare } from '../engine/fen';
import type { Coord } from '../engine/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_TABS: ('Todas' | PuzzleCategory)[] = [
  'Todas',
  'Fundamentos de Facción',
  'Combinaciones de Habilidad',
  'Redes de Mate',
  'Finales de Gran Maestro',
];

export const PuzzleModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [category, setCategory] = useState<'Todas' | PuzzleCategory>('Todas');
  const [selectedId, setSelectedId] = useState<string>(TACTICAL_PUZZLES[0].id);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => loadSolvedPuzzleIds());
  const [stats, setStats] = useState<PuzzleStats>(() => loadPuzzleStats());
  const [fromSq, setFromSq] = useState<Coord | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [hintStep, setHintStep] = useState<0 | 1 | 2>(0);

  const filteredPuzzles = useMemo(
    () =>
      category === 'Todas'
        ? TACTICAL_PUZZLES
        : TACTICAL_PUZZLES.filter((p) => p.category === category),
    [category]
  );

  const puzzle: TacticalPuzzle =
    filteredPuzzles.find((p) => p.id === selectedId) ?? filteredPuzzles[0] ?? TACTICAL_PUZZLES[0];
  const position = useMemo(() => createPuzzlePosition(puzzle), [puzzle]);
  const board = position.board;

  if (!isOpen) return null;

  const handleSquareClick = (r: number, c: number) => {
    const clicked = board[r][c];
    if (!fromSq) {
      if (clicked && clicked.color === 'w') {
        setFromSq({ row: r, col: c });
        setStatusMsg(null);
      }
      return;
    }

    if (fromSq.row === r && fromSq.col === c) {
      setFromSq(null);
      return;
    }

    const to = { row: r, col: c };
    const move = getStrictLegalMoves(position, fromSq).find((candidate) => candidate.to.row === r && candidate.to.col === c);
    const result = puzzle.objective === 'ability' ? executeActiveAbility(position, fromSq, to)
      : move ? executeMove(position, move) : position;
    const matches =
      fromSq.row === puzzle.solutionFrom.row &&
      fromSq.col === puzzle.solutionFrom.col &&
      r === puzzle.solutionTo.row &&
      c === puzzle.solutionTo.col;
    const isCorrect = result !== position && (puzzle.objective === 'mate'
      ? result.status === 'checkmate'
      : matches && !isKingInCheck(result, 'w'));

    if (isCorrect) {
      const updated = markPuzzleSolved(puzzle.id);
      setSolvedIds(updated);
      if (!solvedIds.includes(puzzle.id)) setStats(recordPuzzleAttempt(true));
      setStatusMsg({ text: '¡Correcto! Maniobra táctica completada.', ok: true });
      setFromSq(null);
    } else {
      setStats(recordPuzzleAttempt(false));
      setStatusMsg({ text: 'La acción no cumple el objetivo. Prueba otra jugada.', ok: false });
      setFromSq(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div role="dialog" aria-modal="true" aria-label="Puzles tácticos" className="liquid-glass flex max-h-[85dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Puzzle className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                60 Puzzles Tácticos de Facciones
              </h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                Resueltos: {TACTICAL_PUZZLES.filter((entry) => solvedIds.includes(entry.id)).length} / {TACTICAL_PUZZLES.length} · ELO Táctico: {stats.rating}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300 font-mono tabular-nums">
              <Flame className="h-3.5 w-3.5" /> Racha: {stats.streak} (Mejor: {stats.bestStreak})
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar puzles tácticos"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-black/25 px-5 py-2">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                setFromSq(null);
                setStatusMsg(null);
                setHintStep(0);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                category === cat
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/15'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-4 p-5 overflow-y-auto">
          {/* Puzzle List */}
          <div className="flex max-h-[420px] flex-col gap-1.5 overflow-y-auto pr-1">
            {filteredPuzzles.map((pz) => {
              const solved = solvedIds.includes(pz.id);
              const active = pz.id === puzzle.id;
              return (
                <button
                  key={pz.id}
                  onClick={() => {
                    setSelectedId(pz.id);
                    setFromSq(null);
                    setStatusMsg(null);
                    setHintStep(0);
                  }}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition cursor-pointer ${
                    active
                      ? 'border-amber-400/60 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate font-mono tabular-nums">
                      #{pz.index} · {pz.title}
                    </div>
                    <div className="text-[10px] text-slate-400">{pz.category}</div>
                  </div>
                  {solved && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                </button>
              );
            })}
          </div>

          {/* Interactive Puzzle Board */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex w-full items-center justify-between">
              <div>
                <div className="text-sm font-bold text-white">{puzzle.title}</div>
                <div className="text-xs text-slate-400">
                  Juegan Blancas · {puzzle.category}
                </div>
              </div>
              <button
                onClick={() => setHintStep((h) => (h < 2 ? ((h + 1) as 0 | 1 | 2) : 0))}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />{' '}
                {hintStep === 0 ? 'Pista 1' : hintStep === 1 ? 'Pista 2' : 'Ocultar Pista'}
              </button>
            </div>

            {hintStep > 0 && (
              <div className="w-full rounded-lg border border-amber-400/35 bg-amber-950/50 px-3 py-2 text-xs text-amber-200">
                {hintStep === 1 ? puzzle.hintPiece : puzzle.hint}
              </div>
            )}

            <p className="w-full max-w-[360px] text-center text-sm font-semibold text-slate-100">
              {puzzle.objective === 'ability' ? 'Resuelve con una habilidad activa' : 'Encuentra el mate en una jugada'}
            </p>
            <div className="grid w-full max-w-[360px] aspect-square grid-cols-8 grid-rows-8 overflow-hidden rounded-lg border border-white/15 shadow-2xl">
              {board.map((row, r) =>
                row.map((piece, c) => {
                  const isDark = (r + c) % 2 === 1;
                  const isSelected = fromSq?.row === r && fromSq?.col === c;
                  return (
                    <button
                      key={`${r}-${c}`}
                      aria-label={coordsToSquare({ row: r, col: c })}
                      onClick={() => handleSquareClick(r, c)}
                      className={`relative flex items-center justify-center transition cursor-pointer ${
                        isSelected
                          ? 'bg-sky-400/70'
                          : isDark
                          ? 'bg-[#4a7662]'
                          : 'bg-[#e4ebf1]'
                      }`}
                    >
                      {piece && (
                        <FactionPieceSVG
                          type={piece.type}
                          color={piece.color}
                          faction={piece.color === 'w' ? puzzle.faction : 'classic'}
                          className="h-[82%] w-[82%]"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {statusMsg && (
              <div
                className={`w-full max-w-[360px] rounded-lg border px-3 py-2 text-center text-xs font-bold ${
                  statusMsg.ok
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                }`}
              >
                {statusMsg.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
