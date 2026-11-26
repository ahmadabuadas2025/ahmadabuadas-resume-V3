import { useCallback, useEffect, useState } from 'react';

/** Obsidian is the default. The others stay selectable from the header. */
export const THEMES = [
  { id: 'obsidian', label: 'Obsidian', note: 'Black · electric cyan', bg: '#050608', swatch: ['#00e5ff', '#ffc53d', '#b388ff'] },
  { id: 'midnight', label: 'Midnight', note: 'Navy · teal · amber', bg: '#0b1020', swatch: ['#2dd4bf', '#f5b544', '#818cf8'] },
  { id: 'aurora', label: 'Aurora', note: 'Violet · pink · gold', bg: '#0c0a1d', swatch: ['#f472b6', '#fcd34d', '#818cf8'] },
  { id: 'daylight', label: 'Daylight', note: 'Light · teal · indigo', bg: '#f5f6fb', swatch: ['#0d8076', '#a8680f', '#4f46e5'] },
  { id: 'studio', label: 'Studio', note: 'Light page · dark hero & diagrams', bg: '#0e1016', tile: 'linear-gradient(135deg, #f3f1ec 50%, #0e1016 50%)', swatch: ['#3b5bdb', '#c2410c', '#7c3aed'] },
  { id: 'contrast', label: 'Contrast', note: 'Light page · dark cards', bg: '#eef1f5', tile: 'linear-gradient(135deg, #eef1f5 50%, #0b1020 50%)', swatch: ['#0f766e', '#b45309', '#4338ca'] },
] as const;

export type Theme = (typeof THEMES)[number]['id'];

const isTheme = (t: string | null): t is Theme => THEMES.some(x => x.id === t);

function current(): Theme {
  const t = document.documentElement.getAttribute('data-theme');
  return isTheme(t) ? t : 'obsidian';
}

/** Theme is bootstrapped in index.html (no flash); this hook switches and persists it. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(current);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES.find(t => t.id === theme)!.bg);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* storage blocked: theme still works for this visit */
    }
  }, [theme]);

  const setTheme = useCallback((t: Theme) => setThemeState(t), []);
  return { theme, setTheme };
}

/** Reads a CSS custom property from :root. */
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
