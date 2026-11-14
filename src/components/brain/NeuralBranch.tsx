import { useRef, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { buildAxon, buildLimbs, LANGUAGE_GLOW } from "./brainModel";
import { heart, flareLevel } from "./pulse";

export type SynapseData = {
  id: number;
  sha: string;
  message: string;
  authorName: string;
  committedAt: Date;
  color: string;
  t: number;
  pos: number[];
};

export type BranchData = {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  color: string;
  startPos: number[];
  commitCount: number;
  commitTimes: number[]; // every commit (ms, newest first, capped) -> one limb each
  synapses: SynapseData[]; // newest few, with detail for hover cards
};

type NeuralBranchProps = {
  data: BranchData;
  isHighlighted: boolean;
  isSelected: boolean;
  onHover: (id: number | null) => void;
  onSelect?: (id: number) => void;
};

const tubeMat = (color: THREE.Color) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.2,
    toneMapped: false,
    transparent: true,
    opacity: 0.85,
  });

function SynapseNode({
  position,
  synapse,
  color,
  recency,
  active,
}: {
  position: THREE.Vector3;
  synapse: SynapseData;
  color: THREE.Color;
  recency: number; // 0 old .. 1 newest
  active: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const [hov, setHov] = useState(false);
  const pos = position;

  useFrame((s, dt) => {
    const m = ref.current;
    if (!m) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    const pulse = 0.65 + 0.35 * Math.sin(s.clock.elapsedTime * 2.2 + synapse.id);
    const target = (active || hov ? 5 : (0.8 + recency * 1.6) * pulse) * LANGUAGE_GLOW * 0.6;
    mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, target, dt * 6);
    const sc = THREE.MathUtils.lerp(m.scale.x, active || hov ? 1.8 : 1, dt * 6);
    m.scale.setScalar(sc * (1 + heart.beat * 0.45));
  });

  return (
    <mesh
      ref={ref}
      position={pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHov(true);
      }}
      onPointerOut={() => setHov(false)}
    >
      <sphereGeometry args={[0.016 + recency * 0.012, 10, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} toneMapped={false} />
      {hov && (
        <Html distanceFactor={9} center style={{ pointerEvents: "none" }}>
          <div className="glass-panel whitespace-nowrap px-2.5 py-1.5 -translate-y-6 text-[10px] font-mono-data text-[#F4F4F5]">
            <span className="text-[#00F0FF]">{synapse.sha}</span> · {synapse.message.split("\n")[0].slice(0, 48)}
            <div className="text-[#9CA3AF]">{synapse.authorName}</div>
          </div>
        </Html>
      )}
    </mesh>
  );
}

/** Bright signal packets travelling along the axon. */
function Pulses({ curve, color, count, active }: { curve: THREE.CatmullRomCurve3; color: THREE.Color; count: number; active: boolean }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s) => {
    const speed = active ? 0.34 : 0.16;
    for (let i = 0; i < count; i++) {
      const m = refs.current[i];
      if (!m) continue;
      const t = (s.clock.elapsedTime * speed + i / count) % 1;
      curve.getPointAt(t, m.position);
      m.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.8);
    }
  });
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshBasicMaterial color={color.clone().multiplyScalar(3.5)} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export function NeuralBranch({ data, isHighlighted, isSelected, onHover, onSelect }: NeuralBranchProps) {
  const color = useMemo(() => new THREE.Color(data.color), [data.color]);
  const dir = useMemo(
    () => new THREE.Vector3(data.startPos[0], data.startPos[1], data.startPos[2]).normalize(),
    [data.startPos],
  );
  const axon = useMemo(() => buildAxon(dir, data.id * 7919 + 13, data.commitCount), [dir, data.id, data.commitCount]);

  const trunkR = 0.014 + Math.min(Math.log2(data.commitCount + 1), 9) * 0.003;
  const trunk = useMemo(() => new THREE.TubeGeometry(axon.curve, 90, trunkR, 8, false), [axon, trunkR]);
  const arborGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(axon.arbor.pos, 3));
    return g;
  }, [axon]);
  const material = useMemo(() => tubeMat(color), [color]);

  // one limb + glowing tip per commit
  const times = data.commitTimes;
  const limbs = useMemo(() => buildLimbs(axon.curve, times, color, data.id * 104729 + 7), [axon, times, color, data.id]);
  const limbGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(limbs.pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(limbs.col, 3));
    return g;
  }, [limbs]);
  const tipGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(limbs.tipPos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(limbs.tipCol, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(limbs.tipSize, 1));
    g.setAttribute("aPhase", new THREE.BufferAttribute(limbs.tipPhase, 1));
    return g;
  }, [limbs]);
  const limbMat = useRef<THREE.LineBasicMaterial>(null);
  const tipMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        uniforms: { uTime: { value: 0 }, uBeat: { value: 0 }, uBoost: { value: 1 } },
        vertexShader: /* glsl */ `
          uniform float uTime; uniform float uBeat; uniform float uBoost;
          attribute float aSize; attribute float aPhase; varying vec3 vC; varying float vA;
          void main(){
            float tw = 0.55 + 0.45 * sin(uTime * 1.8 + aPhase);
            vA = tw;
            vC = color * (1.0 + uBeat * 1.2) * uBoost;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * (1.0 + uBeat * 0.5) * uBoost * (9.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vC; varying float vA;
          void main(){
            float d = length(gl_PointCoord - 0.5);
            float core = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(vC * (1.0 + 1.5 * core * core), core * vA);
          }`,
      }),
    [],
  );
  const active = isHighlighted || isSelected;

  useFrame((s, dt) => {
    const fl = flareLevel(data.id);
    material.emissiveIntensity = THREE.MathUtils.lerp(material.emissiveIntensity, (active ? 3.2 : 1.1 + 0.3 * Math.sin(s.clock.elapsedTime + data.id)) + fl * 5, dt * 6);
    material.opacity = THREE.MathUtils.lerp(material.opacity, active ? 1 : 0.7, dt * 4);
    tipMat.uniforms.uTime.value = heart.t;
    tipMat.uniforms.uBeat.value = heart.beat;
    tipMat.uniforms.uBoost.value = THREE.MathUtils.lerp(tipMat.uniforms.uBoost.value, (active ? 1.8 : 1) + fl * 3.2, dt * 8);
    if (limbMat.current) limbMat.current.opacity = THREE.MathUtils.lerp(limbMat.current.opacity, active || fl > 0.2 ? 1 : 0.55 + 0.3 * heart.beat, dt * 6);
  });

  const newest = times[0] ?? 0;
  const oldest = times[times.length - 1] ?? 0;
  const span = Math.max(newest - oldest, 1);

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(data.id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(data.id);
      }}
    >
      {/* root cell body on the cortex */}
      <mesh position={axon.anchor}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 4 : 1.6} toneMapped={false} />
      </mesh>

      <mesh geometry={trunk} material={material} />
      {/* commit limbs + tips: raycast disabled, they are far too many to hit-test */}
      <lineSegments geometry={limbGeo} raycast={() => null}>
        <lineBasicMaterial ref={limbMat} vertexColors transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </lineSegments>
      <points geometry={tipGeo} material={tipMat} raycast={() => null} />

      <lineSegments geometry={arborGeo} raycast={() => null}>
        <lineBasicMaterial color={color.clone().multiplyScalar(1.8)} transparent opacity={active ? 1 : 0.75} toneMapped={false} />
      </lineSegments>

      <Pulses curve={axon.curve} color={color} count={Math.min(4, 1 + Math.floor(data.commitCount / 12))} active={active} />

      {/* newest commits get hoverable nodes sitting on their limb tips */}
      {data.synapses.map((syn, i) =>
        limbs.tips[i] ? (
          <SynapseNode
            key={syn.id}
            position={limbs.tips[i]}
            synapse={syn}
            color={color}
            recency={(new Date(syn.committedAt).getTime() - oldest) / span}
            active={active}
          />
        ) : null,
      )}

      {isHighlighted && (
        <Html position={axon.tip} center distanceFactor={9} style={{ pointerEvents: "none" }}>
          <div className="glass-panel -translate-y-8 whitespace-nowrap px-3 py-2">
            <div className="font-heading text-xs font-semibold text-[#F4F4F5]">{data.name}</div>
            <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[#9CA3AF] font-mono-data">
              <span className="h-2 w-2 rounded-full" style={{ background: data.color }} />
              {data.language ?? "Unknown"} · {data.commitCount} commits · ★ {data.stars}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
