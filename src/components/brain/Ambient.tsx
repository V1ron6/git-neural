import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { NEURON_COLORS, dotTexture } from "./brainModel";
import { heart } from "./pulse";

function ring(count: number, radius: number, color: THREE.Color, spread: number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = radius + (Math.random() - 0.5) * spread;
    pos.set([Math.cos(a) * r, (Math.random() - 0.5) * spread * 0.5, Math.sin(a) * r], i * 3);
    const k = 0.6 + Math.random() * 1.6;
    col.set([color.r * k, color.g * k, color.b * k], i * 3);
  }
  return { pos, col };
}

/** Orbiting data rings + drifting colour dust around the brain. */
export function Ambient({ quality = "high" }: { quality?: "high" | "low" }) {
  const rings = useMemo(
    () =>
      [
        { r: 6.4, tilt: [0.5, 0, 0.2], speed: 0.12, c: NEURON_COLORS[0] },
        { r: 7.6, tilt: [-0.9, 0.3, 0], speed: -0.08, c: NEURON_COLORS[2] },
        { r: 8.8, tilt: [0.15, 0, -0.7], speed: 0.05, c: NEURON_COLORS[1] },
      ].map((d) => ({ ...d, ...ring(quality === "high" ? 520 : 200, d.r, new THREE.Color(d.c), 0.5) })),
    [quality],
  );
  const refs = useRef<(THREE.Group | null)[]>([]);

  const dust = useMemo(() => {
    const n = quality === "high" ? 2600 : 0;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const pal = NEURON_COLORS.map((h) => new THREE.Color(h));
    for (let i = 0; i < n; i++) {
      const r = 6 + Math.random() * 22;
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
      const c = pal[Math.floor(Math.random() * pal.length)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    return { pos, col };
  }, [quality]);
  const dustRef = useRef<THREE.Points>(null);

  useFrame((s, dt) => {
    rings.forEach((r, i) => {
      const g = refs.current[i];
      if (g) {
        g.rotation.y += dt * r.speed * (1 + heart.beat * 3);
        g.scale.setScalar(1 + heart.beat * 0.04);
      }
    });
    if (dustRef.current) {
      dustRef.current.rotation.y += dt * 0.012;
      dustRef.current.rotation.x = Math.sin(s.clock.elapsedTime * 0.05) * 0.1;
    }
  });

  return (
    <>
      {rings.map((r, i) => (
        <group key={i} rotation={r.tilt as [number, number, number]}>
          <group ref={(el) => (refs.current[i] = el)}>
            <points>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[r.pos, 3]} />
                <bufferAttribute attach="attributes-color" args={[r.col, 3]} />
              </bufferGeometry>
              <pointsMaterial size={0.09} map={dotTexture()} alphaTest={0.02} vertexColors transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </points>
          </group>
        </group>
      ))}
      {dust.pos.length > 0 && (
      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[dust.col, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.07} map={dotTexture()} alphaTest={0.02} vertexColors transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      )}
    </>
  );
}
