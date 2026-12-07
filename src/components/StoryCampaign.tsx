import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react';
import { STORY_CHAPTERS, STORY_MISSIONS, type StoryMission } from '../engine/campaign';
import { FACTIONS, WORLD_LORE } from '../engine/factions';
import type { FactionId } from '../engine/types';
import { AtmosphericBackdrop } from './AtmosphericBackdrop';
import { LobbyStage3D } from './LobbyStage3D';
import { AlienEmblemIcon, FutureEmblemIcon, MedievalEmblemIcon } from './icons/CustomIcons';
import { ChapterIntroSequence } from './campaign/ChapterIntroSequence';
import { UnitUnlockShowcase } from './campaign/UnitUnlockShowcase';

interface Props {
  cleared: number;
  onBack: () => void;
  onStart: (mission: StoryMission) => void;
}

type ChapterFaction = Exclude<FactionId, 'classic'>;

const CHAPTER_COLORS: Record<ChapterFaction, string> = {
  future: '#38bdf8',
  medieval: '#f59e0b',
  alien: '#10b981',
};

function ChapterEmblem({ faction, className }: { faction: ChapterFaction; className?: string }) {
  if (faction === 'future') return <FutureEmblemIcon className={className} />;
  if (faction === 'medieval') return <MedievalEmblemIcon className={className} />;
  return <AlienEmblemIcon className={className} />;
}

export const StoryCampaign: React.FC<Props> = ({ cleared, onBack, onStart }) => {
  const defaultMissionId = Math.min(cleared + 1, STORY_MISSIONS.length);
  const defaultMission = STORY_MISSIONS[defaultMissionId - 1];

  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(
    Math.floor((defaultMissionId - 1) / 6)
  );
  const [selectedId, setSelectedId] = useState<number>(defaultMissionId);
  const [introState, setIntroState] = useState<{
    chapterNumber: number;
    faction: ChapterFaction;
    title: string;
    motto: string;
  } | null>(null);

  const chapter = STORY_CHAPTERS[activeChapterIdx] ?? STORY_CHAPTERS[0];
  const chapterMissions = STORY_MISSIONS.filter((m) => m.faction === chapter.faction);
  const mission =
    STORY_MISSIONS.find((m) => m.id === selectedId) ?? chapterMissions[0] ?? defaultMission;

  const unlockedInChapter = chapterMissions.filter((m) => m.id <= cleared + 1).length;
  const conduitProgressPct =
    chapterMissions.length > 1
      ? ((Math.max(1, unlockedInChapter) - 1) / (chapterMissions.length - 1)) * 100
      : 0;
  const accent = CHAPTER_COLORS[chapter.faction];

  useEffect(() => {
    const firstInChapter = chapterMissions[0];
    if (firstInChapter && mission.faction !== chapter.faction) {
      setSelectedId(firstInChapter.id);
    }
  }, [activeChapterIdx, chapter.faction, chapterMissions, mission.faction]);

  const handleSelectChapter = (idx: number) => {
    if (idx === activeChapterIdx) return;
    const target = STORY_CHAPTERS[idx];
    setActiveChapterIdx(idx);
    const nextUnlocked =
      STORY_MISSIONS.find((m) => m.faction === target.faction && m.id === cleared + 1) ??
      STORY_MISSIONS.find((m) => m.faction === target.faction);
    if (nextUnlocked) setSelectedId(nextUnlocked.id);
    setIntroState({
      chapterNumber: idx + 1,
      faction: target.faction,
      title: target.title,
      motto: target.motto,
    });
  };

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-3 text-slate-100 md:p-6">
      <AtmosphericBackdrop faction={chapter.faction} />
      <LobbyStage3D faction={chapter.faction} />

      <AnimatePresence>
        {introState && (
          <ChapterIntroSequence
            chapterNumber={introState.chapterNumber}
            faction={introState.faction}
            title={introState.title}
            motto={introState.motto}
            onComplete={() => setIntroState(null)}
          />
        )}
      </AnimatePresence>

      <section className="liquid-glass relative z-10 flex max-h-[94dvh] w-full max-w-[90rem] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0b1019]/82 shadow-2xl backdrop-blur-[24px]">
        {/* Header */}
        <header className="flex flex-wrap items-center gap-4 border-b border-white/10 px-5 py-4">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-white/20 bg-white/5 p-2 text-slate-200 transition hover:bg-white/15 cursor-pointer"
            aria-label="Volver al menú"
          >
            <ArrowLeft size={19} />
          </button>
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em] text-sky-300">
              {WORLD_LORE.title} · {WORLD_LORE.nexusName}
            </div>
            <h1 className="font-display text-xl font-black tracking-tight text-white sm:text-2xl">
              Campaña Narrativa
            </h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-slate-200">
              {cleared} / {STORY_MISSIONS.length} misiones
            </span>
          </div>
        </header>

        {/* Chapter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-black/25 px-5 py-3">
          {STORY_CHAPTERS.map((ch, idx) => {
            const active = idx === activeChapterIdx;
            const chCleared = STORY_MISSIONS.filter(
              (m) => m.faction === ch.faction && m.id <= cleared
            ).length;
            return (
              <button
                key={ch.faction}
                type="button"
                onClick={() => handleSelectChapter(idx)}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left transition cursor-pointer ${
                  active
                    ? 'border-white/35 bg-white/12 text-white shadow-lg'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                <ChapterEmblem
                  faction={ch.faction}
                  className="h-5 w-5 shrink-0"
                />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider opacity-80">
                    Capítulo {idx === 0 ? 'I' : idx === 1 ? 'II' : 'III'} ·{' '}
                    <span className="tabular-nums">{chCleared}/6</span>
                  </div>
                  <div className="text-xs font-bold">{ch.title}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left: Chapter Synopsis, 6-Node Energy Conduit Map & Prologue */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                  {FACTIONS[chapter.faction].name}
                </span>
                <span className="text-[11px] font-semibold italic text-slate-300">
                  {chapter.motto}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{chapter.synopsis}</p>
            </div>

            {/* 6-Node Energy Conduit Map */}
            <div
              data-testid="campaign-conduit-map"
              className="relative rounded-2xl border border-white/10 bg-black/35 px-4 py-5"
            >
              <div className="mb-3 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                <span>Mapa de Ruta · 6 Episodios</span>
                <span className="tabular-nums text-slate-300">
                  Desbloqueado: {unlockedInChapter} / 6
                </span>
              </div>

              <div className="relative px-3 py-2">
                {/* Animated SVG Energy Conduit */}
                <svg
                  viewBox="0 0 500 12"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute top-1/2 left-6 right-6 h-3 w-[calc(100%-3rem)] -translate-y-1/2"
                >
                  <line
                    x1="0"
                    y1="6"
                    x2="500"
                    y2="6"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <motion.line
                    x1="0"
                    y1="6"
                    x2="500"
                    y2="6"
                    stroke={accent}
                    strokeWidth="3"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: conduitProgressPct / 100 }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                  />
                </svg>

                <div className="relative z-10 grid grid-cols-6 gap-2">
                  {chapterMissions.map((entry) => {
                    const isCleared = entry.id <= cleared;
                    const isUnlocked = entry.id <= cleared + 1;
                    const isActive = entry.id === cleared + 1;
                    const isSelected = selectedId === entry.id;

                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        aria-pressed={isSelected}
                        aria-label={`${chapter.title}, misión ${entry.level}: ${entry.title}`}
                        className={`group relative flex flex-col items-center justify-center rounded-2xl border py-3 transition duration-200 hover:-translate-y-1 cursor-pointer ${
                          isSelected
                            ? 'border-white/60 bg-slate-900/95 shadow-xl'
                            : isCleared
                            ? 'border-emerald-400/45 bg-emerald-950/35'
                            : isUnlocked
                            ? 'border-sky-400/50 bg-slate-900/80'
                            : 'border-white/10 bg-slate-950/75 opacity-60'
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            style={{ borderColor: accent }}
                            className="pointer-events-none absolute inset-0 rounded-2xl border-2 opacity-60 animate-ping"
                          />
                        )}
                        <span className="font-mono text-sm font-black tabular-nums text-white">
                          {entry.level}
                        </span>
                        <span className="mt-1 flex h-4 items-center justify-center">
                          {isCleared ? (
                            <Check size={14} className="text-emerald-400" aria-label="Completada" />
                          ) : !isUnlocked ? (
                            <Lock size={13} className="text-slate-400" aria-label="Bloqueada" />
                          ) : (
                            <span
                              style={{ backgroundColor: accent }}
                              className="h-2 w-2 rounded-full"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Literary Multi-Paragraph Prologue */}
            <article className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-300">
                    Episodio {mission.level} · {mission.subtitle}
                  </div>
                  <h2 className="font-display text-lg font-black text-white">{mission.title}</h2>
                </div>
                <span className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-200">
                  Comandante: {mission.enemy}
                </span>
              </div>

              <div className="space-y-2 text-xs leading-relaxed text-slate-300">
                {mission.prologue.map((paragraph, pIdx) => (
                  <p key={pIdx}>{paragraph}</p>
                ))}
              </div>

              <div className="rounded-xl border border-white/10 bg-slate-950/65 p-3 text-xs text-slate-200">
                <span className="font-bold uppercase tracking-wider text-sky-300">Objetivo:</span>{' '}
                {mission.briefing}
              </div>
            </article>
          </div>

          {/* Right: 3D Unit Unlock Showcase + Launch CTA */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <UnitUnlockShowcase
              faction={mission.faction}
              pieceType={mission.unlockedRole}
              dossier={mission.unitDossier}
            />

            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Piezas de facción activas</span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {mission.unlockedPieceTypes.length} / 6
                </span>
              </div>
              <button
                type="button"
                disabled={mission.id > cleared + 1}
                onClick={() => onStart(mission)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#81b64c] border-b-[3px] border-[#45753c] px-4 py-3 text-sm font-black uppercase tracking-wider text-[#10190c] transition hover:bg-[#a3d160] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {mission.id > cleared + 1
                  ? 'Completa la misión anterior'
                  : 'Iniciar Duelo de Campaña'}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
