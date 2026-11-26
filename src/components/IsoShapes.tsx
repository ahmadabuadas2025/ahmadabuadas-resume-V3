import type { NodeKind, SysIcon, SysShape } from '../data/types';
import { SysGlyph } from './SysIcons';

/* ── Isometric geometry ─────────────────────────────────────────── */

export const U = 22; // px per ground cell (half the width of a 1-cell rhombus)
export type Pt = { x: number; y: number };
export const P = (c: number, r: number, z = 0): Pt => ({ x: (c - r) * U, y: ((c + r) * U) / 2 - z });

export const SHAPE_H: Record<SysShape, number> = { block: 30, tower: 56, slab: 12, cylinder: 34, docs: 24, crowd: 8, robot: 47, rack: 56, screen: 40, safe: 32, cloud: 34, paper: 44, queue: 15 };
export const kc = (k: NodeKind) => `var(--k-${k})`;


/** Polygon with rounded corners; `rad` per corner or one value for all. */
export function roundPoly(pts: Pt[], rad: number | number[]) {
  const n = pts.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a0 = pts[(i - 1 + n) % n];
    const a1 = pts[(i + 1) % n];
    const R = Array.isArray(rad) ? rad[i] : rad;
    const l0 = Math.hypot(a0.x - p.x, a0.y - p.y);
    const l1 = Math.hypot(a1.x - p.x, a1.y - p.y);
    const r0 = Math.min(R, l0 / 2);
    const r1 = Math.min(R, l1 / 2);
    const s = { x: p.x + ((a0.x - p.x) / l0) * r0, y: p.y + ((a0.y - p.y) / l0) * r0 };
    const e = { x: p.x + ((a1.x - p.x) / l1) * r1, y: p.y + ((a1.y - p.y) / l1) * r1 };
    d += `${i === 0 ? 'M' : 'L'}${s.x.toFixed(1)},${s.y.toFixed(1)} Q${p.x.toFixed(1)},${p.y.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)} `;
  }
  return d + 'Z';
}

export const rhombus = (c: number, r: number, hc: number, hr: number, z = 0) => [P(c - hc, r - hr, z), P(c + hc, r - hr, z), P(c + hc, r + hr, z), P(c - hc, r + hr, z)];

/* ── Faces ──────────────────────────────────────────────────────── */

export interface Tone {
  top: string;
  left: string;
  right: string;
  line: string;
  ink: string;
}
export const tone = (k: NodeKind): Tone => ({
  top: `color-mix(in srgb, ${kc(k)} 40%, var(--card))`,
  left: `color-mix(in srgb, ${kc(k)} 27%, var(--card))`,
  right: `color-mix(in srgb, ${kc(k)} 16%, var(--card))`,
  line: `color-mix(in srgb, ${kc(k)} 45%, var(--text))`,
  ink: `color-mix(in srgb, ${kc(k)} 35%, var(--text))`,
});

export function Block({ c, r, s, h, z = 0, t, rack = false }: { c: number; r: number; s: number; h: number; z?: number; t: Tone; rack?: boolean }) {
  const [Nb, Eb, Sb, Wb] = rhombus(c, r, s / 2, s / 2, z);
  const [Nt, Et, St, Wt] = rhombus(c, r, s / 2, s / 2, z + h);
  const R = 6;
  const sil = roundPoly([Nt, Et, Eb, Sb, Wb, Wt], R);
  void Nb;
  return (
    <g>
      <path d={sil} fill={t.left} />
      <path d={roundPoly([St, Et, Eb, Sb], [0, R, R, R])} fill={t.right} />
      {rack &&
        [0.33, 0.62].map(f => {
          const dz = h * f;
          return (
            <g key={f} stroke={t.line} strokeOpacity={0.35} strokeWidth={1.2}>
              <line x1={Wb.x + 5} y1={Wb.y - dz + 2.5} x2={Sb.x - 4} y2={Sb.y - dz} />
              <line x1={Sb.x + 4} y1={Sb.y - dz} x2={Eb.x - 5} y2={Eb.y - dz + 2.5} />
            </g>
          );
        })}
      <path d={roundPoly([Nt, Et, St, Wt], [R, R, 3, R])} fill={t.top} stroke={t.line} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={sil} fill="none" stroke={t.line} strokeWidth={1.6} strokeLinejoin="round" />
      <line x1={St.x} y1={St.y} x2={Sb.x} y2={Sb.y - 1} stroke={t.line} strokeWidth={1.3} />
    </g>
  );
}

export function Cylinder({ c, r, s, h, t }: { c: number; r: number; s: number; h: number; t: Tone }) {
  const C = P(c, r);
  const rx = (s / 2) * U * Math.SQRT2;
  const ry = rx / 2;
  return (
    <g>
      <path d={`M${C.x - rx},${C.y - h} L${C.x - rx},${C.y} A${rx},${ry} 0 0 0 ${C.x + rx},${C.y} L${C.x + rx},${C.y - h} Z`} fill={t.left} stroke={t.line} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={`M${C.x},${C.y + ry} A${rx},${ry} 0 0 0 ${C.x + rx},${C.y} L${C.x + rx},${C.y - h} L${C.x},${C.y - h} Z`} fill={t.right} opacity={0.7} />
      <path d={`M${C.x - rx},${C.y} A${rx},${ry} 0 0 0 ${C.x + rx},${C.y}`} fill="none" stroke={t.line} strokeWidth={1.6} />
      <ellipse cx={C.x} cy={C.y - h} rx={rx} ry={ry} fill={t.top} stroke={t.line} strokeWidth={1.6} />
      <g transform={`translate(${C.x} ${C.y - h / 2 + 4})`} color={t.ink}>
        <SysGlyph name="database" size={15} strokeWidth={1.6} />
      </g>
    </g>
  );
}

const PEOPLE = ['var(--k-ingest)', 'var(--k-rules)', 'var(--k-ui)', 'var(--k-process)', 'var(--k-output)', 'var(--k-ai)'];

export function Crowd({ c, r, s, t }: { c: number; r: number; s: number; t: Tone }) {
  const per = Math.max(2, Math.round(s * 1.4));
  const pts: { c: number; r: number; i: number }[] = [];
  for (let i = 0; i < per; i++) for (let j = 0; j < per; j++) pts.push({ c: c - s / 2 + (s / per) * (i + 0.5), r: r - s / 2 + (s / per) * (j + 0.5), i: i * per + j });
  pts.sort((a, b) => a.c + a.r - (b.c + b.r));
  const base = { top: 'var(--card)', left: 'color-mix(in srgb, var(--text) 10%, var(--card))', right: 'color-mix(in srgb, var(--text) 5%, var(--card))', line: t.line, ink: t.ink };
  return (
    <g>
      <Block c={c} r={r} s={s + 0.4} h={SHAPE_H.crowd} t={base} />
      {pts.map(p => {
        const q = P(p.c, p.r, SHAPE_H.crowd);
        const col = PEOPLE[(p.i * 7) % PEOPLE.length];
        return (
          <g key={p.i} transform={`translate(${q.x} ${q.y})`}>
            <rect x={-4.2} y={-14} width={8.4} height={14} rx={4.2} fill={`color-mix(in srgb, ${col} 55%, var(--card))`} stroke={t.line} strokeWidth={1.1} />
            <circle cx={0} cy={-18} r={3.6} fill={`color-mix(in srgb, ${col} 30%, var(--card))`} stroke={t.line} strokeWidth={1.1} />
          </g>
        );
      })}
    </g>
  );
}


/* ── Role-specific objects ──────────────────────────────────────── */

/** Place children on a block's front-left face (the plane r = const, running along c). */
const onLeftFace = (p: Pt) => `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) matrix(1 0.5 0 1 0 0)`;

/** Server rack: tall block, unit dividers and blinking status lights. */
export function Rack({ c, r, s, h, t }: { c: number; r: number; s: number; h: number; t: Tone }) {
  const units = 3;
  const W = P(c - s / 2, r + s / 2);
  return (
    <g>
      <Block c={c} r={r} s={s} h={h} t={t} rack />
      <g transform={onLeftFace(W)}>
        {Array.from({ length: units }, (_, k) => {
          const y = -((k + 0.5) * h) / units;
          return (
            <g key={k}>
              <rect x={6} y={y - 2.5} width={s * U * 0.45} height={5} rx={1.5} fill={t.line} fillOpacity={0.18} />
              <circle cx={s * U - 9} cy={y} r={1.9} fill="var(--k-ui)" className="sys-led" style={{ animationDelay: `${k * 0.4}s` }} />
              <circle cx={s * U - 15} cy={y} r={1.9} fill="var(--accent-2)" className="sys-led" style={{ animationDelay: `${0.7 + k * 0.3}s` }} />
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** AI agent: body + head with glowing eyes and an antenna. */
export function Robot({ c, r, s, t, icon }: { c: number; r: number; s: number; t: Tone; icon?: SysIcon }) {
  const bodyH = 24;
  const hs = s * 0.64;
  const headZ = bodyH + 3;
  const headH = 17;
  const face = P(c - hs / 2, r + hs / 2, headZ);
  const top = P(c, r, headZ + headH);
  const chest = P(c - s / 2, r + s / 2, 0);
  return (
    <g>
      <Block c={c} r={r} s={s} h={bodyH} t={t} />
      <Block c={c} r={r} s={s * 0.26} h={3} z={bodyH} t={t} />
      <Block c={c} r={r} s={hs} h={headH} z={headZ} t={t} />
      <g transform={onLeftFace(face)}>
        <rect x={hs * U * 0.16} y={-headH + 4} width={hs * U * 0.68} height={9} rx={4.5} fill="var(--bg)" fillOpacity={0.85} />
        <circle cx={hs * U * 0.36} cy={-headH + 8.5} r={2.3} fill="var(--accent-2)" className="sys-eye" />
        <circle cx={hs * U * 0.64} cy={-headH + 8.5} r={2.3} fill="var(--accent-2)" className="sys-eye" />
      </g>
      <line x1={top.x} y1={top.y} x2={top.x} y2={top.y - 10} stroke={t.line} strokeWidth={1.5} />
      <circle cx={top.x} cy={top.y - 12} r={3} fill="var(--accent-2)" className="sys-led" />
      {icon && (
        <g transform={`${onLeftFace(chest)} translate(${(s * U) / 2} ${-bodyH / 2})`} color={t.ink}>
          <SysGlyph name={icon} size={13} strokeWidth={1.7} />
        </g>
      )}
    </g>
  );
}

/** Dashboard: a standing screen with a live chart on a small base. */
export function Screen({ c, r, s, t }: { c: number; r: number; s: number; t: Tone }) {
  const w = s * U * 0.95;
  const H = 34;
  const o = P(c - s * 0.475, r, 6);
  const ys = [6, 14, 10, 20, 15, 24, 19];
  const pts = [0.08, 0.24, 0.38, 0.52, 0.68, 0.84, 0.94].map((x, i) => `${(x * w).toFixed(1)},${(-8 - ys[i]).toFixed(1)}`).join(' ');
  const bars = [8, 13, 6, 11];
  return (
    <g>
      <Block c={c} r={r} s={s * 0.9} h={6} t={t} />
      <g transform={onLeftFace(o)}>
        <rect x={0} y={-H} width={w} height={H} rx={3} fill={t.top} stroke={t.line} strokeWidth={1.5} />
        <rect x={3} y={-H + 3} width={w - 6} height={H - 6} rx={2} fill="var(--bg)" fillOpacity={0.9} />
        {[0.2, 0.42, 0.64, 0.86].map((x, i) => (
          <rect key={i} x={x * w - 2.5} y={-7 - bars[i]} width={5} height={bars[i]} rx={1} fill={t.line} fillOpacity={0.35} />
        ))}
        <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={1.6} strokeLinejoin="round" className="sys-chart" />
      </g>
    </g>
  );
}

/** Vault / secrets: a safe with a dial and handle on the front. */
export function Safe({ c, r, s, h, t }: { c: number; r: number; s: number; h: number; t: Tone }) {
  const W = P(c - s / 2, r + s / 2);
  const cx = (s * U) / 2 - 4;
  return (
    <g>
      <Block c={c} r={r} s={s} h={h} t={t} />
      <g transform={onLeftFace(W)}>
        <rect x={4} y={-h + 4} width={s * U - 8} height={h - 8} rx={3} fill="none" stroke={t.line} strokeOpacity={0.45} strokeWidth={1.2} />
        <circle cx={cx} cy={-h / 2} r={7} fill={t.top} stroke={t.line} strokeWidth={1.4} />
        <circle cx={cx} cy={-h / 2} r={2} fill={t.line} />
        <g className="sys-dial" style={{ transformOrigin: `${cx}px ${-h / 2}px` }}>
          <line x1={cx} y1={-h / 2} x2={cx} y2={-h / 2 - 6} stroke={t.line} strokeWidth={1.4} />
        </g>
        <line x1={cx + 12} y1={-h / 2 - 5} x2={cx + 12} y2={-h / 2 + 5} stroke={t.line} strokeWidth={2.2} strokeLinecap="round" />
      </g>
    </g>
  );
}

/** External / SaaS service: a puffy cloud. */
export function CloudShape({ c, r, s, t }: { c: number; r: number; s: number; t: Tone }) {
  const b = P(c, r, 14);
  const k = s / 2;
  const puffs = [
    [-15, 4, 11],
    [-3, -6, 15],
    [13, -1, 12],
    [20, 7, 9],
    [3, 8, 11],
    [-10, 9, 9],
  ].map(([x, y, rr]) => ({ x: b.x + x * k, y: b.y + y * k, r: rr * k }));
  return (
    <g>
      {puffs.map((p, i) => (
        <circle key={`s${i}`} cx={p.x} cy={p.y} r={p.r} fill="none" stroke={t.line} strokeWidth={3} />
      ))}
      {puffs.map((p, i) => (
        <circle key={`f${i}`} cx={p.x} cy={p.y} r={p.r} fill={i === 1 ? t.top : t.left} />
      ))}
      <ellipse cx={b.x - 2 * k} cy={b.y - 8 * k} rx={7 * k} ry={3 * k} fill="#fff" fillOpacity={0.25} />
    </g>
  );
}

/** Report / file: an upright sheet with a folded corner and text lines, with a second sheet behind. */
export function Paper({ c, r, s, t }: { c: number; r: number; s: number; t: Tone }) {
  const w = s * U * 0.8;
  const H = 40;
  const widths = [0.9, 0.7, 0.85, 0.5];
  const sheet = (dx: number, dz: number, key: string, front: boolean) => (
    <g key={key} transform={onLeftFace(P(c - s * 0.4 + dx, r, dz))}>
      <path d={`M0,0 L0,${-H} L${w - 10},${-H} L${w},${-H + 10} L${w},0 Z`} fill={front ? 'var(--card)' : t.left} stroke={t.line} strokeWidth={1.4} strokeLinejoin="round" />
      {front && (
        <>
          <path d={`M${w - 10},${-H} L${w - 10},${-H + 10} L${w},${-H + 10}`} fill={t.top} stroke={t.line} strokeWidth={1.2} strokeLinejoin="round" />
          {widths.map((f, i) => (
            <rect key={i} x={6} y={-H + 14 + i * 6} width={(w - 14) * f} height={2.2} rx={1} fill={t.line} fillOpacity={0.4} />
          ))}
        </>
      )}
    </g>
  );
  return (
    <g>
      <path d={roundPoly(rhombus(c, r, s * 0.45, 0.35), 4)} fill={t.left} stroke={t.line} strokeWidth={1.2} />
      {sheet(0.5, 4, 'back', false)}
      {sheet(0, 2, 'front', true)}
    </g>
  );
}

/** Message broker / queue: messages lined up on a tray. */
export function Queue({ c, r, s, t }: { c: number; r: number; s: number; t: Tone }) {
  const n = 4;
  const cube = s * 0.3;
  return (
    <g>
      <Block c={c} r={r} s={s} h={4} t={t} />
      {Array.from({ length: n }, (_, i) => (
        <g key={i} className="sys-msg" style={{ animationDelay: `${i * 0.35}s` }}>
          <Block c={c - s / 2 + cube / 2 + 0.15 + i * ((s - cube - 0.3) / (n - 1))} r={r} s={cube} h={11} z={4} t={t} />
        </g>
      ))}
    </g>
  );
}
