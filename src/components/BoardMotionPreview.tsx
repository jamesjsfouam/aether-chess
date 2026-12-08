import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Play, RotateCcw } from 'lucide-react';
import { createInitialGameState, executeMove, getStrictLegalMoves } from '../engine/chessRules';
import { createPresetDeck, PIECE_LABELS } from '../engine/factions';
import type { Coord, FactionId, PieceType } from '../engine/types';
import { ChessBoard3D } from './ChessBoard3D';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

type Family = Exclude<FactionId, 'classic'>;
type PreviewAction = 'move' | 'capture' | 'mate';

const families = {
  future: { name: 'Imperio del Futuro', opponent: 'medieval' },
  medieval: { name: 'Reino Medieval', opponent: 'alien' },
  alien: { name: 'Enjambre Alienígena', opponent: 'future' },
} as const;

const roles: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];
const source = { row: 4, col: 3 };
const stations: Record<PieceType, { home: Coord; move: Coord; capture: Coord }> = {
  p: { home: { row: 6, col: 3 }, move: { row: 3, col: 3 }, capture: { row: 3, col: 4 } },
  n: { home: { row: 7, col: 1 }, move: { row: 2, col: 4 }, capture: { row: 2, col: 4 } },
  b: { home: { row: 7, col: 2 }, move: { row: 2, col: 5 }, capture: { row: 2, col: 5 } },
  r: { home: { row: 7, col: 0 }, move: { row: 4, col: 7 }, capture: { row: 4, col: 7 } },
  q: { home: { row: 7, col: 3 }, move: { row: 4, col: 0 }, capture: { row: 4, col: 0 } },
  k: { home: { row: 7, col: 4 }, move: { row: 4, col: 4 }, capture: { row: 4, col: 4 } },
};

function setUpPreview(family: Family, type: PieceType, capture: boolean) {
  const initial = createInitialGameState(createPresetDeck(family), 'tactical', 'boss1', undefined, families[family].opponent);
  const { home, move, capture: target } = stations[type];
  initial.board[source.row][source.col] = initial.board[home.row][home.col];
  initial.board[home.row][home.col] = null;
  const destination = capture ? target : move;
  if (capture) {
    initial.board[target.row][target.col] = initial.board[1][target.col];
    initial.board[1][target.col] = null;
  }
  initial.boardHistory = [initial.board];
  const action = getStrictLegalMoves(initial, source)
    .find(({ to }) => to.row === destination.row && to.col === destination.col);
  return { initial, result: action ? executeMove(initial, action) : null };
}

const noop = () => {};

export function BoardMotionPreview({
  initialFamily, initialRole, startWithFinisher = false, onBack,
}: { initialFamily: Family; initialRole: PieceType; startWithFinisher?: boolean; onBack: () => void }) {
  const [family, setFamily] = useState(initialFamily);
  const [type, setType] = useState(initialRole);
  const [action, setAction] = useState<PreviewAction>(startWithFinisher ? 'mate' : 'move');
  const [playing, setPlaying] = useState(false);
  const [hasWebGL, setHasWebGL] = useState(true);
  const timer = useRef<number>(0);
  const preview = useMemo(() => setUpPreview(family, type, action === 'capture'), [family, type, action]);
  const execution = action === 'mate';
  const state = playing && !execution && preview.result ? preview.result : preview.initial;
  const mate = useMemo(() => ({
    faction: family,
    deliveringPiece: type,
    deliveringSquare: source,
    defeatedKingSquare: { row: 0, col: 4 },
    overpowered: false,
  }), [family, type]);

  function reset() {
    window.clearTimeout(timer.current);
    setPlaying(false);
  }

  function play() {
    reset();
    timer.current = window.setTimeout(() => setPlaying(true), 100);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <main className="board-motion-studio" data-studio-view="motion">
      <header className="board-motion-toolbar">
        <button type="button" className="studio-button" onClick={onBack}><ArrowLeft size={16} /> {startWithFinisher ? 'Ejecuciones' : 'Armero'}</button>
        <h1>Animaciones en tablero</h1>
      </header>
      <div className="board-motion-workspace">
        <div className="board-motion-stage" data-position={playing ? 'played' : 'ready'}>
          {hasWebGL ? (
            <ChessBoard3D
              gameState={state}
              displayBoard={state.board}
              viewMode="3d"
              boardTheme="tournament"
              graphicsQuality="medium"
              enableScreenShake={false}
              isViewingHistory={!playing}
              checkmateCinematicActive={playing && execution}
              previewCheckmateMeta={execution ? mate : undefined}
              selectedSquare={playing ? null : source}
              legalMoves={[]}
              abilityTargets={[]}
              brilliantEdit={null}
              pinFeedback={null}
              onSquareClick={noop}
              onWebGLUnavailable={() => {
                setHasWebGL(false);
                if (execution) setAction('move');
              }}
            />
          ) : (
            <div className="board-motion-fallback">
              <div className="board-motion-diagram" aria-label="Posición de prueba">
                {state.board.flatMap((rank, row) => rank.map((piece, col) => (
                  <div key={`${row}-${col}`} data-dark={(row + col) % 2 === 1}>
                    {piece && <FactionPieceSVG type={piece.type} faction={piece.faction} color={piece.color} />}
                  </div>
                )))}
              </div>
              <p>WebGL no está disponible. Se muestra la posición en 2D.</p>
            </div>
          )}
        </div>
        <aside className="board-motion-controls">
          <div className="studio-field">
            <label htmlFor="preview-family">Facción</label>
            <select id="preview-family" value={family} onChange={(event) => { reset(); setFamily(event.target.value as Family); }}>
              {(Object.keys(families) as Family[]).map((key) => <option key={key} value={key}>{families[key].name}</option>)}
            </select>
          </div>
          <div className="board-motion-roster" role="group" aria-label="Pieza">
            {roles.map((role) => (
              <button type="button" key={role} className="studio-button" aria-pressed={role === type}
                onClick={() => { reset(); setType(role); }}>
                {PIECE_LABELS[role]}
              </button>
            ))}
          </div>
          <div className="studio-field">
            <label htmlFor="preview-action">Acción</label>
            <select id="preview-action" value={action} onChange={(event) => { reset(); setAction(event.target.value as PreviewAction); }}>
              <option value="move">Movimiento</option>
              <option value="capture">Captura</option>
              {hasWebGL && <option value="mate">Ejecución de mate</option>}
            </select>
          </div>
          <div className="board-motion-actions">
            <button type="button" className="studio-button studio-button-primary" onClick={play} disabled={!preview.result}>
              {playing ? <RotateCcw size={16} /> : <Play size={16} />} {playing ? 'Repetir' : 'Reproducir'}
            </button>
            <button type="button" className="studio-button" onClick={reset} disabled={!playing}>Reiniciar</button>
          </div>
        </aside>
      </div>
    </main>
  );
}
