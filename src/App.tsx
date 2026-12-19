import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { DragonflyIcon } from './components/DragonflyIcon';
import { PondCanvas } from './components/PondCanvas';
import { PondSidebar } from './components/PondSidebar';
import { StageBadge } from './components/StageBadge';
import { pondAudio } from './game/audio';
import { FROG_STAGES, getThemeById, POND_THEMES, POWER_UPS } from './game/stages';
import { loadSaveData, persistSaveData } from './game/storage';
import {
  GamePhase,
  GameSnapshot,
  PondThemeId,
  PowerUpType,
  SaveData,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    pondAudio.setMuted(loaded.muted);
    return loaded;
  });

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [activeTool, setActiveTool] = useState<PowerUpType | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);
  const [shakeCounter, setShakeCounter] = useState(0);
  const [backdropFailed, setBackdropFailed] = useState<Record<string, boolean>>({});

  const [snapshot, setSnapshot] = useState<GameSnapshot>({
    score: 0,
    bestScore: save.bestScore,
    runDragonflies: 0,
    totalDragonflies: save.dragonflies,
    currentStage: 0,
    nextStage: 1,
    highestStage: 1,
    comboCount: 0,
    activeTool: null,
    overflowWarning: 0,
    dropReady: true,
    activeDragonflyCount: 0,
    mergesThisRun: 0,
    lotusBullfrogsMerged: 0,
  });

  const [lastRunSummary, setLastRunSummary] = useState({
    score: 0,
    highestStage: 1,
    dragonflies: 0,
    merges: 0,
    isNewBest: false,
  });

  const theme = getThemeById(save.activeTheme);

  // Sync persistence to localStorage whenever save changes
  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  const handleEarnDragonflies = useCallback((amount: number, fromMerge = false) => {
    setSave((prev) => ({
      ...prev,
      dragonflies: prev.dragonflies + amount,
      totalDragonfliesEarned: prev.totalDragonfliesEarned + amount,
      totalMerges: prev.totalMerges + (fromMerge ? 1 : 0),
    }));
  }, []);

  const handleDiscoverStage = useCallback((stage: number) => {
    setSave((prev) => {
      if (prev.discoveredStages.includes(stage)) return prev;
      return {
        ...prev,
        discoveredStages: [...prev.discoveredStages, stage].sort((a, b) => a - b),
      };
    });
  }, []);

  const handleSnapshot = useCallback((next: GameSnapshot) => {
    setSnapshot((prev) => ({
      ...next,
      bestScore: Math.max(prev.bestScore, next.score),
    }));
  }, []);

  const handleGameOver = useCallback(
    (finalScore: number, highestStage: number, runDragonflies: number, merges: number) => {
      setActiveTool(null);
      setPhase('GAME_OVER');
      setSave((prev) => {
        const isNewBest = finalScore > prev.bestScore;
        setLastRunSummary({
          score: finalScore,
          highestStage,
          dragonflies: runDragonflies,
          merges,
          isNewBest,
        });
        if (!isNewBest) return prev;
        return {
          ...prev,
          bestScore: finalScore,
        };
      });
    },
    []
  );

  const handleStartGame = () => {
    pondAudio.unlock();
    setActiveTool(null);
    setResetCounter((c) => c + 1);
    setPhase('PLAYING');
  };

  const handleTogglePause = () => {
    if (phase === 'PLAYING') {
      setPhase('PAUSED');
      setActiveTool(null);
    } else if (phase === 'PAUSED') {
      setPhase('PLAYING');
    }
  };

  const handleToggleMute = () => {
    setSave((prev) => {
      const muted = !prev.muted;
      pondAudio.setMuted(muted);
      return { ...prev, muted };
    });
  };

  const handleActivateTool = (tool: PowerUpType) => {
    if (phase !== 'PLAYING') return;
    if (activeTool === tool) {
      setActiveTool(null);
      return;
    }
    const def = POWER_UPS.find((p) => p.id === tool);
    if (!def || save.dragonflies < def.cost) return;

    pondAudio.unlock();
    if (tool === 'shake') {
      setSave((prev) => ({
        ...prev,
        dragonflies: Math.max(0, prev.dragonflies - def.cost),
      }));
      setShakeCounter((c) => c + 1);
      setMobileSheetOpen(false);
      return;
    }
    setActiveTool(tool);
    setMobileSheetOpen(false);
  };

  const handleConsumeTool = useCallback((tool: PowerUpType) => {
    const def = POWER_UPS.find((p) => p.id === tool);
    setActiveTool(null);
    if (!def) return;
    setSave((prev) => ({
      ...prev,
      dragonflies: Math.max(0, prev.dragonflies - def.cost),
    }));
  }, []);

  const handleSelectOrUnlockTheme = (themeId: PondThemeId) => {
    pondAudio.unlock();
    const target = POND_THEMES.find((t) => t.id === themeId);
    if (!target) return;

    setSave((prev) => {
      if (prev.unlockedThemes.includes(themeId)) {
        return { ...prev, activeTheme: themeId };
      }
      if (prev.dragonflies < target.cost) return prev;
      pondAudio.playThemeUnlock();
      return {
        ...prev,
        dragonflies: prev.dragonflies - target.cost,
        unlockedThemes: [...prev.unlockedThemes, themeId],
        activeTheme: themeId,
      };
    });
  };

  const displayBest = Math.max(save.bestScore, snapshot.score);
  const nextStageDef = FROG_STAGES[snapshot.nextStage] ?? FROG_STAGES[0];
  const activeToolDef = activeTool ? POWER_UPS.find((p) => p.id === activeTool) : null;

  return (
    <div
      className="relative min-h-dvh w-full overflow-hidden flex flex-col"
      style={{
        background: theme.fallbackGradient,
        color: theme.textPrimary,
      }}
    >
      {/* Full-bleed painted pond backdrop */}
      {!backdropFailed[theme.id] && (
        <img
          key={theme.id}
          src={theme.backdropUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() =>
            setBackdropFailed((prev) => ({ ...prev, [theme.id]: true }))
          }
          className="fixed inset-0 w-full h-full object-cover scale-[1.07] pointer-events-none select-none transition-opacity duration-500"
          aria-hidden="true"
        />
      )}

      {/* Subtle atmospheric vignette for comfortable foreground legibility */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: theme.isDark
            ? 'radial-gradient(circle at 50% 44%, rgba(12, 28, 36, 0.14) 0%, rgba(10, 20, 28, 0.46) 100%)'
            : 'radial-gradient(circle at 50% 44%, rgba(255, 255, 245, 0.06) 0%, rgba(26, 48, 36, 0.28) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top Bar: Clean 3-zone header */}
      <header
        className="relative z-20 shrink-0 w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8 backdrop-blur-md"
        style={{
          backgroundColor: theme.surfaceBg,
          borderBottom: `1px solid ${theme.borderColor}`,
        }}
      >
        {/* Zone 1: Brand wordmark */}
        <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0">
          My Little Pond
        </h1>

        {/* Zone 2: Clean unboxed numeric score & dragonfly currency counters */}
        <div className="flex items-center gap-3 sm:gap-5 text-sm sm:text-[15px] min-w-0">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium hidden sm:inline" style={{ color: theme.textMuted }}>
              Score
            </span>
            <span className="font-bold tabular-nums">{snapshot.score.toLocaleString()}</span>
          </div>

          <span aria-hidden="true" className="hidden sm:inline opacity-35">·</span>

          <div className="hidden sm:flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Best
            </span>
            <span className="font-semibold tabular-nums">{displayBest.toLocaleString()}</span>
          </div>

          <span aria-hidden="true" className="opacity-35">·</span>

          <div
            className="flex items-center gap-1.5 whitespace-nowrap font-bold tabular-nums"
            title="Dragonflies collected"
          >
            <DragonflyIcon className="w-5 h-5 shrink-0" />
            <span>{save.dragonflies.toLocaleString()}</span>
          </div>
        </div>

        {/* Zone 3: Primary functional controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={save.muted ? 'Unmute sound' : 'Mute sound'}
            className="w-9 h-9 flex items-center justify-center rounded-xl transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 cursor-pointer"
          >
            {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {phase === 'PLAYING' || phase === 'PAUSED' ? (
            <>
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="w-9 h-9 flex items-center justify-center rounded-xl transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 cursor-pointer"
              >
                {phase === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleStartGame}
                aria-label="Restart game"
                className="w-9 h-9 flex items-center justify-center rounded-xl transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            aria-label="Open pond guide and tools"
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Play Area */}
      <main className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-3 sm:px-6 py-3 sm:py-5 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
          {/* Center Pond Arena */}
          <div className="relative flex flex-col items-center justify-center gap-2.5 w-full">
            {/* Compact Next preview + active tool hint strip floating cleanly above pond on mobile/desktop */}
            {phase === 'PLAYING' && (
              <div className="w-full max-w-[450px] flex items-center justify-between gap-3 px-1">
                {activeToolDef ? (
                  <div
                    className="flex-1 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium backdrop-blur-md shadow-sm"
                    style={{
                      backgroundColor: theme.accentBg,
                      color: theme.accentText,
                    }}
                  >
                    <span className="truncate">
                      {activeToolDef.id === 'net'
                        ? 'Tap any frog or egg to scoop it out'
                        : 'Tap any critter to grow it one stage'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTool(null)}
                      className="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      className="flex items-center gap-2 rounded-xl px-3 py-1.5 backdrop-blur-md shadow-sm text-xs"
                      style={{
                        backgroundColor: theme.surfaceBg,
                        border: `1px solid ${theme.borderColor}`,
                      }}
                    >
                      <span className="font-medium" style={{ color: theme.textMuted }}>
                        Next
                      </span>
                      <StageBadge stage={snapshot.nextStage} size={28} />
                      <span className="font-semibold whitespace-nowrap">
                        {nextStageDef.shortLabel}
                      </span>
                    </div>

                    <div
                      className="text-xs font-medium px-3 py-1.5 rounded-xl backdrop-blur-md shadow-sm whitespace-nowrap"
                      style={{
                        backgroundColor: theme.surfaceBg,
                        border: `1px solid ${theme.borderColor}`,
                        color: theme.textMuted,
                      }}
                    >
                      {snapshot.comboCount >= 2
                        ? `${snapshot.comboCount}x Chain`
                        : 'Tap passing dragonflies'}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Pond Basin Canvas Container */}
            <div className="relative w-full max-w-[440px] lg:max-w-[475px] max-h-[calc(100dvh-146px)] flex items-center justify-center">
              <PondCanvas
                phase={phase}
                theme={theme}
                activeTool={activeTool}
                onConsumeTool={handleConsumeTool}
                onCancelTool={() => setActiveTool(null)}
                onSnapshot={handleSnapshot}
                onEarnDragonflies={handleEarnDragonflies}
                onDiscoverStage={handleDiscoverStage}
                onGameOver={handleGameOver}
                resetCounter={resetCounter}
                shakeCounter={shakeCounter}
              />

              {/* Title Screen Card hovering gently over the live rippling pond */}
              {phase === 'TITLE_MENU' && (
                <div className="absolute inset-0 flex items-center justify-center p-5">
                  <div
                    className="animate-pond-pop w-full max-w-[330px] rounded-2xl p-6 text-center backdrop-blur-md shadow-2xl flex flex-col items-center gap-4"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      border: `1px solid ${theme.borderColor}`,
                    }}
                  >
                    <div className="flex items-center justify-center gap-1 animate-pond-float">
                      <StageBadge stage={0} size={34} />
                      <StageBadge stage={3} size={40} />
                      <StageBadge stage={6} size={46} />
                      <StageBadge stage={8} size={56} />
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="font-display text-3xl font-semibold leading-tight text-balance">
                        My Little Pond
                      </h2>
                      <p className="text-sm leading-relaxed" style={{ color: theme.textMuted }}>
                        Drop and merge frog eggs through tadpole stages into Lotus Bullfrogs. Catch passing dragonflies along the way.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartGame}
                      className="w-full py-3 px-6 rounded-xl text-sm font-semibold shadow-sm transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: theme.accentBg,
                        color: theme.accentText,
                      }}
                    >
                      Play
                    </button>

                    {save.bestScore > 0 && (
                      <div
                        className="flex items-center justify-center gap-3 text-xs tabular-nums"
                        style={{ color: theme.textMuted }}
                      >
                        <span>Best {save.bestScore.toLocaleString()}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1">
                          {save.dragonflies.toLocaleString()}
                          <DragonflyIcon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Pause Overlay */}
              {phase === 'PAUSED' && (
                <div className="absolute inset-0 flex items-center justify-center p-5 bg-black/15 rounded-3xl">
                  <div
                    className="animate-pond-pop w-full max-w-[270px] rounded-2xl p-6 text-center backdrop-blur-md shadow-2xl flex flex-col gap-3"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      border: `1px solid ${theme.borderColor}`,
                    }}
                  >
                    <h2 className="font-display text-2xl font-semibold">Paused</h2>
                    <button
                      type="button"
                      onClick={() => setPhase('PLAYING')}
                      className="w-full py-2.5 px-5 rounded-xl text-sm font-semibold transition-transform hover:scale-[1.02] whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: theme.accentBg,
                        color: theme.accentText,
                      }}
                    >
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={handleStartGame}
                      className="w-full py-2.5 px-5 rounded-xl text-sm font-medium transition-colors hover:bg-black/5 whitespace-nowrap cursor-pointer"
                    >
                      Restart Pond
                    </button>
                  </div>
                </div>
              )}

              {/* Game Over Summary Modal */}
              {phase === 'GAME_OVER' && (
                <div className="absolute inset-0 flex items-center justify-center p-5 bg-black/20 rounded-3xl">
                  <div
                    className="animate-pond-pop w-full max-w-[320px] rounded-2xl p-6 text-center backdrop-blur-md shadow-2xl flex flex-col items-center gap-4"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      border: `1px solid ${theme.borderColor}`,
                    }}
                  >
                    <StageBadge stage={lastRunSummary.highestStage} size={64} />

                    <div className="space-y-1">
                      <h2 className="font-display text-2xl font-semibold">Pond Full</h2>
                      <p className="text-xs" style={{ color: theme.textMuted }}>
                        {lastRunSummary.isNewBest
                          ? 'New best score achieved'
                          : `Highest stage: ${FROG_STAGES[lastRunSummary.highestStage]?.name ?? 'Egg'}`}
                      </p>
                    </div>

                    <div
                      className="w-full grid grid-cols-3 gap-2 py-3 border-y text-center"
                      style={{ borderColor: theme.borderColor }}
                    >
                      <div>
                        <p className="text-[11px]" style={{ color: theme.textMuted }}>
                          Score
                        </p>
                        <p className="text-base font-bold tabular-nums">
                          {lastRunSummary.score.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px]" style={{ color: theme.textMuted }}>
                          Merges
                        </p>
                        <p className="text-base font-bold tabular-nums">
                          {lastRunSummary.merges}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px]" style={{ color: theme.textMuted }}>
                          Earned
                        </p>
                        <p className="text-base font-bold tabular-nums flex items-center justify-center gap-1">
                          +{lastRunSummary.dragonflies}
                          <DragonflyIcon className="w-4 h-4" />
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartGame}
                      className="w-full py-3 px-6 rounded-xl text-sm font-semibold shadow-sm transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: theme.accentBg,
                        color: theme.accentText,
                      }}
                    >
                      Play Again
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Desktop Right Companion Panel */}
          <div className="hidden lg:block">
            <PondSidebar
              theme={theme}
              dragonflies={save.dragonflies}
              discoveredStages={save.discoveredStages}
              unlockedThemes={save.unlockedThemes}
              activeTool={activeTool}
              onActivateTool={handleActivateTool}
              onSelectOrUnlockTheme={handleSelectOrUnlockTheme}
              disabled={phase !== 'PLAYING'}
            />
          </div>
        </div>
      </main>

      {/* Mobile Slide-Over Drawer for Growth Cycle, Tools & Scenes */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex justify-end"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="w-full max-w-[320px] h-full overflow-y-auto p-4 flex flex-col gap-3 shadow-2xl"
            style={{
              backgroundColor: theme.isDark ? '#13222C' : '#F4F8F0',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="font-display text-lg font-semibold">Pond Guide</span>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close pond guide"
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-black/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <PondSidebar
              theme={theme}
              dragonflies={save.dragonflies}
              discoveredStages={save.discoveredStages}
              unlockedThemes={save.unlockedThemes}
              activeTool={activeTool}
              onActivateTool={handleActivateTool}
              onSelectOrUnlockTheme={handleSelectOrUnlockTheme}
              disabled={phase !== 'PLAYING'}
            />
          </div>
        </div>
      )}
    </div>
  );
}
