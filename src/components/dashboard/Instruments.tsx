import { useEffect, useMemo, useRef } from "react";
import type { BranchData } from "@/components/brain/BrainScene";
import { heart, PERIOD } from "@/components/brain/pulse";

const DAY = 86_400_000;

function useStats(branches: BranchData[]) {
  return useMemo(() => {
    const now = Date.now();
    const perDay = new Map<number, number>(); // days-ago -> commits
    const lang = new Map<string, { color: string; commits: number }>();
    let last24h = 0;
    let active7d = 0;
    let total = 0;
    for (const b of branches) {
      const key = b.language || "Other";
      const l = lang.get(key) ?? { color: b.color, commits: 0 };
      l.commits += b.commitCount;
      lang.set(key, l);
      total += b.commitCount;
      if (b.commitTimes[0] && now - b.commitTimes[0] < 7 * DAY) active7d++;
      for (const t of b.commitTimes) {
        const ago = Math.floor((now - t) / DAY);
        if (ago < 1) last24h++;
        if (ago < 35) perDay.set(ago, (perDay.get(ago) ?? 0) + 1);
      }
    }
    const langs = [...lang.entries()].sort((a, b) => b[1].commits - a[1].commits);
    return { perDay, langs, last24h, active7d, total };
  }, [branches]);
}

function Panel({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="glass-panel relative px-3 py-2.5">
      <span className="pointer-events-none absolute left-0 top-3 h-4 w-px bg-[#00F0FF]/70" />
      <div className="mb-2 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] shadow-[0_0_6px_#00F0FF]" />
        <h3 className="font-heading text-[10px] uppercase tracking-[0.22em] text-[#9CA3AF]">{title}</h3>
        <div className="ml-auto font-mono-data text-[10px] text-[#00F0FF]">{right}</div>
      </div>
      {children}
    </div>
  );
}

/** Live ECG trace driven by the same heartbeat as the 3D brain. */
function EcgScope() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const W = cv.width, H = cv.height;
    const samples = new Float32Array(260);
    let raf = 0, prev = 0;
    const draw = () => {
      const b = heart.beat;
      const v = b - 0.35 * Math.max(0, prev - b) * 6 + (Math.random() - 0.5) * 0.035; // spike + small undershoot
      prev = b;
      samples.copyWithin(0, 1);
      samples[samples.length - 1] = v;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(0,240,255,0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = "#00F0FF";
      ctx.shadowColor = "#00F0FF";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      samples.forEach((s, i) => {
        const x = (i / (samples.length - 1)) * W;
        const y = H * 0.72 - s * H * 0.6;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={560} height={110} className="h-[55px] w-full" />;
}

function LanguageDonut({ langs, total }: { langs: [string, { color: string; commits: number }][]; total: number }) {
  const R = 30, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 80 80" className="h-[76px] w-[76px] shrink-0 -rotate-90">
        <circle cx="40" cy="40" r={R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7" />
        {langs.map(([name, { color, commits }]) => {
          const len = (commits / Math.max(total, 1)) * C;
          const el = (
            <circle
              key={name}
              cx="40" cy="40" r={R} fill="none" stroke={color} strokeWidth="7"
              strokeDasharray={`${Math.max(len - 1.5, 0)} ${C}`}
              strokeDashoffset={-offset}
              style={{ filter: `drop-shadow(0 0 3px ${color})` }}
            />
          );
          offset += len;
          return el;
        })}
        <g className="rotate-90" style={{ transformOrigin: "40px 40px" }}>
          <text x="40" y="38" textAnchor="middle" className="fill-[#F4F4F5] font-mono-data" fontSize="11">{total}</text>
          <text x="40" y="49" textAnchor="middle" className="fill-[#9CA3AF] font-mono-data" fontSize="5">COMMITS</text>
        </g>
      </svg>
      <div className="min-w-0 flex-1 space-y-1">
        {langs.slice(0, 4).map(([name, { color, commits }]) => (
          <div key={name} className="flex items-center gap-1.5 font-mono-data text-[10px] text-[#9CA3AF]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 5px ${color}` }} />
            <span className="truncate">{name}</span>
            <span className="ml-auto text-[#F4F4F5]">{Math.round((commits / Math.max(total, 1)) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Readout({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex-1 rounded-md border border-white/5 bg-white/[0.02] px-2 py-1.5">
      <div className="font-mono-data text-[8px] uppercase tracking-widest text-[#9CA3AF]">{label}</div>
      <div className="font-mono-data text-sm text-[#F4F4F5]">{value}</div>
    </div>
  );
}

export function LeftInstruments({ branches }: { branches: BranchData[] }) {
  const st = useStats(branches);
  return (
    <div className="hidden w-[320px] flex-col gap-3 [@media(min-height:860px)]:flex">
      <Panel title="Neural Pulse" right={`${Math.round(60 / PERIOD)} BPM`}>
        <EcgScope />
      </Panel>
      <Panel title="Language Spectrum">
        <LanguageDonut langs={st.langs} total={st.total} />
      </Panel>
      <div className="flex gap-3">
        <Readout label="Synapses 24h" value={st.last24h} />
        <Readout label="Active 7d" value={`${st.active7d}/${branches.length}`} />
      </div>
    </div>
  );
}

function Radar({ branches, selected }: { branches: BranchData[]; selected: number | null }) {
  const now = Date.now();
  const SWEEP = 5; // seconds
  return (
    <div className="relative mx-auto h-[128px] w-[128px]">
      <svg viewBox="-50 -50 100 100" className="absolute inset-0">
        {[16, 32, 48].map((r) => <circle key={r} r={r} fill="none" stroke="rgba(0,240,255,0.15)" strokeWidth="0.5" />)}
        <line x1="-48" x2="48" stroke="rgba(0,240,255,0.12)" strokeWidth="0.5" />
        <line y1="-48" y2="48" stroke="rgba(0,240,255,0.12)" strokeWidth="0.5" />
      </svg>
      <div
        className="absolute inset-[2px] rounded-full"
        style={{
          background: "conic-gradient(from 0deg, rgba(0,240,255,0) 0deg, rgba(0,240,255,0.0) 270deg, rgba(0,240,255,0.35) 360deg)",
          animation: `radar-spin ${SWEEP}s linear infinite`,
        }}
      />
      {branches.map((b, i) => {
        const ang = (i * 137.508) % 360;
        const ageDays = b.commitTimes[0] ? (now - b.commitTimes[0]) / DAY : 90;
        const rad = 10 + Math.min(ageDays / 60, 1) * 38; // fresher repos sit near the centre
        const x = 50 + Math.cos((ang * Math.PI) / 180) * rad;
        const y = 50 + Math.sin((ang * Math.PI) / 180) * rad;
        const sel = b.id === selected;
        return (
          <span
            key={b.id}
            title={b.name}
            className="absolute rounded-full"
            style={{
              left: `${x}%`, top: `${y}%`,
              width: sel ? 7 : 4, height: sel ? 7 : 4,
              transform: "translate(-50%,-50%)",
              background: b.color,
              boxShadow: `0 0 ${sel ? 10 : 5}px ${b.color}`,
              // blip flares as the sweep passes its bearing
              animation: `radar-blip ${SWEEP}s linear infinite`,
              animationDelay: `${((((ang + 90) % 360) / 360) * SWEEP).toFixed(2)}s`,
            }}
          />
        );
      })}
    </div>
  );
}

function Heatmap({ perDay }: { perDay: Map<number, number> }) {
  const max = Math.max(1, ...perDay.values());
  const days = Array.from({ length: 35 }, (_, i) => {
    const ago = 34 - i; // oldest first, today last
    return { ago, n: perDay.get(ago) ?? 0 };
  });
  return (
    <div className="flex h-[52px] items-end gap-[2px]">
      {days.map(({ ago, n }) => {
        const k = n / max;
        const c = ago === 0 ? "236,72,153" : "0,240,255";
        return (
          <div
            key={ago}
            title={`${n} commits · ${ago}d ago`}
            className="flex-1 rounded-t-[2px]"
            style={{
              height: `${Math.max(8, k * 100)}%`,
              background: n === 0 ? "rgba(255,255,255,0.05)" : `rgba(${c},${0.25 + 0.75 * k})`,
              boxShadow: k > 0.6 ? `0 0 8px rgba(${c},0.7)` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

export function RightInstruments({ branches, selected }: { branches: BranchData[]; selected: number | null }) {
  const st = useStats(branches);
  return (
    <div className="hidden w-[380px] flex-col gap-3 [@media(min-height:860px)]:flex">
      <div className="flex gap-3">
        <div className="glass-panel relative flex-1 px-3 py-2.5">
          <span className="pointer-events-none absolute right-0 top-3 h-4 w-px bg-[#EC4899]/70" />
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899] shadow-[0_0_6px_#EC4899]" />
            <h3 className="font-heading text-[10px] uppercase tracking-[0.22em] text-[#9CA3AF]">Repo Radar</h3>
          </div>
          <Radar branches={branches} selected={selected} />
        </div>
        <div className="flex w-[130px] flex-col gap-3">
          <Readout label="Repos" value={branches.length} />
          <Readout label="Synapses" value={st.total} />
          <Readout label="Languages" value={st.langs.length} />
        </div>
      </div>
      <Panel title="Activity · 35 days" right={`${st.last24h} today`}>
        <Heatmap perDay={st.perDay} />
      </Panel>
    </div>
  );
}
