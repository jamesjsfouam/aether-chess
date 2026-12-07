import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Music,
  Puzzle,
  Settings,
  Shield,
  Swords,
  Trophy,
  VolumeX,
} from 'lucide-react';
import { ArmyBuilderScreen, type PartialDeckSlots } from './ArmyBuilderScreen';
import { AtmosphericBackdrop } from './AtmosphericBackdrop';
import { LobbyStage3D } from './LobbyStage3D';
import { FilmReelIcon, TowerSpireIcon } from './icons/CustomIcons';
import type { CampaignRunState } from '../engine/campaign';
import {
  BOSS_TIERS,
  DIFFICULTIES,
  FACTIONS,
  TACTICAL_ENERGY_BUDGET,
  TIME_CONTROLS,
  computeDeckMode,
  createPresetDeck,
  getDeckEnergyCost,
} from '../engine/factions';
import type {
  BossLevel,
  DeckConfig,
  DifficultyId,
  FactionId,
  GameMode,
  OpponentMode,
  TimeControlId,
} from '../engine/types';

interface Props {
  initialDeck: DeckConfig;
  initialDifficulty: DifficultyId;
  initialTimeControl: TimeControlId;
  initialGameMode: GameMode;
  initialBossLevel: BossLevel;
  initialAiFaction: FactionId;
  savedCampaignRun: CampaignRunState | null;
  autoArena: boolean;
  onToggleAutoArena: () => void;
  onOpenStory: () => void;
  onContinueCampaign: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onToggleMusic?: () => void;
  musicMuted?: boolean;
  onOpenFinisherGallery: () => void;
  onOpenPuzzles: () => void;
  onOpenMastery: () => void;
  onStart: (
    deck: DeckConfig,
    difficulty: DifficultyId,
    timeControl: TimeControlId,
    gameMode: GameMode,
    bossLevel: BossLevel,
    opponentMode: OpponentMode,
    aiFaction: FactionId
  ) => void;
}

const factions = ['future', 'medieval', 'alien'] as const;
const fieldClass =
  'w-full rounded-lg border border-white/[0.08] bg-[#1A1D23] px-2.5 py-1.5 text-xs font-semibold text-[#F2EFE9] tabular-nums focus:outline-none focus:border-white/25';

export function FactionSelector(props: Props) {
  const [section, setSection] = useState<'hub' | 'duel' | 'tower' | 'archive'>('hub');
  const [aiFaction, setAiFaction] = useState(props.initialAiFaction);
  const [slots, setSlots] = useState<PartialDeckSlots>(props.initialDeck.slots);
  const [backdrop, setBackdrop] = useState(
    props.initialDeck.mode === 'mixed' ? 'future' : props.initialDeck.mode
  );
  const [difficulty, setDifficulty] = useState(props.initialDifficulty);
  const [timeControl, setTimeControl] = useState(props.initialTimeControl);
  const [gameMode, setGameMode] = useState(props.initialGameMode);
  const [bossLevel, setBossLevel] = useState(props.initialBossLevel);

  const deck = Object.values(slots).every(Boolean) ? (slots as DeckConfig['slots']) : null;
  const isArchive = section === 'archive';
  const isTower = section === 'tower';
  const matchMode = isTower ? 'tactical' : gameMode;
  const cost = deck ? getDeckEnergyCost(deck) : 0;
  const canStart = Boolean(deck && (matchMode === 'overpowered' || cost <= TACTICAL_ENERGY_BUDGET));

  const cards = [
    {
      title: 'Campaña narrativa',
      subtitle: '3 capítulos · 18 misiones',
      icon: BookOpen,
      accent: '#2B7FFF',
      select: props.onOpenStory,
    },
    {
      title: 'Duelo táctico vs IA',
      subtitle: 'Configura reglas y reloj',
      icon: Swords,
      accent: '#81b64c',
      select: () => setSection('duel'),
    },
    {
      title: 'Ascensión roguelike',
      subtitle: '10 pisos y reliquias',
      icon: TowerSpireIcon,
      accent: '#C8963E',
      select: () => setSection('tower'),
    },
    {
      title: 'Puzzles tácticos',
      subtitle: '60 retos de mate y táctica',
      icon: Puzzle,
      accent: '#94A3B8',
      select: props.onOpenPuzzles,
    },
    {
      title: 'Armero y archivo',
      subtitle: 'Unidades 3D y remates',
      icon: Shield,
      accent: '#1F8A70',
      select: () => setSection('archive'),
    },
  ];

  const handleQuickPlay = () => {
    if (!deck) return;
    props.onStart(
      { mode: computeDeckMode(deck), slots: deck },
      difficulty,
      timeControl,
      matchMode,
      bossLevel,
      isTower ? 'campaign' : 'stockfish',
      aiFaction
    );
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#121417] text-[#F2EFE9]">
      {/* 100vw x 100vh 3D Studio Protagonist Stage */}
      <AtmosphericBackdrop faction={backdrop} />
      <LobbyStage3D faction={backdrop} />

      {/* Left Fixed Rail (300px in Hub; wider only when inspecting Armory/Duel) */}
      <aside
        className={`relative z-10 flex h-full flex-col border-r border-white/[0.08] bg-[#121417]/92 backdrop-blur-xl shadow-2xl transition-all duration-300 ${
          section === 'archive'
            ? 'w-full max-w-[780px]'
            : section === 'hub'
            ? 'w-full sm:w-[300px]'
            : 'w-full sm:w-[360px]'
        }`}
      >
        {/* Minimalist Geometric Header */}
        <header className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {section !== 'hub' ? (
              <button
                onClick={() => setSection('hub')}
                aria-label="Volver al menú"
                className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
            ) : (
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#81b64c"
                strokeWidth="1.75"
                className="shrink-0"
              >
                <polygon points="12 2 20 7 20 17 12 22 4 17 4 7" />
                <polyline points="4 7 12 12 20 7" />
                <line x1="12" y1="22" x2="12" y2="12" />
              </svg>
            )}
            <div className="min-w-0">
              <h1 className="font-display truncate text-sm font-extrabold tracking-tight text-[#F2EFE9]">
                AETHER CHESS
              </h1>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                FACTIONS
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {props.onToggleMusic && (
              <button
                onClick={props.onToggleMusic}
                aria-label={props.musicMuted ? 'Activar música' : 'Silenciar música'}
                title={props.musicMuted ? 'Activar música' : 'Silenciar música'}
                className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-1.5 hover:bg-white/10 cursor-pointer"
              >
                {props.musicMuted ? (
                  <VolumeX size={15} className="text-slate-400" />
                ) : (
                  <Music size={15} className="text-[#81b64c]" />
                )}
              </button>
            )}
            <button
              onClick={props.onOpenHowToPlay}
              aria-label="Cómo jugar"
              title="Cómo jugar"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-1.5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <BookOpen size={15} />
            </button>
            <button
              onClick={props.onOpenSettings}
              aria-label="Ajustes"
              title="Ajustes"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-1.5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <Settings size={15} />
            </button>
          </div>
        </header>

        {/* Scrollable Navigation / Sub-Panel */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
          {section === 'hub' ? (
            <nav aria-label="Modos de juego" className="flex flex-col gap-1.5">
              {cards.map(({ title, subtitle, icon: Icon, accent, select }) => (
                <button
                  key={title}
                  onClick={select}
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#1A1D23]/90 px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-[#22262e] cursor-pointer"
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121417]"
                    style={{ color: accent }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold text-[#F2EFE9]">{title}</div>
                    <div className="truncate text-[11px] text-slate-400">{subtitle}</div>
                  </div>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-slate-200"
                  />
                </button>
              ))}
            </nav>
          ) : (
            <div className="space-y-3">
              {isArchive ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1A1D23] px-3 py-1.5 text-xs font-bold text-[#F2EFE9] hover:bg-white/10 cursor-pointer"
                    onClick={props.onOpenFinisherGallery}
                  >
                    <FilmReelIcon className="h-4 w-4" /> Ejecuciones
                  </button>
                  <button
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1A1D23] px-3 py-1.5 text-xs font-bold text-[#F2EFE9] hover:bg-white/10 cursor-pointer"
                    onClick={props.onOpenMastery}
                  >
                    <Trophy size={14} /> Hazañas
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 rounded-xl border border-white/[0.08] bg-[#1A1D23]/80 p-3">
                  {isTower && props.savedCampaignRun && (
                    <button
                      onClick={props.onContinueCampaign}
                      className="rounded-lg border border-[#C8963E]/60 bg-[#C8963E]/10 px-3 py-2 text-xs font-bold text-[#f3d18d] tabular-nums cursor-pointer"
                    >
                      Continuar piso {props.savedCampaignRun.currentFloor}
                    </button>
                  )}
                  {!isTower && (
                    <label className="text-[11px] font-bold text-slate-300">
                      Reglas
                      <select
                        className={`${fieldClass} mt-1`}
                        value={gameMode}
                        onChange={(e) => setGameMode(e.target.value as GameMode)}
                      >
                        <option value="tactical">Táctico</option>
                        <option value="overpowered">Overpowered</option>
                      </select>
                    </label>
                  )}
                  {!isTower && gameMode === 'overpowered' && (
                    <label className="text-[11px] font-bold text-slate-300">
                      Comandante
                      <select
                        className={`${fieldClass} mt-1`}
                        value={bossLevel}
                        onChange={(e) => setBossLevel(e.target.value as BossLevel)}
                      >
                        {Object.entries(BOSS_TIERS).map(([id, boss]) => (
                          <option key={id} value={id}>
                            {boss.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button
                    disabled={!canStart}
                    onClick={handleQuickPlay}
                    className="flex min-h-9 items-center justify-center gap-2 rounded-lg bg-[#81b64c] px-4 text-xs font-extrabold text-[#10190c] transition hover:bg-[#8ec558] disabled:opacity-50 cursor-pointer"
                  >
                    {isTower ? 'Entrar a la torre' : 'Jugar'} <ArrowRight size={15} />
                  </button>
                </div>
              )}

              <ArmyBuilderScreen
                allowModelPreview={isArchive}
                slots={slots}
                gameMode={matchMode}
                onChangeSlots={setSlots}
                onSelectInspectedFaction={setBackdrop}
              />
            </div>
          )}
        </div>

        {/* Compact Bottom Configuration Bar */}
        <footer className="shrink-0 space-y-2 border-t border-white/[0.08] bg-[#121417] px-3.5 py-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Facción
              <select
                className={`${fieldClass} mt-0.5`}
                value={deck ? computeDeckMode(deck) : 'mixed'}
                onChange={(e) => {
                  const faction = e.target.value as (typeof factions)[number];
                  setSlots(createPresetDeck(faction).slots);
                  setBackdrop(faction);
                }}
              >
                <option value="mixed" disabled>
                  Mazo mixto
                </option>
                {factions.map((f) => (
                  <option key={f} value={f}>
                    {FACTIONS[f].name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Rival
              <select
                className={`${fieldClass} mt-0.5`}
                value={aiFaction}
                onChange={(e) => setAiFaction(e.target.value as FactionId)}
              >
                <option value="classic">Clásico</option>
                {factions.map((f) => (
                  <option key={f} value={f}>
                    {FACTIONS[f].name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Nivel IA
              <select
                className={`${fieldClass} mt-0.5`}
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyId)}
              >
                {Object.entries(DIFFICULTIES).map(([id, level]) => (
                  <option key={id} value={id}>
                    {level.label} · {level.eloLabel}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Reloj
              <select
                className={`${fieldClass} mt-0.5`}
                value={timeControl}
                onChange={(e) => setTimeControl(e.target.value as TimeControlId)}
              >
                {Object.entries(TIME_CONTROLS).map(([id, tc]) => (
                  <option key={id} value={id}>
                    {tc.category} · {tc.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={props.autoArena}
                onChange={props.onToggleAutoArena}
                className="accent-[#2B7FFF]"
              />
              Arena aleatoria
            </label>

            {section === 'hub' && (
              <button
                disabled={!canStart}
                onClick={handleQuickPlay}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#81b64c] px-3 py-1.5 text-xs font-extrabold text-[#10190c] transition hover:bg-[#8ec558] disabled:opacity-50 cursor-pointer"
              >
                Jugar <ArrowRight size={14} />
              </button>
            )}
          </div>
        </footer>
      </aside>
    </main>
  );
}
