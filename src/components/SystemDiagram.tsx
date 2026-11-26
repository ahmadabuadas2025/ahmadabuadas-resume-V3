import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, m, useInView, useReducedMotion } from 'framer-motion';
import type { ArchNode, Architecture, SysFlow, SysObject, SysShape, SystemScene } from '../data/types';
import { KIND_LABEL } from './ArchitectureDiagram';
import { KIND_ICON, SysGlyph, SysIconSvg } from './SysIcons';
import { Block, CloudShape, Crowd, Cylinder, P, Paper, Queue, Rack, Robot, SHAPE_H, Safe, Screen, U, kc, rhombus, roundPoly, tone } from './IsoShapes';
import { BRANDS, brandInk, detectBrand, type Brand, type BrandKey } from './brands';

/** Shapes that carry the role icon on their top face. */
const TOP_ICON: SysShape[] = ['block', 'tower', 'slab', 'docs', 'rack'];
const BADGE_LIFT: Partial<Record<SysShape, number>> = { robot: 18, cloud: 4, crowd: 24, paper: 4 };

const STEP_MS = 3600;

function shapeFor(o: SysObject, n: ArchNode): SysShape {
  return o.shape ?? (n.kind === 'store' ? 'cylinder' : 'block');
}

/* ── Scene layout ───────────────────────────────────────────────── */

interface Geo {
  id: string;
  node: ArchNode;
  shape: SysShape;
  c: number;
  r: number;
  s: number;
  h: number;
  /** half extents of the whole object (cluster included), in cells */
  hc: number;
  hr: number;
  parts: { c: number; r: number }[];
  pill: { x: number; y: number; w: number; h: number } | null;
  appear: number;
  logo?: BrandKey;
}

const PILL_H = 23;
function pillWidth(n: ArchNode) {
  return n.label.length * 6.4 + 28;
}

function buildGeo(scene: SystemScene, arch: Architecture, steps: { nodes: string[] }[]): Geo[] {
  const byId = Object.fromEntries(arch.nodes.map(n => [n.id, n]));
  return scene.objects
    .filter(o => byId[o.id])
    .map(o => {
      const node = byId[o.id];
      const shape = shapeFor(o, node);
      const s = o.size ?? (shape === 'cylinder' ? 1.7 : shape === 'crowd' ? 3 : 2);
      const n = Math.max(1, o.count ?? 1);
      const gap = s * 1.12;
      const cols = n >= 4 ? 2 : 1;
      const rows = Math.ceil(n / cols);
      const parts: { c: number; r: number }[] = [];
      for (let i = 0; i < n; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        parts.push({ c: o.at[0] + (col - (cols - 1) / 2) * gap, r: o.at[1] + (row - (rows - 1) / 2) * gap });
      }
      parts.sort((a, b) => a.c + a.r - (b.c + b.r));
      const hc = ((cols - 1) * gap) / 2 + s / 2;
      const hr = ((rows - 1) * gap) / 2 + s / 2;
      const h = SHAPE_H[shape] + (shape === 'docs' ? 0 : 0);
      const [c, r] = o.at;
      const w = pillWidth(node);
      let pill: Geo['pill'] = null;
      const where = o.label ?? 'right';
      if (where === 'below') {
        const S = P(c + hc, r + hr);
        pill = { x: S.x - w / 2, y: S.y + 9, w, h: PILL_H };
      } else if (where === 'above') {
        const N = P(c - hc, r - hr, h + (shape === 'crowd' ? 22 : 0));
        pill = { x: N.x - w / 2, y: N.y - 10 - PILL_H, w, h: PILL_H };
      } else if (where === 'right') {
        const E = P(c + hc, r - hr, h / 2);
        pill = { x: E.x + 10, y: E.y - PILL_H / 2, w, h: PILL_H };
      } else if (where === 'left') {
        const W = P(c - hc, r + hr, h / 2);
        pill = { x: W.x - 10 - w, y: W.y - PILL_H / 2, w, h: PILL_H };
      }
      const first = steps.findIndex(st => st.nodes.includes(o.id));
      const logo: BrandKey | undefined = !scene.rich || o.logo === 'none' ? undefined : o.logo && o.logo in BRANDS ? (o.logo as BrandKey) : detectBrand(node.tech, node.label);
      return { id: o.id, node, shape, c, r, s, h, hc, hr, parts, pill, appear: first < 0 ? 0 : first, logo };
    })
    .sort((a, b) => a.c + a.r - (b.c + b.r));
}

function objBounds(g: Geo) {
  const pts = [...rhombus(g.c, g.r, g.hc, g.hr), ...rhombus(g.c, g.r, g.hc, g.hr, g.h + (g.shape === 'crowd' ? 24 : 6) + (g.logo ? 44 + (BADGE_LIFT[g.shape] ?? 0) : 0))];
  let x0 = Math.min(...pts.map(p => p.x));
  let x1 = Math.max(...pts.map(p => p.x));
  let y0 = Math.min(...pts.map(p => p.y));
  let y1 = Math.max(...pts.map(p => p.y)) + 8;
  if (g.pill) {
    x0 = Math.min(x0, g.pill.x);
    x1 = Math.max(x1, g.pill.x + g.pill.w);
    y0 = Math.min(y0, g.pill.y);
    y1 = Math.max(y1, g.pill.y + g.pill.h);
  }
  return { x0, y0, x1, y1 };
}

/** Flow from a to b, trimmed to the footprints, drawn a little above the ground. */
function flowPath(a: Geo, b: Geo) {
  const dc = b.c - a.c;
  const dr = b.r - a.r;
  const len = Math.hypot(dc, dr) || 1;
  const trim = (g: Geo) => Math.min(Math.abs(dc) > 1e-6 ? g.hc / Math.abs(dc / len) : Infinity, Math.abs(dr) > 1e-6 ? g.hr / Math.abs(dr / len) : Infinity) + 0.45;
  const ta = trim(a) / len;
  const tb = 1 - trim(b) / len;
  const z = 9;
  const s = P(a.c + dc * ta, a.r + dr * ta, z);
  const e = P(a.c + dc * tb, a.r + dr * tb, z);
  return { d: `M${s.x.toFixed(1)},${s.y.toFixed(1)} L${e.x.toFixed(1)},${e.y.toFixed(1)}`, mx: (s.x + e.x) / 2, my: (s.y + e.y) / 2, ok: tb > ta };
}

/* ── Component ──────────────────────────────────────────────────── */

interface Props {
  arch: Architecture;
  scene: SystemScene;
  title: string;
}

export default function SystemDiagram({ arch, scene, title }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const inView = useInView(wrapRef, { once: false, margin: '0px 0px -20% 0px' });
  const seen = useInView(wrapRef, { once: true, margin: '0px 0px -20% 0px' });
  const reduce = useReducedMotion() ?? false;
  const uid = title.replace(/\W/g, '');

  const steps = useMemo(
    () =>
      (arch.steps ??
        arch.lanes.map(l => {
          const ns = arch.nodes.filter(n => n.lane === l.id);
          return { nodes: ns.map(n => n.id), caption: `${l.label}: ${ns.map(n => n.label).join(', ')}.`, short: l.label };
        })).map((s, i) => ({ ...s, short: s.short ?? arch.lanes.find(l => l.id === arch.nodes.find(n => n.id === s.nodes[0])?.lane)?.label ?? `Step ${i + 1}` })),
    [arch],
  );
  const RECAP = steps.length;

  const [step, setStep] = useState(reduce ? RECAP : 0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Start the lesson the first time it scrolls into view
  useEffect(() => {
    if (seen && !reduce) setPlaying(true);
  }, [seen, reduce]);

  useEffect(() => {
    if (!playing || !inView || step >= RECAP) return;
    const t = window.setTimeout(() => setStep(s => s + 1), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, inView, step, RECAP]);

  useEffect(() => {
    if (step >= RECAP) setPlaying(false);
  }, [step, RECAP]);

  const geo = useMemo(() => buildGeo(scene, arch, steps), [scene, arch, steps]);
  const gById = useMemo(() => Object.fromEntries(geo.map(g => [g.id, g])), [geo]);
  const flows: SysFlow[] = useMemo(() => (scene.flows ?? arch.edges).filter(f => gById[f.from] && gById[f.to]), [scene, arch, gById]);

  const bounds = useMemo(() => {
    const bs = geo.map(objBounds);
    (scene.zones ?? []).forEach(z => {
      const pts = rhombus((z.from[0] + z.to[0]) / 2, (z.from[1] + z.to[1]) / 2, Math.abs(z.to[0] - z.from[0]) / 2 + 1.2, Math.abs(z.to[1] - z.from[1]) / 2 + 1.2);
      bs.push({ x0: Math.min(...pts.map(p => p.x)), x1: Math.max(...pts.map(p => p.x)), y0: Math.min(...pts.map(p => p.y)), y1: Math.max(...pts.map(p => p.y)) });
    });
    const pad = 22;
    const x0 = Math.min(...bs.map(b => b.x0)) - pad;
    const y0 = Math.min(...bs.map(b => b.y0)) - pad;
    const x1 = Math.max(...bs.map(b => b.x1)) + pad;
    const y1 = Math.max(...bs.map(b => b.y1)) + pad;
    // small scenes keep the same scale as large ones instead of zooming in
    const MIN_W = 900;
    const w = Math.max(x1 - x0, MIN_W);
    return { x: x0 - (w - (x1 - x0)) / 2, y: y0, w, h: y1 - y0 };
  }, [geo, scene.zones]);

  const isRecap = step >= RECAP;
  const visible = (g: Geo) => isRecap || g.appear <= step;

  const focus: Set<string> = useMemo(() => {
    if (selected) {
      const s = new Set([selected]);
      flows.forEach(f => {
        if (f.from === selected) s.add(f.to);
        if (f.to === selected) s.add(f.from);
      });
      return s;
    }
    if (isRecap) return new Set(geo.map(g => g.id));
    return new Set(steps[step].nodes);
  }, [selected, isRecap, geo, steps, step, flows]);

  const flowActive = (f: SysFlow) => {
    if (selected) return f.from === selected || f.to === selected;
    if (isRecap) return true;
    return focus.has(f.to) && visible(gById[f.from]);
  };

  // Camera: phones see a window that pans to the current step.
  const compact = width > 0 && width < 640;
  const view = useMemo(() => {
    if (!compact) return { vw: bounds.w, vh: bounds.h, tx: -bounds.x, ty: -bounds.y, k: 1 };
    const vw = 380;
    const vh = 330;
    const ids = selected || !isRecap ? [...focus] : geo.map(g => g.id);
    const bs = ids.map(id => gById[id]).filter(Boolean).map(objBounds);
    const fb = bs.length
      ? { x0: Math.min(...bs.map(b => b.x0)) - 16, y0: Math.min(...bs.map(b => b.y0)) - 16, x1: Math.max(...bs.map(b => b.x1)) + 16, y1: Math.max(...bs.map(b => b.y1)) + 16 }
      : { x0: bounds.x, y0: bounds.y, x1: bounds.x + bounds.w, y1: bounds.y + bounds.h };
    const k = Math.min(1, vw / (fb.x1 - fb.x0), vh / (fb.y1 - fb.y0));
    const cx = (fb.x0 + fb.x1) / 2;
    const cy = (fb.y0 + fb.y1) / 2;
    return { vw, vh, tx: vw / 2 - cx * k, ty: vh / 2 - cy * k, k };
  }, [compact, bounds, focus, selected, isRecap, geo, gById]);

  const selNode = selected ? gById[selected]?.node : null;
  const show = seen || reduce;

  const go = (i: number) => {
    setSelected(null);
    setPlaying(false);
    setStep(i);
  };
  const replay = () => {
    setSelected(null);
    setStep(0);
    setPlaying(!reduce);
  };
  const toggle = () => {
    if (step >= RECAP) return replay();
    setSelected(null);
    setPlaying(p => !p);
  };
  const pick = (id: string) => {
    setPlaying(false);
    setSelected(s => (s === id ? null : id));
  };
  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(id);
    }
  };

  const kindsPresent = [...new Set(geo.map(g => g.node.kind))];
  const hudTitle = selNode ? KIND_LABEL[selNode.kind] : isRecap ? 'Recap · the whole system' : `Step ${step + 1} · ${steps[step].short}`;

  const hud = (
    <AnimatePresence mode="wait">
      <m.div key={selected ?? `s${step}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }}>
        <p className="flex items-center gap-1.5 border-b border-line pb-1.5 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-ink">
          <SysIconSvg name={selNode ? KIND_ICON[selNode.kind] : 'checks'} size={12} />
          {hudTitle}
        </p>
        {selNode ? (
          <div className="mt-2">
            <p className="text-sm font-semibold text-ink">{selNode.label}</p>
            {selNode.tech && <p className="font-mono text-[0.7rem] text-accent">{selNode.tech}</p>}
            {selNode.detail && <p className="mt-1.5 text-[0.8rem] leading-snug text-muted">{selNode.detail}</p>}
          </div>
        ) : isRecap ? (
          <ul className="mt-2 space-y-1">
            {kindsPresent.map(k => (
              <li key={k} className="flex items-center justify-between gap-4 font-mono text-[0.72rem] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: kc(k) }} aria-hidden="true" />
                  {KIND_LABEL[k]}
                </span>
                <span className="text-ink">{geo.filter(g => g.node.kind === k).length}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-2 space-y-1">
            {steps[step].nodes
              .map(id => gById[id]?.node)
              .filter(Boolean)
              .map(n => (
                <li key={n!.id} className="grid grid-cols-[auto_1fr] gap-x-3 font-mono text-[0.72rem]">
                  <span className="text-ink">{n!.label}</span>
                  <span className="truncate text-right text-muted" title={n!.tech}>
                    {n!.tech}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </m.div>
    </AnimatePresence>
  );

  return (
    <div className="sys overflow-hidden rounded-2xl border border-line bg-surface/60">
      {/* metrics + controls */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap gap-2">
          {scene.metrics?.map(mt => (
            <div key={mt.label} className="rounded-xl border border-line bg-card px-2.5 py-1.5">
              <p className="flex items-center gap-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-faint">
                {mt.icon && <SysIconSvg name={mt.icon} size={11} />}
                {mt.label}
              </p>
              <p className="font-mono text-[0.85rem] font-semibold text-ink">{mt.value}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="chip" onClick={replay}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Replay
          </button>
          <button type="button" className="chip" onClick={toggle} aria-pressed={playing}>
            {playing ? (
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <rect x="1.5" y="1" width="2.4" height="8" rx="0.6" fill="currentColor" />
                <rect x="6.1" y="1" width="2.4" height="8" rx="0.6" fill="currentColor" />
              </svg>
            ) : (
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M1.5 0.8 L9 5 L1.5 9.2Z" fill="currentColor" />
              </svg>
            )}
            {playing ? 'Pause' : 'Play'}
          </button>
        </div>
      </div>

      {/* stage */}
      <div ref={wrapRef} className="sys-stage relative" role="group" aria-label={`${title}: system design diagram. Use the steps below, or select a component for details.`}>
        <svg viewBox={`0 0 ${view.vw} ${view.vh}`} className="block h-auto w-full" style={{ maxHeight: 640 }} preserveAspectRatio="xMidYMid meet">
          <defs>
            <pattern id={`grid-${uid}`} width={U * 2} height={U} patternUnits="userSpaceOnUse" patternTransform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
              <path d={`M0,0 L${U * 2},${U} M0,${U} L${U * 2},0`} stroke="var(--border)" strokeWidth={1} fill="none" />
            </pattern>
            <marker id={`ah-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,1 L9,5 L0,9 Z" fill="var(--text)" />
            </marker>
            <marker id={`ahf-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,1 L9,5 L0,9 Z" fill="var(--faint)" />
            </marker>
          </defs>
          <rect x={-3000} y={-3000} width={view.vw + 6000} height={view.vh + 6000} fill={`url(#grid-${uid})`} />

          <g
            style={{
              transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.k})`,
              transition: reduce ? undefined : 'transform 0.9s cubic-bezier(.2,.7,.2,1)',
            }}
          >
            <g>
              {/* zones */}
              {(scene.zones ?? []).map((z, i) => {
                const [c0, r0] = z.from;
                const [c1, r1] = z.to;
                const pts = [P(c0, r0), P(c1, r0), P(c1, r1), P(c0, r1)];
                // label lies on the ground just outside the front-left edge, reading along c
                const at = P(c0 + 0.4, r1 + 0.75);
                const lit = !isRecap && !selected && geo.some(g => focus.has(g.id) && g.c >= c0 && g.c <= c1 && g.r >= r0 && g.r <= r1);
                return (
                  <m.g key={z.label} initial={reduce ? false : { opacity: 0 }} animate={show ? { opacity: 1 } : {}} transition={{ delay: 0.1 * i, duration: 0.6 }}>
                    <path
                      d={roundPoly(pts, 10)}
                      fill={lit ? 'color-mix(in srgb, var(--accent) 7%, transparent)' : 'color-mix(in srgb, var(--text) 2.5%, transparent)'}
                      stroke={lit ? 'var(--accent)' : 'var(--border-strong)'}
                      strokeWidth={1.4}
                      strokeDasharray="7 6"
                      style={{ transition: 'fill .4s, stroke .4s' }}
                    />
                    <text
                      transform={`translate(${at.x} ${at.y}) matrix(0.894 0.447 -0.894 0.447 0 0)`}
                      className="font-mono"
                      fontSize={10.5}
                      fontWeight={700}
                      letterSpacing="0.22em"
                      fill={lit ? 'var(--accent)' : 'var(--faint)'}
                      style={{ transition: 'fill .4s' }}
                    >
                      {z.label.toUpperCase()}
                    </text>
                  </m.g>
                );
              })}

              {/* objects, back to front */}
              {show &&
                geo.map(g => {
                  if (!visible(g)) return null;
                  const t = tone(g.node.kind);
                  const dim = !focus.has(g.id);
                  const fp = rhombus(g.c, g.r, g.hc + 0.45, g.hr + 0.45);
                  const icon = (geoIconFor(scene, g) ?? KIND_ICON[g.node.kind]);
                  const topZ = g.shape === 'docs' ? 24 : g.h;
                  return (
                    <m.g
                      key={g.id}
                      initial={reduce ? false : { opacity: 0, y: -26 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.05 }}
                    >
                      <g
                        className="sys-obj"
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected === g.id}
                        aria-label={`${g.node.label}${g.node.tech ? `, ${g.node.tech}` : ''}. ${KIND_LABEL[g.node.kind]}.`}
                        onClick={() => pick(g.id)}
                        onKeyDown={e => onKey(e, g.id)}
                        style={{ opacity: dim ? 0.38 : 1, transition: 'opacity .45s' }}
                      >
                        {/* focus ring + shadow */}
                        {!dim && !isRecap && <path className="sys-ring" d={roundPoly(fp, 8)} fill="none" stroke={kc(g.node.kind)} strokeWidth={2} />}
                        <path d={roundPoly(rhombus(g.c + 0.25, g.r + 0.12, g.hc, g.hr), 8)} fill="var(--sys-shadow)" />
                        <path className="sys-hit" d={roundPoly(fp, 8)} fill="transparent" />

                        {g.parts.map((p, i) => {
                          if (g.shape === 'cylinder') return <Cylinder key={i} c={p.c} r={p.r} s={g.s} h={g.h} t={t} />;
                          if (g.shape === 'crowd') return <Crowd key={i} c={p.c} r={p.r} s={g.s} t={t} />;
                          if (g.shape === 'docs')
                            return (
                              <g key={i}>
                                {[0, 9, 18].map(z => (
                                  <Block key={z} c={p.c} r={p.r} s={g.s} h={6} z={z} t={t} />
                                ))}
                              </g>
                            );
                          if (g.shape === 'robot') return <Robot key={i} c={p.c} r={p.r} s={g.s} t={t} icon={icon} />;
                          if (g.shape === 'rack') return <Rack key={i} c={p.c} r={p.r} s={g.s} h={g.h} t={t} />;
                          if (g.shape === 'screen') return <Screen key={i} c={p.c} r={p.r} s={g.s} t={t} />;
                          if (g.shape === 'safe') return <Safe key={i} c={p.c} r={p.r} s={g.s} h={g.h} t={t} />;
                          if (g.shape === 'cloud') return <CloudShape key={i} c={p.c} r={p.r} s={g.s} t={t} />;
                          if (g.shape === 'paper') return <Paper key={i} c={p.c} r={p.r} s={g.s} t={t} />;
                          if (g.shape === 'queue') return <Queue key={i} c={p.c} r={p.r} s={g.s} t={t} />;
                          return <Block key={i} c={p.c} r={p.r} s={g.s} h={g.h} t={t} rack={g.shape === 'tower'} />;
                        })}

                        {/* icon lying on the top face (single objects) */}
                        {g.parts.length === 1 && TOP_ICON.includes(g.shape) && (
                          <g transform={`translate(${P(g.c, g.r, topZ).x} ${P(g.c, g.r, topZ).y}) scale(1 0.62)`} color={t.ink}>
                            <SysGlyph name={icon} size={g.s * 10} strokeWidth={1.8} />
                          </g>
                        )}
                        {g.parts.length > 1 &&
                          TOP_ICON.includes(g.shape) &&
                          g.parts.map((p, i) => (
                            <g key={i} transform={`translate(${P(p.c, p.r, g.h).x} ${P(p.c, p.r, g.h).y}) scale(1 0.62)`} color={t.ink}>
                              <SysGlyph name={icon} size={g.s * 8} strokeWidth={1.6} />
                            </g>
                          ))}

                      </g>
                    </m.g>
                  );
                })}

              {/* flows on top, with travelling requests */}
              {show &&
                flows.map((f, i) => {
                  const a = gById[f.from];
                  const b = gById[f.to];
                  if (!visible(a) || !visible(b)) return null;
                  const p = flowPath(a, b);
                  if (!p.ok) return null;
                  const on = flowActive(f);
                  return (
                    <g key={`${f.from}-${f.to}-${i}`} pointerEvents="none" style={{ opacity: on ? 1 : 0.4, transition: 'opacity .4s' }}>
                      <m.path
                        d={p.d}
                        fill="none"
                        stroke={on ? 'var(--text)' : 'var(--faint)'}
                        strokeWidth={on ? 1.7 : 1.3}
                        strokeDasharray={f.dashed ? '5 5' : undefined}
                        strokeLinecap="round"
                        markerEnd={`url(#${on ? 'ah' : 'ahf'}-${uid})`}
                        initial={reduce || f.dashed ? false : { pathLength: 0 }}
                        animate={f.dashed ? {} : { pathLength: 1 }}
                        transition={{ duration: 0.6, delay: 0.25, ease: 'easeInOut' }}
                      />
                      {on && !reduce && (
                        <g key={`pk-${step}-${selected}`}>
                          {[0, 0.5].map(off => (
                            <circle key={off} r={4} fill="var(--accent-2)" stroke="var(--card)" strokeWidth={1.2} opacity={0}>
                              <animateMotion dur={f.dashed ? '2.6s' : '1.7s'} begin={`${0.6 + off * (f.dashed ? 2.6 : 1.7)}s`} repeatCount="indefinite" path={p.d} />
                              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.85;1" dur={f.dashed ? '2.6s' : '1.7s'} begin={`${0.6 + off * (f.dashed ? 2.6 : 1.7)}s`} repeatCount="indefinite" />
                            </circle>
                          ))}
                        </g>
                      )}
                      {f.label && (
                        <g>
                          <rect x={p.mx - f.label.length * 3.1 - 8} y={p.my - 10} width={f.label.length * 6.2 + 16} height={20} rx={7} fill="var(--card)" stroke="var(--text)" strokeOpacity={0.45} />
                          <text x={p.mx} y={p.my + 3.5} textAnchor="middle" fontSize={9.5} fill="var(--text)" className="font-mono">
                            {f.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

              {/* technology logo badges (under the tags) */}
              {show && geo.map(g => (visible(g) && g.logo ? <g key={`logo-${g.id}`} pointerEvents="none" style={{ opacity: focus.has(g.id) ? 1 : 0.5, transition: 'opacity .45s' }}><LogoBadge g={g} /></g> : null))}

              {/* name tags, always on top */}
              {show &&
                geo.map(g => {
                  if (!visible(g) || !g.pill) return null;
                  const dim = !focus.has(g.id);
                  const sel = selected === g.id;
                  return (
                    <m.g
                      key={`tag-${g.id}`}
                      className="sys-obj"
                      onClick={() => pick(g.id)}
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: dim ? 0.45 : 1 }}
                      transition={{ duration: 0.4, delay: 0.1 }}
                    >
                      <rect x={g.pill.x} y={g.pill.y} width={g.pill.w} height={g.pill.h} rx={8} fill="var(--card)" stroke={sel ? kc(g.node.kind) : 'var(--text)'} strokeOpacity={sel ? 1 : 0.6} strokeWidth={sel ? 2 : 1.3} />
                      <circle cx={g.pill.x + 10} cy={g.pill.y + g.pill.h / 2} r={3} fill={kc(g.node.kind)} />
                      <text x={g.pill.x + 18} y={g.pill.y + g.pill.h / 2 + 4} fontSize={11} fontWeight={650} fill="var(--text)" className="font-sans">
                        {g.node.label}
                      </text>
                    </m.g>
                  );
                })}
            </g>
          </g>
        </svg>

        {/* HUD (desktop) */}
        <div className="pointer-events-auto absolute right-3 top-3 hidden w-64 rounded-xl border-[1.5px] border-ink/60 bg-card/95 px-3.5 py-3 shadow-[3px_3px_0_0_var(--border-strong)] md:block">{hud}</div>

        {/* legend */}
        <div className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-3 font-mono text-[0.66rem] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-card" style={{ background: 'var(--accent-2)' }} aria-hidden="true" />
            request
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="18" height="4" aria-hidden="true">
              <line x1="0" y1="2" x2="18" y2="2" stroke="var(--faint)" strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
            control
          </span>
        </div>
      </div>

      {/* caption (+ HUD on phones) */}
      <div className="border-t border-line px-4 py-3" aria-live="polite">
        <AnimatePresence mode="wait">
          <m.p key={selected ?? `c${step}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed text-ink">
            {selNode ? (
              <>
                <span className="mr-2 font-mono text-xs text-accent">{selNode.label.toUpperCase()}</span>
                {selNode.detail ?? 'Select another component, or press Play to continue.'}
              </>
            ) : isRecap ? (
              <>
                <span className="mr-2 font-mono text-xs text-accent">RECAP</span>
                Every piece together. Tap any component to see what it does.
              </>
            ) : (
              <>
                <span className="mr-2 font-mono text-xs text-accent">
                  STEP {step + 1}/{RECAP}
                </span>
                {steps[step].caption}
              </>
            )}
          </m.p>
        </AnimatePresence>
        <div className="mt-3 rounded-xl border border-line bg-card px-3 py-2.5 md:hidden">{hud}</div>
      </div>

      {/* lesson stepper */}
      <div className="border-t border-line px-3 pb-3 pt-2.5 sm:px-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-ink">How it works</p>
          <p className="font-mono text-[0.66rem] text-faint">
            Step {Math.min(step + 1, RECAP + 1)} of {RECAP + 1}
          </p>
        </div>
        <div className="-mx-1 overflow-x-auto px-1">
          <ol className="relative flex min-w-max justify-between gap-2 sm:min-w-0">
            <span className="absolute left-6 right-6 top-[14px] h-[1.5px] bg-ink/50" aria-hidden="true" />
            {[...steps.map(s => s.short), 'Recap'].map((label, i) => {
              const cur = i === step;
              const done = i < step;
              return (
                <li key={label + i} className="relative flex w-[76px] flex-col items-center sm:w-auto sm:flex-1">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={cur ? 'step' : undefined}
                    aria-label={`Step ${i + 1}: ${label}`}
                    className="grid h-7 w-7 place-items-center rounded-full border-[1.5px] font-mono text-[0.72rem] font-semibold transition-all duration-300"
                    style={{
                      borderColor: 'var(--text)',
                      background: cur ? 'var(--accent)' : done ? 'color-mix(in srgb, var(--accent) 28%, var(--card))' : 'var(--card)',
                      color: cur ? 'var(--accent-ink)' : 'var(--text)',
                      boxShadow: cur ? '0 0 0 4px color-mix(in srgb, var(--accent) 25%, transparent)' : undefined,
                    }}
                  >
                    {i + 1}
                  </button>
                  <span className={`mt-1.5 text-center text-[0.7rem] leading-tight ${cur ? 'font-semibold text-ink' : 'text-muted'}`}>{label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

/** Upright technology logo floating above an object, tethered to it. */
function LogoBadge({ g }: { g: Geo }) {
  const b: Brand = BRANDS[g.logo!];
  const top = P(g.c, g.r, g.h + (BADGE_LIFT[g.shape] ?? 0));
  const cy = top.y - 26;
  const ink = brandInk(b.hex);
  return (
    <g>
      <title>{b.title}</title>
      <line x1={top.x} y1={top.y - 3} x2={top.x} y2={cy + 14} stroke={ink} strokeOpacity={0.5} strokeWidth={1.2} strokeDasharray="2 2.5" />
      <g className="sys-badge" style={{ animationDelay: `${(g.c * 0.37) % 3}s` }}>
        <circle cx={top.x} cy={cy} r={14} fill="var(--card)" stroke={ink} strokeWidth={1.6} />
        <circle cx={top.x} cy={cy} r={18} fill="none" stroke={ink} strokeOpacity={0.18} strokeWidth={4} />
        {b.path ? (
          <path d={b.path} fill={ink} transform={`translate(${top.x - 8} ${cy - 8}) scale(${16 / 24})`} />
        ) : (
          <text x={top.x} y={cy + 3.2} textAnchor="middle" fontSize={b.mono!.length > 2 ? 8.5 : 10} fontWeight={800} fill={ink} className="font-sans">
            {b.mono}
          </text>
        )}
      </g>
    </g>
  );
}

function geoIconFor(scene: SystemScene, g: Geo) {
  return scene.objects.find(o => o.id === g.id)?.icon;
}
