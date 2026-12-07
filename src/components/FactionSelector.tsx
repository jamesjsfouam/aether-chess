import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cpu,
  Puzzle,
  Settings,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { ArmyBuilderScreen, type PartialDeckSlots } from './ArmyBuilderScreen';
import { AtmosphericBackdrop } from './AtmosphericBackdrop';
import { LobbyStage3D } from './LobbyStage3D';
import {
  BlitzClockIcon,
  BulletClockIcon,
  FilmReelIcon,
  OverpoweredSurgeIcon,
  RapidClockIcon,
  TowerSpireIcon,
} from './icons/CustomIcons';
import type { CampaignRunState } from '../engine/campaign';
import {
  BOSS_TIERS,
  DIFFICULTIES,
  TACTICAL_ENERGY_BUDGET,
  TIME_CONTROLS,
  computeDeckMode,
  getDeckEnergyCost,
} from '../engine/factions';
import type {
  BossLevel,
  DeckConfig,
  DifficultyId,
  FactionId,
  GameMode,
  OpponentMode,
  PieceType,
  TimeControlId,
} from '../engine/types';

interface Props {
  initialDeck: DeckConfig;
  initialDifficulty: DifficultyId;
  initialTimeControl: TimeControlId;
  initialGameMode: GameMode;
  initialBossLevel: BossLevel;
  initialOpponentMode: OpponentMode;
  initialAiFaction?: FactionId;
  savedCampaignRun?: CampaignRunState | null;
  onContinueCampaign?: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onOpenFinisherGallery?: () => void;
  onOpenPuzzles?: () => void;
  onOpenMastery?: () => void;
  onStart: (
    deck: DeckConfig,
    difficulty: DifficultyId,
    timeControl: TimeControlId,
    gameMode: GameMode,
    bossLevel: BossLevel,
    opponentMode: OpponentMode,
    aiFaction?: FactionId
  ) => void;
}

const PIECE_TYPES: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];

const TIME_GROUPS: { title: string; ids: TimeControlId[] }[] = [
  { title: 'Bullet', ids: ['bullet_1_0', 'bullet_1_1', 'bullet_2_1'] },
  { title: 'Blitz', ids: ['blitz_3_0', 'blitz_3_2', 'blitz_5_0'] },
  { title: 'Rápidas', ids: ['rapid_10_0', 'rapid_15_10', 'unlimited'] },
];

export const FactionSelector: React.FC<Props> = ({
  initialDeck,
  initialDifficulty,
  initialTimeControl,
  initialGameMode,
  initialBossLevel,
  initialOpponentMode,
  initialAiFaction = 'classic',
  savedCampaignRun,
  onContinueCampaign,
  onOpenHowToPlay,
  onOpenSettings,
  onOpenFinisherGallery,
  onOpenPuzzles,
  onOpenMastery,
  onStart,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [opponentMode, setOpponentMode] = useState<OpponentMode>(initialOpponentMode);
  const [aiFaction, setAiFaction] = useState<FactionId>(initialAiFaction);
  const [slots, setSlots] = useState<PartialDeckSlots>({ ...initialDeck.slots });
  const [backdropFaction, setBackdropFaction] = useState<Exclude<FactionId, 'classic'>>(
    initialDeck.mode === 'mixed' ? 'future' : initialDeck.mode
  );
  const [difficulty, setDifficulty] = useState<DifficultyId>(initialDifficulty);
  const [timeControl, setTimeControl] = useState<TimeControlId>(initialTimeControl);
  const [gameMode, setGameMode] = useState<GameMode>(initialGameMode);
  const [bossLevel, setBossLevel] = useState<BossLevel>(initialBossLevel);

  const isOp = gameMode === 'overpowered';
  const allSlotsFilled = PIECE_TYPES.every((pt) => slots[pt] !== null);
  const completeSlots = allSlotsFilled ? (slots as DeckConfig['slots']) : null;
  const energyCost = completeSlots ? getDeckEnergyCost(completeSlots) : 0;
  const canStartMatch = Boolean(completeSlots) && (isOp || energyCost <= TACTICAL_ENERGY_BUDGET);
  const previewFaction = backdropFaction;
  const factionRadialGradient =
    previewFaction === 'future'
      ? 'radial-gradient(circle at 22% 20%, rgba(56, 189, 248, 0.22), transparent 55%), radial-gradient(circle at 80% 78%, rgba(14, 165, 233, 0.16), transparent 50%)'
      : previewFaction === 'medieval'
      ? 'radial-gradient(circle at 22% 20%, rgba(245, 158, 11, 0.22), transparent 55%), radial-gradient(circle at 80% 78%, rgba(217, 119, 6, 0.15), transparent 50%)'
      : 'radial-gradient(circle at 22% 20%, rgba(16, 185, 129, 0.22), transparent 55%), radial-gradient(circle at 80% 78%, rgba(168, 85, 247, 0.18), transparent 50%)';

  return (
    <div
      className="relative h-screen w-screen text-[#e2e4e9] flex flex-col items-center justify-center p-3 md:p-5 overflow-y-auto overflow-x-hidden"
      style={{ perspective: '1200px', backgroundImage: factionRadialGradient }}
    >
      <AtmosphericBackdrop faction={previewFaction} />
      <LobbyStage3D faction={previewFaction} />
      <motion.div
        key={step}
        initial={{ opacity: 0, rotateX: 8, y: 18 }}
        animate={{ opacity: 1, rotateX: 0, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="liquid-glass relative z-10 w-full max-w-6xl rounded-2xl p-5 md:p-6 shadow-2xl"
      >
        {/* Top Brand + Step Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              AETHER CHESS <span className="text-[#81b64c]">FACTIONS</span>
            </h1>
            <p className="text-xs text-slate-400">
              {step === 1
                ? 'Paso 1 de 2 · Modalidad Single-Player y control de tiempo'
                : 'Paso 2 de 2 · Escuadrón de facción y reglas de combate'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                step === 1 ? 'bg-[#81b64c] text-white' : 'liquid-glass-pill text-slate-400'
              }`}
            >
              1. Tiempo
            </span>
            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                step === 2 ? 'bg-[#81b64c] text-white' : 'liquid-glass-pill text-slate-400'
              }`}
            >
              2. Facción
            </span>
            {onOpenPuzzles && (
              <button
                onClick={onOpenPuzzles}
                title="60 Puzzles Tácticos"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
              >
                <Puzzle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Puzzles (60)</span>
              </button>
            )}
            {onOpenMastery && (
              <button
                onClick={onOpenMastery}
                title="Maestría y 36 Hazañas"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hazañas (36)</span>
              </button>
            )}
            {onOpenFinisherGallery && (
              <button
                onClick={onOpenFinisherGallery}
                title="Galería de Ejecuciones"
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
              >
                <FilmReelIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ejecuciones (18)</span>
              </button>
            )}
            <button
              onClick={onOpenHowToPlay}
              title="Reglas"
              className="liquid-glass-pill rounded-lg p-2 text-[#a3d160] hover:bg-white/10 cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              onClick={onOpenSettings}
              title="Ajustes"
              className="liquid-glass-pill rounded-lg p-2 text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* STEP 1: MODE & TIME CONTROL */}
        {step === 1 && (
          <div className="mt-5 space-y-5">
            {/* Opponent Mode Tabs (100% Single-Player + Local) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl border border-white/10 bg-black/30 p-1.5">
              <button
                onClick={() => setOpponentMode('stockfish')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
                  opponentMode === 'stockfish'
                    ? 'bg-[#81b64c] border-b-2 border-[#45753c] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Cpu className="h-4 w-4" /> Duelo vs IA
              </button>

              <button
                onClick={() => {
                  setOpponentMode('campaign');
                  setGameMode('tactical');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
                  opponentMode === 'campaign'
                    ? 'bg-amber-500 border-b-2 border-amber-700 text-slate-950'
                    : 'text-amber-300/85 hover:text-amber-200'
                }`}
              >
                <TowerSpireIcon className="h-4 w-4 shrink-0" />
                <span className="truncate">Ascensión Roguelike</span>
              </button>

              <button
                onClick={() => setOpponentMode('local')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
                  opponentMode === 'local'
                    ? 'bg-[#81b64c] border-b-2 border-[#45753c] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-4 w-4" /> Local 2P
              </button>
            </div>

            {opponentMode === 'campaign' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-400/35 bg-amber-500/10 p-3.5">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    CAMPAÑA ROGUELIKE: ASCENSO DE LA TORRE
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Supera 5 pisos tácticos con reglas especiales, draftea Reliquias tras cada victoria y derrota al Arquitecto Supremo.
                  </p>
                </div>
                {savedCampaignRun && onContinueCampaign && (
                  <button
                    type="button"
                    onClick={onContinueCampaign}
                    className="rounded-md bg-amber-500 border-b-2 border-amber-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    Continuar Incursión (Piso {savedCampaignRun.currentFloor}/5)
                  </button>
                )}
              </div>
            )}

            {/* ChessBlox-style Time Control Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {TIME_GROUPS.map((grp) => {
                const ClIcon =
                  grp.title === 'Bullet'
                    ? BulletClockIcon
                    : grp.title === 'Blitz'
                    ? BlitzClockIcon
                    : RapidClockIcon;
                return (
                  <div
                    key={grp.title}
                    className="spotlight-card rounded-md border border-[#3c3a37] bg-[#16181d] p-3.5"
                  >
                    <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#a3d160]">
                      <ClIcon className="h-4 w-4" /> {grp.title}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {grp.ids.map((tcId) => {
                        const tc = TIME_CONTROLS[tcId];
                        const active = timeControl === tcId;
                        return (
                          <button
                            key={tcId}
                            onClick={() => setTimeControl(tcId)}
                            className={`rounded-md border py-2.5 px-2 text-center text-xs font-bold tabular-nums transition cursor-pointer ${
                              active
                                ? 'border-[#81b64c] bg-[#364427] text-white'
                                : 'border-[#3c3a37] bg-[#20232a] text-[#c3c0ba] hover:border-[#5a5751]'
                            }`}
                          >
                            {tc.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact Stockfish ELO Selector */}
            {opponentMode === 'stockfish' && (
              <div className="rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-3.5">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#989590]">
                  Fuerza de Stockfish 19 (en Modo Táctico)
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {(Object.keys(DIFFICULTIES) as DifficultyId[]).map((d) => {
                    const cfg = DIFFICULTIES[d];
                    const active = difficulty === d;
                    return (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`rounded-md border py-1.5 px-1 text-center transition cursor-pointer ${
                          active
                            ? 'border-[#81b64c] bg-[#364427] text-white'
                            : 'border-[#3c3a37] bg-[#262421] text-[#989590] hover:text-white'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{cfg.label.replace('Nivel ', 'N')}</div>
                        <div className="text-[9px] tabular-nums opacity-80">
                          {cfg.eloLabel.replace('ELO ', '')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* AI / Rival Army Faction Selector (Normal Classic Staunton vs Faction) */}
            {(opponentMode === 'stockfish' || opponentMode === 'local') && (
              <div className="rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-3.5">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#989590]">
                  Ejército Rival (Piezas 3D/2D de la IA)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'classic', label: 'Clásico (Normal)' },
                      { id: 'future', label: 'Futuro' },
                      { id: 'medieval', label: 'Medieval' },
                      { id: 'alien', label: 'Alienígena' },
                    ] as { id: FactionId; label: string }[]
                  ).map((opt) => {
                    const active = aiFaction === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAiFaction(opt.id)}
                        className={`rounded-md border py-2 px-2 text-center text-[11px] font-bold transition cursor-pointer ${
                          active
                            ? 'border-[#81b64c] bg-[#364427] text-white'
                            : 'border-[#3c3a37] bg-[#262421] text-[#989590] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-md bg-[#81b64c] border-b-[3px] border-[#45753c] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white hover:bg-[#a3d160] cursor-pointer"
              >
                Siguiente <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: FACTION & RULES */}
        {step === 2 && (
          <div className="mt-5 space-y-4">
            {/* Tactical vs Overpowered Switch (hidden in Campaign: always starts Tactical 15E) */}
            {opponentMode !== 'campaign' && (
              <div className="flex flex-col sm:flex-row gap-2 rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-1.5">
                <button
                  onClick={() => setGameMode('tactical')}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 px-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    !isOp
                      ? 'bg-[#81b64c] border-b-2 border-[#45753c] text-white'
                      : 'text-[#989590] hover:text-white'
                  }`}
                >
                  <Shield className="h-4 w-4" /> Táctico (Equilibrado)
                </button>
                <button
                  onClick={() => setGameMode('overpowered')}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 px-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    isOp
                      ? 'bg-[#c96a2b] border-b-2 border-[#7c3d15] text-white'
                      : 'text-[#989590] hover:text-amber-300'
                  }`}
                >
                  <OverpoweredSurgeIcon className="h-4 w-4" /> Overpowered (Jefe Final)
                </button>
              </div>
            )}

            {isOp && opponentMode === 'stockfish' && (
              <div className="grid grid-cols-3 gap-2">
                {(['boss1', 'boss2', 'boss3'] as BossLevel[]).map((bId) => {
                  const b = BOSS_TIERS[bId];
                  const active = bossLevel === bId;
                  return (
                    <button
                      key={bId}
                      onClick={() => setBossLevel(bId)}
                      className={`rounded-md border p-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'border-[#c96a2b] bg-[#3a2417] text-amber-200'
                          : 'border-[#3c3a37] bg-[#1e1d1a] text-[#a8a59f] hover:border-[#5a5751]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{b.label}</div>
                      <div className="mt-0.5 text-[10px] opacity-85">{b.summary}</div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* PvZ-style Armero Táctico */}
            <ArmyBuilderScreen
              slots={slots}
              gameMode={gameMode}
              onChangeSlots={setSlots}
              onSelectInspectedFaction={setBackdropFaction}
            />

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-md border border-[#3c3a37] bg-[#363430] px-4 py-2.5 text-xs font-bold text-[#dad8d6] hover:bg-[#43413c] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Atrás
              </button>

              <button
                disabled={!canStartMatch}
                onClick={() => {
                  if (!completeSlots) return;
                  onStart(
                    { mode: computeDeckMode(completeSlots), slots: completeSlots },
                    difficulty,
                    timeControl,
                    gameMode,
                    bossLevel,
                    opponentMode,
                    opponentMode === 'campaign' ? 'classic' : aiFaction
                  );
                }}
                className={`inline-flex items-center gap-2 rounded-md px-8 py-2.5 text-sm font-black uppercase tracking-wider text-white transition active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                  isOp
                    ? 'bg-[#c96a2b] border-b-[3px] border-[#7c3d15] hover:bg-[#dc7a38]'
                    : 'bg-[#81b64c] border-b-[3px] border-[#45753c] hover:bg-[#a3d160]'
                }`}
              >
                <Swords className="h-5 w-5" />{' '}
                {!allSlotsFilled
                  ? 'Completa las 6 ranuras'
                  : !isOp && energyCost > TACTICAL_ENERGY_BUDGET
                  ? `Excede ${TACTICAL_ENERGY_BUDGET} Energía`
                  : opponentMode === 'campaign'
                  ? 'ENTRAR A LA TORRE'
                  : 'JUGAR'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
