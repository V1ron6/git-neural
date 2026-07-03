import { useRef, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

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
  synapses: SynapseData[];
};

type NeuralBranchProps = {
  data: BranchData;
  isHighlighted: boolean;
  onHover: (id: number | null) => void;
};

function SynapseNode({
  synapse,
  branchColor,
  isHighlighted,
}: {
  synapse: SynapseData;
  branchColor: string;
  isHighlighted: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = useMemo(() => new THREE.Color(branchColor), [branchColor]);
  const pos = useMemo(
    () => new THREE.Vector3(synapse.pos[0], synapse.pos[1], synapse.pos[2]),
    [synapse.pos]
  );

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshStandardMaterial;

    // Pulsing effect
    const pulse = Math.sin(Date.now() * 0.003 + synapse.id) * 0.3 + 0.7;
    const targetIntensity = isHighlighted || hovered ? 4 : 1.5 * pulse;
    mat.emissiveIntensity = THREE.MathUtils.lerp(
      mat.emissiveIntensity,
      targetIntensity,
      delta * 5
    );

    // Scale pulse
    const targetScale = isHighlighted || hovered ? 1.5 : 1;
    meshRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      delta * 5
    );
  });

  return (
    <mesh
      ref={meshRef}
      position={pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <sphereGeometry args={[0.06, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.5}
        toneMapped={false}
        transparent
        opacity={0.9}
      />
    </mesh>
  );
}

export function NeuralBranch({ data, isHighlighted, onHover }: NeuralBranchProps) {
  const groupRef = useRef<THREE.Group>(null);
  const tubeRef = useRef<THREE.Mesh>(null);

  // Generate branch path using CatmullRomCurve3
  const tubeGeometry = useMemo(() => {
    const start = new THREE.Vector3(
      data.startPos[0],
      data.startPos[1],
      data.startPos[2]
    );

    // Create direction from center to start
    const dir = start.clone().normalize();
    const axis1 = new THREE.Vector3(
      Math.abs(dir.y) > 0.9 ? 1 : -dir.y,
      dir.x,
      0
    ).normalize();
    const axis2 = new THREE.Vector3().crossVectors(dir, axis1).normalize();

    const points: THREE.Vector3[] = [];
    points.push(new THREE.Vector3(0, 0, 0));
    points.push(start);

    // Add wiggly intermediate points
    const branchLength = 5 + (data.commitCount / 50) * 3;
    for (let i = 1; i <= 5; i++) {
      const t = i / 5;
      const p = start.clone();
      p.add(axis1.clone().multiplyScalar(Math.sin(t * Math.PI * 2) * 1.5));
      p.add(axis2.clone().multiplyScalar(Math.cos(t * Math.PI * 3) * 1.5));
      p.add(dir.clone().multiplyScalar(branchLength * t));
      points.push(p);
    }

    // Add endpoint
    points.push(start.clone().add(dir.clone().multiplyScalar(branchLength)));

    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.04, 8, false);

    return tubeGeo;
  }, [data.startPos, data.commitCount]);

  const color = useMemo(() => new THREE.Color(data.color), [data.color]);

  useFrame((_, delta) => {
    if (!tubeRef.current) return;
    const mat = tubeRef.current.material as THREE.MeshStandardMaterial;

    // Glow intensity based on highlight state
    const targetIntensity = isHighlighted ? 3 : 0.8;
    mat.emissiveIntensity = THREE.MathUtils.lerp(
      mat.emissiveIntensity,
      targetIntensity,
      delta * 3
    );

    // Subtle branch pulse
    const pulse = Math.sin(Date.now() * 0.002 + data.id) * 0.2 + 0.8;
    if (!isHighlighted) {
      mat.opacity = 0.6 * pulse;
    } else {
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0.9, delta * 3);
    }
  });

  return (
    <group
      ref={groupRef}
      onPointerOver={() => onHover(data.id)}
      onPointerOut={() => onHover(null)}
    >
      {/* Central node glow */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isHighlighted ? 2 : 0.5}
          toneMapped={false}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* Branch tube */}
      <mesh ref={tubeRef} geometry={tubeGeometry}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.8}
          toneMapped={false}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* Synapses (commits) */}
      {data.synapses.map((synapse) => (
        <SynapseNode
          key={synapse.id}
          synapse={synapse}
          branchColor={data.color}
          isHighlighted={isHighlighted}
        />
      ))}

      {/* Branch label at the end */}
      {isHighlighted && (
        <mesh position={[data.startPos[0] * 1.8, data.startPos[1] * 1.8, data.startPos[2] * 1.8]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial
            color="#00F0FF"
            emissive="#00F0FF"
            emissiveIntensity={3}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
