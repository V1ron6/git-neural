import { Link } from "react-router";
import { Activity, Settings, Unplug } from "lucide-react";
import type { GhUser } from "@/lib/github";

export function TopBar({
  user,
  onSettingsClick,
  onDisconnect,
  demo = false,
}: {
  demo?: boolean;
  user: GhUser | null;
  onSettingsClick: () => void;
  onDisconnect: () => void;
}) {
  return (
    <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-4 md:px-6">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-3">
        <div className="relative flex h-8 w-8 items-center justify-center">
          <div className="absolute h-3 w-3 rounded-full bg-[#00F0FF] animate-pulse" />
          <div className="absolute h-6 w-6 rounded-full border border-[#00F0FF]/30" />
        </div>
        <span className="font-heading text-xl font-bold tracking-tight text-[#F4F4F5]">
          Git<span className="text-[#00F0FF]">Neuro</span>
        </span>
      </Link>

      {/* Right side */}
      <div className="flex items-center gap-2 md:gap-4">
        {user && (
          <div className="hidden items-center gap-3 glass-panel px-4 py-2 sm:flex">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.login} className="h-7 w-7 rounded-full border border-[#00F0FF]/30" />
            ) : (
              <span className="h-7 w-7 rounded-full border border-[#00F0FF]/30 bg-[#00F0FF]/10" />
            )}
            <span className="text-sm text-[#F4F4F5] font-medium">{user.name || user.login}</span>
            <span className="hidden sm:inline text-xs text-[#9CA3AF] bg-[#00F0FF]/10 px-2 py-0.5 rounded-full">@{user.login}</span>
          </div>
        )}

        <button
          onClick={onSettingsClick}
          title="Settings"
          aria-label="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-lg glass-panel text-[#9CA3AF] hover:text-[#00F0FF] hover:border-[#00F0FF]/30 transition-all"
        >
          <Settings className="h-4 w-4" />
        </button>

        {user ? (
          <button
            onClick={onDisconnect}
            title={demo ? "Exit demo" : "Disconnect GitHub (removes the token from this browser)"}
            aria-label={demo ? "Exit demo" : "Disconnect GitHub"}
            className="flex h-9 w-9 items-center justify-center rounded-lg glass-panel text-[#9CA3AF] hover:text-[#EF4444] hover:border-[#EF4444]/30 transition-all"
          >
            <Unplug className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={onSettingsClick}
            className="flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 px-4 py-2 text-sm font-medium text-[#00F0FF] border border-[#00F0FF]/20 hover:bg-[#00F0FF]/20 transition-all"
          >
            <Activity className="h-4 w-4" />
            Connect
          </button>
        )}
      </div>
    </div>
  );
}
