import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { NeuralBranch, type BranchData } from "./NeuralBranch";
import { BrainMesh } from "./BrainMesh";
import { Ambient } from "./Ambient";
import { Core } from "./Core";
import { heart, tickHeart } from "./pulse";
import { cortexPoint } from "./brainModel";

/** Imperative camera controls exposed to the HUD (rotate / zoom / reset). */
export type ViewApi = {
  rotate: (dAzimuth: number, dPolar: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
};

type BrainProps = {
  quality?: "high" | "low";
  autoRotate?: boolean;
  viewRef?: React.MutableRefObject<ViewApi | null>;
  branches: BranchData[];
  highlightedBranch: number | null;
  selectedBranch: number | null;
  onBranchHover: (id: number | null) => void;
  onBranchSelect?: (id: number) => void;
};

export function Brain({ quality = "high", autoRotate = true, viewRef, branches, highlightedBranch, selectedBranch, onBranchHover, onBranchSelect }: BrainProps) {
  const groupRef = useRef<THREE.Group>(null);
  const controls = useRef<any>(null);
  const { camera } = useThree();

  useEffect(() => {
    if (!viewRef) return;
    const offset = () => camera.position.clone().sub(controls.current.target);
    viewRef.current = {
      rotate: (dAz, dPol) => {
        if (!controls.current) return;
        const sph = new THREE.Spherical().setFromVector3(offset());
        sph.theta += dAz;
        sph.phi = THREE.MathUtils.clamp(sph.phi + dPol, 0.05, Math.PI - 0.05);
        camera.position.copy(controls.current.target).add(new THREE.Vector3().setFromSpherical(sph));
        controls.current.update();
      },
      zoom: (f) => {
        if (!controls.current) return;
        const off = offset();
        off.setLength(THREE.MathUtils.clamp(off.length() * f, 5, 26));
        camera.position.copy(controls.current.target).add(off);
        controls.current.update();
      },
      reset: () => {
        if (!controls.current) return;
        controls.current.target.set(0, 0, 0);
        camera.position.set(7.5, 3.5, 9).setLength(13);
        controls.current.update();
      },
    };
    return () => {
      viewRef.current = null;
    };
  }, [camera, viewRef]);

  // root of the hovered/selected repo -> neural cascade starts here
  const activeId = highlightedBranch ?? selectedBranch;
  const focusPoint = useMemo(() => {
    const b = branches.find((x) => x.id === activeId);
    if (!b) return null;
    const d = new THREE.Vector3(b.startPos[0], b.startPos[1], b.startPos[2]).normalize();
    return cortexPoint(d);
  }, [branches, activeId]);

  useFrame((state, delta) => {
    tickHeart(delta);
    // cinematic fly-in on load
    const t = Math.min(state.clock.elapsedTime / 3, 1);
    if (t < 1) {
      const ease = 1 - Math.pow(1 - t, 3);
      state.camera.position.setLength(THREE.MathUtils.lerp(30, 13, ease));
    }
    const g = groupRef.current;
    if (!g) return;
    // gentle breathing + mouse parallax tilt
    const breathe = 1 + Math.sin(state.clock.elapsedTime * 0.9) * 0.006 + heart.beat * 0.045;
    g.scale.setScalar(breathe);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -state.pointer.y * 0.12, 1 - Math.exp(-delta * 4));
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, state.pointer.x * 0.06, 1 - Math.exp(-delta * 4));
  });

  const paused = highlightedBranch !== null || selectedBranch !== null;

  return (
    <>
      <fog attach="fog" args={["#030303", 12, 34]} />

      <group ref={groupRef}>
        <BrainMesh focusPoint={focusPoint} quality={quality} />
        <Core />
        {branches.map((branch) => (
          <NeuralBranch
            key={branch.id}
            data={branch}
            isHighlighted={highlightedBranch === branch.id}
            isSelected={selectedBranch === branch.id}
            onHover={onBranchHover}
            onSelect={onBranchSelect}
          />
        ))}
      </group>

      <Ambient quality={quality} />
      <Stars radius={60} depth={50} count={quality === "high" ? 1800 : 600} factor={3} saturation={0} fade speed={0.4} />

      <OrbitControls
        ref={controls}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.55}
        enablePan={false}
        minDistance={5}
        maxDistance={26}
        autoRotate={autoRotate && !paused}
        autoRotateSpeed={0.35}
      />
    </>
  );
}
