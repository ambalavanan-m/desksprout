import { ThemeId, UiFontScale } from '../../shared/types';

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const THEME_SURFACE_COLORS: Record<Exclude<ThemeId, 'system'>, { surface: string; isDark: boolean }> = {
  'emerald-dark': { surface: '#121c16', isDark: true },
  'daylight-light': { surface: '#ffffff', isDark: false },
  'ocean-dusk': { surface: '#0f1c2c', isDark: true },
  'sunset-blossom': { surface: '#26161f', isDark: true },
  'midnight-slate': { surface: '#181b24', isDark: true },
  'nordic-frost': { surface: '#eef3f8', isDark: false },
  'solarized-warm': { surface: '#073642', isDark: true },
  'high-contrast': { surface: '#000000', isDark: true },
};

export interface DerivedAccentTokens {
  accent: string;
  accentStrong: string;
  accentHover: string;
  accentTint: string;
  accentInk: string;
  surfaceContrast: number;
  inkContrast: number;
  contrastWarning: string | null;
}

function parseRgb(hex: string): [number, number, number] {
  const clean = hex.slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clampByte = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  return `#${[clampByte(r), clampByte(g), clampByte(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

function mixRgb(
  base: [number, number, number],
  target: [number, number, number],
  amount: number
): [number, number, number] {
  return [
    base[0] + (target[0] - base[0]) * amount,
    base[1] + (target[1] - base[1]) * amount,
    base[2] + (target[2] - base[2]) * amount,
  ];
}

export function getRelativeLuminance(hex: string): number {
  const rgb = parseRgb(hex);
  const linear = rgb.map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function getContrastRatio(firstHex: string, secondHex: string): number {
  const [lighter, darker] = [getRelativeLuminance(firstHex), getRelativeLuminance(secondHex)].sort(
    (a, b) => b - a
  );
  return (lighter + 0.05) / (darker + 0.05);
}

export function deriveAccentTokens(
  accentHex: string,
  effectiveTheme: Exclude<ThemeId, 'system'> = 'emerald-dark'
): DerivedAccentTokens | null {
  if (!HEX_COLOR_REGEX.test(accentHex)) return null;

  const themeMeta = THEME_SURFACE_COLORS[effectiveTheme] ?? THEME_SURFACE_COLORS['emerald-dark'];
  const baseRgb = parseRgb(accentHex);

  const hoverTarget: [number, number, number] = themeMeta.isDark ? [255, 255, 255] : [0, 0, 0];
  const strongRgb = mixRgb(baseRgb, hoverTarget, themeMeta.isDark ? 0.2 : 0.16);
  const hoverRgb = mixRgb(baseRgb, hoverTarget, themeMeta.isDark ? 0.3 : 0.24);
  const accentStrong = toHex(strongRgb[0], strongRgb[1], strongRgb[2]);
  const accentHover = toHex(hoverRgb[0], hoverRgb[1], hoverRgb[2]);
  const accentTint = `rgba(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]}, ${themeMeta.isDark ? 0.2 : 0.14})`;

  const darkInk = '#0b1210';
  const lightInk = '#ffffff';
  const darkInkContrast = getContrastRatio(accentHex, darkInk);
  const lightInkContrast = getContrastRatio(accentHex, lightInk);
  const accentInk = darkInkContrast >= lightInkContrast ? darkInk : lightInk;
  const inkContrast = Math.max(darkInkContrast, lightInkContrast);
  const surfaceContrast = getContrastRatio(accentHex, themeMeta.surface);

  let contrastWarning: string | null = null;
  if (surfaceContrast < 3) {
    contrastWarning = `Low contrast against the current theme surface (${surfaceContrast.toFixed(1)}:1). Choose a brighter or darker accent for better visibility.`;
  } else if (surfaceContrast < 4.5) {
    contrastWarning = `Moderate contrast against the current theme surface (${surfaceContrast.toFixed(1)}:1). Text links may be easier to read at 4.5:1 or higher.`;
  } else if (inkContrast < 4.5) {
    contrastWarning = `Button text contrast is ${inkContrast.toFixed(1)}:1 (recommended: 4.5:1 or higher).`;
  }

  return {
    accent: accentHex.toLowerCase(),
    accentStrong,
    accentHover,
    accentTint,
    accentInk,
    surfaceContrast,
    inkContrast,
    contrastWarning,
  };
}

export function applyAccentTokens(
  root: HTMLElement,
  customAccentColor: string | null,
  effectiveTheme: Exclude<ThemeId, 'system'>
): void {
  const tokens = customAccentColor ? deriveAccentTokens(customAccentColor, effectiveTheme) : null;
  if (!tokens) {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-strong');
    root.style.removeProperty('--accent-hover');
    root.style.removeProperty('--accent-tint');
    root.style.removeProperty('--accent-ink');
    return;
  }
  root.style.setProperty('--accent', tokens.accent);
  root.style.setProperty('--accent-strong', tokens.accentStrong);
  root.style.setProperty('--accent-hover', tokens.accentHover);
  root.style.setProperty('--accent-tint', tokens.accentTint);
  root.style.setProperty('--accent-ink', tokens.accentInk);
}

export function applyFontScale(root: HTMLElement, scale: UiFontScale = 100): void {
  root.style.setProperty('--ui-font-scale', String(scale / 100));
  root.setAttribute('data-font-scale', String(scale));
}

export function applyReducedMotionOverride(root: HTMLElement, reducedMotion: boolean): void {
  root.setAttribute('data-reduced-motion', String(reducedMotion));
}
