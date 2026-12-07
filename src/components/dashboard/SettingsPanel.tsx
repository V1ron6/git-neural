import { useState } from "react";
import { X, Key, RefreshCw, Github, CheckCircle, AlertCircle, Trash2, ShieldAlert, Radio } from "lucide-react";
import { getUser, tokenStore, type GhUser, type RepoFilters, type RangeKey } from "@/lib/github";
import { useRateLimit } from "@/hooks/useRateLimit";

export function SettingsPanel({
  isOpen,
  onClose,
  user,
  repoCount,
  commitCount,
  isRefreshing,
  onConnected,
  onDisconnect,
  onRefresh,
  live,
  onLiveChange,
  filters,
  onFiltersChange,
  crt,
  onCrtChange,
}: {
  filters: RepoFilters;
  onFiltersChange: (f: RepoFilters) => void;
  crt: boolean;
  onCrtChange: (v: boolean) => void;
  live: boolean;
  onLiveChange: (v: boolean) => void;
  isOpen: boolean;
  onClose: () => void;
  user: GhUser | null;
  repoCount: number;
  commitCount: number;
  isRefreshing: boolean;
  onConnected: (token: string) => void;
  onDisconnect: () => void;
  onRefresh: () => void;
}) {
  const rate = useRateLimit();
  const [pat, setPat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleConnect = async () => {
    const token = pat.trim();
    if (!token) {
      setError("Please enter a Personal Access Token");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await getUser(token); // validates the token against GitHub
      tokenStore.set(token);
      setPat("");
      onConnected(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach GitHub");
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-y-0 right-0 z-30 w-[min(420px,100vw)] flex flex-col">
      <div className="glass-panel flex h-full flex-col overflow-hidden border-r-0 rounded-r-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 p-4">
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-[#00F0FF]" />
            <h2 className="font-heading text-sm font-semibold text-[#F4F4F5] uppercase tracking-wider">Neural Settings</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:text-[#F4F4F5] hover:bg-white/5 transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-3 flex items-center gap-2">
              <Github className="h-3.5 w-3.5" />
              GitHub Connection
            </h3>

            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/20">
                  <CheckCircle className="h-5 w-5 text-[#10B981] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#F4F4F5] font-medium">Connected to GitHub</p>
                    <p className="text-xs text-[#9CA3AF]">
                      @{user.login} · {repoCount} repos · {commitCount} commits
                    </p>
                  </div>
                  <button
                    onClick={onDisconnect}
                    title="Remove token from this browser"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 transition-all shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <button
                  onClick={onRefresh}
                  disabled={isRefreshing}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                  {isRefreshing ? "Refreshing from GitHub..." : "Refresh all data"}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                  <label className="block text-xs text-[#9CA3AF] mb-2">Personal Access Token (PAT)</label>
                  <input
                    type="password"
                    value={pat}
                    onChange={(e) => setPat(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleConnect()}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    autoComplete="off"
                    className="w-full rounded-lg bg-white/5 border border-white/10 py-2.5 px-3 text-xs text-[#F4F4F5] placeholder-[#9CA3AF]/40 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20 font-mono-data"
                  />
                  <p className="text-[10px] text-[#9CA3AF] mt-2 leading-relaxed">
                    Create a token at <span className="text-[#00F0FF]">github.com/settings/tokens</span>. A fine-grained,
                    read-only token (Contents + Metadata: read) is enough; a classic token needs{" "}
                    <span className="text-[#00F0FF]">repo</span> scope for private repositories.
                  </p>
                </div>

                <button
                  onClick={handleConnect}
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all disabled:opacity-50"
                >
                  <Github className="h-4 w-4" />
                  {busy ? "Verifying..." : "Connect GitHub"}
                </button>
              </div>
            )}
          </div>

          {user && (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/5 bg-white/5 p-3">
              <input type="checkbox" checked={live} onChange={(e) => onLiveChange(e.target.checked)} className="mt-0.5 accent-[#00F0FF]" />
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#F4F4F5]">
                  <Radio className="h-3.5 w-3.5 text-[#EC4899]" />
                  Live commit flash
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-[#9CA3AF]">
                  Checks visible repos for new commits every minute. A new commit grows a branch, flares the repo and fires a
                  cascade. Unchanged repos cost no API quota.
                </p>
              </div>
            </label>
          )}

          {user && (
            <div className="space-y-3 rounded-lg border border-white/5 bg-white/5 p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">Repositories</h3>
              <label className="block text-[10px] text-[#9CA3AF]">
                Commit history range
                <select
                  value={filters.range}
                  onChange={(e) => onFiltersChange({ ...filters, range: e.target.value as RangeKey })}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0b0d] px-2 py-1.5 text-xs text-[#F4F4F5] focus:border-[#00F0FF]/30 focus:outline-none"
                >
                  <option value="all">All time</option>
                  <option value="365">Last 12 months</option>
                  <option value="90">Last 90 days</option>
                  <option value="30">Last 30 days</option>
                </select>
              </label>
              {([
                ["priv", "Include private repositories"],
                ["forks", "Include forks"],
                ["archived", "Include archived"],
              ] as const).map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center gap-2 text-xs text-[#F4F4F5]">
                  <input
                    type="checkbox"
                    checked={filters[k]}
                    onChange={(e) => onFiltersChange({ ...filters, [k]: e.target.checked })}
                    className="accent-[#00F0FF]"
                  />
                  {label}
                </label>
              ))}
              <p className="text-[10px] leading-relaxed text-[#9CA3AF]">Changes reload from GitHub (cached repos are reused).</p>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/5 bg-white/5 p-3">
            <input type="checkbox" checked={crt} onChange={(e) => onCrtChange(e.target.checked)} className="accent-[#00F0FF]" />
            <span className="text-xs font-medium text-[#F4F4F5]">Scanline overlay (CRT effect)</span>
          </label>

          {rate && (
            <p className="text-[10px] text-[#9CA3AF]">
              GitHub API quota: {rate.remaining}/{rate.limit} remaining, resets {new Date(rate.reset).toLocaleTimeString()}
            </p>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20 p-3">
              <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" />
              <p className="text-xs text-[#EF4444]">{error}</p>
            </div>
          )}

          <div className="rounded-lg bg-[#F59E0B]/5 border border-[#F59E0B]/20 p-3">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
              <ShieldAlert className="h-3.5 w-3.5" />
              Where your token lives
            </div>
            <p className="text-[10px] text-[#9CA3AF] leading-relaxed">
              Stored only in this browser (localStorage) and sent only to api.github.com. There is no server or database.
              Anyone with access to this browser profile can read it, so use a read-only token and press disconnect on shared
              machines.
            </p>
          </div>

          <div className="rounded-lg bg-white/5 border border-white/5 p-3">
            <h4 className="text-xs font-medium text-[#F4F4F5] mb-2">About GitNeuro</h4>
            <p className="text-[10px] text-[#9CA3AF] leading-relaxed">
              Each repository becomes a root and every commit grows its own branch. Up to 40 recently pushed repos
              (forks and archived excluded) and 500 commits per repo are loaded.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
