import type { NodeKind, SysIcon } from '../data/types';

/** Line icons on a 24×24 grid, drawn with the current stroke colour. */
const PATHS: Record<SysIcon, string[]> = {
  database: ['M4 5a8 3 0 1 0 16 0a8 3 0 1 0 -16 0', 'M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5', 'M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'],
  server: ['M5 3h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M5 14h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z', 'M7 6.5h.01M7 17.5h.01'],
  zap: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  globe: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M3 12h18', 'M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z'],
  users: ['M5.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0', 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.5a3.5 3.5 0 0 1 0 7', 'M18 14a6.5 6.5 0 0 1 3.5 6'],
  card: ['M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M2 10h20', 'M6 15h4'],
  id: ['M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M5.8 11a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0', 'M5 16.5a3.2 3.2 0 0 1 6 0', 'M14 10h5M14 14h4'],
  layers: ['M12 2 2 7l10 5 10-5-10-5z', 'M2 12l10 5 10-5', 'M2 17l10 5 10-5'],
  clock: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 7v5l3 2'],
  checks: ['M3 6l1.5 1.5L7 5', 'M3 12l1.5 1.5L7 11', 'M3 18l1.5 1.5L7 17', 'M11 6h10M11 12h10M11 18h10'],
  activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  network: ['M9.5 5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M2.5 19a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M16.5 19a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M10.8 7.2 6.2 16.8M13.2 7.2l4.6 9.6M7.5 19h9'],
  merge: ['M3.5 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M3.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M15.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M6 8.5v7', 'M8 7.5c2 3 4.5 4.5 7.5 4.5'],
  gauge: ['M3.5 18a9 9 0 1 1 17 0', 'M12 14l4.5-4.5', 'M10.6 14a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.9 1.9 0 0 0 3.4 0'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8M8 17h6'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  cpu: ['M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z', 'M9.5 9.5h5v5h-5z', 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4'],
  sparkles: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', 'M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z'],
  cloud: ['M17.5 19H8a5 5 0 1 1 1-9.9A6 6 0 0 1 20 11a4 4 0 0 1-2.5 8z'],
  code: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
  monitor: ['M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M8 21h8M12 17v4'],
  bot: ['M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z', 'M12 8V4', 'M11 3a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M9 13v2M15 13v2'],
  chart: ['M3 3v18h18', 'M7 15l4-4 3 3 5-6'],
  lock: ['M6 11h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z'],
  box: ['M21 8 12 3 3 8v8l9 5 9-5z', 'M3 8l9 5 9-5', 'M12 13v8'],
  search: ['M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', 'M21 21l-4.3-4.3'],
  factory: ['M2 20V9l6 4V9l6 4V4h4l2 16z', 'M2 20h20'],
  phone: ['M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M11 18h2'],
  wrench: ['M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L4 12l8-8z'],
  gitBranch: ['M6 3v12', 'M3.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M15.5 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M18 8.5a9 9 0 0 1-9 9'],
};

export const KIND_ICON: Record<NodeKind, SysIcon> = {
  source: 'globe',
  ingest: 'inbox',
  process: 'layers',
  store: 'database',
  ai: 'sparkles',
  rules: 'checks',
  output: 'chart',
  ui: 'monitor',
  infra: 'cloud',
};

/** SVG group, centred on (0,0), `size` px wide. */
export function SysGlyph({ name, size = 18, strokeWidth = 1.9 }: { name: SysIcon; size?: number; strokeWidth?: number }) {
  const k = size / 24;
  return (
    <g transform={`scale(${k}) translate(-12 -12)`} fill="none" stroke="currentColor" strokeWidth={strokeWidth / k} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name].map((d, i) => (
        <path key={i} d={d} vectorEffect="non-scaling-stroke" style={{ strokeWidth }} />
      ))}
    </g>
  );
}

/** Same icon as a standalone inline SVG, for HTML chips. */
export function SysIconSvg({ name, size = 14 }: { name: SysIcon; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
