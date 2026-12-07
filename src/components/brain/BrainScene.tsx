import { Suspense, useState, useCallback, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { Brain, type ViewApi } from "./Brain";
import { heart } from "./pulse";
import type { BranchData } from "./NeuralBranch";

export type { BranchData, ViewApi };

/** Watches frame rate after the intro; calls onLow if the scene can't keep ~30fps. */
function FpsGuard({ onLow }: { onLow: () => void }) {
  const st = useRef({ t: 0, frames: 0, done: false });
  useFrame((_, dt) => {
    const s = st.current;
    if (s.done) return;
    s.t += dt;
    if (s.t < 4) return; // let the camera intro and shader compile settle
    s.frames++;
    if (s.t >= 8) {
      s.done = true;
      if (s.frames / 4 < 28) onLow();
    }
  });
  return null;
}

// Bloom swells with each heartbeat
function BloomDriver({ bloomRef }: { bloomRef: React.RefObject<{ intensity: number } | null> }) {
  useFrame(() => {
    if (bloomRef.current) bloomRef.current.intensity = 1.1 + heart.beat * 1.1;
  });
  return null;
}

export function BrainScene({
  branches,
  selectedBranch = null,
  onBranchHover,
  onBranchSelect,
  autoRotate = true,
  viewRef,
  quality = "high",
  onLowFps,
}: {
  quality?: "high" | "low";
  onLowFps?: () => void;
  autoRotate?: boolean;
  viewRef?: React.MutableRefObject<ViewApi | null>;
  branches: BranchData[];
  selectedBranch?: number | null;
  onBranchHover?: (id: number | null) => void;
  onBranchSelect?: (id: number) => void;
}) {
  const bloomRef = useRef<{ intensity: number } | null>(null);
  const [highlightedBranch, setHighlightedBranch] = useState<number | null>(null);

  const handleBranchHover = useCallback(
    (id: number | null) => {
      setHighlightedBranch(id);
      onBranchHover?.(id);
    },
    [onBranchHover]
  );

  return (
    <div className="absolute inset-0">
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center">
            <div className="spinner-arc" />
          </div>
        }
      >
        <Canvas
          dpr={quality === "high" ? [1, 2] : 1}
          camera={{ position: [7.5, 3.5, 9], fov: 45 }}
          gl={{ antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            gl.setClearColor("#030303");
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
          }}
        >
          <Brain
            quality={quality}
            autoRotate={autoRotate}
            viewRef={viewRef}
            branches={branches}
            highlightedBranch={highlightedBranch}
            selectedBranch={selectedBranch}
            onBranchHover={handleBranchHover}
            onBranchSelect={onBranchSelect}
          />
          <BloomDriver bloomRef={bloomRef} />
          {quality === "high" && onLowFps && <FpsGuard onLow={onLowFps} />}
          {quality === "high" && <EffectComposer multisampling={0}>
            <Bloom ref={bloomRef as never} mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.25} intensity={1.35} />
            <Vignette eskil={false} offset={0.2} darkness={0.75} />
          </EffectComposer>}
        </Canvas>
      </Suspense>
    </div>
  );
}
