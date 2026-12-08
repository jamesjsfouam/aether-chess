import React, { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Lock, Shield, Swords, Target } from 'lucide-react';
import { STORY_CHAPTERS, STORY_MISSIONS, type StoryMission } from '../engine/campaign';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';
import { PIECE_LABELS } from '../engine/factions';
import type { FactionId } from '../engine/types';
import { LobbyStage3D } from './LobbyStage3D';
import { ACEmblemIcon } from './icons/CustomIcons';
import { ChapterIntroSequence } from './campaign/ChapterIntroSequence';

interface Props {
  cleared: number;
  onBack: () => void;
  onStart: (mission: StoryMission) => void;
}

type ChapterFaction = Exclude<FactionId, 'classic'>;

const CHAPTER_COLORS: Record<ChapterFaction, string> = {
  future: '#2B7FFF',
  medieval: '#C8963E',
  alien: '#1F8A70',
};

const CHAPTER_CODES: Record<ChapterFaction, { code: string; name: string; sub: string }> = {
  future: { code: '01', name: 'HORIZONTE', sub: 'Protocolo Aethelgard' },
  medieval: { code: '02', name: 'VALDRIS', sub: 'Juramento de Hierro' },
  alien: { code: '03', name: 'XYLAR', sub: 'Mente Colmena' },
};

const NODE_POSITIONS: { x: number; y: number }[] = [
  { x: 13, y: 69 },
  { x: 27, y: 51 },
  { x: 42, y: 61 },
  { x: 56, y: 40 },
  { x: 70, y: 44 },
  { x: 85, y: 26 },
];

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

  const accent = CHAPTER_COLORS[chapter.faction];
  const unlockedInChapter = chapterMissions.filter((m) => m.id <= cleared + 1).length;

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
    <main data-studio-view="campaign" className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#121417] text-[#F4F1EA]">
      <LobbyStage3D
        faction={chapter.faction}
        mode="campaign"
        chapter={(activeChapterIdx + 1) as 1 | 2 | 3}
      />

      <AnimatePresence>
        {introState && (
          <ChapterIntroSequence
            key={introState.chapterNumber}
            chapterNumber={introState.chapterNumber}
            faction={introState.faction}
            title={introState.title}
            motto={introState.motto}
            onComplete={() => setIntroState(null)}
          />
        )}
      </AnimatePresence>

      {/* Top Bar (52px — Figma 07 · Campaña / v1.1) */}
      <header className="relative z-20 flex h-[52px] shrink-0 items-center justify-between border-b border-[#2A2F3A] bg-[#121417]/96 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 text-xs font-medium text-[#94A3B8] transition hover:border-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
          >
            <ArrowLeft size={15} strokeWidth={1.75} />
            Volver
          </button>
          <span className="font-display text-sm font-bold text-[#F4F1EA]">
            Campaña / {mission.title}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 py-1 whitespace-nowrap">
          <ACEmblemIcon className="h-4 w-4 text-[#F4F1EA]" />
          <span className="font-mono text-xs tabular-nums text-[#F4F1EA]">ALBA_ROOK / 1816</span>
        </div>
      </header>

      {/* Split Workspace: 340px Left Editorial Column + 3D Topographic Map */}
      <div className="relative z-20 flex min-h-0 flex-1 flex-col overflow-y-auto sm:flex-row sm:overflow-hidden">
        {/* Left Editorial Column (340px) */}
        <aside className="flex w-full shrink-0 sm:h-full flex-col justify-between border-r border-[#2A2F3A] bg-[#121417]/95 sm:w-[340px]">
          <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-5">
            {/* Chapter Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              {STORY_CHAPTERS.map((ch, idx) => {
                const active = idx === activeChapterIdx;
                const chMeta = CHAPTER_CODES[ch.faction];
                return (
                  <button
                    key={ch.faction}
                    type="button"
                    onClick={() => handleSelectChapter(idx)}
                    aria-label={`Capítulo ${idx + 1} · ${chMeta.name}`}
                    aria-pressed={active}
                    style={{ borderColor: active ? CHAPTER_COLORS[ch.faction] : '#2A2F3A' }}
                    className={`rounded-[2px] border px-2 py-2 text-left font-mono text-[10px] transition cursor-pointer ${
                      active ? 'bg-[#1A1D23] text-[#F4F1EA]' : 'bg-[#121417] text-[#94A3B8] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <div>CAP {idx === 0 ? 'I' : idx === 1 ? 'II' : 'III'}</div>
                    <div className="font-medium">{chMeta.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Chapter Code + Large Title */}
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: accent }}>
                {CHAPTER_CODES[chapter.faction].code} · {CHAPTER_CODES[chapter.faction].name} / EPISODIO 0{mission.level}
              </div>
              <h1 className="mt-1.5 font-display text-[32px] font-bold leading-[38px] text-[#F4F1EA]">
                {mission.title}
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[#94A3B8]">
                {mission.briefing}
              </p>
            </div>

            {/* Clean List of Objectives & Unlocked Unit */}
            <div className="border-t border-[#2A2F3A]">
              <div className="flex items-center gap-3 border-b border-[#2A2F3A] py-3">
                <Target size={18} strokeWidth={1.75} className="shrink-0 text-[#94A3B8]" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase text-[#94A3B8]">Comandante Rival</div>
                  <div className="text-xs font-medium leading-snug text-[#F4F1EA]">{mission.enemy}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 border-b border-[#2A2F3A] py-3">
                <Shield size={18} strokeWidth={1.75} className="shrink-0 text-[#94A3B8]" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase text-[#94A3B8]">Unidad Desbloqueada</div>
                  <div className="text-xs font-medium leading-snug text-[#F4F1EA]">
                    {PIECE_LABELS[mission.unlockedRole]} · {mission.subtitle}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 border-b border-[#2A2F3A] py-3">
                <Swords size={18} strokeWidth={1.75} className="shrink-0 text-[#94A3B8]" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase text-[#94A3B8]">Fuerza de Ejército</div>
                  <div className="font-mono text-xs tabular-nums text-[#F4F1EA]">
                    {mission.unlockedPieceTypes.length} / 6 roles activos
                  </div>
                </div>
              </div>
            </div>
            <details className="ac-campaign-dossier">
              <summary>Informe de misión</summary>
              {mission.prologue.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <h2><FactionPieceSVG type={mission.unlockedRole} faction={mission.faction} color="w" className="h-9 w-9" />{mission.unitDossier.unitName}</h2>
              <p>{mission.unitDossier.history}</p>
              <p>{mission.unitDossier.synergyTip}</p>
            </details>
          </div>

          {/* Bottom Oro Viejo CTA */}
          <div className="border-t border-[#2A2F3A] bg-[#121417] p-4">
            <button
              type="button"
              disabled={mission.id > cleared + 1}
              onClick={() => onStart(mission)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[2px] bg-[#C8963E] px-4 text-sm font-medium text-[#121417] transition hover:bg-[#d6a348] disabled:opacity-45 cursor-pointer"
            >
              {mission.id > cleared + 1 ? 'Completa la misión anterior' : 'Desplegar unidad'}
              <ArrowRight size={16} strokeWidth={1.75} />
            </button>
          </div>
        </aside>

        {/* Right 3D Topographic Map Workspace */}
        <section
          data-testid="campaign-conduit-map"
          className="relative min-h-[400px] flex-1 overflow-hidden"
        >
          {/* Luminous Route SVG Connecting the 6 3D Terrain Nodes */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {NODE_POSITIONS.slice(0, -1).map((pos, idx) => {
              const next = NODE_POSITIONS[idx + 1];
              const isUnlocked = idx + 2 <= unlockedInChapter;
              return (
                <line
                  key={idx}
                  x1={pos.x}
                  y1={pos.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={isUnlocked ? '#C8963E' : '#78716a'}
                  strokeWidth="1.3"
                  pathLength="1"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={isUnlocked ? undefined : '0.08 0.07'}
                />
              );
            })}
          </svg>

          {/* 6 Interactive Mission Nodes Floating Over 3D Relief Terrain */}
          {chapterMissions.map((entry, idx) => {
            const pos = NODE_POSITIONS[idx] ?? { x: 50, y: 50 };
            const isCleared = entry.id <= cleared;
            const isUnlocked = entry.id <= cleared + 1;
            const isSelected = selectedId === entry.id;

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedId(entry.id)}
                aria-pressed={isSelected}
                aria-label={`Misión ${entry.level} · ${entry.title}`}
                data-available={isUnlocked && !isCleared || undefined}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  borderColor: isSelected ? accent : '#2A2F3A',
                }}
                className={`ac-campaign-node group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-start gap-0.5 rounded-[2px] border bg-[#121417]/94 px-3 py-2 text-left transition hover:border-[#F4F1EA] cursor-pointer ${
                  isSelected ? 'shadow-xl' : ''
                } ${!isUnlocked ? 'border-dashed' : ''}`}
              >
                <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums text-[#94A3B8]">
                  <span>0{entry.level}</span>
                  {isCleared ? (
                    <Check size={12} className="text-[#1F8A70]" />
                  ) : !isUnlocked ? (
                    <Lock size={11} className="text-[#94A3B8]" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
                  )}
                </div>
                <div className="ac-campaign-node-title text-xs font-medium text-[#F4F1EA]">
                  {entry.title}
                </div>
              </button>
            );
          })}

          {/* Bottom-Right 3 Horizontal Chapter Progress Cards */}
          <div className="pointer-events-auto absolute bottom-6 left-4 right-4 grid grid-cols-3 gap-2">
            {STORY_CHAPTERS.map((ch, idx) => {
              const meta = CHAPTER_CODES[ch.faction];
              const chCleared = STORY_MISSIONS.filter(
                (m) => m.faction === ch.faction && m.id <= cleared
              ).length;
              const active = idx === activeChapterIdx;
              return (
                <button
                  key={ch.faction}
                  type="button"
                  onClick={() => handleSelectChapter(idx)}
                  style={{ borderColor: active ? CHAPTER_COLORS[ch.faction] : '#2A2F3A' }}
                  className={`flex min-w-0 flex-col gap-1 rounded-[2px] bg-[#121417]/95 px-3.5 py-2.5 text-left transition cursor-pointer ${
                    active ? 'border' : 'border hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span style={{ color: active ? CHAPTER_COLORS[ch.faction] : '#F4F1EA' }}>
                      {meta.code} · {meta.name}
                    </span>
                    <span className="tabular-nums text-[#94A3B8]">{chCleared}/6</span>
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">{meta.sub}</div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
