import { useState } from "react";
import { Link } from "react-router";
import { trpc } from "@/providers/trpc";
import { Activity, User, Lock, Mail, ArrowRight, Brain, Zap } from "lucide-react";

function getOAuthUrl() {
  const authUrl = import.meta.env.VITE_KIMI_AUTH_URL;
  const appID = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${authUrl}/api/oauth/authorize`);
  url.searchParams.set("client_id", appID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "profile");
  url.searchParams.set("state", state);

  return url.toString();
}

export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const registerMutation = trpc.localAuth.register.useMutation({
    onSuccess: (data) => {
      localStorage.setItem("local_auth_token", data.token);
      window.location.href = "/";
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const loginMutation = trpc.localAuth.login.useMutation({
    onSuccess: (data) => {
      localStorage.setItem("local_auth_token", data.token);
      window.location.href = "/";
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please fill in all required fields");
      return;
    }

    if (mode === "register") {
      registerMutation.mutate({
        username: username.trim(),
        password,
        displayName: displayName.trim() || undefined,
        email: email.trim() || undefined,
      });
    } else {
      loginMutation.mutate({
        username: username.trim(),
        password,
      });
    }
  };

  const isPending = registerMutation.isPending || loginMutation.isPending;

  return (
    <div className="relative min-h-screen bg-[#030303] flex items-center justify-center overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0">
        {/* Gradient orbs */}
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-[#00F0FF]/5 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/5 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-[#EC4899]/3 blur-3xl" />
      </div>

      {/* Main card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        {/* Logo area */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-[#00F0FF]/5 border border-[#00F0FF]/10 mb-4">
            <Brain className="h-8 w-8 text-[#00F0FF]" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-[#F4F4F5]">
            Git<span className="text-[#00F0FF]">Neuro</span>
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-2">
            Visualize your code as a living neural network
          </p>
        </div>

        {/* Auth card */}
        <div className="glass-panel p-6">
          {/* Tabs */}
          <div className="flex mb-6 bg-white/5 rounded-lg p-1">
            <button
              onClick={() => { setMode("login"); setError(""); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                mode === "login"
                  ? "bg-[#00F0FF]/10 text-[#00F0FF]"
                  : "text-[#9CA3AF] hover:text-[#F4F4F5]"
              }`}
            >
              <User className="h-4 w-4" />
              Sign In
            </button>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                mode === "register"
                  ? "bg-[#00F0FF]/10 text-[#00F0FF]"
                  : "text-[#9CA3AF] hover:text-[#F4F4F5]"
              }`}
            >
              <Zap className="h-4 w-4" />
              Get Started
            </button>
          </div>

          {/* OAuth button */}
          <a
            href={getOAuthUrl()}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/5 border border-white/10 py-3 text-sm font-medium text-[#F4F4F5] hover:bg-white/10 transition-all mb-4"
          >
            <Activity className="h-4 w-4 text-[#00F0FF]" />
            Continue with Kimi OAuth
          </a>

          {/* Divider */}
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-[10px] text-[#9CA3AF] uppercase tracking-wider">
              or use password
            </span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full rounded-lg bg-white/5 border border-white/10 py-2.5 pl-10 pr-3 text-sm text-[#F4F4F5] placeholder-[#9CA3AF]/50 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20"
              />
            </div>

            {mode === "register" && (
              <>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display Name (optional)"
                    className="w-full rounded-lg bg-white/5 border border-white/10 py-2.5 pl-10 pr-3 text-sm text-[#F4F4F5] placeholder-[#9CA3AF]/50 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20"
                  />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="w-full rounded-lg bg-white/5 border border-white/10 py-2.5 pl-10 pr-3 text-sm text-[#F4F4F5] placeholder-[#9CA3AF]/50 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-lg bg-white/5 border border-white/10 py-2.5 pl-10 pr-3 text-sm text-[#F4F4F5] placeholder-[#9CA3AF]/50 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20 p-3">
                <p className="text-xs text-[#EF4444]">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all disabled:opacity-50"
            >
              {isPending ? (
                <div className="spinner-arc h-4 w-4 border-t-2" />
              ) : (
                <>
                  {mode === "login" ? "Sign In" : "Create Account"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Back link */}
        <div className="text-center mt-6">
          <Link
            to="/"
            className="text-xs text-[#9CA3AF] hover:text-[#F4F4F5] transition-colors"
          >
            Back to home
          </Link>
        </div>
      </div>

      {/* CRT overlay */}
      <div className="crt-overlay" />
    </div>
  );
}
