// Pure model layer for the 3D brain: shape math, colours, curves. No React here.
import * as THREE from "three";
import { createNoise3D } from "simplex-noise";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const noise = createNoise3D(mulberry32(1337));
const noiseB = createNoise3D(mulberry32(4242));

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Cortex: point on the folded surface for a unit direction. Faces +Z (frontal lobe). */
export function cortexPoint(dir: THREE.Vector3, out = new THREE.Vector3()) {
  const { x: dx, y: dy, z: dz } = dir;

  // Base lobed ellipsoid
  let sx = 1.55;
  const sy = dy < 0 ? 1.15 : 1.75;
  const sz = dz > 0 ? 2.75 : 2.5;
  // temporal lobes bulge low on the sides
  sx += 0.28 * Math.exp(-(((dy + 0.35) / 0.32) ** 2) - (((dz - 0.1) / 0.6) ** 2));
  // occipital taper
  sx *= 1 - 0.12 * smooth(-0.3, -1, dz);
  // frontal narrowing
  sx *= 1 - 0.1 * smooth(0.5, 1, dz);

  // Longitudinal fissure between hemispheres
  const fissure = Math.exp(-((dx / 0.075) ** 2)) * smooth(-0.35, 0.35, dy);

  const px = dx * sx;
  const py = dy * sy;
  const pz = dz * sz;

  // Gyri/sulci: |noise| gives smooth crowns and sharp grooves. Mirrored in x for symmetry.
  const ax = Math.abs(px);
  const wx = noiseB(ax * 0.6, py * 0.6, pz * 0.6) * 0.35;
  const wy = noiseB(py * 0.6 + 9, pz * 0.6, ax * 0.6) * 0.35;
  const wz = noiseB(pz * 0.6 + 4, ax * 0.6, py * 0.6) * 0.35;
  const qx = ax + wx, qy = py + wy, qz = pz + wz;
  const fold =
    0.62 * Math.abs(noise(qx * 1.25, qy * 1.25, qz * 1.25)) +
    0.3 * Math.abs(noise(qx * 2.6 + 5, qy * 2.6, qz * 2.6)) +
    0.08 * Math.abs(noise(qx * 5.2, qy * 5.2 + 3, qz * 5.2)); // 0 (groove) .. ~0.8 (crown)

  const disp = (fold - 0.3) * 0.2 - fissure * 0.22;
  const len = Math.hypot(px, py, pz) || 1;
  const k = (len + disp) / len;
  out.set(px * k, py * k, pz * k);
  // push hemispheres slightly apart at the fissure
  out.x += Math.sign(dx || 1) * fissure * 0.04;
  (out as THREE.Vector3 & { fold?: number }).fold = fold;
  return out;
}

/** Low-poly folded cortex used only as a wireframe outline. */
export function buildCortexWireGeometry(detail = 26) {
  let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  geo = mergeVertices(geo, 1e-4);
  const pos = geo.getAttribute("position");
  const d = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    cortexPoint(d, p);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export const NEURON_COLORS = ["#00F0FF", "#8B5CF6", "#EC4899", "#10B981", "#F59E0B", "#3B82F6"];

export type NeuronNetwork = {
  pos: Float32Array;
  col: Float32Array;
  phase: Float32Array;
  speed: Float32Array;
  edges: Uint32Array; // pairs of node indices
  linePos: Float32Array;
  lineCol: Float32Array;
};

/** Neurons scattered through cortex, cerebellum and stem, wired to their nearest neighbours. */
export function buildNeuronNetwork(count = 900, links = 3): NeuronNetwork {
  const rng = mulberry32(77);
  const palette = NEURON_COLORS.map((h) => new THREE.Color(h));
  const pts: THREE.Vector3[] = [];
  const d = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const r = rng();
    if (r < 0.84) {
      const u = rng() * 2 - 1, th = rng() * Math.PI * 2, sq = Math.sqrt(1 - u * u);
      d.set(sq * Math.cos(th), u, sq * Math.sin(th));
      const surf = cortexPoint(d);
      pts.push(surf.multiplyScalar(0.55 + 0.45 * Math.pow(rng(), 0.5)));
    } else if (r < 0.95) {
      const u = rng() * 2 - 1, th = rng() * Math.PI * 2, sq = Math.sqrt(1 - u * u);
      const k = Math.cbrt(rng());
      pts.push(new THREE.Vector3(sq * Math.cos(th) * 1.25 * k, u * 0.62 * k - 1.15, sq * Math.sin(th) * 0.95 * k - 1.55));
    } else {
      const t = rng();
      pts.push(new THREE.Vector3((rng() - 0.5) * 0.4, -1.1 - t * 1.6, -0.5 - t * 0.9 + (rng() - 0.5) * 0.3));
    }
  }

  // spatial hash for neighbour search
  const cell = 0.6;
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const grid = new Map<string, number[]>();
  pts.forEach((p, i) => {
    const k = key(Math.floor(p.x / cell), Math.floor(p.y / cell), Math.floor(p.z / cell));
    (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
  });

  const seen = new Set<number>();
  const edgeList: number[] = [];
  pts.forEach((p, i) => {
    const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    const near: { j: number; d: number }[] = [];
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++)
          for (const j of grid.get(key(cx + x, cy + y, cz + z)) ?? []) {
            if (j !== i) near.push({ j, d: p.distanceToSquared(pts[j]) });
          }
    near.sort((a, b) => a.d - b.d);
    for (const { j, d: dd } of near.slice(0, links)) {
      if (dd > 0.5 * 0.5 * 1.8) continue;
      const a = Math.min(i, j), b = Math.max(i, j);
      const id = a * count + b;
      if (seen.has(id)) continue;
      seen.add(id);
      edgeList.push(a, b);
    }
  });

  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const speed = new Float32Array(count);
  const nodeColor: THREE.Color[] = [];
  pts.forEach((p, i) => {
    pos.set([p.x, p.y, p.z], i * 3);
    const c = palette[Math.floor(rng() * palette.length)];
    nodeColor.push(c);
    col.set([c.r, c.g, c.b], i * 3);
    phase[i] = rng() * 100;
    speed[i] = 0.5 + rng() * 1.5;
  });

  const edges = new Uint32Array(edgeList);
  const linePos = new Float32Array(edges.length * 3);
  const lineCol = new Float32Array(edges.length * 3);
  for (let e = 0; e < edges.length; e++) {
    const n = edges[e];
    linePos.set([pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]], e * 3);
    const c = nodeColor[n];
    lineCol.set([c.r, c.g, c.b], e * 3);
  }
  return { pos, col, phase, speed, edges, linePos, lineCol };
}

/** Recursive dendrite tree as line segments (positions + per-vertex colours). */
export function buildTree(opts: {
  root: THREE.Vector3;
  dir: THREE.Vector3;
  length: number;
  depth: number;
  seed: number;
  colors: THREE.Color[]; // lineage colours, picked by first-level branch
  bounded?: boolean; // keep tips inside the brain volume
}) {
  const rng = mulberry32(opts.seed);
  const P: number[] = [];
  const C: number[] = [];
  type Node = { p: THREE.Vector3; d: THREE.Vector3; len: number; lvl: number; ci: number };
  const stack: Node[] = [{ p: opts.root.clone(), d: opts.dir.clone().normalize(), len: opts.length, lvl: 0, ci: 0 }];
  const tmp = new THREE.Vector3();

  while (stack.length) {
    const n = stack.pop()!;
    // curved branch = 3 jittered sub-segments
    let a = n.p.clone();
    const d = n.d.clone();
    const base = opts.colors[n.ci % opts.colors.length];
    const fade = 1 - (n.lvl / (opts.depth + 1)) * 0.65;
    for (let s = 0; s < 3; s++) {
      d.add(tmp.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.45)).normalize();
      if (opts.bounded) {
        const q = a;
        const out = (q.x / 2.0) ** 2 + (q.y / 1.6) ** 2 + (q.z / 2.6) ** 2;
        if (out > 0.7) d.addScaledVector(q.clone().normalize(), -0.9 * (out - 0.7) * 3).normalize();
      }
      const b = a.clone().addScaledVector(d, n.len / 3);
      P.push(a.x, a.y, a.z, b.x, b.y, b.z);
      C.push(base.r * fade, base.g * fade, base.b * fade, base.r * fade * 0.85, base.g * fade * 0.85, base.b * fade * 0.85);
      a = b;
    }
    if (n.lvl >= opts.depth) continue;
    const kids = n.lvl === 0 ? 3 : 2 + (rng() < 0.45 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const r = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5);
      const perp = r.sub(d.clone().multiplyScalar(r.dot(d))).normalize();
      const ang = 0.45 + rng() * 0.55;
      const nd = d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(perp, Math.sin(ang)).normalize();
      stack.push({ p: a.clone(), d: nd, len: n.len * (0.62 + rng() * 0.12), lvl: n.lvl + 1, ci: n.lvl === 0 ? k : n.ci });
    }
  }
  return { pos: new Float32Array(P), col: new Float32Array(C) };
}

export type AxonPath = {
  curve: THREE.CatmullRomCurve3;
  tip: THREE.Vector3;
  anchor: THREE.Vector3;
  arbor: { pos: Float32Array; col: Float32Array };
};

/** Axon rooted in the cortex at `dir`, curling outward, ending in a small terminal arbor. */
export function buildAxon(dir: THREE.Vector3, seed: number, commitCount: number): AxonPath {
  const rng = mulberry32(seed);
  const d = dir.clone().normalize();
  const anchor = cortexPoint(d);
  // trunk grows with log(commits) so 400-commit repos stay on screen
  const length = 1.5 + Math.min(Math.log2(commitCount + 1), 9) * 0.18 + rng() * 0.4;

  const side1 = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
  if (side1.lengthSq() < 1e-3) side1.set(1, 0, 0);
  side1.normalize();
  const side2 = new THREE.Vector3().crossVectors(d, side1).normalize();
  const phase = rng() * Math.PI * 2;

  const pts: THREE.Vector3[] = [anchor.clone().addScaledVector(d, -0.15)];
  const N = 7;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const wob = Math.sin(t * Math.PI) * 0.45;
    pts.push(
      anchor
        .clone()
        .addScaledVector(d, length * t)
        .addScaledVector(side1, Math.sin(phase + t * 4.2) * wob)
        .addScaledVector(side2, Math.cos(phase + t * 3.3) * wob),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const tip = pts[pts.length - 1].clone();
  const tipDir = tip.clone().sub(pts[pts.length - 2]).normalize();

  const arbor = buildTree({
    root: tip,
    dir: tipDir,
    length: 0.42,
    depth: 3,
    seed: seed + 5,
    colors: [new THREE.Color("#ffffff")], // tinted per branch colour in NeuralBranch
  });
  return { curve, tip, anchor, arbor };
}

export const LANGUAGE_GLOW = 2.2; // emissive multiplier so bloom picks neurons up

let _dot: THREE.CanvasTexture | null = null;
/** Soft round sprite so THREE.Points render as glowing dots, not squares. */
export function dotTexture() {
  if (_dot) return _dot;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.7)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  return _dot;
}

/** Long-range white-matter fibres: arcs between distant neurons, bulging outward. */
export function buildFibres(net: NeuronNetwork, count = 170) {
  const rng = mulberry32(5150);
  const N = net.pos.length / 3;
  const P: number[] = [];
  const C: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), q = new THREE.Vector3();
  let made = 0, tries = 0;
  while (made < count && tries++ < count * 30) {
    const i = Math.floor(rng() * N), j = Math.floor(rng() * N);
    a.fromArray(net.pos, i * 3);
    b.fromArray(net.pos, j * 3);
    if (a.distanceTo(b) < 2.4) continue;
    m.addVectors(a, b).multiplyScalar(0.5);
    const ctrl = m.clone().addScaledVector(m.clone().normalize(), 0.5 + a.distanceTo(b) * 0.25);
    const ca = new THREE.Color().fromArray(net.col, i * 3);
    const cb = new THREE.Color().fromArray(net.col, j * 3);
    let prev = a.clone(), prevC = ca.clone();
    const SEG = 22;
    for (let s = 1; s <= SEG; s++) {
      const t = s / SEG;
      q.set(0, 0, 0)
        .addScaledVector(a, (1 - t) * (1 - t))
        .addScaledVector(ctrl, 2 * (1 - t) * t)
        .addScaledVector(b, t * t);
      const c = ca.clone().lerp(cb, t);
      P.push(prev.x, prev.y, prev.z, q.x, q.y, q.z);
      C.push(prevC.r, prevC.g, prevC.b, c.r, c.g, c.b);
      prev = q.clone();
      prevC = c;
    }
    made++;
  }
  return { pos: new Float32Array(P), col: new Float32Array(C) };
}

export type LimbSet = {
  pos: Float32Array; // line segment endpoints
  col: Float32Array;
  tipPos: Float32Array; // one glowing node per commit
  tipCol: Float32Array;
  tipSize: Float32Array;
  tipPhase: Float32Array;
  tips: THREE.Vector3[]; // same order as `times` (newest first)
};

/**
 * One limb per commit, grown off the repo's trunk in a golden-angle spiral.
 * Oldest commits sit at the root, newest at the growing tip. Each limb forks into two twigs.
 * `times` = commit timestamps (ms), newest first.
 */
export function buildLimbs(curve: THREE.CatmullRomCurve3, times: number[], base: THREE.Color, seed: number): LimbSet {
  const n = times.length;
  const P: number[] = [];
  const C: number[] = [];
  const tipPos = new Float32Array(n * 3);
  const tipCol = new Float32Array(n * 3);
  const tipSize = new Float32Array(n);
  const tipPhase = new Float32Array(n);
  const tips: THREE.Vector3[] = [];

  const newest = times[0] ?? 0;
  const oldest = times[n - 1] ?? 0;
  const span = Math.max(newest - oldest, 1);
  const density = Math.pow(400 / Math.max(n, 400), 0.25); // slightly shorter limbs when very crowded

  const up = new THREE.Vector3(0, 1, 0);
  const tan = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
  const dir = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), jit = new THREE.Vector3();
  const c = new THREE.Color();

  const seg = (from: THREE.Vector3, to: THREE.Vector3, k0: number, k1: number) => {
    P.push(from.x, from.y, from.z, to.x, to.y, to.z);
    C.push(base.r * k0, base.g * k0, base.b * k0, base.r * k1, base.g * k1, base.b * k1);
  };

  for (let i = 0; i < n; i++) {
    // Layout is keyed to age-order (oldest = 0) with a per-limb rng, so a new commit
    // only adds a limb at the tip and never reshuffles the existing ones.
    const fromOldest = n - 1 - i;
    const rng = mulberry32(seed + fromOldest * 7919);
    const u = n > 1 ? i / (n - 1) : 0; // 0 newest .. 1 oldest
    const t = 0.1 + 0.88 * (1 - u);
    const rec = (times[i] - oldest) / span; // 1 newest .. 0 oldest
    const fade = 0.3 + 0.7 * rec;

    curve.getPointAt(t, a);
    curve.getTangentAt(t, tan);
    n1.crossVectors(tan, Math.abs(tan.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    n2.crossVectors(tan, n1).normalize();
    const ang = fromOldest * 2.399963 + rng() * 0.5;
    const tilt = 0.45 + rng() * 0.45;
    dir
      .set(0, 0, 0)
      .addScaledVector(n1, Math.cos(ang) * Math.cos(tilt))
      .addScaledVector(n2, Math.sin(ang) * Math.cos(tilt))
      .addScaledVector(tan, Math.sin(tilt))
      .normalize();

    const L = (0.28 + rng() * 0.3) * (0.55 + 0.45 * (1 - t)) * density * 1.5;
    // main limb: 3 curved sub-segments
    let from = a.clone();
    const d = dir.clone();
    for (let s = 0; s < 3; s++) {
      d.add(jit.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.35)).normalize();
      b.copy(from).addScaledVector(d, L / 3);
      seg(from, b, fade * (1 - s * 0.06), fade * (1 - (s + 1) * 0.06));
      from = b.clone();
    }
    const tip = from;
    tips.push(tip);
    tipPos.set([tip.x, tip.y, tip.z], i * 3);
    c.copy(base).multiplyScalar(0.55 + 0.9 * rec);
    tipCol.set([c.r, c.g, c.b], i * 3);
    tipSize[i] = 3.5 + 5.5 * rec;
    tipPhase[i] = rng() * 100;

    // two twigs at the tip
    for (let k = 0; k < 2; k++) {
      const sd = d.clone().add(jit.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(1.3)).normalize();
      const m = tip.clone().addScaledVector(sd, L * 0.28);
      seg(tip, m, fade * 0.8, fade * 0.6);
      const e = m.clone().addScaledVector(sd.add(jit.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.8)).normalize(), L * 0.22);
      seg(m, e, fade * 0.6, fade * 0.35);
    }
  }
  return { pos: new Float32Array(P), col: new Float32Array(C), tipPos, tipCol, tipSize, tipPhase, tips };
}
