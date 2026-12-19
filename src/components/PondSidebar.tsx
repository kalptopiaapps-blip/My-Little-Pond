import { useState } from 'react';
import { ArrowUpCircle, Lock, Waves } from 'lucide-react';
import { FROG_STAGES, POND_THEMES, POWER_UPS } from '../game/stages';
import { PondThemeDef, PondThemeId, PowerUpType } from '../game/types';
import { DragonflyIcon } from './DragonflyIcon';
import { StageBadge } from './StageBadge';

interface PondSidebarProps {
  theme: PondThemeDef;
  dragonflies: number;
  discoveredStages: number[];
  unlockedThemes: PondThemeId[];
  activeTool: PowerUpType | null;
  onActivateTool: (tool: PowerUpType) => void;
  onSelectOrUnlockTheme: (themeId: PondThemeId) => void;
  disabled: boolean;
}

export function PondSidebar({
  theme,
  dragonflies,
  discoveredStages,
  unlockedThemes,
  activeTool,
  onActivateTool,
  onSelectOrUnlockTheme,
  disabled,
}: PondSidebarProps) {
  const [selectedStage, setSelectedStage] = useState<number>(8);
  const infoStage = FROG_STAGES[selectedStage] ?? FROG_STAGES[0];
  const isDiscovered = discoveredStages.includes(infoStage.id);

  const renderToolIcon = (id: PowerUpType) => {
    if (id === 'shake') return <Waves className="w-4 h-4 shrink-0" />;
    if (id === 'boost') return <ArrowUpCircle className="w-4 h-4 shrink-0" />;
    // Crisp pond scoop icon using inline SVG since lucide-react uses generic icon set
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 19l6.5-6.5" />
        <ellipse cx="15.5" cy="8.5" rx="4.5" ry="3.5" transform="rotate(-45 15.5 8.5)" />
      </svg>
    );
  };

  return (
    <aside
      className="flex flex-col gap-5 rounded-2xl p-5 backdrop-blur-md shadow-lg transition-colors duration-200"
      style={{
        backgroundColor: theme.surfaceBg,
        border: `1px solid ${theme.borderColor}`,
        color: theme.textPrimary,
      }}
    >
      {/* Section 1: Growth Cycle */}
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold leading-tight">Growth Cycle</h2>
          <span
            className="text-xs font-medium tabular-nums"
            style={{ color: theme.textMuted }}
          >
            {discoveredStages.length}/{FROG_STAGES.length} found
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {FROG_STAGES.map((stage) => {
            const found = discoveredStages.includes(stage.id);
            const active = selectedStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStage(stage.id)}
                className="flex flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                style={{
                  backgroundColor: active
                    ? theme.isDark
                      ? 'rgba(76, 162, 139, 0.22)'
                      : 'rgba(47, 111, 78, 0.12)'
                    : theme.isDark
                      ? 'rgba(255, 255, 255, 0.04)'
                      : 'rgba(42, 74, 52, 0.04)',
                }}
                aria-label={`${found ? stage.name : 'Undiscovered stage'}, stage ${stage.id + 1}`}
              >
                <StageBadge stage={stage.id} size={38} locked={!found} />
                <span
                  className="text-[11px] font-medium leading-tight truncate max-w-full mt-0.5"
                  style={{ color: found ? theme.textPrimary : theme.textMuted }}
                >
                  {found ? stage.shortLabel : `Stage ${stage.id + 1}`}
                </span>
              </button>
            );
          })}
        </div>

        <div
          className="flex items-center justify-between gap-2 pt-2 border-t text-xs"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="min-w-0">
            <p className="font-semibold truncate">
              {isDiscovered ? `${infoStage.id + 1}. ${infoStage.name}` : `Stage ${infoStage.id + 1}`}
            </p>
            <p className="truncate mt-0.5" style={{ color: theme.textMuted }}>
              {isDiscovered ? infoStage.subtitle : 'Merge matching frogs to discover'}
            </p>
          </div>
          {isDiscovered && (
            <span className="flex items-center gap-1 font-semibold tabular-nums shrink-0" style={{ color: theme.textMuted }}>
              +{infoStage.dragonflies}
              <DragonflyIcon className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </section>

      {/* Section 2: Pond Tools */}
      <section
        className="flex flex-col gap-2.5 pt-4 border-t"
        style={{ borderColor: theme.borderColor }}
      >
        <h2 className="font-display text-lg font-semibold leading-tight">Pond Tools</h2>
        <div className="flex flex-col gap-2">
          {POWER_UPS.map((tool) => {
            const isActive = activeTool === tool.id;
            const canAfford = dragonflies >= tool.cost;
            return (
              <button
                key={tool.id}
                type="button"
                disabled={disabled || (!isActive && !canAfford)}
                onClick={() => onActivateTool(tool.id)}
                className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  backgroundColor: isActive
                    ? theme.accentBg
                    : theme.isDark
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'rgba(42, 74, 52, 0.06)',
                  color: isActive ? theme.accentText : theme.textPrimary,
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderToolIcon(tool.id)}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold leading-tight whitespace-nowrap truncate">
                      {isActive ? `Cancel ${tool.label}` : tool.label}
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1 text-xs font-bold tabular-nums shrink-0 whitespace-nowrap">
                  {isActive ? 'Tap pond' : tool.cost}
                  {!isActive && <DragonflyIcon className="w-4 h-4" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Pond Scenes */}
      <section
        className="flex flex-col gap-2.5 pt-4 border-t"
        style={{ borderColor: theme.borderColor }}
      >
        <h2 className="font-display text-lg font-semibold leading-tight">Pond Scenes</h2>
        <div className="flex flex-col gap-1.5">
          {POND_THEMES.map((t) => {
            const unlocked = unlockedThemes.includes(t.id);
            const selected = theme.id === t.id;
            const canAfford = dragonflies >= t.cost;
            return (
              <button
                key={t.id}
                type="button"
                disabled={!unlocked && !canAfford}
                onClick={() => onSelectOrUnlockTheme(t.id)}
                className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  backgroundColor: selected
                    ? theme.isDark
                      ? 'rgba(76, 162, 139, 0.25)'
                      : 'rgba(47, 111, 78, 0.14)'
                    : 'transparent',
                }}
              >
                <span className="flex items-center gap-2 font-medium whitespace-nowrap truncate">
                  {!unlocked && <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />}
                  {t.name}
                </span>
                {selected ? (
                  <span className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                    Active
                  </span>
                ) : unlocked ? (
                  <span className="text-xs" style={{ color: theme.textMuted }}>
                    Switch
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-bold tabular-nums shrink-0">
                    {t.cost}
                    <DragonflyIcon className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
