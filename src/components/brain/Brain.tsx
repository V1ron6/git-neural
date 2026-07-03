import { useRef, useState, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { NeuralBranch, type BranchData } from "./NeuralBranch";

type BrainProps = {
  branches: BranchData[];
  highlightedBranch: number | null;
  onBranchHover: (id: number | null) => void;
};

function CentralCore({ branchCount }: { branchCount: number }) {
  const coreRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!coreRef.current || !glowRef.current) return;

    // Slow rotation
    coreRef.current.rotation.y += delta * 0.1;
    coreRef.current.rotation.x += delta * 0.05;

    // Pulsing glow
    const pulse = Math.sin(Date.now() * 0.001) * 0.3 + 0.7;
    const mat = glowRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = pulse * (1 + branchCount * 0.02);
  });

  return (
    <group>
      {/* Inner core */}
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.8, 2]} />
        <meshStandardMaterial
          color="#1a1a2e"
          emissive="#8B5CF6"
          emissiveIntensity={0.5}
          wireframe
          transparent
          opacity={0.3}
        />
      </mesh>

      {/* Outer glow */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color="#8B5CF6"
          emissive="#8B5CF6"
          emissiveIntensity={0.7}
          toneMapped={false}
          transparent
          opacity={0.15}
        />
      </mesh>

      {/* Energy rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.01, 16, 100]} />
        <meshStandardMaterial
          color="#00F0FF"
          emissive="#00F0FF"
          emissiveIntensity={1}
          toneMapped={false}
          transparent
          opacity={0.3}
        />
      </mesh>

      <mesh rotation={[0, Math.PI / 3, 0]}>
        <torusGeometry args={[2, 0.008, 16, 100]} />
        <meshStandardMaterial
          color="#EC4899"
          emissive="#EC4899"
          emissiveIntensity={0.8}
          toneMapped={false}
          transparent
          opacity={0.2}
        />
      </mesh>
    </group>
  );
}

function FloatingParticles({ count = 200 }: { count?: number }) {
  const particlesRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const colorPalette = [
      new THREE.Color("#00F0FF"),
      new THREE.Color("#8B5CF6"),
      new THREE.Color("#EC4899"),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 20;
      pos[i3 + 1] = (Math.random() - 0.5) * 20;
      pos[i3 + 2] = (Math.random() - 0.5) * 20;

      const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }

    return { positions: pos, colors: col };
  }, [count]);

  useFrame((_, delta) => {
    if (!particlesRef.current) return;
    particlesRef.current.rotation.y += delta * 0.02;
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03}
        vertexColors
        transparent
        opacity={0.6}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

export function Brain({ branches, highlightedBranch, onBranchHover }: BrainProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [mousePos] = useState({ x: 0, y: 0 });

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    // Slow auto-rotation
    groupRef.current.rotation.y += 0.001 * delta * 60;

    // Mouse parallax tilt
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      mousePos.y * 0.1,
      0.1
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      -mousePos.x * 0.1,
      0.1
    );
  });

  return (
    <>
      {/* Fog matches background */}
      <fog attach="fog" args={["#030303", 5, 25]} />

      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <pointLight position={[0, 0, 0]} color="#8B5CF6" intensity={1.5} />
      <pointLight position={[5, 5, 5]} color="#00F0FF" intensity={1} />
      <pointLight position={[-5, -3, -5]} color="#EC4899" intensity={0.5} />

      <group ref={groupRef}>
        <CentralCore branchCount={branches.length} />

        {branches.map((branch) => (
          <NeuralBranch
            key={branch.id}
            data={branch}
            isHighlighted={highlightedBranch === branch.id}
            onHover={onBranchHover}
          />
        ))}
      </group>

      <FloatingParticles count={300} />

      <Stars
        radius={50}
        depth={50}
        count={2000}
        factor={3}
        saturation={0}
        fade
        speed={0.5}
      />

      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        rotateSpeed={0.5}
        enablePan={false}
        minDistance={5}
        maxDistance={20}
        autoRotate
        autoRotateSpeed={0.3}
      />
    </>
  );
}
