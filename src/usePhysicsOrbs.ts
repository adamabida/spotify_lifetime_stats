import { useEffect, useRef, useCallback } from 'react';
import * as d3force from 'd3-force';
import type { AggEntry } from './parser';

export interface OrbNode extends d3force.SimulationNodeDatum {
  id: string;
  entry: AggEntry;
  radius: number;
  color: string;
  glowColor: string;
}

interface UsePhysicsOrbsOptions {
  entries: AggEntry[];
  width: number;
  height: number;
  headerHeight: number;
  onTick: (nodes: OrbNode[]) => void;
}

/** Palette: cycles between electric-blue and mint families */
const PALETTES = [
  // electric blues
  { bg: 'rgba(59,130,246,0.22)',  border: 'rgba(96,165,250,0.55)',  glow: 'rgba(59,130,246,0.5)' },
  { bg: 'rgba(99,102,241,0.22)',  border: 'rgba(129,140,248,0.55)', glow: 'rgba(99,102,241,0.5)' },
  { bg: 'rgba(139,92,246,0.22)',  border: 'rgba(167,139,250,0.55)', glow: 'rgba(139,92,246,0.5)' },
  // mint / teal
  { bg: 'rgba(16,217,160,0.18)',  border: 'rgba(52,235,168,0.55)',  glow: 'rgba(16,217,160,0.5)' },
  { bg: 'rgba(20,184,166,0.20)',  border: 'rgba(45,212,191,0.55)',  glow: 'rgba(20,184,166,0.5)' },
  { bg: 'rgba(6,182,212,0.20)',   border: 'rgba(34,211,238,0.55)',  glow: 'rgba(6,182,212,0.5)'  },
];

function palette(idx: number) { return PALETTES[idx % PALETTES.length]; }

function buildNodes(
  entries: AggEntry[],
  width: number,
  height: number,
  headerHeight: number,
): OrbNode[] {
  const maxMs = entries[0]?.msPlayed ?? 1;
  const minR = 40, maxR = Math.min(width, height - headerHeight) * 0.16;

  return entries.map((entry, i) => {
    const t = entry.msPlayed / maxMs;
    const radius = minR + t * (maxR - minR);
    const pal = palette(i);

    const usableH = height - headerHeight;
    return {
      id: entry.name + i,
      entry,
      radius,
      color: pal.bg,
      glowColor: pal.glow,
      // random start positions inside usable area
      x: headerHeight + Math.random() * (usableH - radius * 2) + radius,
      y: Math.random() * (width - radius * 2) + radius,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
    } as OrbNode;
  });
}

const WALL_BOUNCE_STRENGTH = 0.6;
const BASE_VELOCITY = 0.35;

export function usePhysicsOrbs({
  entries,
  width,
  height,
  headerHeight,
  onTick,
}: UsePhysicsOrbsOptions) {
  const simRef   = useRef<d3force.Simulation<OrbNode, undefined> | null>(null);
  const nodesRef = useRef<OrbNode[]>([]);
  const rafRef   = useRef<number>(0);

  const animate = useCallback(() => {
    const nodes = nodesRef.current;
    const sim   = simRef.current;
    if (!sim) return;

    // wall collisions with bounce
    for (const n of nodes) {
      const r = n.radius;
      const minY = headerHeight + r;
      const maxY = height - r;
      const minX = r;
      const maxX = width - r;

      if (n.x! < minX) { n.x = minX; n.vx = Math.abs(n.vx!) * WALL_BOUNCE_STRENGTH; }
      if (n.x! > maxX) { n.x = maxX; n.vx = -Math.abs(n.vx!) * WALL_BOUNCE_STRENGTH; }
      if (n.y! < minY) { n.y = minY; n.vy = Math.abs(n.vy!) * WALL_BOUNCE_STRENGTH; }
      if (n.y! > maxY) { n.y = maxY; n.vy = -Math.abs(n.vy!) * WALL_BOUNCE_STRENGTH; }

      // maintain minimum velocity (anti-gravity drift)
      const speed = Math.sqrt((n.vx ?? 0) ** 2 + (n.vy ?? 0) ** 2);
      if (speed < BASE_VELOCITY && speed > 0) {
        const factor = BASE_VELOCITY / speed;
        n.vx = (n.vx ?? 0) * factor;
        n.vy = (n.vy ?? 0) * factor;
      } else if (speed === 0) {
        n.vx = (Math.random() - 0.5) * BASE_VELOCITY * 2;
        n.vy = (Math.random() - 0.5) * BASE_VELOCITY * 2;
      }
    }

    sim.tick();
    onTick([...nodes]);
    rafRef.current = requestAnimationFrame(animate);
  }, [height, width, headerHeight, onTick]);

  useEffect(() => {
    if (!entries.length || !width || !height) return;

    // Cancel old animation loop
    cancelAnimationFrame(rafRef.current);
    if (simRef.current) simRef.current.stop();

    const nodes = buildNodes(entries, width, height, headerHeight);
    nodesRef.current = nodes;

    const sim = d3force.forceSimulation<OrbNode>(nodes)
      .alphaDecay(0)                       // never cool – keep running forever
      .velocityDecay(0.01)                 // very little damping = floaty feel
      .force('collide', d3force.forceCollide<OrbNode>()
        .radius((d) => d.radius + 4)
        .strength(0.9)
        .iterations(3))
      .force('center', d3force.forceCenter(width / 2, (height + headerHeight) / 2).strength(0.012))
      .stop();

    simRef.current = sim;

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
      sim.stop();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, width, height, headerHeight]);

  /** Drag an orb: temporarily pin it, then release */
  const dragOrb = useCallback((id: string, x: number, y: number, released = false) => {
    const node = nodesRef.current.find((n) => n.id === id);
    if (!node) return;
    if (released) {
      node.fx = null;
      node.fy = null;
      // give a small kick on release
      node.vx = (Math.random() - 0.5) * 2;
      node.vy = (Math.random() - 0.5) * 2;
    } else {
      node.fx = x;
      node.fy = y;
      node.x  = x;
      node.y  = y;
    }
  }, []);

  return { dragOrb, nodesRef };
}
