import { Suspense, useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { Brain } from "./Brain";
import type { BranchData } from "./NeuralBranch";

export type { BranchData };

export function BrainScene({
  branches,
  onBranchHover,
}: {
  branches: BranchData[];
  onBranchHover: (id: number | null) => void;
}) {
  const [highlightedBranch, setHighlightedBranch] = useState<number | null>(null);

  const handleBranchHover = useCallback(
    (id: number | null) => {
      setHighlightedBranch(id);
      onBranchHover(id);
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
          camera={{ position: [0, 0, 12], fov: 60 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.setClearColor("#030303");
          }}
        >
          <Brain
            branches={branches}
            highlightedBranch={highlightedBranch}
            onBranchHover={handleBranchHover}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}
