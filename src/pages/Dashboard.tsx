import { useState, useCallback } from "react";
import { trpc } from "@/providers/trpc";
import { BrainScene, type BranchData } from "@/components/brain/BrainScene";
import { TopBar } from "@/components/dashboard/TopBar";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { CommitStream, type CommitData } from "@/components/dashboard/CommitStream";
import { BottomBar } from "@/components/dashboard/BottomBar";
import { SettingsPanel } from "@/components/dashboard/SettingsPanel";

export default function Dashboard() {
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Fetch brain data from neural router
  const { data: brainData, isLoading: brainLoading } =
    trpc.neural.getBrainData.useQuery(undefined, {
      staleTime: 1000 * 60, // 1 minute
    });

  // Get selected branch data
  const selectedBranch = brainData?.branches?.find(
    (b) => b.id === selectedBranchId
  ) || null;

  // Fetch commits for selected branch
  const { data: commitsData, isLoading: commitsLoading } =
    trpc.github.getCommits.useQuery(
      { repoId: selectedBranchId || 0, page: 1, limit: 50 },
      { enabled: !!selectedBranchId }
    );

  const handleSelectBranch = useCallback((id: number) => {
    setSelectedBranchId((prev) => (prev === id ? null : id));
  }, []);

  const handleBranchHover = useCallback((_id: number | null) => {
    // Can be used for tooltip or additional highlighting
  }, []);

  const branches: BranchData[] = brainData?.branches || [];
  const commits: CommitData[] =
    commitsData?.map((c) => ({
      id: c.id,
      sha: c.sha,
      message: c.message,
      authorName: c.authorName,
      authorEmail: c.authorEmail,
      authorAvatar: c.authorAvatar,
      committedAt: c.committedAt,
      additions: c.additions,
      deletions: c.deletions,
    })) || [];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#030303]">
      {/* 3D Brain Scene - Background */}
      {brainLoading ? (
        <div className="flex h-full items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="spinner-arc" />
            <p className="text-xs text-[#9CA3AF] font-mono-data animate-pulse">
              Initializing Neural Uplink...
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
              No Neural Data Found
            </h2>
            <p className="text-sm text-[#9CA3AF]">
              Connect your GitHub account and sync your repositories to see your
              code activity visualized as a neural network.
            </p>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="mt-2 flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 px-5 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all"
            >
              Open Settings
            </button>
          </div>
        </div>
      ) : (
        <BrainScene branches={branches} onBranchHover={handleBranchHover} />
      )}

      {/* HUD Overlay */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top Bar */}
        <div className="pointer-events-auto">
          <TopBar onSettingsClick={() => setIsSettingsOpen(true)} />
        </div>

        {/* Left Sidebar */}
        {branches.length > 0 && (
          <div className="absolute left-4 top-20 bottom-16 pointer-events-auto">
            <Sidebar
              branches={branches}
              selectedBranch={selectedBranchId}
              onSelectBranch={handleSelectBranch}
            />
          </div>
        )}

        {/* Right Commit Stream */}
        {branches.length > 0 && (
          <div className="absolute right-4 top-20 bottom-16 pointer-events-auto">
            <CommitStream
              branch={selectedBranch}
              commits={commits}
              isLoading={commitsLoading}
            />
          </div>
        )}

        {/* Bottom Bar */}
        {branches.length > 0 && (
          <div className="absolute left-4 right-4 bottom-4 pointer-events-auto">
            <BottomBar
              totalRepos={brainData?.totalRepos || 0}
              totalCommits={brainData?.totalCommits || 0}
            />
          </div>
        )}
      </div>

      {/* Settings Panel */}
      {isSettingsOpen && (
        <div className="absolute inset-0 z-30 flex justify-end bg-black/40 backdrop-blur-sm">
          <SettingsPanel
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
          />
        </div>
      )}

      {/* CRT Scanline Overlay */}
      <div className="crt-overlay" />
    </div>
  );
}
