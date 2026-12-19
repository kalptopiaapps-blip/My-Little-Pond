import { SaveData } from './types';

const STORAGE_KEY = 'my_little_pond_save_v1';

const DEFAULT_SAVE: SaveData = {
  bestScore: 0,
  dragonflies: 30,
  totalDragonfliesEarned: 30,
  totalMerges: 0,
  discoveredStages: [0, 1],
  unlockedThemes: ['morning'],
  activeTheme: 'morning',
  muted: false,
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      dragonflies: typeof parsed.dragonflies === 'number' ? Math.max(0, Math.floor(parsed.dragonflies)) : 30,
      totalDragonfliesEarned:
        typeof parsed.totalDragonfliesEarned === 'number'
          ? Math.max(0, Math.floor(parsed.totalDragonfliesEarned))
          : 30,
      totalMerges: typeof parsed.totalMerges === 'number' ? Math.max(0, Math.floor(parsed.totalMerges)) : 0,
      discoveredStages: Array.isArray(parsed.discoveredStages)
        ? Array.from(new Set([0, ...parsed.discoveredStages.filter((n) => typeof n === 'number')]))
        : [0, 1],
      unlockedThemes: Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
        ? Array.from(new Set(['morning', ...parsed.unlockedThemes]))
        : ['morning'],
      activeTheme:
        parsed.activeTheme === 'sunset' || parsed.activeTheme === 'moonlit'
          ? parsed.activeTheme
          : 'morning',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}
