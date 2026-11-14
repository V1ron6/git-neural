// MRI-style scan HUD: edge ticks, corner brackets, crosshair, sweeping scan line.
export function ScanOverlay({ repos, commits }: { repos: number; commits: number }) {
  const tick =
    "repeating-linear-gradient(to bottom, rgba(0,240,255,0.35) 0, rgba(0,240,255,0.35) 1px, transparent 1px, transparent 12px)";
  const bracket = "absolute h-6 w-6 border-[#00F0FF]/50";
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="absolute inset-y-0 left-0 w-2" style={{ backgroundImage: tick }} />
      <div className="absolute inset-y-0 right-0 w-2" style={{ backgroundImage: tick }} />
      <div className={`${bracket} left-3 top-3 border-l border-t`} />
      <div className={`${bracket} right-3 top-3 border-r border-t`} />
      <div className={`${bracket} bottom-3 left-3 border-b border-l`} />
      <div className={`${bracket} bottom-3 right-3 border-b border-r`} />
      <div className="absolute inset-y-0 left-1/2 w-px bg-[#00F0FF]/[0.06]" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#00F0FF]/[0.06]" />
      <div className="scan-sweep absolute inset-x-0 h-24" />
      <div className="absolute left-1/2 top-[68px] -translate-x-1/2 font-mono-data text-[9px] tracking-[0.25em] text-[#00F0FF]/60">
        SCAN // {repos} REPOS · {commits} SYNAPSES · LIVE
      </div>
    </div>
  );
}
