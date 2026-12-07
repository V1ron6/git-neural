import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { BrainScene, type BranchData, type ViewApi } from "@/components/brain/BrainScene";
import { TopBar } from "@/components/dashboard/TopBar";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { CommitStream } from "@/components/dashboard/CommitStream";
import type { CommitData } from "@/lib/commitUtils";
import { BottomBar } from "@/components/dashboard/BottomBar";
import { ScanOverlay } from "@/components/dashboard/ScanOverlay";
import { LeftInstruments, RightInstruments } from "@/components/dashboard/Instruments";
import { ViewControls } from "@/components/dashboard/ViewControls";
import { LanguageLegend } from "@/components/dashboard/LanguageLegend";
import { SettingsPanel } from "@/components/dashboard/SettingsPanel";
import { LiveToasts, type Toast } from "@/components/dashboard/LiveToasts";
import { DEFAULT_FILTERS, GithubError, tokenStore, type RepoFilters } from "@/lib/github";
import { useBrainData } from "@/hooks/useBrainData";
import { useLiveCommits } from "@/hooks/useLiveCommits";
import { isNarrowViewport, usePref } from "@/hooks/usePref";

const NO_BRANCHES: BranchData[] = [];

export default function Dashboard() {
  const [token, setToken] = useState<string | null>(() => tokenStore.get());
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const viewRef = useRef<ViewApi | null>(null);
  const toggleAutoRotate = useCallback(() => setAutoRotate((v) => !v), []);

  // Persisted UI preferences
  const [qualityPref, setQualityPref] = usePref<"high" | "low">("git-neural:v2:quality", "high");
  const [autoLow, setAutoLow] = useState(false); // session-only fallback from the FPS guard
  const quality = autoLow ? "low" : qualityPref;
  const [live, setLive] = usePref("git-neural:v2:live", true);
  const [crt, setCrt] = usePref("git-neural:v2:crt", true);
  const [filters, setFilters] = usePref<RepoFilters>("git-neural:v2:filters", DEFAULT_FILTERS);
  const narrow = useMemo(() => isNarrowViewport(), []);
  const [leftOpen, setLeftOpen] = usePref("git-neural:v2:left-open", !narrow);
  const [rightOpen, setRightOpen] = usePref("git-neural:v2:right-open", !narrow);
  // On phones only one panel fits at a time
  const toggleLeft = useCallback(() => {
    setLeftOpen((o) => !o);
    if (isNarrowViewport()) setRightOpen(false);
  }, [setLeftOpen, setRightOpen]);
  const toggleRight = useCallback(() => {
    setRightOpen((o) => !o);
    if (isNarrowViewport()) setLeftOpen(false);
  }, [setLeftOpen, setRightOpen]);
  const [demo, setDemo] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const pushToast = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { ...t, id }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 6000);
  }, []);
  const toggleQuality = useCallback(() => {
    setQualityPref(quality === "high" ? "low" : "high");
    setAutoLow(false);
  }, [quality, setQualityPref]);
  // Auto fallback when the scene can't hold ~30fps (session only; the manual toggle is what persists)
  const handleLowFps = useCallback(() => {
    setAutoLow(true);
    pushToast({ title: "Performance mode on", sub: "Low frame rate detected. Toggle HQ in the top bar to undo.", color: "#F59E0B" });
  }, [pushToast]);

  // Everything is loaded straight from GitHub in the browser
  const { data, isLoading, isFetching, error, progress, refresh } = useBrainData(token, filters, demo);
  const branches = data?.branches ?? NO_BRANCHES;

  const pollMs = Number(new URLSearchParams(window.location.search).get("pollMs")) || 60_000;

  // A rejected token is dropped so the user is asked to reconnect
  useEffect(() => {
    if (error instanceof GithubError && error.status === 401) {
      tokenStore.clear();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to an external (network) failure
      setToken(null);
    }
  }, [error]);

  // Repos the user has hidden from the brain (remembered per browser)
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(() => {
    try {
      return new Set<number>(JSON.parse(localStorage.getItem("git-neural:hidden") || "[]"));
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("git-neural:hidden", JSON.stringify([...hiddenIds]));
    } catch {
      /* storage unavailable */
    }
  }, [hiddenIds]);

  const shown = useMemo(() => branches.filter((b) => !hiddenIds.has(b.id)), [branches, hiddenIds]);

  useLiveCommits({
    token,
    data,
    repos: shown,
    enabled: live && !isFetching,
    intervalMs: pollMs,
    onNew: (repo, fresh) =>
      pushToast({
        title: `${repo.name} · ${fresh.length > 1 ? `${fresh.length} new commits` : "new commit"}`,
        sub: fresh[0].message.split("\n")[0].slice(0, 70) || fresh[0].sha.slice(0, 7),
        color: repo.color,
      }),
  });
  const selectedBranch = branches.find((b) => b.id === selectedBranchId) || null;

  const toggleVisible = useCallback((id: number) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setSelectedBranchId((sel) => (sel === id ? null : sel));
  }, []);
  const setHidden = useCallback((ids: number[]) => {
    setHiddenIds(new Set(ids));
    setSelectedBranchId((sel) => (sel !== null && ids.includes(sel) ? null : sel));
  }, []);

  const handleSelectBranch = useCallback((id: number) => {
    setSelectedBranchId((prev) => (prev === id ? null : id));
  }, []);

  const handleConnected = useCallback((t: string) => {
    setToken(t);
    setDemo(false);
    setIsSettingsOpen(false);
  }, []);

  const handleDisconnect = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setDemo(false);
    setSelectedBranchId(null);
  }, []);

  // Commit stream for the selected repo (newest 60, already in memory)
  const commits: CommitData[] = useMemo(
    () =>
      (selectedBranchId !== null ? data?.recent[selectedBranchId] : undefined)?.map((c, i) => ({
        id: i,
        sha: c.sha,
        message: c.message,
        authorName: c.authorName,
        authorEmail: c.authorEmail,
        authorAvatar: c.authorAvatar,
        committedAt: new Date(c.committedAt),
        additions: c.additions ?? null,
        deletions: c.deletions ?? null,
      })) ?? [],
    [data, selectedBranchId],
  );

  const totalCommits = useMemo(() => branches.reduce((n, b) => n + b.commitCount, 0), [branches]);
  const brainLoading = (!!token || demo) && isLoading;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#030303]">
      {/* 3D Brain Scene - Background */}
      {brainLoading ? (
        <div className="flex h-full items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="spinner-arc" />
            <p className="text-xs text-[#9CA3AF] font-mono-data animate-pulse">
              {progress.total > 0
                ? `Growing neurons ${progress.done}/${progress.total} repos...`
                : "Initializing Neural Uplink..."}
            </p>
          </div>
        </div>
      ) : branches.length === 0 ? (
        <div className="flex h-full items-center justify-center">
          <div className="flex flex-col items-center gap-4 max-w-md text-center">
            <div className="h-16 w-16 rounded-full bg-[#00F0FF]/5 border border-[#00F0FF]/10 flex items-center justify-center">
              <div className="h-4 w-4 rounded-full bg-[#00F0FF]/30" />
            </div>
            <h2 className="font-heading text-xl font-bold text-[#F4F4F5]">
              {token ? (error ? "Could not load GitHub data" : "No Repositories Found") : "No Neural Data Yet"}
            </h2>
            <p className="text-sm text-[#9CA3AF]">
              {token
                ? error instanceof Error
                  ? error.message
                  : "No non-fork, non-archived repositories were found for this token."
                : "Connect a GitHub Personal Access Token. It stays in this browser and your repositories and commits are fetched directly from GitHub."}
            </p>
            <button
              onClick={() => (token ? refresh() : setIsSettingsOpen(true))}
              className="mt-2 flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 px-5 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all"
            >
              {token ? "Retry" : "Connect GitHub"}
            </button>
            {!token && (
              <button
                onClick={() => setDemo(true)}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-5 py-2 text-sm text-[#9CA3AF] transition-all hover:border-[#EC4899]/40 hover:text-[#EC4899]"
              >
                <Sparkles className="h-4 w-4" />
                Try the demo
              </button>
            )}
          </div>
        </div>
      ) : (
        <BrainScene
          branches={shown}
          autoRotate={autoRotate}
          viewRef={viewRef}
          quality={quality}
          onLowFps={handleLowFps}
          selectedBranch={selectedBranchId}
          onBranchSelect={handleSelectBranch}
        />
      )}

      {/* HUD Overlay */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top Bar */}
        <div className="pointer-events-auto">
          <TopBar
            user={data?.user ?? null}
            demo={demo && !token}
            onSettingsClick={() => setIsSettingsOpen(true)}
            onDisconnect={handleDisconnect}
          />
        </div>

        {/* Left Sidebar */}
        {branches.length > 0 && (
          <div
            className="absolute left-4 top-20 bottom-16 flex flex-col gap-3 pointer-events-auto transition-transform duration-300 ease-out"
            style={{ transform: leftOpen ? "none" : "translateX(calc(-100% - 1rem))" }}
          >
            <button
              onClick={toggleLeft}
              title={leftOpen ? "Collapse sidebar" : "Expand sidebar"}
              aria-expanded={leftOpen}
              aria-label={leftOpen ? "Collapse sidebar" : "Expand sidebar"}
              className="glass-panel absolute -right-7 top-1/2 z-10 flex h-14 w-6 -translate-y-1/2 items-center justify-center text-[#9CA3AF] transition-colors hover:text-[#00F0FF]"
            >
              {leftOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            <div className="min-h-0 flex-1">
              <Sidebar
                branches={branches}
                selectedBranch={selectedBranchId}
                onSelectBranch={handleSelectBranch}
                hiddenIds={hiddenIds}
                onToggleVisible={toggleVisible}
                onSetHidden={setHidden}
              />
            </div>
            <LeftInstruments branches={shown} />
          </div>
        )}

        {/* Right Commit Stream */}
        {branches.length > 0 && (
          <div
            className="absolute right-4 top-20 bottom-16 flex flex-col gap-3 pointer-events-auto transition-transform duration-300 ease-out"
            style={{ transform: rightOpen ? "none" : "translateX(calc(100% + 1rem))" }}
          >
            <button
              onClick={toggleRight}
              title={rightOpen ? "Collapse panel" : "Expand panel"}
              aria-expanded={rightOpen}
              aria-label={rightOpen ? "Collapse panel" : "Expand panel"}
              className="glass-panel absolute -left-7 top-1/2 z-10 flex h-14 w-6 -translate-y-1/2 items-center justify-center text-[#9CA3AF] transition-colors hover:text-[#00F0FF]"
            >
              {rightOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <div className="min-h-0 flex-1">
              <CommitStream key={selectedBranchId ?? "none"} branch={selectedBranch} commits={commits} isLoading={false} token={token} />
            </div>
            <RightInstruments branches={shown} selected={selectedBranchId} />
          </div>
        )}

        {/* Language legend */}
        {branches.length > 0 && (
          <div className="absolute left-1/2 bottom-16 hidden -translate-x-1/2 pointer-events-auto md:block">
            <LanguageLegend branches={shown} />
          </div>
        )}

        {/* View controls: rotate / zoom / reset */}
        {branches.length > 0 && (
          <div className="absolute left-1/2 top-24 -translate-x-1/2 pointer-events-auto">
            <ViewControls view={viewRef} autoRotate={autoRotate} onToggleAutoRotate={toggleAutoRotate} quality={quality} onToggleQuality={toggleQuality} />
          </div>
        )}

        {branches.length > 0 && shown.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="font-mono-data text-xs text-[#9CA3AF]">All repos hidden — use the eye icons or "All" in the sidebar</p>
          </div>
        )}

        {/* Bottom Bar */}
        {branches.length > 0 && (
          <div className="absolute left-4 right-4 bottom-4 pointer-events-auto">
            <BottomBar totalRepos={branches.length} totalCommits={totalCommits} demo={demo && !token} />
          </div>
        )}
      </div>

      {/* Settings Panel */}
      {isSettingsOpen && (
        <div className="absolute inset-0 z-30 flex justify-end bg-black/40 backdrop-blur-sm">
          <SettingsPanel
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            user={demo && !token ? null : (data?.user ?? null)}
            repoCount={branches.length}
            commitCount={totalCommits}
            isRefreshing={isFetching}
            onConnected={handleConnected}
            onDisconnect={handleDisconnect}
            onRefresh={refresh}
            live={live}
            onLiveChange={setLive}
            filters={filters}
            onFiltersChange={setFilters}
            crt={crt}
            onCrtChange={setCrt}
          />
        </div>
      )}

      {branches.length > 0 && (
        <ScanOverlay repos={shown.length} commits={shown.reduce((n, b) => n + b.commitCount, 0)} />
      )}

      <LiveToasts toasts={toasts} />

      {/* CRT Scanline Overlay */}
      {crt && <div className="crt-overlay" />}
    </div>
  );
}
