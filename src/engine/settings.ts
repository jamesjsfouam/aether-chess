import type { BoardThemeId } from './types';

export interface UserSettings {
  hudVolume: number;
  autoArena: boolean;
  sfxVolume: number;
  musicVolume: number;
  sfxMuted: boolean;
  musicMuted: boolean;
  musicTrack: 'tactical' | 'arcade';
  boardTheme: BoardThemeId;
  showCoordinates: boolean;
  showComicPops: boolean;
  enableScreenShake: boolean;
  animationSpeed: 'normal' | 'fast';
  pieceStyle2D: 'faction_svg' | 'staunton_svg';
  graphicsQuality: 'ultra' | 'high' | 'medium' | 'power_saver';
  colorblindMode: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  sfxVolume: 0.8,
  hudVolume: 0.55,
  autoArena: false,
  musicVolume: 0.25,
  sfxMuted: false,
  musicMuted: false,
  musicTrack: 'tactical',
  boardTheme: 'tournament',
  showCoordinates: true,
  showComicPops: true,
  enableScreenShake: true,
  animationSpeed: 'normal',
  pieceStyle2D: 'faction_svg',
  graphicsQuality: 'high',
  colorblindMode: false,
};

const STORAGE_KEY = 'aether_chess_settings_v1';

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings> & { pieceStyle2D?: string };
    const validStyle: UserSettings['pieceStyle2D'] =
      parsed.pieceStyle2D === 'staunton_svg' ? 'staunton_svg' : 'faction_svg';
    return { ...DEFAULT_SETTINGS, ...parsed, pieceStyle2D: validStyle };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
