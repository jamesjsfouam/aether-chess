import { StoryCampaign } from './components/StoryCampaign';
import { AnimatePresence } from 'framer-motion';
import { CampaignClashBanner } from './components/campaign/CampaignClashBanner';
import { CampaignCommsToast, type CampaignCommsMessage } from './components/campaign/CampaignCommsToast';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  Compass,
  Grid2X2,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import {
  animateHudImpact,
} from './services/externalMedia';
import { AtmosphericBackdrop } from './components/AtmosphericBackdrop';
import { ChessBoard } from './components/ChessBoard';
import { ChessBoard3D } from './components/ChessBoard3D';
import { GrandmasterAnalysisModal } from './components/GrandmasterAnalysisModal';
import { MasteryModal } from './components/MasteryModal';
import { PuzzleModal } from './components/PuzzleModal';
import { Studio3DHud } from './components/three/Studio3DHud';
import { unlockAchievement } from './engine/achievements';
import { FactionSelector } from './components/FactionSelector';
import { MatchLoadingScreen } from './components/MatchLoadingScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PlayerBar } from './components/PlayerBar';
import { PromotionModal } from './components/PromotionModal';
import { RelicDraftModal } from './components/RelicDraftModal';
import { RightSidebar } from './components/RightSidebar';
import { SettingsModal } from './components/SettingsModal';
import { StockfishMindPanel } from './components/StockfishMindPanel';
import { TowerMapScreen } from './components/TowerMapScreen';
import { VSScreen } from './components/VSScreen';
import { CheckmateOverlay } from './components/fx/CheckmateOverlay';
import { CheckmateExecutionPlayer } from './components/fx/CheckmateExecutionPlayer';
import { classifyMoveByCpDelta } from './components/icons/MoveClassificationBadges';
import { FinisherGalleryModal } from './components/fx/FinisherGalleryModal';
import { TotemPhase2Overlay } from './components/fx/TotemPhase2Overlay';
import { CheckReticleIcon, FilmReelIcon } from './components/icons/CustomIcons';
import {
  createInitialGameState,
  detonatePendingLasers,
  executeActiveAbility,
  executeMove,
  findKing,
  getAbilityTargets,
  getAllLegalMoves,
  getLegalMovesForSquare,
  getLowestAttackerValue,
  getMindControlDestinations,
  getPinAttackers,
  isToggleAbility,
  skipBonusMove,
  toggleModeAbility,
} from './engine/chessRules';
import {
  BOSS_TIERS,
  DIFFICULTIES,
  FACTIONS,
  TIME_CONTROLS,
  createPresetDeck,
} from './engine/factions';
import { hasBothKings } from './engine/fen';
import {
  TOWER_FLOORS,
  TOWER_FLOOR_COUNT,
  STORY_MISSIONS,
  loadStoryProgress,
  saveStoryProgress,
  type StoryMission,
  type TowerFloor,
  clearCampaignRun,
  loadCampaignRun,
  saveCampaignRun,
  type CampaignRunState,
} from './engine/campaign';
import { loadSettings, saveSettings, type UserSettings } from './engine/settings';
import {
  AetherController,
  evaluateBrilliantMove,
  type AetherTacticalKind,
  type AetherTelemetry,
} from './engine/aetherController';
import { validateAndSerializeTurnFEN, type TurnPhase } from './engine/turnStateMachine';
import type {
  ArenaEnvironmentId,
  BoardViewMode,
  BossLevel,
  CameraPresetId,
  Coord,
  DeckConfig,
  DifficultyId,
  FactionId,
  GameMode,
  GameState,
  LegalMove,
  OpponentMode,
  PieceType,
  RelicId,
  TimeControlId,
} from './engine/types';

export function App() {
  const [inSetup, setInSetup] = useState(true);
  const [showStory, setShowStory] = useState(false);
  const [storyCleared, setStoryCleared] = useState(loadStoryProgress);
  const [storyMission, setStoryMission] = useState<StoryMission | null>(null);
  const [campaignFlyInSignal, setCampaignFlyInSignal] = useState(0);
  const [showClashBanner, setShowClashBanner] = useState(false);
  const [commsToast, setCommsToast] = useState<CampaignCommsMessage | null>(null);
  const storyDialogueFlagsRef = useRef<{
    ability: boolean;
    majorCapture: boolean;
    inCheck: boolean;
  }>({ ability: false, majorCapture: false, inCheck: false });
  const [inTowerMap, setInTowerMap] = useState(false);
  const [showRelicDraft, setShowRelicDraft] = useState(false);
  const [campaignRun, setCampaignRun] = useState<CampaignRunState | null>(() =>
    loadCampaignRun()
  );
  const campaignStatsRecordedRef = useRef<number>(0);
  const learnedMatchSessionRef = useRef<number>(0);
  const [showVSScreen, setShowVSScreen] = useState(false);
  const [isMatchLoading, setIsMatchLoading] = useState(false);
  const [opponentMode, setOpponentMode] = useState<OpponentMode>('stockfish');
  const [viewMode, setViewMode] = useState<BoardViewMode>(() => {
    try {
      const saved = localStorage.getItem('aether_view_mode');
      if (saved === '2d' || saved === '3d' || saved === 'free3d') return saved;
    } catch {
      // Ignore storage errors
    }
    return '3d';
  });
  const [arenaEnv, setArenaEnv] = useState<ArenaEnvironmentId>(() => {
    try {
      const saved = localStorage.getItem('aether_arena_env');
      if (
        saved === 'orbital' ||
        saved === 'obsidian' ||
        saved === 'hive' ||
        saved === 'quantum' ||
        saved === 'forge'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'orbital';
  });
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>(1);
  const [resetCameraSignal, setResetCameraSignal] = useState(0);
  const [isPuzzlesOpen, setIsPuzzlesOpen] = useState(false);
  const [isMasteryOpen, setIsMasteryOpen] = useState(false);
  const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('aether_view_mode', viewMode);
    } catch {
      // Ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem('aether_arena_env', arenaEnv);
    } catch {
      // Ignore storage errors
    }
  }, [arenaEnv]);
  const [hintMove, setHintMove] = useState<{ from: Coord; to: Coord } | null>(null);
  const [deck, setDeck] = useState<DeckConfig>(() => createPresetDeck('future'));
  const [difficulty, setDifficulty] = useState<DifficultyId>('lvl3');
  const [timeControl, setTimeControl] = useState<TimeControlId>('blitz_5_0');
  const [gameMode, setGameMode] = useState<GameMode>('tactical');
  const [bossLevel, setBossLevel] = useState<BossLevel>('boss1');
  const [aiFaction, setAiFaction] = useState<FactionId>('classic');
  const [showBossPhase2Banner, setShowBossPhase2Banner] = useState(false);
  const [checkmateModalReady, setCheckmateModalReady] = useState(false);
  const [gamePhase, setGamePhase] = useState<'playing' | 'checkmate_cinematic' | 'post_game'>('playing');
  const [previewCinematic, setPreviewCinematic] = useState<{
    attackerFaction: FactionId;
    attackerPiece: PieceType;
    returnToSetup?: boolean;
  } | null>(null);
  const previewCheckmateMeta = useMemo(
    () =>
      previewCinematic
        ? {
            deliveringPiece: previewCinematic.attackerPiece,
            deliveringSquare: { row: 1, col: 4 },
            defeatedKingSquare: { row: 0, col: 4 },
            faction: previewCinematic.attackerFaction,
            overpowered: false,
          }
        : null,
    [previewCinematic]
  );
  const handledMateSessionRef = useRef<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isFinisherGalleryOpen, setIsFinisherGalleryOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        void document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        void document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen restrictions
    }
  }, []);

  const [flipped, setFlipped] = useState(false);
  const [isReplayingHighlights, setIsReplayingHighlights] = useState(false);
  const highlightTimerRef = useRef<number | null>(null);

  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState(createPresetDeck('future'), 'tactical')
  );
  const [viewPlyIndex, setViewPlyIndex] = useState<number | null>(null);

  const [premoveSource, setPremoveSource] = useState<Coord | null>(null);
  const [premove, setPremove] = useState<{ from: Coord; to: Coord } | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Coord | null>(null);
  const [inspectedSquare, setInspectedSquare] = useState<Coord | null>(null);
  const [isTargetingAbility, setIsTargetingAbility] = useState(false);
  const [mindControlPawn, setMindControlPawn] = useState<Coord | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    moves: LegalMove[];
    faction: Exclude<FactionId, 'classic'>;
  } | null>(null);

  const [evalCp, setEvalCp] = useState<number>(20);
  const [mateIn, setMateIn] = useState<number | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [sfLatencyMs, setSfLatencyMs] = useState<number | null>(null);
  const [brilliantSquare, setBrilliantSquare] = useState<Coord | null>(null);
  const [brilliantEdit, setBrilliantEdit] = useState<{ id: string; square: Coord } | null>(null);
  const [abilityBadgeSq, setAbilityBadgeSq] = useState<{
    square: Coord;
    kind: 'ability' | 'overpowered';
  } | null>(null);
  const [comicPop, setComicPop] = useState<{
    id: string;
    square: Coord;
    text: string;
    color: string;
  } | null>(null);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const primaryFaction = deck.mode === 'mixed' ? 'future' : deck.mode;
  const arenaPhase = gameState.fullmoveNumber < 9 ? 0 : gameState.fullmoveNumber < 25 ? 1 : 2;
  const middleArenas = { future: 'quantum', medieval: 'forge', alien: 'hive' } as const;
  const openingArena = arenaEnv;
  const middleArena = middleArenas[primaryFaction];
  const activeArena = !settings.autoArena || arenaPhase === 0 ? openingArena
    : arenaPhase === 1 ? middleArena === openingArena ? 'orbital' : middleArena
    : openingArena === 'obsidian' ? 'forge' : 'obsidian';

  useEffect(() => {
    if (inSetup || inTowerMap) return;
    soundEngine.crossfadeToArena(activeArena, arenaPhase, settings.musicTrack);
  }, [activeArena, arenaPhase, settings.musicTrack, inSetup, inTowerMap]);

  useEffect(() => {
    if (storyMission && gameState.winner === 'w' && storyMission.id === storyCleared + 1) {
      saveStoryProgress(storyMission.id);
      setStoryCleared(storyMission.id);
    }
  }, [storyMission, storyCleared, gameState.winner]);


  useEffect(() => {
    soundEngine.startLobbyMusic();
    return () => {
      soundEngine.stopPhonkEditGroove();
    };
  }, []);

  useEffect(() => {
    if (inSetup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'r' || e.key === 'R') {
        setCameraPreset(1);
        setResetCameraSignal((n) => n + 1);
      } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4' || e.key === '5') {
        setCameraPreset(Number(e.key) as CameraPresetId);
        unlockAchievement('camera_director');
      } else if (e.key === 'm' || e.key === 'M') {
        setSettings((prev) => {
          const next = { ...prev, sfxMuted: !prev.sfxMuted };
          soundEngine.setSfxMuted(next.sfxMuted);
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setViewPlyIndex((prev) => {
          const maxPly = gameState.boardHistory.length - 1;
          const cur = prev === null ? maxPly : prev;
          return Math.max(0, cur - 1);
        });
      } else if (e.key === 'ArrowRight') {
        setViewPlyIndex((prev) => {
          if (prev === null) return null;
          const maxPly = gameState.boardHistory.length - 1;
          return prev + 1 >= maxPly ? null : prev + 1;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inSetup, gameState.boardHistory.length]);

  useEffect(() => {
    if (gameState.status === 'checkmate' && gameState.turn === 'b') {
      unlockAchievement('first_victory');
      unlockAchievement('checkmate_3d');
      if (primaryFaction === 'future') unlockAchievement('future_commander');
      if (primaryFaction === 'medieval') unlockAchievement('medieval_marshal');
      if (primaryFaction === 'alien') unlockAchievement('alien_overmind');
    }
    if (gameState.lastEvent?.type === 'capture') {
      unlockAchievement('first_blood');
    } else if (gameState.lastEvent && gameState.lastEvent.type !== 'laser_lock') {
      unlockAchievement('ability_tactician');
    }
  }, [gameState.status, gameState.turn, gameState.lastEvent, primaryFaction]);

  // Drift-free chess clocks (ms)
  const [whiteClockMs, setWhiteClockMs] = useState<number | null>(300_000);
  const [blackClockMs, setBlackClockMs] = useState<number | null>(300_000);
  const lastTickPerfRef = useRef<number | null>(null);
  const lastLowTickSecRef = useRef<number | null>(null);

  const aetherRef = useRef<AetherController | null>(null);
  const matchSessionRef = useRef<number>(0);
  const evalCpRef = useRef<number>(20);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('IDLE');
  const turnPhaseRef = useRef<TurnPhase>('IDLE');
  const [tacticalThought, setTacticalThought] = useState<{
    text: string;
    kind: AetherTacticalKind;
  } | null>(null);
  const [aiTelemetry, setAiTelemetry] = useState<AetherTelemetry | null>(null);
  const [stockfishError, setStockfishError] = useState<string | null>(null);

  const setPhase = useCallback((phase: TurnPhase) => {
    turnPhaseRef.current = phase;
    setTurnPhase(phase);
  }, []);

  useEffect(() => {
    aetherRef.current = new AetherController();
    return () => {
      aetherRef.current?.terminate();
      aetherRef.current = null;
    };
  }, []);

  const isGameOver =
    gameState.status === 'checkmate' ||
    gameState.status === 'stalemate' ||
    gameState.status === 'timeout' ||
    gameState.status === 'resigned' ||
    gameState.status === 'draw';

  useEffect(() => {
    if (!isGameOver || isReplayingHighlights) {
      if (!previewCinematic) {
        setGamePhase('playing');
        setCheckmateModalReady(false);
      }
      return;
    }
    if (gameState.status !== 'checkmate') {
      setGamePhase('post_game');
      setCheckmateModalReady(true);
      return;
    }
    const mateKey = `${matchSessionRef.current}_${gameState.boardHistory.length}_${gameState.status}`;
    if (handledMateSessionRef.current !== mateKey) {
      handledMateSessionRef.current = mateKey;
      setCheckmateModalReady(false);
      setGamePhase('checkmate_cinematic');
    }
  }, [isGameOver, gameState.status, gameState.boardHistory.length, isReplayingHighlights, previewCinematic]);

  const handleCheckmateCinematicComplete = useCallback(() => {
    if (previewCinematic) {
      const shouldReturn = Boolean(previewCinematic.returnToSetup);
      setPreviewCinematic(null);
      if (shouldReturn) {
        setInSetup(true);
        setIsFinisherGalleryOpen(true);
      }
      setGamePhase(isGameOver ? 'post_game' : 'playing');
      return;
    }
    setGamePhase('post_game');
    setCheckmateModalReady(true);
  }, [previewCinematic, isGameOver]);

  // Record Campaign floor completion / defeat stats once per match session
  useEffect(() => {
    if (!isGameOver || opponentMode !== 'campaign' || !campaignRun) return;
    if (campaignStatsRecordedRef.current === matchSessionRef.current) return;
    campaignStatsRecordedRef.current = matchSessionRef.current;

    const won = gameState.winner === 'w';
    const cleared = won
      ? Array.from(new Set([...campaignRun.clearedFloors, campaignRun.currentFloor]))
      : campaignRun.clearedFloors;
    const nextRun: CampaignRunState = {
      ...campaignRun,
      clearedFloors: cleared,
      pendingRelicDraft: won && campaignRun.currentFloor < TOWER_FLOOR_COUNT,
      stats: {
        brilliantMoves: campaignRun.stats.brilliantMoves + gameState.stats.brilliantMoves,
        totalKills: campaignRun.stats.totalKills + gameState.stats.captures,
        abilitiesUsed: campaignRun.stats.abilitiesUsed + gameState.stats.abilitiesUsed,
      },
    };
    saveCampaignRun(nextRun);
    setCampaignRun(nextRun);
  }, [
    isGameOver,
    opponentMode,
    campaignRun,
    gameState.winner,
    gameState.stats.brilliantMoves,
    gameState.stats.captures,
    gameState.stats.abilitiesUsed,
  ]);

  // Record match outcome into AetherEngine's self-learning Experience Book once per match
  useEffect(() => {
    if (!isGameOver) return;
    if (learnedMatchSessionRef.current === matchSessionRef.current) return;
    learnedMatchSessionRef.current = matchSessionRef.current;
    aetherRef.current?.recordMatchOutcome(gameState);
  }, [isGameOver, gameState]);

  // Adaptive music tension
  useEffect(() => {
    const lowClock =
      (whiteClockMs !== null && whiteClockMs < 30_000) ||
      (blackClockMs !== null && blackClockMs < 30_000);
    const tense =
      gameState.status === 'check' ||
      gameState.pendingLasers.length > 0 ||
      lowClock;
    soundEngine.setMusicTension(tense);
  }, [gameState.status, gameState.pendingLasers.length, whiteClockMs, blackClockMs]);

  // Sync persisted settings with soundEngine and localStorage without interrupting BGM
  useEffect(() => {
    saveSettings(settings);
    soundEngine.setSfxVolume(settings.sfxVolume);
    soundEngine.setHudVolume(settings.hudVolume);
    soundEngine.setMusicVolume(settings.musicVolume);
    soundEngine.setSfxMuted(settings.sfxMuted);
    soundEngine.setMusicMuted(settings.musicMuted);
  }, [settings]);

  const updateSettings = useCallback((next: UserSettings) => {
    setSettings(next);
  }, []);

  const handleVSComplete = useCallback(() => {
    setShowVSScreen(false);
    if (storyMission) {
      setCampaignFlyInSignal((n) => n + 1);
      setShowClashBanner(true);
    }
  }, [storyMission]);

  useEffect(() => {
    if (!showClashBanner) return;
    const t = window.setTimeout(() => setShowClashBanner(false), 2400);
    return () => window.clearTimeout(t);
  }, [showClashBanner]);

  const showCommsMessage = useCallback(
    (text: string, emotion: CampaignCommsMessage['emotion']) => {
      if (!storyMission) return;
      setCommsToast({
        id: `comms_${Date.now()}`,
        commanderName: storyMission.enemy,
        faction: storyMission.rival,
        text,
        emotion,
      });
    },
    [storyMission]
  );

  useEffect(() => {
    if (!commsToast) return;
    const t = window.setTimeout(() => setCommsToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [commsToast]);

  useEffect(() => {
    if (!storyMission || isGameOver) return;
    if (!storyDialogueFlagsRef.current.ability && gameState.stats.abilitiesUsed > 0) {
      storyDialogueFlagsRef.current.ability = true;
      showCommsMessage(storyMission.dialogues.onPlayerAbilityUsed, 'alert');
      return;
    }
    if (
      !storyDialogueFlagsRef.current.majorCapture &&
      gameState.capturedByWhite.some((pt) => pt === 'n' || pt === 'b' || pt === 'r' || pt === 'q')
    ) {
      storyDialogueFlagsRef.current.majorCapture = true;
      showCommsMessage(storyMission.dialogues.onFirstMajorCapture, 'alert');
      return;
    }
    if (
      !storyDialogueFlagsRef.current.inCheck &&
      gameState.status === 'check' &&
      gameState.turn === 'b'
    ) {
      storyDialogueFlagsRef.current.inCheck = true;
      showCommsMessage(storyMission.dialogues.onEnemyInCheck, 'critical');
    }
  }, [
    storyMission,
    isGameOver,
    gameState.stats.abilitiesUsed,
    gameState.capturedByWhite,
    gameState.status,
    gameState.turn,
    showCommsMessage,
  ]);

  // Drift-free clock loop based on performance.now() (pauses during VS Screen, cinematic, or modals)
  useEffect(() => {
    if (
      inSetup ||
      showVSScreen ||
      isGameOver ||
      gamePhase === 'checkmate_cinematic' ||
      isSettingsOpen ||
      isHowToPlayOpen ||
      isReplayingHighlights
    ) {
      lastTickPerfRef.current = null;
      return;
    }
    const tc = TIME_CONTROLS[timeControl];
    if (tc.initialMs === null) return;

    lastTickPerfRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const prev = lastTickPerfRef.current ?? now;
      const delta = now - prev;
      lastTickPerfRef.current = now;

      if (gameState.turn === 'w') {
        setWhiteClockMs((curr) => {
          if (curr === null) return null;
          const next = Math.max(0, curr - delta);
          if (next < 10_000 && next > 0) {
            const sec = Math.floor(next / 1000);
            if (lastLowTickSecRef.current !== sec) {
              lastLowTickSecRef.current = sec;
              soundEngine.playLowTimeTick();
            }
          }
          if (next <= 0) {
            soundEngine.playCheckmate(false);
            setGameState((gs) => ({ ...gs, status: 'timeout', winner: 'b' }));
          }
          return next;
        });
      } else {
        setBlackClockMs((curr) => {
          if (curr === null) return null;
          const next = Math.max(0, curr - delta);
          if (next <= 0) {
            soundEngine.playCheckmate(true);
            setGameState((gs) => ({ ...gs, status: 'timeout', winner: 'w' }));
          }
          return next;
        });
      }
    }, 150);

    return () => window.clearInterval(id);
  }, [inSetup, showVSScreen, isGameOver, isSettingsOpen, isHowToPlayOpen, isReplayingHighlights, gameState.turn, timeControl]);

  const triggerComicPop = useCallback(
    (square: Coord, text: string, color = '#facc15') => {
      setComicPop({ id: `pop_${Date.now()}_${Math.random()}`, square, text, color });
    },
    []
  );

  const triggerEventAudioAndShake = useCallback((state: GameState) => {
    const ev = state.lastEvent?.type === 'boss_phase2' ? state.lastEvent : state.actionEvent ?? state.lastEvent;
    if (state.status === 'checkmate') {
      soundEngine.playCheckmate(
        state.winner === 'w',
        state.checkmateMeta?.faction ?? 'future',
        state.checkmateMeta?.overpowered ?? false
      );
      return;
    }
    if (state.status === 'check') {
      soundEngine.playCheck();
    }
    if (!ev) {
      soundEngine.playMove();
      return;
    }
    if (ev.type === 'capture' || ev.type === 'dragon_breath') {
      soundEngine.playCapture(ev.faction);
      if (ev.faction === 'medieval') setShakeTrigger((s) => s + 1);
    } else if (ev.type === 'laser_lock') {
      soundEngine.playLaserLock();

      if (ev.to) triggerComicPop(ev.to, 'MIRA LÁSER', '#22d3ee');
    } else if (ev.type === 'orbital_laser' || ev.type === 'laser_fire' || ev.type === 'prism_refract') {
      soundEngine.playLaserFire();

      if (ev.to) triggerComicPop(ev.to, 'LÁSER ORBITAL', '#06b6d4');
    } else if (ev.type === 'warp_jump') {
      soundEngine.playAbility('warp_jump');

      if (ev.to) {
        triggerComicPop(
          ev.to,
          ev.faction === 'alien' ? 'SE PROPAGA' : 'PORTAL',
          ev.faction === 'alien' ? '#a855f7' : '#ec4899'
        );
      }
    } else if (ev.type === 'blessing') {
      soundEngine.playAbility('blessing');

      if (ev.to) {
        triggerComicPop(
          ev.to,
          ev.faction === 'future' ? 'HOLOGRAMA' : 'ESPALDARAZO',
          ev.faction === 'future' ? '#3b82f6' : '#eab308'
        );
      }
    } else if (ev.type === 'call_to_arms') {
      soundEngine.playAbility('call_to_arms');

      if (ev.to) triggerComicPop(ev.to, 'SIN CUARTEL', '#f97316');
    } else if (ev.type === 'shield_bounce') {
      soundEngine.playAbility('shield_bounce');

      setShakeTrigger((s) => s + 1);
      if (ev.to) triggerComicPop(ev.to, 'REBOTA', '#06b6d4');
    } else if (ev.type === 'spore_egg_major_hatch') {
      soundEngine.playMajorMutation();

      if (ev.to) triggerComicPop(ev.to, 'VIRUS LETAL', '#22c55e');
    } else if (ev.type === 'parasite_mutation') {
      soundEngine.playAbility('mind_control');

      if (ev.to) triggerComicPop(ev.to, 'CONTAGIADA', '#ef4444');
    } else if (ev.type === 'spore_egg_hatch' || ev.type === 'spore_egg_plant') {
      soundEngine.playAbility('mind_control');

      if (ev.to) triggerComicPop(ev.to, 'ESPORAS', '#84cc16');
    } else if (ev.type === 'mind_control') {
      soundEngine.playAbility('mind_control');

      if (ev.to) triggerComicPop(ev.to, 'EVOLUCIONA', '#a855f7');
    } else if (ev.type === 'boss_phase2') {
      soundEngine.playBossAlarm();
      setShakeTrigger((s) => s + 1);
      setShowBossPhase2Banner(true);
      window.setTimeout(() => setShowBossPhase2Banner(false), 3600);
      if (ev.to) triggerComicPop(ev.to, 'BOSS PHASE 2 ACTIVATED', '#ef4444');
    } else if (ev.type === 'singularity_pulse') {
      soundEngine.playCapture('future');
      if (ev.to) triggerComicPop(ev.to, '¡RÉPLICA!', '#10b981');
    } else {
      soundEngine.playMove();
    }
  }, [triggerComicPop]);

  const runStockfishTurn = useCallback(
    async (
      stateAfterWhite: GameState,
      playerMoveMeta?: {
        to: Coord;
        pieceType: PieceType;
        capturedPieceType: PieceType | null;
        lowestAttackerValue: number | null;
      }
    ) => {
      if (
        turnPhaseRef.current === 'AI_THINKING' ||
        stateAfterWhite.pendingBonusMove ||
        stateAfterWhite.status === 'checkmate' ||
        stateAfterWhite.status === 'stalemate' ||
        stateAfterWhite.status === 'timeout' ||
        stateAfterWhite.status === 'draw'
      ) {
        return;
      }
      if (!hasBothKings(stateAfterWhite.board)) return;

      // Strict 5-phase TurnStateMachine: PLAYER_ACTION -> ABILITY_RESOLUTION -> END_OF_PLAYER_TURN_TICK -> FEN_SERIALIZATION -> AI_THINKING
      const session = matchSessionRef.current;
      const turnStartMs = performance.now();
      setStockfishError(null);
      setPhase('ABILITY_RESOLUTION');
      setIsThinking(true);
      try {
        setPhase('END_OF_PLAYER_TURN_TICK');
        await new Promise((r) => window.setTimeout(r, 120));
        if (matchSessionRef.current !== session) return;

        setPhase('FEN_SERIALIZATION');
        const serialized = validateAndSerializeTurnFEN(stateAfterWhite);
        if (!serialized.valid) {
          setStockfishError(serialized.reason ?? 'FEN inválido para Stockfish.');
          console.warn('[TurnStateMachine] Blocked Stockfish call:', serialized.reason);
          return;
        }

        const blackLegal = getAllLegalMoves(stateAfterWhite, 'b');
        if (blackLegal.length === 0) {
          return;
        }

        setPhase('AI_THINKING');
        const engine = aetherRef.current;
        const prevCp = evalCpRef.current;

        const response = engine
          ? await engine.chooseBestMove({
              state: stateAfterWhite,
              difficulty,
              isBossMode: stateAfterWhite.gameMode === 'overpowered',
            })
          : null;
        if (matchSessionRef.current !== session) return;

        const returnedMove = response?.bestMove;
        const chosen = returnedMove && blackLegal.find((move) =>
          move.from.row === returnedMove.from.row && move.from.col === returnedMove.from.col &&
          move.to.row === returnedMove.to.row && move.to.col === returnedMove.to.col &&
          move.promotion === returnedMove.promotion
        );
        const result = response && chosen ? { ...response, bestMove: chosen } : {
          bestMove: blackLegal[0], bestUci: null, evalCp: prevCp, mateIn: null,
          depth: 0, nodes: 0, nps: 0, elapsedMs: 0, tacticalNote: null,
        };

        setSfLatencyMs(result.elapsedMs);
        setAiTelemetry({
          depth: result.depth,
          nodes: result.nodes,
          nps: result.nps,
          pvUci: result.bestUci,
          elapsedMs: result.elapsedMs,
        });

        evalCpRef.current = result.evalCp;
        setEvalCp(result.evalCp);
        setMateIn(result.mateIn);

        if (result.tacticalNote) {
          setTacticalThought(result.tacticalNote);
        } else {
          setTacticalThought(null);
        }

        if (playerMoveMeta) {
          const { isBrilliant, accuracyScore } = evaluateBrilliantMove({
            isAbilityMove: false,
            prevEvalCp: prevCp,
            newEvalCp: result.evalCp,
            mateIn: result.mateIn,
            movedPieceType: playerMoveMeta.pieceType,
            capturedPieceType: playerMoveMeta.capturedPieceType,
            lowestAttackerValue: playerMoveMeta.lowestAttackerValue,
          });

          const cpLoss = Math.max(0, prevCp - result.evalCp);
          const classification = classifyMoveByCpDelta(cpLoss, {
            isBrilliant,
            isTopEngine: cpLoss <= 15,
            isOpeningBook: stateAfterWhite.fullmoveNumber <= 3 && cpLoss <= 30,
          });

          setGameState((curr) => {
            const updatedHistory = [...curr.moveHistory];
            if (updatedHistory.length > 0) {
              const lastIdx = updatedHistory.length - 1;
              updatedHistory[lastIdx] = {
                ...updatedHistory[lastIdx],
                isBrilliant: isBrilliant || updatedHistory[lastIdx].isBrilliant,
                classification,
              };
            }
            return {
              ...curr,
              moveHistory: updatedHistory,
              lastEvent: isBrilliant
                ? {
                    id: `bril_${Date.now()}`,
                    type: 'brilliant',
                    faction: curr.deck.slots[playerMoveMeta.pieceType] ?? 'future',
                    to: playerMoveMeta.to,
                  }
                : curr.lastEvent,
              stats: {
                ...curr.stats,
                brilliantMoves: curr.stats.brilliantMoves + (isBrilliant ? 1 : 0),
                accuracySum: curr.stats.accuracySum + accuracyScore,
              },
            };
          });

          if (isBrilliant) {
            setBrilliantSquare(playerMoveMeta.to);
            setBrilliantEdit({ id: `edit_${Date.now()}`, square: playerMoveMeta.to });
            soundEngine.playBrilliantImpact(stateAfterWhite.deck.slots[playerMoveMeta.pieceType]);

            animateHudImpact(document.getElementById('aether-board-stage'));
            window.setTimeout(() => setBrilliantEdit(null), 1350);
          }
        }

        const chosenMove = result.bestMove;

        // Ensure player's move & unit animation finish cleanly before AI responds
        const minPacingMs =
          settings.animationSpeed === 'fast' ? 280 : 720;
        const elapsedSinceMove = performance.now() - turnStartMs;
        if (elapsedSinceMove < minPacingMs) {
          await new Promise((r) => window.setTimeout(r, minPacingMs - elapsedSinceMove));
          if (matchSessionRef.current !== session) return;
        }

        // Apply Black's increment
        const tc = TIME_CONTROLS[timeControl];
        if (tc.incrementMs > 0) {
          setBlackClockMs((c) => (c !== null ? c + tc.incrementMs : null));
        }

        const afterBlack = executeMove(stateAfterWhite, chosenMove);
        setGameState(afterBlack);
        triggerEventAudioAndShake(afterBlack);

        let finalAfterBlack = afterBlack;

        // Jefe II: Doble Movimiento cada 4 turnos negros (si la primera jugada no dio jaque)
        if (
          afterBlack.gameMode === 'overpowered' &&
          afterBlack.bossLevel === 'boss2' &&
          afterBlack.bossMovesCount > 0 &&
          afterBlack.bossMovesCount % 4 === 0 &&
          afterBlack.status === 'playing' &&
          hasBothKings(afterBlack.board)
        ) {
          const secondTurnState: GameState = {
            ...afterBlack,
            turn: 'b',
            enPassantTarget: null,
          };
          const secondSerialized = validateAndSerializeTurnFEN(secondTurnState);
          if (secondSerialized.valid) {
            const blackKingPos = { row: 0, col: 4 };
            triggerComicPop(blackKingPos, 'JEFE II: ¡DOBLE MOVIMIENTO!', '#f59e0b');
            await new Promise((r) => window.setTimeout(r, 360));
            const secondBlackLegal = getAllLegalMoves(secondTurnState, 'b');
            if (secondBlackLegal.length > 0 && engine) {
              const res2 = await engine.chooseBestMove({
                state: secondTurnState,
                difficulty,
                isBossMode: true,
              });
              if (res2?.bestMove) {
                const executedSecond = executeMove(secondTurnState, res2.bestMove);
                executedSecond.bossMovesCount = afterBlack.bossMovesCount;
                finalAfterBlack = executedSecond;
                setGameState(finalAfterBlack);
                triggerEventAudioAndShake(finalAfterBlack);
              }
            }
          }
        }

        // Phase 3: Detonate pending lasers at the start of White's turn!
        if (finalAfterBlack.pendingLasers.length > 0 && finalAfterBlack.status !== 'checkmate') {
          await new Promise((r) => window.setTimeout(r, 320));
          if (matchSessionRef.current !== session) return;
          const det = detonatePendingLasers(finalAfterBlack);
          setGameState(det.state);
          if (det.detonated) {
            soundEngine.playLaserFire();
            if (det.hitPiece) {
              setShakeTrigger((s) => s + 1);
            }
          }
        }
      } catch (err) {
        console.error('Stockfish turn error:', err);
      } finally {
        if (matchSessionRef.current === session) {
          setIsThinking(false);
          setPhase('IDLE');
        }
      }
    },
    [difficulty, timeControl, triggerEventAudioAndShake, setPhase]
  );

  const startCampaignFloor = (runToPlay: CampaignRunState) => {
    const floorDef =
      TOWER_FLOORS.find((f) => f.floor === runToPlay.currentFloor) ?? TOWER_FLOORS[0];

    matchSessionRef.current += 1;
    aetherRef.current?.cancelPending();
    setPhase('IDLE');
    setTacticalThought(null);
    setAiTelemetry(null);
    setStockfishError(null);
    setHintMove(null);
    setDeck(runToPlay.deck);
    const eliteDifficulty = `lvl${Math.min(8, Number(floorDef.difficulty.slice(3)) + 1)}` as DifficultyId;
    setDifficulty(runToPlay.selectedNodeKind === 'elite' ? eliteDifficulty : floorDef.difficulty);
    setGameMode(floorDef.isBossOverpowered ? 'overpowered' : 'tactical');
    setBossLevel('boss3');
    setOpponentMode('campaign');
    setStoryMission(null);
    setShowStory(false);
    setPremove(null);
    setPremoveSource(null);
    setShowBossPhase2Banner(false);
    handledMateSessionRef.current = null;
    setPreviewCinematic(null);
    setGamePhase('playing');
    setCheckmateModalReady(false);

    const tcCfg = TIME_CONTROLS[timeControl];
    setWhiteClockMs(tcCfg.initialMs);
    setBlackClockMs(
      tcCfg.initialMs !== null
        ? tcCfg.initialMs + (floorDef.isBossOverpowered ? 120_000 : 0)
        : null
    );
    lastLowTickSecRef.current = null;

    const fresh = createInitialGameState(
      runToPlay.deck,
      'tactical',
      floorDef.isBossOverpowered ? 'boss3' : 'boss1',
      {
        floor: floorDef.floor,
        relics: runToPlay.relics,
        sanctuary: runToPlay.selectedNodeKind === 'sanctuary',
        overpoweredSlots: runToPlay.overpoweredSlots,
        blackFaction: floorDef.faction,
        isBossOverpowered: floorDef.isBossOverpowered,
      }
    );
    setGameState(fresh);
    setViewPlyIndex(null);
    setSelectedSquare(null);
    setInspectedSquare(null);
    setIsTargetingAbility(false);
    setMindControlPawn(null);
    setPendingPromotion(null);
    setIsThinking(false);
    setIsReplayingHighlights(false);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    setBrilliantSquare(null);
    setBrilliantEdit(null);
    setAbilityBadgeSq(null);
    setComicPop(null);
    setEvalCp(20);
    evalCpRef.current = 20;
    setMateIn(null);
    setSfLatencyMs(null);
    setInSetup(false);
    setInTowerMap(false);
    setShowVSScreen(false);
    if (viewMode !== '2d') {
      setIsMatchLoading(true);
    }
    soundEngine.startMusic();
  };

  const handleStartMatch = (
    newDeck: DeckConfig,
    newDiff: DifficultyId,
    newTc: TimeControlId,
    newMode: GameMode,
    newBossLevel: BossLevel = bossLevel,
    newOpponentMode: OpponentMode = opponentMode,
    newAiFaction: FactionId = aiFaction,
    mission: StoryMission | null = null
  ) => {
    if (newOpponentMode === 'campaign') {
      const freshRun: CampaignRunState = {
        currentFloor: 1,
        clearedFloors: [],
        deck: newDeck,
        maxBudget: 15,
        relics: [],
        overpoweredSlots: {},
        pendingRelicDraft: false,
        stats: { brilliantMoves: 0, totalKills: 0, abilitiesUsed: 0 },
      };
      saveCampaignRun(freshRun);
      setCampaignRun(freshRun);
      setDeck(newDeck);
      setTimeControl(newTc);
      setOpponentMode('campaign');
      setInSetup(false);
      setInTowerMap(true);
      return;
    }

    matchSessionRef.current += 1;
    aetherRef.current?.cancelPending();
    setPhase('IDLE');
    setTacticalThought(null);
    setAiTelemetry(null);
    setStockfishError(null);
    setHintMove(null);
    setDeck(newDeck);
    setDifficulty(newDiff);
    setTimeControl(newTc);
    setGameMode(newMode);
    setBossLevel(newBossLevel);
    setOpponentMode(newOpponentMode);
    setAiFaction(newAiFaction);
    setStoryMission(mission);
    if (mission) setArenaEnv(mission.arena);
    storyDialogueFlagsRef.current = { ability: false, majorCapture: false, inCheck: false };
    setCommsToast(null);
    setShowClashBanner(false);
    setShowStory(false);
    setPremove(null);
    setPremoveSource(null);
    setShowBossPhase2Banner(false);
    handledMateSessionRef.current = null;
    setPreviewCinematic(null);
    setGamePhase('playing');
    setCheckmateModalReady(false);

    const tcCfg = TIME_CONTROLS[newTc];
    setWhiteClockMs(tcCfg.initialMs);
    setBlackClockMs(
      tcCfg.initialMs !== null
        ? tcCfg.initialMs + (newMode === 'overpowered' ? 120_000 : 0)
        : null
    );
    lastLowTickSecRef.current = null;

    const fresh = createInitialGameState(
      newDeck,
      newMode,
      newBossLevel,
      undefined,
      newAiFaction,
      mission?.unlockedRoles
    );
    setGameState(fresh);
    setViewPlyIndex(null);
    setSelectedSquare(null);
    setInspectedSquare(null);
    setIsTargetingAbility(false);
    setMindControlPawn(null);
    setPendingPromotion(null);
    setIsThinking(false);
    setIsReplayingHighlights(false);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    setBrilliantSquare(null);
    setBrilliantEdit(null);
    setAbilityBadgeSq(null);
    setComicPop(null);
    setEvalCp(20);
    evalCpRef.current = 20;
    setMateIn(null);
    setSfLatencyMs(null);
    setInSetup(false);
    setShowVSScreen(false);
    if (viewMode !== '2d') {
      setIsMatchLoading(true);
    }
    try {
      if (!document.fullscreenElement) {
        void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore
    }
    soundEngine.startMusic();
  };

  const startStoryMission = (mission: StoryMission) => {
    if (mission.id > storyCleared + 1) return;
    handleStartMatch(createPresetDeck(mission.faction), mission.difficulty, 'unlimited', 'tactical', 'boss1', 'stockfish', mission.rival, mission);
  };

  const handleRematch = () => {
    if (opponentMode === 'campaign' && campaignRun) {
      startCampaignFloor(campaignRun);
    } else {
      handleStartMatch(deck, difficulty, timeControl, gameMode, bossLevel, opponentMode, aiFaction, storyMission);
    }
  };

  const handleRequestHint = async () => {
    if (isThinking || isGameOver || gameState.turn !== 'w' || !aetherRef.current) return;
    const res = await aetherRef.current.chooseBestMove({
      state: gameState,
      difficulty: 'lvl6',
      isBossMode: false,
      forSide: 'w',
    });
    if (res?.bestMove) {
      setHintMove({ from: res.bestMove.from, to: res.bestMove.to });
      window.setTimeout(() => setHintMove(null), 2400);
    }
  };

  const isViewingHistory =
    viewPlyIndex !== null && viewPlyIndex < gameState.boardHistory.length - 1;

  const displayBoard =
    viewPlyIndex !== null && gameState.boardHistory[viewPlyIndex]
      ? gameState.boardHistory[viewPlyIndex]
      : gameState.board;

  const opponentActualFaction = useMemo<FactionId>(() => {
    let fallback: FactionId | null = null;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = displayBoard[r][c];
        if (!p || p.color !== 'b') continue;
        if (p.type === 'k') return p.faction;
        if (!fallback) fallback = p.faction;
      }
    }
    return fallback ?? 'classic';
  }, [displayBoard]);

  const legalMoves = useMemo(() => {
    if (
      !selectedSquare ||
      isTargetingAbility ||
      (gameState.turn !== 'w') ||
      isViewingHistory
    ) {
      return [];
    }
    return getLegalMovesForSquare(gameState, selectedSquare);
  }, [gameState, selectedSquare, isTargetingAbility, isViewingHistory, opponentMode]);

  const abilityTargets = useMemo(() => {
    if (!isTargetingAbility || !inspectedSquare || gameState.turn !== 'w' || isViewingHistory) {
      return [];
    }
    if (mindControlPawn) return [];
    return getAbilityTargets(gameState, inspectedSquare);
  }, [gameState, isTargetingAbility, inspectedSquare, mindControlPawn, isViewingHistory]);

  const mindControlDests = useMemo(() => {
    if (!isTargetingAbility || !inspectedSquare || !mindControlPawn || isViewingHistory) return [];
    return getMindControlDestinations(gameState, mindControlPawn, inspectedSquare);
  }, [gameState, isTargetingAbility, inspectedSquare, mindControlPawn, isViewingHistory]);

  const inspectedPiece = inspectedSquare
    ? gameState.board[inspectedSquare.row][inspectedSquare.col]
    : null;

  const remainingUnitCount = useMemo(() => {
    if (!inspectedPiece) return undefined;
    let cnt = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = gameState.board[r][c];
        if (p && p.color === inspectedPiece.color && p.type === inspectedPiece.type) cnt += 1;
      }
    }
    return cnt;
  }, [gameState.board, inspectedPiece]);

  const inspectedHasTargets = useMemo(() => {
    if (!inspectedSquare || !inspectedPiece || inspectedPiece.color !== 'w') return false;
    if (isToggleAbility(inspectedPiece.abilityId)) {
      return inspectedPiece.cooldown === 0;
    }
    return getAbilityTargets(gameState, inspectedSquare).length > 0;
  }, [gameState, inspectedSquare, inspectedPiece]);

  const applyWhiteIncrement = () => {
    const tc = TIME_CONTROLS[timeControl];
    if (tc.incrementMs > 0) {
      setWhiteClockMs((c) => (c !== null ? c + tc.incrementMs : null));
    }
  };

  const commitWhiteMove = (move: LegalMove) => {
    const movingPiece = gameState.board[move.from.row][move.from.col];
    const targetPiece = gameState.board[move.to.row][move.to.col];
    const capturedPieceType: PieceType | null = targetPiece
      ? targetPiece.type
      : move.isEnPassant
      ? 'p'
      : null;
    const isAbilityMove = Boolean(move.isChronoStep || move.isShapeshift || move.isRefract || move.isHeroicCharge);
    const nextState = executeMove(gameState, move);
    if (nextState === gameState) return;
    const lowestAttackerValue = getLowestAttackerValue(
      nextState.board,
      move.to.row,
      move.to.col,
      'b',
      nextState.hazards
    );

    applyWhiteIncrement();
    setViewPlyIndex(null);
    setSelectedSquare(null);
    setInspectedSquare(move.to);
    setIsTargetingAbility(false);
    setMindControlPawn(null);
    setBrilliantSquare(null);
    setAbilityBadgeSq(
      isAbilityMove
        ? { square: move.to, kind: gameMode === 'overpowered' ? 'overpowered' : 'ability' }
        : null
    );
    setGameState(nextState);
    triggerEventAudioAndShake(nextState);

    if (nextState.pendingBonusMove) {
      setSelectedSquare(nextState.pendingBonusMove.from);
      return;
    }

    runStockfishTurn(
      nextState,
      isAbilityMove
        ? undefined
        : {
            to: move.to,
            pieceType: movingPiece?.type ?? 'p',
            capturedPieceType,
            lowestAttackerValue,
          }
    );
  };

  const [pinFlash, setPinFlash] = useState<{ squares: Coord[]; state: GameState; id: number } | null>(null);

  const flashPin = (square: Coord) => {
    const attackers = getPinAttackers(gameState, square);
    const king = findKing(gameState.board, gameState.turn);
    if (attackers.length === 0 || !king) return false;
    soundEngine.playPinBlock();
    setPinFlash((previous) => ({ squares: [king, ...attackers], state: gameState, id: (previous?.id ?? 0) + 1 }));
    return true;
  };

  useEffect(() => {
    if (!pinFlash) return;
    const timeout = window.setTimeout(() => setPinFlash(null), 600);
    return () => window.clearTimeout(timeout);
  }, [pinFlash]);
  const pinFeedback = pinFlash?.state === gameState && !isViewingHistory ? pinFlash : null;

  const commitAbility = (nextState: GameState, target: Coord) => {
    if (nextState === gameState) return;
    applyWhiteIncrement();
    setViewPlyIndex(null);
    setIsTargetingAbility(false);
    setMindControlPawn(null);
    setSelectedSquare(null);
    setBrilliantSquare(null);
    setAbilityBadgeSq({
      square: target,
      kind: gameMode === 'overpowered' ? 'overpowered' : 'ability',
    });
    setGameState(nextState);
    triggerEventAudioAndShake(nextState);
    runStockfishTurn(nextState);
  };

  useEffect(() => {
    if (inSetup || isGameOver || isViewingHistory || viewMode !== '2d') {
      setPremove(null);
      setPremoveSource(null);
      return;
    }
    if (isThinking || gameState.turn !== 'w' || pendingPromotion) return;
    if (premoveSource) setPremoveSource(null);
    if (!premove) return;
    setPremove(null);
    const choices = getLegalMovesForSquare(gameState, premove.from).filter(
      (move) => move.to.row === premove.to.row && move.to.col === premove.to.col
    );
    const next = choices.find((move) => move.promotion === 'q') ?? choices[0];
    if (next) commitWhiteMove(next);
  });

  const handleSquareClick = (coord: Coord) => {
    if (isGameOver || isViewingHistory) return;
    if (isThinking || gameState.turn === 'b') {
      if (viewMode !== '2d') return;
      const touched = gameState.board[coord.row][coord.col];
      if (touched?.color === 'w') {
        setPremoveSource(coord);
        setPremove(null);
      } else if (premoveSource) {
        setPremove({ from: premoveSource, to: coord });
        setPremoveSource(null);
      } else {
        setPremove(null);
      }
      return;
    }
    setHintMove(null);

    const clickedPiece = gameState.board[coord.row][coord.col];

    if (isTargetingAbility && inspectedSquare) {
      const matches = (target: Coord) => target.row === coord.row && target.col === coord.col;
      if (mindControlPawn && mindControlDests.some(matches)) {
        commitAbility(executeActiveAbility(gameState, inspectedSquare, mindControlPawn, coord), coord);
        return;
      }

      if (abilityTargets.some(matches)) {
        const caster = gameState.board[inspectedSquare.row][inspectedSquare.col];
        if (caster?.abilityId === 'mind_control') {
          setMindControlPawn(coord);
        } else {
          commitAbility(executeActiveAbility(gameState, inspectedSquare, coord), coord);
        }
        return;
      }

      flashPin(inspectedSquare);
      setIsTargetingAbility(false);
      setMindControlPawn(null);
    }

    if (selectedSquare) {
      const matchingMoves = legalMoves.filter(
        (m) => m.to.row === coord.row && m.to.col === coord.col
      );
      if (matchingMoves.length > 0) {
        const promoMoves = matchingMoves.filter((m) => Boolean(m.promotion));
        if (promoMoves.length > 1) {
          const moving = gameState.board[selectedSquare.row][selectedSquare.col];
          const promoFaction =
            moving && moving.faction !== 'classic' ? moving.faction : primaryFaction;
          setPendingPromotion({ moves: promoMoves, faction: promoFaction });
          return;
        }
        commitWhiteMove(matchingMoves[0]);
        return;
      }
    }

    if (selectedSquare && clickedPiece?.color !== gameState.turn) flashPin(selectedSquare);

    if (clickedPiece) {
      setInspectedSquare(coord);
      if (clickedPiece.color === 'w') {
        if (!flashPin(coord)) soundEngine.playSelect(clickedPiece.type);
        setSelectedSquare(coord);
      } else {
        setSelectedSquare(null);
      }
    } else {
      setSelectedSquare(null);
    }
  };

  const handleActivateAbility = () => {
    if (!inspectedSquare || !inspectedPiece || gameState.turn !== 'w' || isThinking) return;
    if (isToggleAbility(inspectedPiece.abilityId)) {
      const next = toggleModeAbility(gameState, inspectedSquare);
      setGameState(next);
      setSelectedSquare(inspectedSquare);
      return;
    }
    setIsTargetingAbility(true);
    setMindControlPawn(null);
  };

  const handleCancelAbility = () => {
    setIsTargetingAbility(false);
    setMindControlPawn(null);
  };

  const handlePieceDrop = (from: Coord, to: Coord) => {
    if (isGameOver || isViewingHistory) return;
    if ((isThinking || gameState.turn === 'b') && viewMode === '2d') {
      if (displayBoard[from.row][from.col]?.color === 'w') setPremove({ from, to });
      return;
    }
    if (isTargetingAbility) return;
    const movesFrom = getLegalMovesForSquare(gameState, from);
    const matchingMoves = movesFrom.filter(
      (m) => m.to.row === to.row && m.to.col === to.col
    );
    if (matchingMoves.length === 0) {
      flashPin(from);
      return;
    }

    const promoMoves = matchingMoves.filter((m) => Boolean(m.promotion));
    if (promoMoves.length > 1) {
      const moving = gameState.board[from.row][from.col];
      const promoFaction =
        moving && moving.faction !== 'classic' ? moving.faction : primaryFaction;
      setPendingPromotion({ moves: promoMoves, faction: promoFaction });
      return;
    }
    commitWhiteMove(matchingMoves[0]);
  };

  const squareClickRef = useRef(handleSquareClick);
  squareClickRef.current = handleSquareClick;
  const dispatchSquareClick = useCallback((square: Coord) => squareClickRef.current(square), []);

  const handleResign = () => {
    if (isGameOver) return;
    soundEngine.playCheckmate(false);
    matchSessionRef.current += 1;
    aetherRef.current?.cancelPending();
    setIsThinking(false);
    setPhase('IDLE');
    setGameState((gs) => ({ ...gs, status: 'resigned', winner: 'b' }));
  };

  const handleOfferDraw = () => {
    if (isGameOver) return;
    setGameState((gs) => ({ ...gs, status: 'draw', winner: null }));
  };

  const handleToggleSfx = useCallback(() => {
    setSettings((prev) => ({ ...prev, sfxMuted: !prev.sfxMuted }));
  }, []);

  const handleToggleMusic = useCallback(() => {
    setSettings((prev) => ({ ...prev, musicMuted: !prev.musicMuted }));
  }, []);

  // Global keyboard shortcuts: Esc, M, ArrowLeft, ArrowRight
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSettingsOpen) setIsSettingsOpen(false);
        else if (isHowToPlayOpen) setIsHowToPlayOpen(false);
        else if (isTargetingAbility) {
          setIsTargetingAbility(false);
          setMindControlPawn(null);
        } else {
          setSelectedSquare(null);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        setSettings((prev) => {
          const allMuted = prev.sfxMuted && prev.musicMuted;
          return { ...prev, sfxMuted: !allMuted, musicMuted: !allMuted };
        });
      } else if (!inSetup && !isSettingsOpen && !isHowToPlayOpen) {
        const total = gameState.boardHistory.length - 1;
        const curr = viewPlyIndex ?? total;
        if (e.key === 'ArrowLeft' && total > 0) {
          setViewPlyIndex(Math.max(0, curr - 1));
        } else if (e.key === 'ArrowRight' && viewPlyIndex !== null) {
          setViewPlyIndex(curr + 1 >= total ? null : curr + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inSetup,
    isSettingsOpen,
    isHowToPlayOpen,
    isTargetingAbility,
    viewPlyIndex,
    gameState.boardHistory.length,
  ]);

  const stopHighlightsReplay = useCallback(() => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
    setIsReplayingHighlights(false);
    setViewPlyIndex(null);
    setBrilliantEdit(null);
  }, []);

  const startHighlightsReplay = useCallback(() => {
    const brilliantPlies = gameState.moveHistory
      .map((m, i) => ({ m, ply: i + 1 }))
      .filter((x) => x.m.isBrilliant && x.m.to);
    const finalPly = gameState.boardHistory.length - 1;
    const steps: { ply: number; sq?: Coord; isBril: boolean }[] = [
      ...brilliantPlies.map((b) => ({ ply: b.ply, sq: b.m.to, isBril: true })),
      { ply: finalPly, sq: gameState.checkmateMeta?.deliveringSquare, isBril: false },
    ];
    if (steps.length === 0) return;

    setIsReplayingHighlights(true);
    soundEngine.startPhonkEditGroove();
    let idx = 0;
    const playNext = () => {
      if (idx >= steps.length) {
        soundEngine.stopPhonkEditGroove();
        setIsReplayingHighlights(false);
        setViewPlyIndex(null);
        setBrilliantEdit(null);
        return;
      }
      const step = steps[idx];
      setViewPlyIndex(step.ply);
      if (step.sq) {
        setBrilliantEdit({ id: `hl_${idx}_${Date.now()}`, square: step.sq });
        if (step.isBril) {
          setBrilliantSquare(step.sq);
          soundEngine.playPhonkDrop();
          soundEngine.playBrilliantImpact(primaryFaction);
        }
      }
      idx += 1;
      highlightTimerRef.current = window.setTimeout(playNext, 1600);
    };
    playNext();
  }, [gameState.moveHistory, gameState.boardHistory.length, gameState.checkmateMeta, primaryFaction]);

  if (inSetup && showStory) {
    return (
      <StoryCampaign
        cleared={storyCleared}
        onBack={() => setShowStory(false)}
        onStart={startStoryMission}
      />
    );
  }

  if (inSetup) {
    return (
      <>
        <FactionSelector
          initialDeck={deck}
          initialDifficulty={difficulty}
          initialTimeControl={timeControl}
          initialGameMode={gameMode}
          initialBossLevel={bossLevel}
          initialAiFaction={aiFaction}
          savedCampaignRun={campaignRun}
          autoArena={settings.autoArena}
          onToggleAutoArena={() => setSettings((previous) => ({ ...previous, autoArena: !previous.autoArena }))}
          onOpenStory={() => setShowStory(true)}
          onContinueCampaign={() => {
            if (!campaignRun) return;
            setInSetup(false);
            setInTowerMap(true);
          }}
          onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onToggleMusic={handleToggleMusic}
          musicMuted={settings.musicMuted}
          onOpenFinisherGallery={() => setIsFinisherGalleryOpen(true)}
          onOpenPuzzles={() => setIsPuzzlesOpen(true)}
          onOpenMastery={() => setIsMasteryOpen(true)}
          onStart={handleStartMatch}
        />
        <PuzzleModal isOpen={isPuzzlesOpen} onClose={() => setIsPuzzlesOpen(false)} />
        <MasteryModal isOpen={isMasteryOpen} onClose={() => setIsMasteryOpen(false)} />
        {isSettingsOpen && (
          <SettingsModal
            settings={settings}
            onChange={updateSettings}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}
        {isHowToPlayOpen && (
          <HowToPlayModal onClose={() => setIsHowToPlayOpen(false)} />
        )}
        {isFinisherGalleryOpen && (
          <FinisherGalleryModal
            onClose={() => setIsFinisherGalleryOpen(false)}
            onTriggerTotemPhase2={() => setShowBossPhase2Banner(true)}
            onTriggerCheckmateCinematic={(f, pt) => {
              setIsFinisherGalleryOpen(false);
              setInSetup(false);
              setViewMode('3d');
              setPreviewCinematic({ attackerFaction: f, attackerPiece: pt, returnToSetup: true });
              setGamePhase('checkmate_cinematic');
            }}
          />
        )}
        {gamePhase === 'checkmate_cinematic' && (
          <CheckmateExecutionPlayer
            fullscreen
            faction={previewCinematic?.attackerFaction ?? primaryFaction}
            pieceType={previewCinematic?.attackerPiece ?? 'q'}
            defenderFaction="classic"
            attackerColor="w"
            allowSkip={Boolean(previewCinematic)}
            muted={settings.sfxMuted}
            onComplete={handleCheckmateCinematicComplete}
          />
        )}
        {showBossPhase2Banner && (
          <TotemPhase2Overlay onComplete={() => setShowBossPhase2Banner(false)} />
        )}
      </>
    );
  }

  if (inTowerMap && campaignRun) {
    return (
      <>
        <AtmosphericBackdrop faction={primaryFaction} />
        <TowerMapScreen
          run={campaignRun}
          onSelectNodeKind={(kind) => {
            const updated: CampaignRunState = { ...campaignRun, selectedNodeKind: kind };
            setCampaignRun(updated);
            saveCampaignRun(updated);
          }}
          onStartFloor={() => startCampaignFloor(campaignRun)}
          onAbandonRun={() => {
            clearCampaignRun();
            setCampaignRun(null);
            setInTowerMap(false);
            setInSetup(true);
          }}
          onBackToLobby={() => {
            setInTowerMap(false);
            setInSetup(true);
          }}
        />
      </>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090d16] text-[#dad8d6] flex flex-col">
      <AtmosphericBackdrop faction={primaryFaction} />
      <AnimatePresence>
        {isMatchLoading && (
          <MatchLoadingScreen
            playerFaction={primaryFaction}
            opponentFaction={opponentActualFaction}
            arenaEnv={activeArena}
            onReady={() => {
              setIsMatchLoading(false);
              setShowVSScreen(false);
            }}
          />
        )}
      </AnimatePresence>
      {showVSScreen && (
        <VSScreen
          faction={primaryFaction}
          opponentFaction={opponentActualFaction}
          isMixed={deck.mode === 'mixed'}
          gameMode={gameMode}
          commander={storyMission?.enemy}
          difficulty={difficulty}
          bossLevel={bossLevel}
          onComplete={handleVSComplete}
        />
      )}
      {viewMode !== '2d' ? (
        <>
          <div id="aether-board-stage" className="fixed top-[52px] bottom-0 left-0 xl:left-[260px] right-0 lg:right-[360px] z-0">
            <ChessBoard3D
              gameState={gameState}
              displayBoard={displayBoard}
              boardTheme={settings.boardTheme}
              viewMode={viewMode}
              arenaEnv={activeArena}
              cameraPreset={cameraPreset}
              graphicsQuality={settings.graphicsQuality}
              enableScreenShake={settings.enableScreenShake}
              colorblindMode={settings.colorblindMode}
              resetCameraSignal={resetCameraSignal}
              campaignFlyInSignal={campaignFlyInSignal}
              checkmateCinematicActive={gamePhase === 'checkmate_cinematic'}
              previewCheckmateMeta={previewCheckmateMeta}
              onCheckmateCinematicComplete={handleCheckmateCinematicComplete}
              flipped={flipped}
              isViewingHistory={isViewingHistory}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              abilityTargets={abilityTargets}
              brilliantEdit={brilliantEdit}
              hintMove={hintMove}
              pinFeedback={pinFeedback}
              onSquareClick={dispatchSquareClick}
            />
          </div>
          {gamePhase !== 'checkmate_cinematic' && (
          <Studio3DHud
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            arenaEnv={activeArena}
            onChangeArenaEnv={(arena) => {
              setArenaEnv(arena);
              setSettings((previous) => ({ ...previous, autoArena: false }));
            }}
            cameraPreset={cameraPreset}
            onChangeCameraPreset={(p) => {
              setCameraPreset(p);
              unlockAchievement('camera_director');
            }}
            canAnalyze={gameState.moveHistory.length >= 2}
            onOpenAnalysis={() => {
              unlockAchievement('gm_analyzer');
              setIsAnalysisOpen(true);
            }}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onResetCamera={() => {
              setViewMode('3d');
              setResetCameraSignal((n) => n + 1);
            }}
            onFlipBoard={() => setFlipped((f) => !f)}
            onRequestHint={handleRequestHint}
            onResign={handleResign}
            onOfferDraw={handleOfferDraw}
            onNewGame={handleRematch}
            onOpenSetup={() => setInSetup(true)}
            onOpenRules={() => setIsHowToPlayOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onToggleSfx={handleToggleSfx}
            onToggleMusic={handleToggleMusic}
            sfxMuted={settings.sfxMuted}
            musicMuted={settings.musicMuted}
            opponentName={
              storyMission ? storyMission.enemy
                : opponentMode === 'campaign' && campaignRun
                ? `Torre Piso ${campaignRun.currentFloor} · ${
                    TOWER_FLOORS[campaignRun.currentFloor - 1]?.bossName ?? 'Guardián'
                  }`
                : gameMode === 'overpowered'
                ? `AetherEngine IA · ${BOSS_TIERS[bossLevel].shortLabel}`
                : `AetherEngine IA · ${DIFFICULTIES[difficulty].label}`
            }
            opponentSubtitle={
              gameMode === 'overpowered'
                ? BOSS_TIERS[bossLevel].eloLabel
                : DIFFICULTIES[difficulty].eloLabel
            }
            opponentClockMs={blackClockMs}
            opponentActive={!isGameOver && gameState.turn === 'b'}
            playerName={`Jugador · ${
              deck.mode === 'mixed' ? 'Mazo Mixto' : FACTIONS[deck.mode].name
            }`}
            playerSubtitle={TIME_CONTROLS[timeControl].category}
            playerClockMs={whiteClockMs}
            playerActive={!isGameOver && gameState.turn === 'w'}
            playerFaction={primaryFaction}
            opponentFaction={opponentActualFaction}
            inspectedPiece={inspectedPiece}
            isTargetingAbility={isTargetingAbility}
            hasValidTargets={inspectedHasTargets}
            isPlayerTurn={gameState.turn === 'w' && !isThinking && !isGameOver}
            isThinking={isThinking}
            isGameOver={isGameOver}
            isInCheck={!isViewingHistory && gameState.status === 'check'}
            pendingBonusLabel={
              gameState.pendingBonusMove
                ? gameState.pendingBonusMove.kind === 'templar_step'
                  ? 'Paso Templario disponible (1 casilla ortogonal)'
                  : 'Carga Imparable: ejecuta segunda captura en L'
                : null
            }
            onSkipBonusMove={() => {
              const next = skipBonusMove(gameState);
              setSelectedSquare(null);
              setGameState(next);
              runStockfishTurn(next);
            }}
            onActivateAbility={handleActivateAbility}
            onCancelAbility={handleCancelAbility}
            showBossPhase2Banner={showBossPhase2Banner}
            moves={gameState.moveHistory}
            viewPlyIndex={viewPlyIndex}
            totalPlies={gameState.boardHistory.length - 1}
            onNavigatePly={setViewPlyIndex}
            capturedByWhite={gameState.capturedByWhite}
            capturedByBlack={gameState.capturedByBlack}
            evalCp={evalCp}
          />
          )}
        </>
      ) : (
        <>
          {/* Unified Liquid Glass Top Bar */}
          <header className="liquid-glass relative z-10 shrink-0 border-x-0 border-t-0 border-b border-white/10 px-4 py-2">
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-sm font-extrabold tracking-tight text-white">
              AETHER CHESS <span className="text-[#81b64c]">FACTIONS</span>
            </span>
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/35 p-0.5">
              <button
                onClick={() => setViewMode('3d')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/10 transition cursor-pointer"
              >
                <Box className="h-3.5 w-3.5" /> 3D Estudio
              </button>
              <button
                onClick={() => setViewMode('free3d')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/10 transition cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" /> Libre
              </button>
              <button
                onClick={() => setViewMode('2d')}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 shadow-sm cursor-pointer"
              >
                <Grid2X2 className="h-3.5 w-3.5" /> 2D Táctico
              </button>
            </div>
            {sfLatencyMs !== null && (
              <span className="hidden xl:inline rounded-md border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#a3d160]">
                AetherEngine · {sfLatencyMs}ms
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleRequestHint}
              disabled={isThinking || isGameOver || gameState.turn !== 'w'}
              title="Pista Táctica"
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pista</span>
            </button>

            <button
              onClick={handleToggleMusic}
              title={settings.musicMuted ? 'Activar Música' : 'Silenciar Música'}
              className={`inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                settings.musicMuted
                  ? 'bg-black/30 text-slate-500'
                  : 'bg-white/10 text-[#a3d160] hover:bg-white/15'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Música</span>
            </button>

            <button
              onClick={handleToggleSfx}
              title={settings.sfxMuted ? 'Activar SFX' : 'Silenciar SFX'}
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              {settings.sfxMuted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#a3d160]" />
              )}
            </button>

            <button
              onClick={() => setIsFinisherGalleryOpen(true)}
              title="Galería de Remates"
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
            >
              <FilmReelIcon className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Remates</span>
            </button>

            <button
              onClick={() => setIsHowToPlayOpen(true)}
              title="Cómo Jugar / Reglas"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#a3d160]" />
              <span className="hidden lg:inline">Reglas</span>
            </button>

            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-sky-300" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              title="Ajustes"
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              onClick={handleRematch}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Nueva</span>
            </button>

            <button
              onClick={() => setInSetup(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Facciones</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport 3-Column Arena */}
      <main className="relative z-10 flex w-full flex-1 min-h-0 flex-col lg:flex-row items-stretch justify-between gap-3 px-4 py-2 overflow-y-auto lg:overflow-hidden">
        {/* Left Column: La Mente de la IA */}
        <StockfishMindPanel
          gameState={gameState}
          evalCp={evalCp}
          mateIn={mateIn}
          tacticalThought={tacticalThought}
          turnPhase={turnPhase}
          telemetry={aiTelemetry}
        />

        {/* Center Board + Top/Bottom Player Bars */}
        <div className="relative flex flex-1 min-w-0 flex-col items-center justify-center gap-1.5 h-full min-h-0">
          {showBossPhase2Banner && (
            <div className="pointer-events-none absolute top-14 left-1/2 z-40 -translate-x-1/2 w-[92%] max-w-[460px] rounded-md border-2 border-rose-500 bg-[#141519] px-4 py-2.5 text-center shadow-2xl">
              <div className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-widest text-rose-400">
                <CheckReticleIcon className="h-4 w-4" /> BOSS PHASE 2 ACTIVATED
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#dad8d6]">
                Radio 3×3 despejado · 2 Torres de guardia invocadas
              </div>
            </div>
          )}

          <PlayerBar
            side="b"
            name={
              storyMission ? storyMission.enemy
                : opponentMode === 'campaign' && campaignRun
                ? `Torre Piso ${campaignRun.currentFloor} · ${
                    TOWER_FLOORS[campaignRun.currentFloor - 1]?.bossName ?? 'Guardián'
                  }${gameState.bossPhase === 2 ? ' (FASE 2)' : ''}`
                : gameMode === 'overpowered'
                ? `AetherEngine IA · ${BOSS_TIERS[bossLevel].shortLabel}${
                    gameState.bossPhase === 2 ? ' (FASE 2)' : ''
                  }`
                : `AetherEngine IA · ${DIFFICULTIES[difficulty].label}`
            }
            subtitle={
              gameMode === 'overpowered'
                ? BOSS_TIERS[bossLevel].eloLabel
                : DIFFICULTIES[difficulty].eloLabel
            }
            isActive={!isGameOver && gameState.turn === 'b'}
            clockMs={blackClockMs}
            capturedPieces={gameState.capturedByBlack}
            opponentCapturedPieces={gameState.capturedByWhite}
            capturedFaction={primaryFaction}
          />

          {isReplayingHighlights && (
            <div className="flex w-full items-center justify-between rounded-md border border-amber-400/60 bg-amber-950/60 px-3 py-1.5 text-xs text-amber-200">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <FilmReelIcon className="h-3.5 w-3.5" /> Reproduciendo Highlights (Brillantes y Mate)...
              </span>
              <button
                onClick={stopHighlightsReplay}
                className="rounded bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                Salir de Highlights
              </button>
            </div>
          )}

          {isViewingHistory && !isReplayingHighlights && (
            <div className="flex w-full items-center justify-between rounded-md border border-cyan-500/40 bg-cyan-950/50 px-3 py-1.5 text-xs text-cyan-200">
              <span>Viendo jugada anterior del historial</span>
              <button
                onClick={() => setViewPlyIndex(null)}
                className="rounded bg-cyan-500 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                Volver al Turno Actual
              </button>
            </div>
          )}

          {gameState.pendingBonusMove && (
            <div className="flex w-full items-center justify-between rounded-md border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 text-xs text-amber-200">
              <span className="font-bold">
                {gameState.pendingBonusMove.kind === 'templar_step'
                  ? 'Paso Templario disponible (1 casilla ortogonal)'
                  : '¡Carga Imparable! Ejecuta una segunda captura en L'}
              </span>
              <button
                onClick={() => {
                  const next = skipBonusMove(gameState);
                  setSelectedSquare(null);
                  setGameState(next);
                  runStockfishTurn(next);
                }}
                className="rounded bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                Terminar Turno
              </button>
            </div>
          )}

          {stockfishError && (
            <div className="flex w-full items-center justify-between gap-2 rounded-md border border-rose-500 bg-rose-950/90 px-3 py-1.5 text-xs font-bold text-rose-200">
              <span>Error del motor Stockfish WASM: {stockfishError}</span>
              <button
                onClick={() => setStockfishError(null)}
                className="rounded bg-rose-800 px-2 py-0.5 text-[10px] text-white hover:bg-rose-700 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {!isViewingHistory && gameState.status === 'check' && (
            <div className="flex w-full items-center justify-center gap-1.5 rounded-md border border-rose-500/70 bg-rose-950/80 px-3 py-1 text-xs font-black uppercase tracking-widest text-rose-200 animate-pulse">
              <CheckReticleIcon className="h-3.5 w-3.5" /> ¡JAQUE!
            </div>
          )}

          <div id="aether-board-stage" className="w-[min(100%,calc(100vh-168px))] aspect-square">
              <ChessBoard
                gameState={gameState}
                displayBoard={displayBoard}
                boardTheme={settings.boardTheme}
                flipped={flipped}
                showCoordinates={settings.showCoordinates}
                showComicPops={settings.showComicPops}
                enableScreenShake={settings.enableScreenShake}
                animationSpeed={settings.animationSpeed}
                pieceStyle2D={settings.pieceStyle2D}
                colorblindMode={settings.colorblindMode}
                isViewingHistory={isViewingHistory}
                selectedSquare={selectedSquare}
                legalMoves={legalMoves}
                abilityTargets={abilityTargets}
                mindControlPawn={mindControlPawn}
                mindControlDests={mindControlDests}
                brilliantSquare={brilliantSquare}
                brilliantEdit={brilliantEdit}
                abilityBadgeSq={abilityBadgeSq}
                comicPop={comicPop}
                shakeTrigger={shakeTrigger}
                premove={premove}
                premoveSource={premoveSource}
                pinFeedback={pinFeedback}
                onSquareClick={dispatchSquareClick}
                onPieceDrop={handlePieceDrop}
              />
          </div>

          <PlayerBar
            side="w"
            name={`Jugador · ${
              deck.mode === 'mixed' ? 'Mazo Mixto' : FACTIONS[deck.mode].name
            }`}
            subtitle={TIME_CONTROLS[timeControl].category}
            isActive={!isGameOver && gameState.turn === 'w'}
            clockMs={whiteClockMs}
            capturedPieces={gameState.capturedByWhite}
            opponentCapturedPieces={gameState.capturedByBlack}
            capturedFaction="classic"
            activeRelics={opponentMode === 'campaign' ? campaignRun?.relics : undefined}
          />
        </div>

        {/* Right Column: Unidad Seleccionada + Historial */}
        <div className="flex w-full max-w-[680px] lg:w-[400px] shrink-0">
          <RightSidebar
            moves={gameState.moveHistory}
            lastTacticalToast={settings.showComicPops ? comicPop : null}
            viewPlyIndex={viewPlyIndex}
            totalPlies={gameState.boardHistory.length - 1}
            onNavigatePly={setViewPlyIndex}
            onResign={handleResign}
            onOfferDraw={handleOfferDraw}
            onFlipBoard={() => setFlipped((f) => !f)}
            isGameOver={isGameOver}
            inspectedPiece={inspectedPiece}
            inspectedCoord={inspectedSquare}
            remainingUnitCount={remainingUnitCount}
            isTargetingAbility={isTargetingAbility}
            hasValidTargets={inspectedHasTargets}
            isPlayerTurn={gameState.turn === 'w' && !isThinking && !isGameOver}
            onActivateAbility={handleActivateAbility}
            onCancelAbility={handleCancelAbility}
            deck={deck}
            gameMode={gameMode}
            stockfishEloLabel={
              gameMode === 'overpowered'
                ? `${BOSS_TIERS[bossLevel].label}${
                    gameState.bossPhase === 2 ? ' · FASE 2' : ''
                  }`
                : DIFFICULTIES[difficulty].eloLabel
            }
            boardTheme={settings.boardTheme}
            onChangeBoardTheme={(t) => setSettings((p) => ({ ...p, boardTheme: t }))}
            sfxVolume={settings.sfxVolume}
            musicVolume={settings.musicVolume}
            sfxMuted={settings.sfxMuted}
            musicMuted={settings.musicMuted}
            onSfxVolumeChange={(v) =>
              setSettings((p) => ({ ...p, sfxMuted: false, sfxVolume: v }))
            }
            onMusicVolumeChange={(v) =>
              setSettings((p) => ({ ...p, musicMuted: false, musicVolume: v }))
            }
            onToggleSfxMute={handleToggleSfx}
            onToggleMusicMute={handleToggleMusic}
            onChangeFaction={() => { setShowStory(Boolean(storyMission)); setInSetup(true); }}
          />
        </div>
      </main>
        </>
      )}

      {pendingPromotion && (
        <PromotionModal
          faction={pendingPromotion.faction}
          gameMode={gameMode}
          availableTypes={pendingPromotion.moves
            .map((m) => m.promotion)
            .filter((t): t is PieceType => Boolean(t))}
          onSelect={(pt) => {
            const chosen =
              pendingPromotion.moves.find((m) => m.promotion === pt) ??
              pendingPromotion.moves[0];
            setPendingPromotion(null);
            commitWhiteMove(chosen);
          }}
          onCancel={() => setPendingPromotion(null)}
        />
      )}

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {isHowToPlayOpen && (
        <HowToPlayModal onClose={() => setIsHowToPlayOpen(false)} />
      )}

      {showBossPhase2Banner && (
        <TotemPhase2Overlay onComplete={() => setShowBossPhase2Banner(false)} />
      )}

      {isFinisherGalleryOpen && (
        <FinisherGalleryModal
          onClose={() => setIsFinisherGalleryOpen(false)}
          onTriggerTotemPhase2={() => setShowBossPhase2Banner(true)}
          onTriggerCheckmateCinematic={(f, pt) => {
            setIsFinisherGalleryOpen(false);
            setViewMode('3d');
            setPreviewCinematic({ attackerFaction: f, attackerPiece: pt, returnToSetup: false });
            setGamePhase('checkmate_cinematic');
          }}
        />
      )}

      {gamePhase === 'checkmate_cinematic' && (
        <CheckmateExecutionPlayer
          fullscreen
          hudOnly={viewMode !== '2d'}
          faction={
            previewCinematic?.attackerFaction ??
            gameState.checkmateMeta?.faction ??
            (gameState.winner === 'b' ? opponentActualFaction : primaryFaction)
          }
          pieceType={
            previewCinematic?.attackerPiece ??
            gameState.checkmateMeta?.deliveringPiece ??
            'q'
          }
          defenderFaction={
            (previewCinematic ? 'w' : gameState.winner ?? 'w') === 'w'
              ? opponentActualFaction
              : primaryFaction
          }
          attackerColor={previewCinematic ? 'w' : gameState.winner ?? 'w'}
          allowSkip={true}
          muted={settings.sfxMuted}
            onComplete={handleCheckmateCinematicComplete}
        />
      )}

      {gameState.bossPhase === 2 && !isGameOver && (
        <div className="relative z-10 mx-auto mt-2 w-full max-w-2xl px-4">
          <div className="rounded-lg border border-rose-500/45 bg-slate-950/90 px-4 py-2 shadow-[0_0_24px_rgba(244,63,94,0.3)]">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em] text-rose-300">
              <span>EL ARQUITECTO SUPREMO — FASE II: SOBRECARGA</span>
              <span className="text-amber-300">AURA CARMESÍ ACTIVA</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
              <div className="h-full w-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400" />
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {storyMission && showClashBanner && !showVSScreen && gamePhase === 'playing' && (
          <CampaignClashBanner
            playerFaction={storyMission.faction}
            rivalFaction={storyMission.rival}
            episodeTitle={`${storyMission.chapterTitle} · Episodio ${storyMission.level}`}
            commanderName={storyMission.enemy}
            openingLine={storyMission.dialogues.onMatchStart}
          />
        )}
      </AnimatePresence>

      {storyMission && gamePhase === 'playing' && <CampaignCommsToast message={commsToast} />}

      {isGameOver &&
        gamePhase === 'post_game' &&
        !isReplayingHighlights &&
        checkmateModalReady &&
        !showRelicDraft && (
        <CheckmateOverlay
          status={gameState.status}
          winner={gameState.winner}
          faction={primaryFaction}
          stats={gameState.stats}
          turnCount={gameState.fullmoveNumber}
          checkmateMeta={gameState.checkmateMeta}
          overpowered={gameMode === 'overpowered'}
          storyContext={
            storyMission
              ? (() => {
                  const nextMission =
                    storyMission.id < STORY_MISSIONS.length
                      ? STORY_MISSIONS[storyMission.id]
                      : null;
                  return {
                    missionId: storyMission.id,
                    chapterLevel: storyMission.level,
                    chapterTitle: storyMission.chapterTitle,
                    epilogueText:
                      gameState.winner === 'w'
                        ? storyMission.dialogues.onVictory
                        : storyMission.dialogues.onDefeat,
                    nextUnlockedUnitName:
                      nextMission && nextMission.faction === storyMission.faction
                        ? nextMission.unitDossier.unitName
                        : undefined,
                    nextUnlockedRole:
                      nextMission && nextMission.faction === storyMission.faction
                        ? nextMission.unlockedRole
                        : undefined,
                    nextMissionAvailable: Boolean(nextMission),
                    onNextMission: nextMission
                      ? () => {
                          handleStartMatch(
                            createPresetDeck(nextMission.faction),
                            nextMission.difficulty,
                            timeControl,
                            'tactical',
                            'boss1',
                            'stockfish',
                            nextMission.rival,
                            nextMission
                          );
                        }
                      : undefined,
                    onOpenStoryMap: () => {
                      setShowStory(true);
                      setInSetup(true);
                    },
                  };
                })()
              : null
          }
          campaignContext={
            opponentMode === 'campaign' && campaignRun
              ? {
                  floor: campaignRun.currentFloor,
                  floorsClearedCount: campaignRun.clearedFloors.length,
                  relicsCount: campaignRun.relics.length,
                  totalBrilliants: campaignRun.stats.brilliantMoves,
                  totalKills: campaignRun.stats.totalKills,
                  onContinueCampaign: () => setShowRelicDraft(true),
                  onNewCampaignRun: () => {
                    clearCampaignRun();
                    setCampaignRun(null);
                    setInTowerMap(false);
                    setInSetup(true);
                  },
                }
              : null
          }
          onRematch={handleRematch}
          onChangeFaction={() => { setShowStory(Boolean(storyMission)); setInSetup(true); }}
          onPlayHighlights={startHighlightsReplay}
          onReplayCinematic={() => {
            setCheckmateModalReady(false);
            setGamePhase('checkmate_cinematic');
          }}
          onAnalyze={() => {
            unlockAchievement('gm_analyzer');
            setIsAnalysisOpen(true);
          }}
        />
      )}

      <GrandmasterAnalysisModal
        isOpen={isAnalysisOpen}
        moves={gameState.moveHistory}
        onClose={() => setIsAnalysisOpen(false)}
        onJumpToPly={(ply) => setViewPlyIndex(ply)}
        onRetryFromPly={(ply) => {
          const targetBoard = gameState.boardHistory[ply];
          if (!targetBoard) return;
          unlockAchievement('retry_blunder');
          setViewPlyIndex(null);
          setSelectedSquare(null);
          handledMateSessionRef.current = null;
          setGamePhase('playing');
          setCheckmateModalReady(false);
          setGameState((prev) => ({
            ...prev,
            board: targetBoard.map((r) => r.map((p) => (p ? { ...p } : null))),
            turn: ply % 2 === 0 ? 'w' : 'b',
            status: 'playing',
            winner: null,
            moveHistory: prev.moveHistory.slice(0, ply),
            boardHistory: prev.boardHistory.slice(0, ply + 1),
          }));
        }}
      />

      {showRelicDraft && campaignRun && (
        <RelicDraftModal
          clearedFloor={campaignRun.currentFloor}
          ownedRelics={campaignRun.relics}
          currentDeck={campaignRun.deck}
          overpoweredSlots={campaignRun.overpoweredSlots}
          maxEnergyBudget={campaignRun.maxBudget}
          onConfirmRelic={(relicId: RelicId, upgradedSlot?: PieceType, updatedDeck?: DeckConfig) => {
            const nextRelics: RelicId[] = campaignRun.relics.includes(relicId)
              ? campaignRun.relics
              : [...campaignRun.relics, relicId];
            const nextOp = upgradedSlot
              ? { ...campaignRun.overpoweredSlots, [upgradedSlot]: true }
              : campaignRun.overpoweredSlots;
            const nextBudget = campaignRun.maxBudget + (relicId === 'energy_reserve' ? 3 : 0)
              + (campaignRun.selectedNodeKind === 'elite' ? 1 : 0);
            const nextFloor = Math.min(TOWER_FLOOR_COUNT, campaignRun.currentFloor + 1) as TowerFloor;
            const nextRun: CampaignRunState = {
              ...campaignRun,
              currentFloor: nextFloor,
              relics: nextRelics,
              overpoweredSlots: nextOp,
              maxBudget: nextBudget,
              deck: updatedDeck ?? campaignRun.deck,
              pendingRelicDraft: false,
              selectedNodeKind: 'standard',
            };
            saveCampaignRun(nextRun);
            setCampaignRun(nextRun);
            setShowRelicDraft(false);
            setInTowerMap(true);
          }}
        />
      )}
    </div>
  );
}

export default App;
