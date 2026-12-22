import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Pause,
  Sliders,
  Sparkles,
  Camera,
  ChevronUp,
  ChevronDown,
  Flame,
  Award,
  ShieldAlert,
  Swords,
  Zap,
  X as XIcon,
} from 'lucide-react';
import { FruitWaveEngine } from '../game/engine';
import { GameMode, BladeSkin, GameStats, MasterGrade } from '../game/types';
import { soundEngine } from '../game/audio';
import { SupportedLang, TRANSLATIONS } from '../game/i18n';

const LazyDebugPlayground = import.meta.env.DEV
  ? React.lazy(() => import('./DebugPlayground').then((m) => ({ default: m.DebugPlayground })))
  : null;

interface Props {
  activeSkin: BladeSkin;
  onOpenPublisher: () => void;
  onOpenCustomizer: () => void;
  onOpenSettings: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  kidsMode: boolean;
  onToggleKidsMode: () => void;
  lang: SupportedLang;
  onSelectLanguage: (lang: SupportedLang) => void;
}

const INITIAL_STATS: GameStats = {
  score: 0,
  best: 0,
  combo: 0,
  maxCombo: 0,
  fruitsSliced: 0,
  bombsHit: 0,
  specialSliced: 0,
  clapsTriggered: 0,
  kidsMode: false,
  lives: 3,
  maxLives: 3,
  criticalHits: 0,
  blitzCount: 0,
  blitzLevel: 0,
  bestSingleSlash: 0,
  giantSlices: 0,
  grade: 'C',
  mode: 'classic',
};

const GRADE_STYLES: Record<MasterGrade, { border: string; text: string; bg: string }> = {
  S: { border: 'border-amber-400', text: 'text-amber-300', bg: 'bg-amber-950/60' },
  A: { border: 'border-emerald-400', text: 'text-emerald-300', bg: 'bg-emerald-950/60' },
  B: { border: 'border-sky-400', text: 'text-sky-300', bg: 'bg-sky-950/60' },
  C: { border: 'border-stone-500', text: 'text-stone-300', bg: 'bg-stone-800/70' },
};

export const FruitWaveGame: React.FC<Props> = ({
  activeSkin,
  onOpenCustomizer,
  onOpenSettings,
  soundOn,
  onToggleSound,
  kidsMode,
  onToggleKidsMode,
  lang,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const camOverlayRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<FruitWaveEngine | null>(null);
  const [debugEngine, setDebugEngine] = useState<FruitWaveEngine | null>(null);

  const [gameState, setGameState] = useState<'menu' | 'playing' | 'paused' | 'gameover'>('menu');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [remainingTime, setRemainingTime] = useState(90);
  const [clapReady, setClapReady] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'loading' | 'active' | 'error' | 'permission_denied'>('idle');
  const [cameraErrorMsg, setCameraErrorMsg] = useState('');
  const [thumbsUpProgress, setThumbsUpProgress] = useState(0);

  const [cameras, setCameras] = useState<{ deviceId: string; label: string }[]>([]);
  const [activeCamId, setActiveCamId] = useState('');
  const [isMirrored, setIsMirrored] = useState(true);
  const [lowZoomActive, setLowZoomActive] = useState(kidsMode);

  const [camDockPos, setCamDockPos] = useState<'top-right' | 'bottom-right'>('top-right');
  const [camCollapsed, setCamCollapsed] = useState(false);
  const [isIframe, setIsIframe] = useState(false);

  const isExtension =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'chrome-extension:' ||
      window.location.search.includes('env=extension'));

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setLanguage(lang);
    }
  }, [lang]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.self !== window.top) {
        setIsIframe(true);
      }
    } catch {
      setIsIframe(true);
    }
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new FruitWaveEngine(canvasRef.current);
    engineRef.current = engine;
    if (import.meta.env.DEV) {
      setDebugEngine(engine);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__FRUITWAVE_DEBUG__ = engine;
    }

    if (videoRef.current && camOverlayRef.current) {
      engine.setCameraElements(videoRef.current, camOverlayRef.current);
    }

    engine.onStateChange = (st) => setGameState(st);
    engine.onModeChange = (m) => setGameMode(m);
    engine.onStatsChange = (st) => setStats({ ...st });
    engine.onTimeChange = (sec) => setRemainingTime(sec);
    engine.onClapChange = (ready) => setClapReady(ready);
    engine.onCameraStatusChange = (status, msg) => {
      setCameraStatus(status);
      if (msg) setCameraErrorMsg(msg);
    };
    engine.onThumbsUpProgress = (prog) => setThumbsUpProgress(prog);
    engine.onCamerasChange = (devs, actId) => {
      setCameras(devs);
      setActiveCamId(actId);
    };
    engine.onMirrorChange = (m) => setIsMirrored(m);
    engine.onCameraZoomChange = (_mode, isLow) => setLowZoomActive(isLow);

    const handleResize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      engine.resize(rect.width, rect.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    engine.loop();

    if (typeof window !== 'undefined' && window.location.search.includes('input=mouse')) {
      setTimeout(() => {
        engine.start('classic');
      }, 250);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (import.meta.env.DEV) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (window as any).__FRUITWAVE_DEBUG__;
      }
      engine.destroy();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setBladeSkin(activeSkin);
  }, [activeSkin]);

  useEffect(() => {
    engineRef.current?.setGameMode(gameMode);
  }, [gameMode]);

  useEffect(() => {
    engineRef.current?.setKidsMode(kidsMode);
  }, [kidsMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'playing') engineRef.current?.pause();
        else if (gameState === 'paused') engineRef.current?.resume();
      } else if (e.code === 'KeyF') {
        toggleFullscreen();
      } else if (e.code === 'KeyM') {
        onToggleSound();
      } else if (e.code === 'KeyR') {
        if (gameState === 'playing' || gameState === 'gameover') {
          engineRef.current?.start();
        }
      } else if (e.code === 'KeyB') {
        onOpenCustomizer();
      } else if (e.code === 'KeyS') {
        onOpenSettings();
      } else if (e.code === 'KeyK') {
        onToggleKidsMode();
      } else if (gameState !== 'playing') {
        if (e.code === 'Digit1') setGameMode('classic');
        else if (e.code === 'Digit2') setGameMode('zen');
        else if (e.code === 'Digit3') setGameMode('frenzy');
        else if (e.code === 'Digit4') setGameMode('practice');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, onToggleSound, onOpenCustomizer, onOpenSettings, onToggleKidsMode]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleSwitchCamera = (deviceId: string) => {
    setActiveCamId(deviceId);
    engineRef.current?.switchCamera(deviceId);
  };

  const handleToggleMirror = () => {
    engineRef.current?.toggleMirror();
  };

  const handleToggleCameraZoom = () => {
    const nextMode = lowZoomActive ? 'full' : 'low';
    engineRef.current?.setCameraZoomMode(nextMode);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    engineRef.current?.handlePointerDown(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    engineRef.current?.handlePointerMove(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerUp = () => {
    engineRef.current?.handlePointerUp();
  };

  const handleActivateCamera = async () => {
    soundEngine.ensureContext();
    if (cameraStatus !== 'active') {
      await engineRef.current?.initCameraMode();
    }
  };

  const handleStartPractice = () => {
    soundEngine.ensureContext();
    setGameMode('practice');
    engineRef.current?.start('practice');
  };

  const gradeStyle = GRADE_STYLES[stats.grade || 'C'];
  const strikesLost = Math.max(0, (stats.maxLives || 3) - (stats.lives ?? 3));

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[500px] overflow-hidden select-none bg-[#180f0a] font-sans"
    >
      {/* Live Interactive Wooden Dojo Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
      />

      {/* IN-GAME HUD (De-pilled, Tabular Numerals, Carved Dark Wood) */}
      {(gameState === 'playing' || gameState === 'paused') && (
        <>
          <div className="absolute top-3.5 left-4 z-20 flex items-start gap-3 pointer-events-none">
            {/* Primary Score & Best Readout */}
            <div className="px-4 py-2 rounded-lg bg-[#160d08]/85 border border-amber-700/40 backdrop-blur-md shadow-xl">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black tracking-tight text-amber-300 tabular-nums leading-none">
                  {stats.score}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-100/60">
                  {t.score}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-200/70 tabular-nums">
                <Award className="w-3 h-3 text-amber-400" />
                <span>{t.best}: {stats.best}</span>
              </div>
            </div>

            {/* Classic 3-Strike Miss Indicator OR Zen/Frenzy Timer */}
            {gameMode === 'classic' ? (
              <div className="px-3.5 py-2 rounded-lg bg-[#160d08]/85 border border-amber-700/40 backdrop-blur-md shadow-xl flex flex-col justify-center">
                {kidsMode ? (
                  <div className="text-xs font-extrabold text-amber-300 tracking-wide whitespace-nowrap">
                    👶 {t.kidsModeActive}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5" aria-label={`Lives: ${stats.lives} of ${stats.maxLives}`}>
                    {[0, 1, 2].map((idx) => {
                      const isMissed = idx < strikesLost;
                      return (
                        <span
                          key={idx}
                          className={`inline-flex items-center justify-center w-7 h-7 rounded font-black text-base transition-all ${
                            isMissed
                              ? 'bg-red-600/90 text-white border border-red-400 scale-110 shadow-md shadow-red-600/40'
                              : 'bg-[#2a1911] text-amber-900/70 border border-amber-900/40'
                          }`}
                        >
                          <XIcon className="w-4 h-4 stroke-[3]" />
                        </span>
                      );
                    })}
                  </div>
                )}
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-100/50 mt-1">
                  {t.modeClassicShort}
                </span>
              </div>
            ) : gameMode !== 'practice' ? (
              <div
                className={`px-3.5 py-2 rounded-lg backdrop-blur-md shadow-xl border transition-colors ${
                  remainingTime <= 10
                    ? 'bg-red-950/90 border-red-400 text-red-100'
                    : 'bg-[#160d08]/85 border-amber-700/40 text-amber-200'
                }`}
              >
                <div className="text-2xl font-black tabular-nums leading-none">
                  {remainingTime}s
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider opacity-65 mt-1">
                  {gameMode === 'frenzy' ? t.modeFrenzyShort : t.modeZenShort}
                </div>
              </div>
            ) : null}

            {/* Active Blitz Level / Combo Streak */}
            {(stats.blitzLevel > 0 || stats.combo > 2) && (
              <div className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-amber-600/90 to-red-600/90 border border-amber-300/60 text-white shadow-xl">
                <div className="flex items-center gap-1.5 font-black text-sm tabular-nums leading-none">
                  <Flame className="w-4 h-4 fill-amber-200 text-amber-200" />
                  <span>
                    {stats.blitzLevel > 0
                      ? `BLITZ Lv.${stats.blitzLevel}`
                      : `×${stats.combo} ${t.combo}`}
                  </span>
                </div>
                {stats.combo > 1 && (
                  <div className="text-[10px] font-bold text-amber-100 mt-1 tabular-nums">
                    ×{stats.combo} {t.combo}
                  </div>
                )}
              </div>
            )}

            {/* Sonic Clap Ready */}
            {clapReady && (
              <div className="px-3 py-2 rounded-lg bg-emerald-500/90 text-stone-950 font-black text-xs shadow-lg">
                👏 {t.clapReady}
              </div>
            )}
          </div>

          {/* Quick In-Game Controls (Top-Right) */}
          <div className="absolute top-3.5 right-4 z-20 flex items-center gap-2">
            <button
              onClick={() => engineRef.current?.pause()}
              className="p-2 rounded-lg bg-[#160d08]/85 hover:bg-[#2a1911] text-amber-100 border border-amber-700/40 backdrop-blur-md shadow-lg transition"
              title={t.pressSpaceToPause}
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleSound}
              className="p-2 rounded-lg bg-[#160d08]/85 hover:bg-[#2a1911] text-amber-100 border border-amber-700/40 backdrop-blur-md shadow-lg transition"
              title={t.soundEffects}
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-stone-500" />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg bg-[#160d08]/85 hover:bg-[#2a1911] text-amber-100 border border-amber-700/40 backdrop-blur-md shadow-lg transition"
              title="Fullscreen (F)"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </>
      )}

      {/* Camera Live Preview Dock */}
      <div
        className={`absolute z-30 transition-all duration-300 ${
          camDockPos === 'top-right' ? 'top-16 right-4' : 'bottom-16 right-4'
        } ${cameraStatus === 'active' || cameraStatus === 'loading' ? 'block' : 'hidden'}`}
      >
        <div className="relative rounded-lg overflow-hidden bg-[#160d08]/92 border border-amber-700/50 shadow-2xl backdrop-blur-md p-2 w-56">
          <div className="flex items-center justify-between gap-1 px-1 text-[11px] font-bold text-amber-100/90 mb-1.5">
            <span className="flex items-center gap-1 text-emerald-400 whitespace-nowrap truncate">
              <Camera className="w-3 h-3 shrink-0" />
              {cameraStatus === 'loading' ? t.cameraLoading : 'AI Vision'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleToggleMirror}
                className="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[10px] text-stone-300 whitespace-nowrap"
                title={t.mirrorCamera}
              >
                {isMirrored ? '🪞' : '↔️'}
              </button>
              <button
                onClick={() => setCamDockPos((p) => (p === 'top-right' ? 'bottom-right' : 'top-right'))}
                className="p-1 rounded hover:bg-stone-800 text-stone-400 hover:text-stone-200"
                title={t.dockCamera}
              >
                {camDockPos === 'top-right' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              <button
                onClick={() => setCamCollapsed((c) => !c)}
                className="p-1 rounded hover:bg-stone-800 text-stone-400 hover:text-stone-200"
                title={camCollapsed ? t.showCamera : t.hideCamera}
              >
                {camCollapsed ? '👁️' : '➖'}
              </button>
            </div>
          </div>

          {!camCollapsed && cameras.length > 1 && (
            <select
              value={activeCamId}
              onChange={(e) => handleSwitchCamera(e.target.value)}
              className="w-full mb-1.5 px-2 py-1 text-[10px] rounded bg-stone-800 border border-stone-700 text-stone-200 outline-none truncate"
              title={t.switchCamera}
            >
              {cameras.map((c) => (
                <option key={c.deviceId} value={c.deviceId}>
                  📷 {c.label}
                </option>
              ))}
            </select>
          )}

          {!camCollapsed && (
            <div className="relative w-full aspect-[4/3] rounded overflow-hidden bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover opacity-80 ${
                  isMirrored ? 'transform -scale-x-100' : ''
                }`}
              />
              <canvas
                ref={camOverlayRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
              <button
                type="button"
                onClick={handleToggleCameraZoom}
                className={`absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition shadow ${
                  lowZoomActive
                    ? 'bg-amber-400/95 text-stone-950 hover:bg-amber-300'
                    : 'bg-stone-900/85 text-emerald-300 hover:bg-stone-800 border border-stone-700/70'
                }`}
                title={lowZoomActive ? t.cameraZoomLow : t.cameraZoomFull}
              >
                {lowZoomActive ? `🔍 ${t.cameraZoomLow}` : `🖼️ ${t.cameraZoomFull}`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Thumbs-Up Hands-Free Progress */}
      {thumbsUpProgress > 0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 flex flex-col items-center justify-center p-4 rounded-xl bg-[#160d08]/95 border border-amber-500/60 backdrop-blur-lg shadow-2xl pointer-events-none">
          <span className="text-3xl">👍</span>
          <span className="text-sm font-bold text-amber-200 mt-1.5">{t.thumbsUpPrompt}</span>
          <div className="w-36 h-2 rounded bg-stone-800 overflow-hidden mt-2 border border-amber-900/50">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-75"
              style={{ width: `${thumbsUpProgress * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* SLICE-TO-START TRANSPARENT DOJO MENU OVERLAY */}
      {gameState === 'menu' && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
          {/* Top Dojo Crest & Slice Prompt */}
          <div className="flex flex-col items-center text-center mt-1 sm:mt-2">
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-amber-500/70" />
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300/90">
                {t.appSubtitle}
              </span>
              <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-amber-500/70" />
            </div>

            <h1 className="mt-1 text-3xl sm:text-5xl font-black tracking-tight text-amber-50 drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)]">
              {t.appTitle}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#160d08]/80 border border-amber-700/45 text-xs font-bold text-amber-300 tabular-nums">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>{t.best}: {stats.best}</span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500/15 border border-amber-400/45 text-xs font-bold text-amber-100">
                <Swords className="w-3.5 h-3.5 text-amber-300" />
                <span>{t.sliceToStart}</span>
              </div>
            </div>

            <p className="mt-1.5 text-[11px] text-amber-200/65">
              {t.clickOrSliceHint}
            </p>
          </div>

          {/* Center stays 100% open & clickable/sliceable for the 3 Rotating Dojo Fruit Rings */}

          {/* Bottom Grounded Dojo Control Dock */}
          <div className="flex flex-col items-center gap-2.5 pointer-events-auto">
            {cameraStatus === 'permission_denied' && (
              <div className="max-w-lg px-3.5 py-2 rounded-lg bg-red-950/85 border border-red-500/50 text-xs text-red-100 flex items-center gap-2 shadow-lg">
                <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                <span>{cameraErrorMsg || t.cameraPermissionDenied}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#160d08]/90 border border-amber-800/50 backdrop-blur-md shadow-2xl">
              {/* Camera Hand Mode Activation */}
              <button
                onClick={handleActivateCamera}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black transition whitespace-nowrap ${
                  cameraStatus === 'active'
                    ? 'bg-emerald-500 text-stone-950 shadow-md shadow-emerald-500/25'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-stone-950 shadow-md shadow-amber-500/25'
                }`}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>
                  {cameraStatus === 'active'
                    ? 'AI Vision ON'
                    : cameraStatus === 'loading'
                      ? t.cameraLoading
                      : t.startCamera}
                </span>
              </button>

              {/* Kids Mode Toggle */}
              <button
                onClick={onToggleKidsMode}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition whitespace-nowrap ${
                  kidsMode
                    ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-md shadow-amber-400/20'
                    : 'bg-[#24160e] hover:bg-[#311f14] text-amber-200 border-amber-800/50'
                }`}
                title={t.kidsModeDesc}
              >
                <span>👶</span>
                <span>{kidsMode ? `${t.kidsMode}: ON` : t.kidsMode}</span>
              </button>

              {/* Dojo Practice Quick Launch */}
              <button
                onClick={handleStartPractice}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24160e] hover:bg-[#311f14] text-amber-100 border border-amber-800/50 text-xs font-bold transition whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.modePractice}</span>
              </button>

              {/* Blade Skins */}
              <button
                onClick={onOpenCustomizer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#24160e] hover:bg-[#311f14] text-amber-100 border border-amber-800/50 text-xs font-bold transition whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{activeSkin.icon} {t.bladeSkins}</span>
              </button>

              {/* Settings */}
              <button
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#24160e] hover:bg-[#311f14] text-amber-200/90 border border-amber-800/50 text-xs font-semibold transition whitespace-nowrap"
                title={t.settings}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.settings}</span>
              </button>

              {/* Standalone tab hint only in embedded iframe */}
              {isIframe && !isExtension && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/70 text-cyan-200 border border-cyan-700/50 text-[11px] font-bold transition whitespace-nowrap"
                >
                  ↗ Standalone Tab
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-[#1a100a] border border-amber-800/60 text-center shadow-2xl">
            <h2 className="text-2xl font-black text-amber-50 mb-1">{t.paused}</h2>
            <p className="text-xs text-amber-200/65 mb-5">{t.pressSpaceToResume}</p>
            <div className="space-y-2.5">
              <button
                onClick={() => engineRef.current?.resume()}
                className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-black transition flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" /> {t.resume}
              </button>
              <button
                onClick={() => engineRef.current?.start()}
                className="w-full py-2.5 rounded-lg bg-[#2a1a11] hover:bg-[#382317] text-amber-100 border border-amber-900/50 font-bold transition flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> {t.playAgain}
              </button>
              <button
                onClick={() => engineRef.current?.quitToMenu()}
                className="w-full py-2.5 rounded-lg bg-[#21140d] hover:bg-[#2d1c12] text-amber-200/80 font-semibold transition"
              >
                {t.backToDojo}
              </button>
            </div>

            <div className="mt-5 pt-3 border-t border-amber-900/40 grid grid-cols-2 gap-1.5 text-[11px] text-amber-200/60 font-mono text-left">
              <div><kbd className="px-1.5 py-0.5 rounded bg-[#2a1a11] text-amber-200 border border-amber-900/60">Space</kbd> Pause</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-[#2a1a11] text-amber-200 border border-amber-900/60">R</kbd> Restart</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-[#2a1a11] text-amber-200 border border-amber-900/60">M</kbd> Mute</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-[#2a1a11] text-amber-200 border border-amber-900/60">F</kbd> Fullscreen</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-[#2a1a11] text-amber-200 border border-amber-900/60">B</kbd> Blades</div>
              <div><kbd className="px-1.5 py-0.5 rounded bg-[#2a1a11] text-amber-200 border border-amber-900/60">K</kbd> Kids Mode</div>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MASTER GRADE SCROLL */}
      {gameState === 'gameover' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-md p-6 sm:p-7 rounded-2xl bg-[#1a100a] border border-amber-700/60 text-center shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-900/50 pb-4">
              <div className="text-left">
                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400/80">
                  {t.gameOver}
                </div>
                <div className="text-4xl font-black text-amber-50 tabular-nums mt-0.5 leading-none">
                  {stats.score}
                  <span className="text-sm font-semibold text-amber-200/60 ml-1.5">{t.score}</span>
                </div>
                {stats.score >= stats.best && stats.score > 0 && (
                  <div className="mt-1.5 inline-block px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[11px] border border-amber-400/40">
                    NEW BEST RECORD
                  </div>
                )}
              </div>

              {/* Stamped Dojo Master Grade Seal */}
              <div className={`w-20 h-20 rounded-xl border-2 ${gradeStyle.border} ${gradeStyle.bg} flex flex-col items-center justify-center shadow-inner shrink-0`}>
                <span className="text-[9px] font-bold uppercase tracking-wider text-amber-100/60">
                  {t.masterGrade}
                </span>
                <span className={`text-4xl font-black leading-none mt-0.5 ${gradeStyle.text}`}>
                  {stats.grade || 'C'}
                </span>
              </div>
            </div>

            {/* Tabular Combat Breakdown */}
            <div className="grid grid-cols-2 gap-2 text-xs text-amber-100/85 my-5">
              <div className="px-3 py-2.5 rounded-lg bg-[#24160e] border border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-200/70">{t.fruitsSliced}</span>
                <span className="font-black text-emerald-400 tabular-nums">{stats.fruitsSliced}</span>
              </div>
              <div className="px-3 py-2.5 rounded-lg bg-[#24160e] border border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-200/70">{t.bestSingleSlash}</span>
                <span className="font-black text-amber-300 tabular-nums">×{stats.bestSingleSlash}</span>
              </div>
              <div className="px-3 py-2.5 rounded-lg bg-[#24160e] border border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-200/70">{t.criticalHits}</span>
                <span className="font-black text-sky-400 tabular-nums">{stats.criticalHits}</span>
              </div>
              <div className="px-3 py-2.5 rounded-lg bg-[#24160e] border border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-200/70">{t.blitzCombos}</span>
                <span className="font-black text-orange-400 tabular-nums">{stats.blitzCount}</span>
              </div>
              <div className="px-3 py-2.5 rounded-lg bg-[#24160e] border border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-200/70">{t.giantSlices}</span>
                <span className="font-black text-yellow-300 tabular-nums">{stats.giantSlices}</span>
              </div>
              <div className="px-3 py-2.5 rounded-lg bg-[#24160e] border border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-200/70">{t.best}</span>
                <span className="font-black text-amber-200 tabular-nums">{stats.best}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => engineRef.current?.start()}
                className="py-3 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-stone-950 font-black text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" /> {t.playAgain}
              </button>
              <button
                onClick={() => engineRef.current?.quitToMenu()}
                className="py-3 rounded-lg bg-[#2a1a11] hover:bg-[#382317] text-amber-100 border border-amber-800/60 font-bold text-sm transition whitespace-nowrap"
              >
                {t.backToDojo}
              </button>
            </div>
          </div>
        </div>
      )}

      {import.meta.env.DEV && LazyDebugPlayground && debugEngine && (
        <React.Suspense fallback={null}>
          <LazyDebugPlayground engine={debugEngine} />
        </React.Suspense>
      )}
    </div>
  );
};
