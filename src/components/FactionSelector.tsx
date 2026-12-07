import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Music, Puzzle, Settings, Shield, Swords, Trophy, VolumeX } from 'lucide-react';
import { ArmyBuilderScreen, type PartialDeckSlots } from './ArmyBuilderScreen';
import { AtmosphericBackdrop } from './AtmosphericBackdrop';
import { LobbyStage3D } from './LobbyStage3D';
import { FilmReelIcon, TowerSpireIcon } from './icons/CustomIcons';
import type { CampaignRunState } from '../engine/campaign';
import { BOSS_TIERS, DIFFICULTIES, FACTIONS, TACTICAL_ENERGY_BUDGET, TIME_CONTROLS, computeDeckMode, createPresetDeck, getDeckEnergyCost } from '../engine/factions';
import type { BossLevel, DeckConfig, DifficultyId, FactionId, GameMode, OpponentMode, TimeControlId } from '../engine/types';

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
  onStart: (deck: DeckConfig, difficulty: DifficultyId, timeControl: TimeControlId, gameMode: GameMode,
    bossLevel: BossLevel, opponentMode: OpponentMode, aiFaction: FactionId) => void;
}

const factions = ['future', 'medieval', 'alien'] as const;
const fieldClass = 'w-full rounded-lg border border-white/20 bg-[#16181d] px-2.5 py-2 text-sm font-semibold text-slate-100 tabular-nums';

export function FactionSelector(props: Props) {
  const [section, setSection] = useState<'hub' | 'duel' | 'tower' | 'archive'>('hub');
  const [aiFaction, setAiFaction] = useState(props.initialAiFaction);
  const [slots, setSlots] = useState<PartialDeckSlots>(props.initialDeck.slots);
  const [backdrop, setBackdrop] = useState(props.initialDeck.mode === 'mixed' ? 'future' : props.initialDeck.mode);
  const [difficulty, setDifficulty] = useState(props.initialDifficulty);
  const [timeControl, setTimeControl] = useState(props.initialTimeControl);
  const [gameMode, setGameMode] = useState(props.initialGameMode);
  const [bossLevel, setBossLevel] = useState(props.initialBossLevel);
  const deck = Object.values(slots).every(Boolean) ? slots as DeckConfig['slots'] : null;
  const isArchive = section === 'archive';
  const isTower = section === 'tower';
  const matchMode = isTower ? 'tactical' : gameMode;
  const cost = deck ? getDeckEnergyCost(deck) : 0;
  const canStart = deck && (matchMode === 'overpowered' || cost <= TACTICAL_ENERGY_BUDGET);
  const cards = [
    { title: 'Campaña narrativa', text: 'Tres capítulos. Desbloquea tu ejército unidad a unidad.', icon: BookOpen, color: '#38bdf8', art: 'future/wK', select: props.onOpenStory },
    { title: 'Duelo táctico vs IA', text: 'Elige tu facción, configura el duelo y juega.', icon: Swords, color: '#a3d160', art: 'medieval/wN', select: () => setSection('duel') },
    { title: 'Ascensión roguelike', text: 'Supera diez pisos y elige reliquias entre combates.', icon: TowerSpireIcon, color: '#f59e0b', art: 'medieval/wR', select: () => setSection('tower') },
    { title: 'Puzzles tácticos', text: 'Resuelve 60 retos de mate y habilidades.', icon: Puzzle, color: '#38bdf8', art: 'alien/wB', select: props.onOpenPuzzles },
    { title: 'Armero y archivo', text: 'Inspecciona las unidades, ejecuciones y hazañas.', icon: Shield, color: '#a855f7', art: 'alien/wQ', select: () => setSection('archive') },
  ];

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-3 text-slate-100 md:p-6">
      <AtmosphericBackdrop faction={backdrop} />
      <LobbyStage3D faction={backdrop} />
      <section className="relative z-10 flex max-h-[94dvh] w-full max-w-[90rem] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0b1019]/80 shadow-2xl backdrop-blur-[24px]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            {section !== 'hub' && <button onClick={() => setSection('hub')} aria-label="Volver al menú" className="rounded-lg border border-white/20 p-2 hover:bg-white/10"><ArrowLeft size={19} /></button>}
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white md:text-3xl">Aether Chess <span className="text-[#a3d160]">Factions</span></h1>
          </div>
          <div className="flex gap-2">
            {props.onToggleMusic && (
              <button
                onClick={props.onToggleMusic}
                aria-label={props.musicMuted ? 'Activar música' : 'Silenciar música'}
                title={props.musicMuted ? 'Activar música' : 'Silenciar música'}
                className="rounded-lg border border-white/20 p-2 hover:bg-white/10 cursor-pointer"
              >
                {props.musicMuted ? (
                  <VolumeX size={19} className="text-slate-400" />
                ) : (
                  <Music size={19} className="text-[#a3d160]" />
                )}
              </button>
            )}
            <button onClick={props.onOpenHowToPlay} aria-label="Cómo jugar" className="rounded-lg border border-white/20 p-2 hover:bg-white/10"><BookOpen size={19} /></button>
            <button onClick={props.onOpenSettings} aria-label="Ajustes" className="rounded-lg border border-white/20 p-2 hover:bg-white/10"><Settings size={19} /></button>
          </div>
        </header>

        <div className="min-h-0 overflow-y-auto px-4 py-4 md:px-5">
          {section === 'hub' ? (
            <nav aria-label="Modos de juego" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {cards.map(({ title, text, icon: Icon, color, art, select }) => (
                <button key={title} onClick={select} className="group relative isolate flex min-h-36 flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-[#151b26] p-4 text-left shadow-inner transition hover:border-white/45 focus-visible:outline-2 focus-visible:outline-sky-300 lg:min-h-[clamp(14rem,44vh,33rem)]">
                  <img alt="" src={`/assets/pieces/${art}.svg`} className="pointer-events-none absolute -right-7 -top-9 -z-20 h-[115%] w-full select-none object-contain opacity-55 transition group-hover:scale-105 lg:-top-4" />
                  <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0f18] via-[#0a0f18]/85 to-transparent" />
                  <Icon className="mb-2 h-6 w-6" style={{ color }} />
                  <span className="text-base font-extrabold leading-tight text-white md:text-lg">{title}</span>
                  <span className="mt-1 text-sm leading-snug text-slate-200">{text}</span>
                </button>
              ))}
            </nav>
          ) : (
            <div className="space-y-3">
              {isArchive ? (
                <div className="flex flex-wrap gap-2">
                  <button className={fieldClass + ' !w-auto'} onClick={props.onOpenFinisherGallery}><FilmReelIcon className="mr-1 inline h-4 w-4" /> Ejecuciones</button>
                  <button className={fieldClass + ' !w-auto'} onClick={props.onOpenMastery}><Trophy size={16} className="mr-1 inline" /> Hazañas</button>
                </div>
              ) : (
                <div className="flex flex-wrap items-end gap-3">
                  {isTower && props.savedCampaignRun && <button onClick={props.onContinueCampaign} className="rounded-lg border border-amber-300/60 px-3 py-2 text-sm font-bold text-amber-200 tabular-nums">Continuar piso {props.savedCampaignRun.currentFloor}</button>}
                  {!isTower && <label className="text-xs font-bold text-slate-200">Reglas
                    <select className={fieldClass} value={gameMode} onChange={(e) => setGameMode(e.target.value as GameMode)}>
                      <option value="tactical">Táctico</option><option value="overpowered">Overpowered</option>
                    </select>
                  </label>}
                  {!isTower && gameMode === 'overpowered' && <label className="text-xs font-bold text-slate-200">Comandante
                    <select className={fieldClass} value={bossLevel} onChange={(e) => setBossLevel(e.target.value as BossLevel)}>
                      {Object.entries(BOSS_TIERS).map(([id, boss]) => <option key={id} value={id}>{boss.label}</option>)}
                    </select>
                  </label>}
                  <button disabled={!canStart} onClick={() => {
                    if (deck) props.onStart({ mode: computeDeckMode(deck), slots: deck }, difficulty, timeControl, matchMode, bossLevel, isTower ? 'campaign' : 'stockfish', aiFaction);
                  }} className="ml-auto flex min-h-10 items-center gap-2 rounded-lg bg-[#81b64c] px-4 text-sm font-extrabold text-[#10190c] disabled:opacity-55">
                    {isTower ? 'Entrar a la torre' : 'Jugar'} <ArrowRight size={18} />
                  </button>
                </div>
              )}
              <ArmyBuilderScreen allowModelPreview={isArchive} slots={slots} gameMode={matchMode} onChangeSlots={setSlots} onSelectInspectedFaction={setBackdrop} />
            </div>
          )}
        </div>

        <footer className="grid shrink-0 grid-cols-2 items-end gap-2 border-t border-white/10 bg-[#121620]/90 px-4 py-3 lg:grid-cols-5 lg:gap-4 lg:px-5">
          <label className="text-xs font-bold text-slate-200">Tu facción
            <select className={fieldClass} value={deck ? computeDeckMode(deck) : 'mixed'} onChange={(e) => {
              const faction = e.target.value as typeof factions[number];
              setSlots(createPresetDeck(faction).slots);
              setBackdrop(faction);
            }}>
              <option value="mixed" disabled>Mazo mixto</option>
              {factions.map((f) => <option key={f} value={f}>{FACTIONS[f].name}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-slate-200">Rival
            <select className={fieldClass} value={aiFaction} onChange={(e) => setAiFaction(e.target.value as FactionId)}>
              <option value="classic">Clásico</option>
              {factions.map((f) => <option key={f} value={f}>{FACTIONS[f].name}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-slate-200">Reloj
            <select className={fieldClass} value={timeControl} onChange={(e) => setTimeControl(e.target.value as TimeControlId)}>
              {Object.entries(TIME_CONTROLS).map(([id, tc]) => <option key={id} value={id}>{tc.category} · {tc.label}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-slate-200">Nivel de IA
            <select className={fieldClass} value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyId)}>
              {Object.entries(DIFFICULTIES).map(([id, level]) => <option key={id} value={id}>{level.label} · {level.eloLabel}</option>)}
            </select>
          </label>
          <label className="col-span-2 flex min-h-10 items-center gap-2 rounded-lg border border-white/20 px-3 text-sm font-semibold text-slate-100 lg:col-span-1">
            <input type="checkbox" checked={props.autoArena} onChange={props.onToggleAutoArena} className="accent-sky-300" />
            Rotación automática
          </label>
        </footer>
      </section>
    </main>
  );
}
