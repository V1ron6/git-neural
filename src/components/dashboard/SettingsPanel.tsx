import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  X,
  Key,
  RefreshCw,
  Github,
  CheckCircle,
  AlertCircle,
  Database,
  Trash2,
} from "lucide-react";

export function SettingsPanel({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [pat, setPat] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const utils = trpc.useUtils();

  const { data: connectionStatus } = trpc.github.getConnectionStatus.useQuery(
    undefined,
    { enabled: isOpen }
  );

  const connectMutation = trpc.github.connectToken.useMutation({
    onSuccess: (data) => {
      setSuccess(`Connected as ${data.username}`);
      setPat("");
      setError("");
      utils.github.getConnectionStatus.invalidate();
    },
    onError: (err) => {
      setError(err.message);
      setSuccess("");
    },
  });

  const disconnectMutation = trpc.github.disconnectToken.useMutation({
    onSuccess: () => {
      setSuccess("Disconnected from GitHub");
      utils.github.getConnectionStatus.invalidate();
    },
  });

  const syncReposMutation = trpc.github.syncRepos.useMutation({
    onSuccess: (data) => {
      setSuccess(`Synced ${data.synced} new repositories`);
      utils.github.getRepos.invalidate();
      utils.neural.getBrainData.invalidate();
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const syncCommitsMutation = trpc.github.syncCommits.useMutation({
    onSuccess: (data) => {
      setSuccess(`Synced ${data.synced} new commits`);
      utils.neural.getBrainData.invalidate();
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const { data: repos } = trpc.github.getRepos.useQuery(
    { page: 1, limit: 50 },
    { enabled: isOpen && !!connectionStatus?.connected }
  );

  const handleConnect = () => {
    if (!pat.trim()) {
      setError("Please enter a Personal Access Token");
      return;
    }
    setError("");
    setSuccess("");
    connectMutation.mutate({ pat: pat.trim() });
  };

  const handleDisconnect = () => {
    disconnectMutation.mutate();
  };

  const handleSyncRepos = () => {
    setError("");
    setSuccess("");
    syncReposMutation.mutate();
  };

  const handleSyncCommits = (repoId: number, repoFullName: string) => {
    setError("");
    syncCommitsMutation.mutate({ repoId, repoFullName });
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-y-0 right-0 z-30 w-[420px] flex flex-col">
      <div className="glass-panel flex h-full flex-col overflow-hidden border-r-0 rounded-r-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 p-4">
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-[#00F0FF]" />
            <h2 className="font-heading text-sm font-semibold text-[#F4F4F5] uppercase tracking-wider">
              Neural Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:text-[#F4F4F5] hover:bg-white/5 transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* GitHub Connection */}
          <div>
            <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-3 flex items-center gap-2">
              <Github className="h-3.5 w-3.5" />
              GitHub Connection
            </h3>

            {connectionStatus?.connected ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/20">
                  <CheckCircle className="h-5 w-5 text-[#10B981] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#F4F4F5] font-medium">
                      Connected to GitHub
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      @{connectionStatus.username}
                    </p>
                  </div>
                  <button
                    onClick={handleDisconnect}
                    disabled={disconnectMutation.isPending}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 transition-all shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <button
                  onClick={handleSyncRepos}
                  disabled={syncReposMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${syncReposMutation.isPending ? "animate-spin" : ""}`}
                  />
                  {syncReposMutation.isPending
                    ? "Syncing Repositories..."
                    : "Sync Repositories"}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                  <label className="block text-xs text-[#9CA3AF] mb-2">
                    Personal Access Token (PAT)
                  </label>
                  <input
                    type="password"
                    value={pat}
                    onChange={(e) => setPat(e.target.value)}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    className="w-full rounded-lg bg-white/5 border border-white/10 py-2.5 px-3 text-xs text-[#F4F4F5] placeholder-[#9CA3AF]/40 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20 font-mono-data"
                  />
                  <p className="text-[10px] text-[#9CA3AF] mt-2 leading-relaxed">
                    Create a PAT at{" "}
                    <span className="text-[#00F0FF]">
                      github.com/settings/tokens
                    </span>{" "}
                    with <span className="text-[#00F0FF]">repo</span> scope for
                    private repositories.
                  </p>
                </div>

                <button
                  onClick={handleConnect}
                  disabled={connectMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all disabled:opacity-50"
                >
                  <Github className="h-4 w-4" />
                  {connectMutation.isPending
                    ? "Connecting..."
                    : "Connect GitHub"}
                </button>
              </div>
            )}
          </div>

          {/* Messages */}
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20 p-3">
              <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" />
              <p className="text-xs text-[#EF4444]">{error}</p>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 rounded-lg bg-[#10B981]/10 border border-[#10B981]/20 p-3">
              <CheckCircle className="h-4 w-4 text-[#10B981] shrink-0" />
              <p className="text-xs text-[#10B981]">{success}</p>
            </div>
          )}

          {/* Repository Sync */}
          {connectionStatus?.connected && repos && repos.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Database className="h-3.5 w-3.5" />
                Sync Commits
              </h3>

              <div className="space-y-1 max-h-[300px] overflow-y-auto">
                {repos.map((repo) => (
                  <div
                    key={repo.id}
                    className="flex items-center gap-2 rounded-lg p-2 hover:bg-white/5 transition-all group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#F4F4F5] truncate">
                        {repo.name}
                      </p>
                      <p className="text-[10px] text-[#9CA3AF]">
                        {repo.language || "No language"}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        handleSyncCommits(repo.id, repo.fullName)
                      }
                      disabled={syncCommitsMutation.isPending}
                      className="flex h-7 items-center gap-1 rounded-md bg-white/5 px-2.5 text-[10px] text-[#9CA3AF] hover:bg-[#00F0FF]/10 hover:text-[#00F0FF] transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${syncCommitsMutation.isPending ? "animate-spin" : ""}`}
                      />
                      Sync
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Info */}
          <div className="rounded-lg bg-white/5 border border-white/5 p-3">
            <h4 className="text-xs font-medium text-[#F4F4F5] mb-2">
              About GitNeuro
            </h4>
            <p className="text-[10px] text-[#9CA3AF] leading-relaxed">
              GitNeuro transforms your GitHub activity into a living neural
              network visualization. Each repository becomes a dendritic branch,
              and every commit creates a synaptic connection that pulses with
              energy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
