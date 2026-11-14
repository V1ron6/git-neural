import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { heart, flares } from "./pulse";
import { cortexPoint, dotTexture, buildCortexWireGeometry, buildNeuronNetwork, buildTree, buildFibres, NEURON_COLORS, type NeuronNetwork } from "./brainModel";

const PULSES = 140;
const HOP_DELAY = 0.04; // seconds per synapse hop
const MAX_WAVES = 3;

type Wave = { t0: number; dist: Float32Array };

/** Hop distance from `seed` to every neuron (-1 = unreachable). */
function bfs(seed: number, adj: number[][]): Float32Array {
  const dist = new Float32Array(adj.length).fill(-1);
  dist[seed] = 0;
  const q = [seed];
  for (let h = 0; h < q.length; h++) {
    const n = q[h];
    for (const m of adj[n]) {
      if (dist[m] < 0) {
        dist[m] = dist[n] + 1;
        q.push(m);
      }
    }
  }
  return dist;
}

function nearestNeuron(net: NeuronNetwork, p: THREE.Vector3) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < net.pos.length / 3; i++) {
    const dx = net.pos[i * 3] - p.x, dy = net.pos[i * 3 + 1] - p.y, dz = net.pos[i * 3 + 2] - p.z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Wireframe brain outline + a multi-coloured network of neurons and synapse links. */
export function BrainMesh({ focusPoint = null, quality = "high" }: { focusPoint?: THREE.Vector3 | null; quality?: "high" | "low" }) {
  const wire = useMemo(() => buildCortexWireGeometry(26), []);
  const net = useMemo(() => buildNeuronNetwork(quality === "high" ? 2000 : 800, 3), [quality]);
  const palette = useMemo(() => NEURON_COLORS.map((h) => new THREE.Color(h)), []);

  // big dendritic trees (cortex + cerebellum), each lineage a different colour
  const trees = useMemo(() => {
    const cortex = buildTree({ root: new THREE.Vector3(0, -1.5, -0.5), dir: new THREE.Vector3(0, 1, 0.2), length: 1.15, depth: 6, seed: 11, colors: palette, bounded: true });
    const cereb = buildTree({ root: new THREE.Vector3(0, -1.3, -1.0), dir: new THREE.Vector3(0, -0.1, -1), length: 0.65, depth: 5, seed: 23, colors: palette, bounded: false });
    return [cortex, cereb];
  }, [palette]);

  const fibres = useMemo(() => buildFibres(net, quality === "high" ? 190 : 70), [net, quality]);
  const fibreMat = useRef<THREE.LineBasicMaterial>(null);
  const treeMats = useRef<(THREE.LineBasicMaterial | null)[]>([]);
  const nodeR = useMemo(() => {
    const r = new Float32Array(net.pos.length / 3);
    const o = new THREE.Vector3(0, -1.6, -0.5), v = new THREE.Vector3();
    for (let i = 0; i < r.length; i++) r[i] = v.fromArray(net.pos, i * 3).distanceTo(o);
    return r;
  }, [net]);

  // translucent glass shells with fresnel rims
  const glass = useMemo(
    () =>
      ["#00F0FF", "#8B5CF6"].map(
        (c) =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { uColor: { value: new THREE.Color(c) }, uBeat: { value: 0 } },
            vertexShader: `varying vec3 vN; varying vec3 vV;
              void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
            fragmentShader: `uniform vec3 uColor; uniform float uBeat; varying vec3 vN; varying vec3 vV;
              void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); gl_FragColor = vec4(uColor * f * (1.1 + uBeat * 2.4), f * (0.5 + uBeat * 0.4)); }`,
          }),
      ),
    [],
  );
  const nodeMat = useRef<THREE.ShaderMaterial>(null);
  const nodeGeo = useRef<THREE.BufferGeometry>(null);
  const lineGeo = useRef<THREE.BufferGeometry>(null);

  const N = net.pos.length / 3;
  const adj = useMemo(() => {
    const a: number[][] = Array.from({ length: N }, () => []);
    for (let e = 0; e < net.edges.length; e += 2) {
      a[net.edges[e]].push(net.edges[e + 1]);
      a[net.edges[e + 1]].push(net.edges[e]);
    }
    return a;
  }, [net, N]);
  const act = useMemo(() => new Float32Array(N), [N]);
  const liveLineCol = useMemo(() => new Float32Array(net.lineCol), [net]);
  const waves = useRef<Wave[]>([]);
  const bfsCache = useRef(new Map<number, Float32Array>());
  const clock = useRef({ t: 0, nextSpawn: 0.4, nextFocus: 0 });

  const fire = (seed: number) => {
    let dist = bfsCache.current.get(seed);
    if (!dist) {
      dist = bfs(seed, adj);
      if (bfsCache.current.size > 80) bfsCache.current.clear();
      bfsCache.current.set(seed, dist);
    }
    waves.current.push({ t0: clock.current.t, dist });
    if (waves.current.length > MAX_WAVES) waves.current.shift();
  };
  const focusSeed = useMemo(() => (focusPoint ? nearestNeuron(net, focusPoint) : null), [focusPoint, net]);

  // travelling signals along random links
  const pulse = useMemo(() => {
    const edge = new Uint32Array(PULSES).map(() => Math.floor(Math.random() * (net.edges.length / 2)));
    const t = new Float32Array(PULSES).map(() => Math.random());
    const speed = new Float32Array(PULSES).map(() => 0.4 + Math.random() * 0.8);
    const pos = new Float32Array(PULSES * 3);
    const col = new Float32Array(PULSES * 3);
    return { edge, t, speed, pos, col };
  }, [net]);
  const pulseGeo = useRef<THREE.BufferGeometry>(null);

  useFrame((_, dt) => {
    const c = clock.current;
    c.t += dt;
    if (nodeMat.current) nodeMat.current.uniforms.uTime.value += dt;

    // spawn ambient cascades, and re-fire from the hovered/selected repo's root
    if (c.t > c.nextSpawn) {
      fire(Math.floor(Math.random() * N));
      c.nextSpawn = c.t + 1.6 + Math.random() * 2;
    }
    // new-commit events: fire a cascade from that repo's root on the cortex
    for (const f of flares) {
      if (f.consumed) continue;
      f.consumed = true;
      const root = cortexPoint(new THREE.Vector3(f.dir[0], f.dir[1], f.dir[2]).normalize());
      fire(nearestNeuron(net, root));
    }
    if (focusSeed !== null && c.t > c.nextFocus) {
      fire(focusSeed);
      c.nextFocus = c.t + 1.1;
    }

    // heartbeat: shell glow, tree/fibre brightness, and a ripple from the brainstem outward
    const beat = heart.beat;
    glass.forEach((m) => (m.uniforms.uBeat.value = beat));
    treeMats.current.forEach((m) => m && (m.opacity = 0.5 + 0.5 * beat));
    if (fibreMat.current) fibreMat.current.opacity = 0.14 + 0.55 * beat;
    const front = heart.since * 5.5;

    // activation field
    act.fill(0);
    if (front < 6) for (let i = 0; i < N; i++) {
      const rr = (nodeR[i] - front) / 0.32;
      const rip = Math.exp(-rr * rr) * 0.6;
      if (rip > 0.02) act[i] = rip;
    }
    waves.current = waves.current.filter((w) => c.t - w.t0 < 6);
    for (const w of waves.current) {
      const age = c.t - w.t0;
      for (let i = 0; i < N; i++) {
        const d = w.dist[i];
        if (d < 0) continue;
        const x = age - d * HOP_DELAY;
        if (x < -0.15 || x > 0.6) continue;
        const f = x < 0 ? Math.exp(-((x / 0.05) ** 2)) : Math.exp(-x * 9);
        if (f > act[i]) act[i] = f;
      }
    }
    const E = net.edges;
    const baseCol = net.lineCol;
    for (let e = 0; e < E.length; e += 2) {
      const a = Math.max(act[E[e]], act[E[e + 1]]);
      const k = 1 + a * 3.5;
      for (let v = 0; v < 2; v++) {
        const o = (e + v) * 3;
        liveLineCol[o] = baseCol[o] * k;
        liveLineCol[o + 1] = baseCol[o + 1] * k;
        liveLineCol[o + 2] = baseCol[o + 2] * k;
      }
    }
    if (lineGeo.current) lineGeo.current.attributes.color.needsUpdate = true;
    if (nodeGeo.current) nodeGeo.current.attributes.aAct.needsUpdate = true;

    const { edge, t, speed, pos, col } = pulse;
    const { edges, pos: np, col: nc } = net;
    const edgeCount = edges.length / 2;
    for (let i = 0; i < PULSES; i++) {
      t[i] += dt * speed[i];
      if (t[i] > 1) {
        t[i] = 0;
        edge[i] = Math.floor(Math.random() * edgeCount);
      }
      const a = edges[edge[i] * 2] * 3, b = edges[edge[i] * 2 + 1] * 3, k = t[i];
      for (let c = 0; c < 3; c++) {
        pos[i * 3 + c] = np[a + c] + (np[b + c] - np[a + c]) * k;
        col[i * 3 + c] = (nc[a + c] + (nc[b + c] - nc[a + c]) * k) * 3;
      }
    }
    const g = pulseGeo.current;
    if (g) {
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* wireframe outline of the folded cortex */}
      <mesh geometry={wire}>
        <meshBasicMaterial color="#6d5bd0" wireframe transparent opacity={0.09} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      <mesh geometry={wire} material={glass[0]} />
      <mesh geometry={wire} material={glass[1]} scale={1.045} />

      {/* dendritic trees */}
      {/* long-range fibres */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[fibres.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[fibres.col, 3]} />
        </bufferGeometry>
        <lineBasicMaterial ref={fibreMat} vertexColors transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </lineSegments>

      {trees.map((t, i) => (
        <lineSegments key={i}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[t.pos, 3]} />
            <bufferAttribute attach="attributes-color" args={[t.col, 3]} />
          </bufferGeometry>
          <lineBasicMaterial ref={(m) => (treeMats.current[i] = m)} vertexColors transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </lineSegments>
      ))}

      {/* synapse links */}
      <lineSegments>
        <bufferGeometry ref={lineGeo}>
          <bufferAttribute attach="attributes-position" args={[net.linePos, 3]} />
          <bufferAttribute attach="attributes-color" args={[liveLineCol, 3]} />
        </bufferGeometry>
        <lineBasicMaterial vertexColors transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>

      {/* neurons */}
      <points>
        <bufferGeometry ref={nodeGeo}>
          <bufferAttribute attach="attributes-position" args={[net.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[net.col, 3]} />
          <bufferAttribute attach="attributes-aAct" args={[act, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[net.phase, 1]} />
          <bufferAttribute attach="attributes-aSpeed" args={[net.speed, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={nodeMat}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexColors
          uniforms={{ uTime: { value: 0 } }}
          vertexShader={/* glsl */ `
            uniform float uTime; attribute float aPhase; attribute float aSpeed; attribute float aAct;
            varying float vA; varying vec3 vC;
            void main(){
              float s = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
              vA = min(1.0, 0.45 + 0.55 * pow(s, 4.0) + aAct);
              vC = mix(color, vec3(1.0), aAct * 0.3) * (1.0 + aAct * 1.2);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = (5.0 + 4.0 * vA + 7.0 * aAct) * (9.0 / -mv.z);
              gl_Position = projectionMatrix * mv;
            }`}
          fragmentShader={/* glsl */ `
            varying float vA; varying vec3 vC;
            void main(){
              float d = length(gl_PointCoord - 0.5);
              float core = smoothstep(0.5, 0.0, d);
              gl_FragColor = vec4(vC * (1.0 + 1.6 * core * core), core * vA);
            }`}
        />
      </points>

      {/* signals */}
      <points>
        <bufferGeometry ref={pulseGeo}>
          <bufferAttribute attach="attributes-position" args={[pulse.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[pulse.col, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.11} map={dotTexture()} alphaTest={0.02} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  );
}
