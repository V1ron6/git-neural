import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, ZoomIn, ZoomOut, Play, Pause, Crosshair, Gauge, Camera } from "lucide-react";
import type { ViewApi } from "@/components/brain/BrainScene";

const STEP = 0.03;

/** Button that repeats while held. */
function Hold({ onTick, title, children }: { onTick: () => void; title: string; children: React.ReactNode }) {
  const timer = useRef<number | null>(null);
  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  return (
    <button
      title={title}
      aria-label={title}
      onPointerDown={() => {
        onTick();
        stop();
        timer.current = window.setInterval(onTick, 16);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      className="rounded-md p-1.5 text-[#9CA3AF] transition-all hover:bg-white/10 hover:text-[#00F0FF] active:scale-90"
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-4 w-px bg-white/10" />;

export function ViewControls({
  view,
  autoRotate,
  onToggleAutoRotate,
  quality,
  onToggleQuality,
}: {
  quality: "high" | "low";
  onToggleQuality: () => void;
  view: React.MutableRefObject<ViewApi | null>;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
}) {
  // Keyboard: arrows rotate, +/- zoom, space toggles auto-rotate, R resets
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Only act when nothing interactive has focus, so Space/arrows keep working on buttons, inputs and scrollers
      const el = e.target as HTMLElement | null;
      if (el && el !== document.body && el.tagName !== "CANVAS") return;
      const v = view.current;
      if (!v) return;
      const k = e.key;
      if (k === "ArrowLeft") v.rotate(-STEP * 2, 0);
      else if (k === "ArrowRight") v.rotate(STEP * 2, 0);
      else if (k === "ArrowUp") v.rotate(0, -STEP * 2);
      else if (k === "ArrowDown") v.rotate(0, STEP * 2);
      else if (k === "+" || k === "=") v.zoom(0.93);
      else if (k === "-") v.zoom(1.07);
      else if (k === "r" || k === "R") v.reset();
      else if (k === " ") onToggleAutoRotate();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, onToggleAutoRotate]);

  const screenshot = () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gitneuro-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  return (
    <div className="glass-panel flex max-w-[calc(100vw-1rem)] items-center overflow-x-auto px-2 py-1" title="Drag the brain to rotate · scroll to zoom">
      <button
        aria-label={autoRotate ? "Pause auto-rotate" : "Start auto-rotate"}
        title={autoRotate ? "Pause auto-rotate (Space)" : "Auto-rotate (Space)"}
        onClick={onToggleAutoRotate}
        className={`rounded-md p-1.5 transition-all hover:bg-white/10 ${autoRotate ? "text-[#00F0FF]" : "text-[#9CA3AF]"}`}
      >
        {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
      <Sep />
      <Hold title="Rotate left (←)" onTick={() => view.current?.rotate(-STEP, 0)}><ArrowLeft className="h-4 w-4" /></Hold>
      <Hold title="Rotate up (↑)" onTick={() => view.current?.rotate(0, -STEP)}><ArrowUp className="h-4 w-4" /></Hold>
      <Hold title="Rotate down (↓)" onTick={() => view.current?.rotate(0, STEP)}><ArrowDown className="h-4 w-4" /></Hold>
      <Hold title="Rotate right (→)" onTick={() => view.current?.rotate(STEP, 0)}><ArrowRight className="h-4 w-4" /></Hold>
      <Sep />
      <Hold title="Zoom in (+)" onTick={() => view.current?.zoom(0.985)}><ZoomIn className="h-4 w-4" /></Hold>
      <Hold title="Zoom out (−)" onTick={() => view.current?.zoom(1.015)}><ZoomOut className="h-4 w-4" /></Hold>
      <Sep />
      <button
        title="Reset view (R)"
        aria-label="Reset view"
        onClick={() => view.current?.reset()}
        className="rounded-md p-1.5 text-[#9CA3AF] transition-all hover:bg-white/10 hover:text-[#00F0FF]"
      >
        <Crosshair className="h-4 w-4" />
      </button>
      <button
        title="Save screenshot of the brain (PNG)"
        aria-label="Save screenshot"
        onClick={screenshot}
        className="rounded-md p-1.5 text-[#9CA3AF] transition-all hover:bg-white/10 hover:text-[#00F0FF]"
      >
        <Camera className="h-4 w-4" />
      </button>
      <Sep />
      <button
        title={quality === "high" ? "Performance mode: off (click to lighten the scene)" : "Performance mode: on (click for full quality)"}
        onClick={onToggleQuality}
        className={`flex items-center gap-1 rounded-md p-1.5 transition-all hover:bg-white/10 ${quality === "low" ? "text-[#F59E0B]" : "text-[#9CA3AF]"}`}
      >
        <Gauge className="h-4 w-4" />
        <span className="font-mono-data text-[9px] uppercase">{quality === "low" ? "Lite" : "HQ"}</span>
      </button>
    </div>
  );
}
