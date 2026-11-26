import type { ArchNode, Architecture, SysIcon, SysObject, SysShape, SystemScene } from '../data/types';

/**
 * Builds an isometric system-design scene from a plain lane/node architecture,
 * so every project gets the 3D style even without a hand-placed `system` block.
 * Lanes become zones along the flow; each node gets a role-specific object.
 */

const LANE_GAP = 7;
const ROW_GAP = 5.2;

const has = (n: ArchNode, re: RegExp) => re.test(`${n.label} ${n.tech ?? ''}`);

function pickShape(n: ArchNode): { shape: SysShape; icon?: SysIcon } {
  if (n.kind === 'ai') return has(n, /agent|llm|claude|gpt|gemini|assistant|copilot|advisor|chat/i) ? { shape: 'robot', icon: 'sparkles' } : { shape: 'block', icon: 'sparkles' };
  if (n.kind === 'store') return has(n, /\.ts|json|content|object|file|markdown|yaml/i) ? { shape: 'paper' } : { shape: 'cylinder' };
  if (n.kind === 'ui') {
    if (has(n, /user|people|team|analyst|investor|customer|visitor|underwriter|owner|reader|audience|human/i)) return { shape: 'crowd' };
    return { shape: 'screen' };
  }
  if (n.kind === 'output') {
    if (has(n, /report|pdf|brief|notice|letter|doc|memo|scorecard|export|email/i)) return { shape: 'paper' };
    if (has(n, /dashboard|chart|viz|map|presenter|console|view/i)) return { shape: 'screen' };
    return { shape: 'block', icon: 'bell' };
  }
  if (n.kind === 'infra') {
    if (has(n, /vault|secret|auth|key/i)) return { shape: 'safe' };
    if (has(n, /cloud|netlify|vercel|aws|hosting|cdn|deploy/i)) return { shape: 'cloud' };
    return { shape: 'rack' };
  }
  if (n.kind === 'ingest') return has(n, /kafka|mqtt|queue|stream|event|webhook/i) ? { shape: 'queue' } : { shape: 'block', icon: 'inbox' };
  if (n.kind === 'source') {
    if (has(n, /file|csv|pdf|document|docs|archive|records|evidence|source/i)) return { shape: 'paper' };
    if (has(n, /api|web|internet|search/i)) return { shape: 'cloud' };
    return { shape: 'block', icon: 'globe' };
  }
  if (n.kind === 'rules') return { shape: 'block', icon: 'checks' };
  return { shape: 'block' };
}

export function autoScene(arch: Architecture): SystemScene {
  const objects: SysObject[] = [];
  const zones: SystemScene['zones'] = [];
  arch.lanes.forEach((lane, li) => {
    const nodes = arch.nodes.filter(n => n.lane === lane.id);
    if (!nodes.length) return;
    const c = li * LANE_GAP;
    const r0 = -((nodes.length - 1) * ROW_GAP) / 2;
    nodes.forEach((n, j) => {
      const { shape, icon } = pickShape(n);
      objects.push({ id: n.id, shape, icon, at: [c, r0 + j * ROW_GAP], size: shape === 'crowd' ? 2.4 : undefined });
    });
    const half = 2.3;
    zones.push({ label: lane.label, from: [c - half, r0 - half], to: [c + half, r0 + (nodes.length - 1) * ROW_GAP + half] });
  });
  return { rich: true, objects, zones };
}
