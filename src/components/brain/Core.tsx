import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { heart } from "./pulse";

/** Glowing thalamus-like hub that thumps with the heartbeat. */
export function Core() {
  const orb = useRef<THREE.Mesh>(null);
  const cage = useRef<THREE.Mesh>(null);
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    const b = heart.beat;
    orb.current?.scale.setScalar(1 + b * 0.9);
    if (cage.current) {
      cage.current.scale.setScalar(1 + b * 0.35);
      cage.current.rotation.y += dt * 0.4;
      cage.current.rotation.x += dt * 0.2;
    }
    if (r1.current) { r1.current.rotation.z += dt * 0.9; r1.current.scale.setScalar(1 + b * 0.25); }
    if (r2.current) { r2.current.rotation.x += dt * 0.6; r2.current.scale.setScalar(1 + b * 0.18); }
  });

  return (
    <group position={[0, -0.25, -0.2]}>
      <mesh ref={orb}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshBasicMaterial color={new THREE.Color("#ffffff").multiplyScalar(2.5)} toneMapped={false} />
      </mesh>
      <mesh ref={cage}>
        <icosahedronGeometry args={[0.38, 1]} />
        <meshBasicMaterial color="#00F0FF" wireframe transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <mesh ref={r1} rotation={[1.2, 0, 0]}>
        <torusGeometry args={[0.62, 0.006, 8, 90]} />
        <meshBasicMaterial color={new THREE.Color("#EC4899").multiplyScalar(2)} toneMapped={false} />
      </mesh>
      <mesh ref={r2} rotation={[0, 0.8, 0.5]}>
        <torusGeometry args={[0.85, 0.005, 8, 90]} />
        <meshBasicMaterial color={new THREE.Color("#8B5CF6").multiplyScalar(2)} toneMapped={false} />
      </mesh>
    </group>
  );
}
