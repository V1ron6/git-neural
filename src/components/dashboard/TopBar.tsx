import { Link } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { Activity, Settings, LogOut } from "lucide-react";

export function TopBar({
  onSettingsClick,
}: {
  onSettingsClick: () => void;
}) {
  const { user, logout } = useAuth();

  return (
    <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="relative flex h-8 w-8 items-center justify-center">
          <div className="absolute h-3 w-3 rounded-full bg-[#00F0FF] animate-pulse" />
          <div className="absolute h-6 w-6 rounded-full border border-[#00F0FF]/30" />
        </div>
        <span className="font-heading text-xl font-bold tracking-tight text-[#F4F4F5]">
          Git<span className="text-[#00F0FF]">Neuro</span>
        </span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {user ? (
          <>
            <div className="flex items-center gap-3 glass-panel px-4 py-2">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-full border border-[#00F0FF]/30"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00F0FF]/10 border border-[#00F0FF]/30">
                  <span className="text-xs font-medium text-[#00F0FF]">
                    {user.name?.charAt(0)?.toUpperCase() || "U"}
                  </span>
                </div>
              )}
              <span className="text-sm text-[#F4F4F5] font-medium">
                {user.name}
              </span>
              <span className="text-xs text-[#9CA3AF] bg-[#00F0FF]/10 px-2 py-0.5 rounded-full">
                {user.authType}
              </span>
            </div>

            <button
              onClick={onSettingsClick}
              className="flex h-9 w-9 items-center justify-center rounded-lg glass-panel text-[#9CA3AF] hover:text-[#00F0FF] hover:border-[#00F0FF]/30 transition-all"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              onClick={logout}
              className="flex h-9 w-9 items-center justify-center rounded-lg glass-panel text-[#9CA3AF] hover:text-[#EF4444] hover:border-[#EF4444]/30 transition-all"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 px-4 py-2 text-sm font-medium text-[#00F0FF] border border-[#00F0FF]/20 hover:bg-[#00F0FF]/20 transition-all"
          >
            <Activity className="h-4 w-4" />
            Sign In
          </Link>
        )}
      </div>
    </div>
  );
}
