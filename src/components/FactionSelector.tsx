import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Maximize,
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
import { ArmoryView } from './ArmoryView';
import { LobbyStage3D } from './LobbyStage3D';
import { ACEmblemIcon, FilmReelIcon, TowerSpireIcon } from './icons/CustomIcons';
import type { CampaignRunState } from '../engine/campaign';
import {
  BOSS_TIERS,
  DIFFICULTIES,
  TACTICAL_ENERGY_BUDGET,
  TIME_CONTROLS,
  computeDeckMode,
  createPresetDeck,
  getDeckEnergyCost,
} from '../engine/factions';
import type {
  ArenaEnvironmentId,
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
  selectedArena: ArenaEnvironmentId;
  onChangeArena: (arena: ArenaEnvironmentId) => void;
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
    aiFaction: FactionId,
    towerMode?: 'campaign' | 'infinite'
  ) => void;
}

const factions = ['future', 'medieval', 'alien'] as const;
const FACTION_BRAND: Record<
  (typeof factions)[number],
  { code: string; name: string; sub: string; color: string }
> = {
  future: { code: '01', name: 'HORIZONTE', sub: 'Protocolo Aethelgard', color: '#2B7FFF' },
  medieval: { code: '02', name: 'VALDRIS', sub: 'Juramento de Hierro', color: '#C8963E' },
  alien: { code: '03', name: 'XYLAR', sub: 'Mente Colmena', color: '#1F8A70' },
};

const fieldClass =
  'w-full min-h-[36px] rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2.5 py-1.5 text-xs font-medium text-[#F4F1EA] tabular-nums focus:outline-none focus:border-[#94A3B8]';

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
  const [towerMode, setTowerMode] = useState<'campaign' | 'infinite'>('campaign');

  const deck = Object.values(slots).every(Boolean) ? (slots as DeckConfig['slots']) : null;
  const isArchive = section === 'archive';
  const isTower = section === 'tower';
  const matchMode = isTower ? 'tactical' : gameMode;
  const cost = deck ? getDeckEnergyCost(deck) : 0;
  const canStart = Boolean(deck && (matchMode === 'overpowered' || cost <= TACTICAL_ENERGY_BUDGET));
  const activeFactionMode = deck ? computeDeckMode(deck) : 'mixed';
  const tcMeta = TIME_CONTROLS[timeControl];

  const cards = [
    {
      title: 'Campaña',
      subtitle: '3 capítulos · 18 misiones',
      icon: BookOpen,
      accent: '#2B7FFF',
      select: props.onOpenStory,
    },
    {
      title: 'Duelo vs IA',
      subtitle: 'Facciones, arena y reloj',
      icon: Swords,
      accent: '#C8963E',
      select: () => setSection('duel'),
    },
    {
      title: 'Ascensión',
      subtitle: 'Campaña de 8 pisos o modo infinito',
      icon: TowerSpireIcon,
      accent: '#C8963E',
      select: () => setSection('tower'),
    },
    {
      title: 'Puzzles',
      subtitle: '60 retos de mate y táctica',
      icon: Puzzle,
      accent: '#94A3B8',
      select: props.onOpenPuzzles,
    },
    {
      title: 'Armero',
      subtitle: 'Unidades 3D y remates',
      icon: Shield,
      accent: '#1F8A70',
      select: () => setSection('archive'),
    },
    {
      title: 'Ajustes',
      subtitle: 'Audio, cámara y calidad',
      icon: Settings,
      accent: '#94A3B8',
      select: props.onOpenSettings,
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
      aiFaction,
      isTower ? towerMode : undefined
    );
  };

  if (isArchive) {
    return (
      <ArmoryView
        initialFaction={backdrop}
        gameMode={matchMode}
        onBack={() => setSection('hub')}
        onEquipFaction={(f) => {
          setSlots(createPresetDeck(f).slots);
          setBackdrop(f);
          setSection('hub');
        }}
        onOpenFinisherGallery={props.onOpenFinisherGallery}
        onOpenMastery={props.onOpenMastery}
      />
    );
  }

  return (
    <main data-studio-view={section} className="relative h-dvh w-screen overflow-hidden bg-[#121417] text-[#F4F1EA]">
      {/* 100vw x 100vh 3D Mineral Studio Diorama */}
      <LobbyStage3D faction={backdrop} opponentFaction={section === 'duel' ? aiFaction : undefined} arena={section === 'duel' ? props.selectedArena : undefined} />

      {/* Left Fixed Rail (280px in Hub; Figma Brand Book A-C / v1.1, z-30 always visible) */}
      <aside
        className={`pointer-events-auto relative z-30 flex h-full flex-col border-r border-[#2A2F3A] bg-[#121417]/96 backdrop-blur-md transition-all duration-300 ${
          section === 'hub' ? 'w-full sm:w-[280px]' : 'w-full sm:w-[340px]'
        }`}
      >
        {/* Solid Brand Plate */}
        <header className="flex items-center justify-between gap-2 border-b border-[#2A2F3A] px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {section !== 'hub' ? (
              <button
                onClick={() => setSection('hub')}
                aria-label="Volver al menú"
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] text-[#F4F1EA] hover:border-[#94A3B8] cursor-pointer"
              >
                <ArrowLeft size={18} strokeWidth={1.75} />
              </button>
            ) : (
              <ACEmblemIcon className="h-9 w-9 shrink-0 text-[#F4F1EA]" />
            )}
            <div className="min-w-0">
              <h1 className="font-display whitespace-nowrap text-[13px] font-bold tracking-tight text-[#F4F1EA]">
                AETHER CHESS
              </h1>
              <div className="font-mono text-[9px] tracking-[0.22em] text-[#94A3B8]">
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
                className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] hover:border-[#94A3B8] cursor-pointer"
              >
                {props.musicMuted ? (
                  <VolumeX size={14} strokeWidth={1.75} className="text-[#94A3B8]" />
                ) : (
                  <Music size={14} strokeWidth={1.75} className="text-[#C8963E]" />
                )}
              </button>
            )}
            <button
              onClick={props.onOpenHowToPlay}
              aria-label="Cómo jugar"
              title="Cómo jugar"
              className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] text-[#94A3B8] hover:border-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
            >
              <BookOpen size={14} strokeWidth={1.75} />
            </button>
            <button
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
                else void document.documentElement.requestFullscreen?.().catch(() => {});
              }}
              aria-label="Pantalla completa"
              title="Pantalla completa"
              className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] text-[#94A3B8] hover:border-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
            >
              <Maximize size={14} strokeWidth={1.75} />
            </button>
          </div>
        </header>

        {/* Scrollable Navigation / Sub-Panel */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
          {section === 'hub' ? (
            <nav aria-label="Modos de juego" className="flex flex-col gap-2">
              {cards.map(({ title, subtitle, icon: Icon, accent, select }) => (
                <button
                  key={title}
                  onClick={select}
                  className="group flex min-h-[48px] items-center gap-3 rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-3 py-2 text-left transition hover:border-[#94A3B8] hover:bg-[#1A1D23] cursor-pointer"
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23]"
                    style={{ color: accent }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-[#F4F1EA]">{title}</div>
                    <div className="text-[11px] leading-tight text-[#94A3B8]">{subtitle}</div>
                  </div>
                  <ArrowRight
                    size={15}
                    strokeWidth={1.75}
                    className="shrink-0 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#F4F1EA]"
                  />
                </button>
              ))}
            </nav>
          ) : (
            <div className="space-y-3">
              {isArchive ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:border-[#94A3B8] cursor-pointer"
                    onClick={props.onOpenFinisherGallery}
                  >
                    <FilmReelIcon className="h-4 w-4" /> Ejecuciones
                  </button>
                  <button
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:border-[#94A3B8] cursor-pointer"
                    onClick={props.onOpenMastery}
                  >
                    <Trophy size={15} strokeWidth={1.75} /> Hazañas
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-3">
                  {isTower && props.savedCampaignRun && (
                    <button
                      onClick={props.onContinueCampaign}
                      className="min-h-[44px] rounded-[2px] border border-[#C8963E] bg-[#121417] px-3 py-2 text-xs font-medium text-[#C8963E] tabular-nums cursor-pointer"
                    >
                      Continuar piso {props.savedCampaignRun.currentFloor}
                    </button>
                  )}
                  {isTower && (
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        ['campaign', 'Campaña · 8 pisos'],
                        ['infinite', 'Modo infinito'],
                      ] as const).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={towerMode === mode}
                          onClick={() => setTowerMode(mode)}
                          className={`min-h-[44px] rounded-[2px] border px-2 py-2 text-[11px] font-medium transition cursor-pointer ${towerMode === mode ? 'border-[#C8963E] bg-[#C8963E]/10 text-[#F4F1EA]' : 'border-[#2A2F3A] bg-[#121417] text-[#94A3B8] hover:border-[#94A3B8]'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  {!isTower && (
                    <label className="text-[11px] font-medium text-[#94A3B8]">
                      Reglas
                      <select
                        className={`${fieldClass} mt-1`}
                        value={gameMode}
                        onChange={(e) => setGameMode(e.target.value as GameMode)}
                      >
                        <option value="tactical">Facciones tácticas</option>
                        <option value="overpowered">Overpowered</option>
                      </select>
                    </label>
                  )}
                  <label className="text-[11px] font-medium text-[#94A3B8]">
                    Arena
                    <select className={`${fieldClass} mt-1`} value={props.selectedArena} onChange={(event) => props.onChangeArena(event.target.value as ArenaEnvironmentId)}>
                      <option value="orbital">Orbital Horizonte</option><option value="obsidian">Obsidiana Valdris</option>
                      <option value="forge">Forja Estelar</option><option value="hive">Colmena Xylar</option><option value="quantum">Observatorio</option>
                    </select>
                  </label>
                  {!isTower && gameMode === 'overpowered' && (
                    <label className="text-[11px] font-medium text-[#94A3B8]">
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
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-[2px] bg-[#C8963E] px-4 text-sm font-medium text-[#121417] transition hover:bg-[#d6a348] disabled:opacity-50 cursor-pointer"
                  >
                    {isTower ? (towerMode === 'infinite' ? 'Nueva incursión infinita' : 'Nueva campaña') : 'Iniciar partida'} <ArrowRight size={16} strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {isArchive && (
                <ArmyBuilderScreen
                  allowModelPreview={isArchive}
                  slots={slots}
                  gameMode={matchMode}
                  onChangeSlots={setSlots}
                  onSelectInspectedFaction={setBackdrop}
                />
              )}
            </div>
          )}
        </div>

        {/* Compact Bottom Configuration Bar + Official Oro Viejo CTA */}
        <footer className="shrink-0 space-y-2 border-t border-[#2A2F3A] bg-[#121417] px-3.5 py-3">
          <div className="space-y-1.5">
            <label className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              <span className="shrink-0">Facción</span>
              <select
                className="w-[176px] min-h-[28px] rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2 py-1 font-mono text-[11px] text-[#F4F1EA] outline-none focus:border-[#C8963E]"
                value={activeFactionMode}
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
                    {FACTION_BRAND[f].code} · {FACTION_BRAND[f].name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              <span className="shrink-0">Rival</span>
              <select
                className="w-[176px] min-h-[28px] rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2 py-1 font-mono text-[11px] text-[#F4F1EA] outline-none focus:border-[#C8963E]"
                value={aiFaction}
                onChange={(e) => setAiFaction(e.target.value as FactionId)}
              >
                <option value="classic">Clásico</option>
                {factions.map((f) => (
                  <option key={f} value={f}>
                    {FACTION_BRAND[f].code} · {FACTION_BRAND[f].name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              <span className="shrink-0">Nivel IA</span>
              <select
                className="w-[176px] min-h-[28px] rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2 py-1 font-mono text-[11px] text-[#F4F1EA] outline-none focus:border-[#C8963E]"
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

            <label className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              <span className="shrink-0">Reloj</span>
              <select
                className="w-[176px] min-h-[28px] rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2 py-1 font-mono text-[11px] text-[#F4F1EA] outline-none focus:border-[#C8963E]"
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

          <label className="flex items-center gap-2 text-[11px] font-medium text-[#94A3B8] cursor-pointer">
            <input
              type="checkbox"
              checked={props.autoArena}
              onChange={props.onToggleAutoArena}
              className="ac-checkbox accent-[#C8963E]"
            />
            Rotación aleatoria de arena
          </label>

          {section === 'hub' && (
            <div className="space-y-1.5">
              <button
                disabled={!canStart}
                onClick={handleQuickPlay}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[2px] bg-[#C8963E] px-4 text-sm font-medium text-[#121417] transition hover:bg-[#d6a348] disabled:opacity-50 cursor-pointer"
              >
                Iniciar partida
              </button>
              <div className="flex h-8 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-2 font-mono text-[11px] tabular-nums text-[#94A3B8]">
                CLASIFICATORIA · {tcMeta.label.toUpperCase()}
              </div>
              <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-[#94A3B8]">
                <span>A-C / v1.1 · Escritorio</span>
                <span>Escritorio</span>
              </div>
            </div>
          )}
        </footer>
      </aside>

      {/* Top-Right Profile Plate (Figma 06 · Lobby / v1.1 — z-20, never clipped) */}
      <div className="pointer-events-auto fixed top-5 right-6 z-20 flex items-center gap-3 rounded-[2px] border border-[#2A2F3A] bg-[#121417]/96 px-3.5 py-2 whitespace-nowrap">
        <ACEmblemIcon className="h-5 w-5 shrink-0 text-[#F4F1EA]" />
        <span className="font-mono text-xs tabular-nums text-[#F4F1EA]">
          ALBA_ROOK / 1816
        </span>
      </div>

      {/* Bottom-Right Official 3 Faction Plates over Live 3D Diorama */}
      {section === 'hub' && (
        <div className="pointer-events-auto fixed bottom-6 right-6 z-20 hidden gap-3 xl:flex">
          {factions.map((f) => {
            const meta = FACTION_BRAND[f];
            const isSelected = activeFactionMode === f || backdrop === f;
            return (
              <button
                key={f}
                onClick={() => {
                  setSlots(createPresetDeck(f).slots);
                  setBackdrop(f);
                }}
                style={{
                  borderColor: isSelected ? meta.color : '#2A2F3A',
                }}
                className={`flex w-[220px] flex-col gap-0.5 rounded-[2px] bg-[#121417]/95 px-3.5 py-2.5 text-left transition cursor-pointer ${
                  isSelected ? 'border-2' : 'border hover:border-[#94A3B8]'
                }`}
              >
                <span
                  className="font-mono text-xs font-medium"
                  style={{ color: isSelected ? meta.color : '#F4F1EA' }}
                >
                  {meta.code} · {meta.name}
                </span>
                <span className="text-[11px] text-[#94A3B8]">{meta.sub}</span>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}
