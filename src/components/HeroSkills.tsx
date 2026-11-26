import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import type { SysIcon } from '../data/types';
import { SysIconSvg } from './SysIcons';

/**
 * Hero visual: skills as bubbles on five orbits around an "AI × Data" core.
 * Bubbles sit at fixed, non-overlapping spots (a small layout pass slides them apart along
 * their ring). Motion comes from data sparks flowing round the rings, flowing dashes,
 * a highlight that walks outward ring by ring, bobbing bubbles and a pulsing core.
 */

interface Skill {
  label: string;
  icon: SysIcon;
}
interface Ring {
  name: string;
  color: string;
  /** radius as % of the square stage */
  r: number;
  skills: Skill[];
}

const RINGS: Ring[] = [
  {
    name: 'AI & LLM agents',
    color: 'var(--accent-2)',
    r: 15,
    skills: [
      { label: 'LLM agents', icon: 'bot' },
      { label: 'LangChain', icon: 'gitBranch' },
      { label: 'RAG', icon: 'search' },
      { label: 'MCP', icon: 'network' },
    ],
  },
  {
    name: 'Data science',
    color: 'var(--k-ai)',
    r: 22.5,
    skills: [
      { label: 'Machine learning', icon: 'sparkles' },
      { label: 'Anomaly detection', icon: 'gauge' },
      { label: 'NLP', icon: 'file' },
      { label: 'Google ADK', icon: 'cpu' },
      { label: 'AML analytics', icon: 'shield' },
    ],
  },
  {
    name: 'Data engineering & big data',
    color: 'var(--accent)',
    r: 30,
    skills: [
      { label: 'PySpark', icon: 'zap' },
      { label: 'Snowflake', icon: 'database' },
      { label: 'Airflow', icon: 'clock' },
      { label: 'Kafka', icon: 'inbox' },
      { label: 'Hadoop · Hive', icon: 'server' },
      { label: 'Snowpark', icon: 'layers' },
      { label: 'SQL', icon: 'code' },
    ],
  },
  {
    name: 'Cloud & DevOps',
    color: 'var(--accent-3)',
    r: 37.5,
    skills: [
      { label: 'AWS', icon: 'cloud' },
      { label: 'EKS', icon: 'network' },
      { label: 'Kubernetes', icon: 'box' },
      { label: 'Docker', icon: 'box' },
      { label: 'Terraform', icon: 'layers' },
      { label: 'CI/CD', icon: 'gitBranch' },
      { label: 'OpenShift', icon: 'server' },
      { label: 'Vault', icon: 'lock' },
    ],
  },
  {
    name: 'IoT & web',
    color: 'var(--k-ingest)',
    r: 45,
    skills: [
      { label: 'IoT', icon: 'factory' },
      { label: 'SCADA · OPC UA', icon: 'cpu' },
      { label: 'MQTT', icon: 'activity' },
      { label: 'Edge computing', icon: 'zap' },
      { label: 'React', icon: 'code' },
      { label: 'FastAPI', icon: 'server' },
      { label: 'Streamlit', icon: 'monitor' },
      { label: 'Web apps', icon: 'globe' },
      { label: 'Python', icon: 'code' },
    ],
  },
];

const BUBBLE_H = 34;
const bubbleW = (label: string) => label.length * 6.7 + 46;
const CORE = 50; // px radius kept clear around the centre

interface Placed {
  ring: number;
  idx: number;
  skill: Skill;
  a: number;
  x: number;
  y: number;
}

/** Spread bubbles evenly on their rings, then slide overlapping ones apart along the ring. */
function layout(size: number): Placed[] {
  const half = size / 2;
  const items = RINGS.flatMap((ring, ri) =>
    ring.skills.map((skill, si) => ({ ring: ri, idx: si, skill, w: bubbleW(skill.label), a: (2 * Math.PI * si) / ring.skills.length - Math.PI / 2 + ri * 0.62 })),
  );
  const rad = (ri: number) => (RINGS[ri].r / 100) * size;
  const pos = (it: (typeof items)[number]) => ({ x: half + rad(it.ring) * Math.cos(it.a), y: half + rad(it.ring) * Math.sin(it.a) });

  for (let iter = 0; iter < 260; iter++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const A = items[i];
        const B = items[j];
        const pa = pos(A);
        const pb = pos(B);
        const ox = (A.w + B.w) / 2 + 8 - Math.abs(pa.x - pb.x);
        const oy = BUBBLE_H + 8 - Math.abs(pa.y - pb.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const push = Math.min(ox, oy) * 0.5;
        // move each along its own ring, away from the other
        for (const [P, me, other] of [
          [A, pa, pb],
          [B, pb, pa],
        ] as const) {
          const tx = -Math.sin(P.a);
          const ty = Math.cos(P.a);
          const s = (me.x - other.x) * tx + (me.y - other.y) * ty >= 0 ? 1 : -1;
          P.a += (s * push) / rad(P.ring);
        }
      }
    }
    if (!moved) break;
  }
  return items.map(it => ({ ring: it.ring, idx: it.idx, skill: it.skill, a: it.a, ...pos(it) }));
}

export default function HeroSkills() {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  const [lit, setLit] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setSize(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setSize(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // walk a highlight outward, ring by ring
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => !document.hidden && setLit(l => (l + 1) % RINGS.length), 2200);
    return () => window.clearInterval(t);
  }, [reduce]);

  const placed = useMemo(() => (size > 0 ? layout(size) : []), [size]);

  return (
    <div ref={ref} className="hero-orbit relative aspect-square w-full" aria-hidden="true">
      {/* rings, flowing dashes and sparks */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <radialGradient id="core-glow">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.32" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={50} cy={50} r={11} fill="url(#core-glow)" />
        {RINGS.map((ring, i) => {
          const on = i === lit;
          const d = `M${50 - ring.r},50 a${ring.r},${ring.r} 0 1,${i % 2} ${ring.r * 2},0 a${ring.r},${ring.r} 0 1,${i % 2} ${-ring.r * 2},0`;
          return (
            <g key={ring.name}>
              <m.circle
                cx={50}
                cy={50}
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeOpacity={on ? 0.85 : 0.35}
                strokeWidth={on ? 0.32 : 0.18}
                strokeDasharray="0.6 1.2"
                className="hero-dash"
                initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 + i * 0.12, duration: 0.8, ease: 'easeOut' }}
                style={{ transformOrigin: '50px 50px', animationDuration: `${8 + i * 3}s`, transition: 'stroke-opacity .5s, stroke-width .5s' }}
              />
              {!reduce &&
                [0, 1, 2].map(k => (
                  <circle key={k} r={0.7} fill={ring.color} style={{ filter: `drop-shadow(0 0 1.2px ${ring.color})` }}>
                    <animateMotion dur={`${14 + i * 5}s`} begin={`${-k * ((14 + i * 5) / 3)}s`} repeatCount="indefinite" path={d} />
                  </circle>
                ))}
            </g>
          );
        })}
      </svg>

      {/* bubbles at fixed spots */}
      {placed.map(p => {
        const ring = RINGS[p.ring];
        const on = p.ring === lit;
        return (
          <div key={p.skill.label} className="absolute" style={{ left: p.x, top: p.y, transform: 'translate(-50%, -50%)', zIndex: 10 - p.ring }}>
            <m.div
              initial={reduce ? false : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + p.ring * 0.2 + p.idx * 0.05, type: 'spring', stiffness: 260, damping: 18 }}
              className="transition-transform duration-300 hover:scale-110"
            >
              <div
                className="hero-bob flex items-center gap-2 whitespace-nowrap rounded-full border bg-card py-1 pl-1 pr-3 text-[0.76rem] font-medium text-ink"
                style={{
                  borderColor: on ? ring.color : `color-mix(in srgb, ${ring.color} 50%, transparent)`,
                  boxShadow: on ? `0 0 0 3px color-mix(in srgb, ${ring.color} 18%, transparent), 0 10px 28px -10px ${ring.color}` : `0 8px 24px -14px ${ring.color}`,
                  animationDelay: `${(p.idx * 0.7 + p.ring) % 4}s`,
                  transition: 'border-color .5s, box-shadow .5s',
                }}
              >
                <span className="grid h-6 w-6 place-items-center rounded-full" style={{ background: `color-mix(in srgb, ${ring.color} ${on ? 32 : 18}%, transparent)`, color: ring.color, transition: 'background-color .5s' }}>
                  <SysIconSvg name={p.skill.icon} size={13} />
                </span>
                {p.skill.label}
              </div>
            </m.div>
          </div>
        );
      })}

      {/* core */}
      <m.div
        className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
        initial={reduce ? false : { opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        style={{ width: CORE * 2, height: CORE * 2 }}
      >
        {!reduce && <span className="hero-pulse absolute inset-0 rounded-full border border-accent" />}
        {!reduce && <span className="hero-pulse absolute inset-0 rounded-full border border-accent" style={{ animationDelay: '1.4s' }} />}
        <div className="relative grid h-full w-full place-items-center rounded-full border border-accent/60 bg-card text-center shadow-[0_0_50px_-8px_var(--glow)]">
          <div>
            <p className="font-display text-xl font-bold leading-none text-gradient">AI × Data</p>
            <p className="mt-1.5 font-mono text-[0.58rem] uppercase tracking-[0.14em] text-muted">engineering</p>
          </div>
        </div>
      </m.div>
    </div>
  );
}

/** Ring legend, rendered under the orbit. */
export function HeroSkillsLegend() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 font-mono text-[0.68rem] text-muted" aria-label="Skill areas">
      {RINGS.map(r => (
        <li key={r.name} className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: r.color, boxShadow: `0 0 8px ${r.color}` }} />
          {r.name}
        </li>
      ))}
    </ul>
  );
}
