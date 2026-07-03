import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { Brain, GitBranch, GitCommit, Sparkles, ArrowRight, Activity } from "lucide-react";

export default function Home() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  // Redirect to dashboard if already logged in
  useEffect(() => {
    if (!isLoading && user) {
      navigate("/dashboard");
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <div className="spinner-arc" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#030303] overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[800px] w-[800px] rounded-full bg-[#00F0FF]/3 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[600px] w-[600px] rounded-full bg-[#8B5CF6]/5 blur-3xl" />
        <div className="absolute top-1/3 left-0 h-[400px] w-[400px] rounded-full bg-[#EC4899]/3 blur-3xl" />
      </div>

      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="relative flex h-8 w-8 items-center justify-center">
            <div className="absolute h-3 w-3 rounded-full bg-[#00F0FF] animate-pulse" />
            <div className="absolute h-6 w-6 rounded-full border border-[#00F0FF]/30" />
          </div>
          <span className="font-heading text-xl font-bold tracking-tight text-[#F4F4F5]">
            Git<span className="text-[#00F0FF]">Neuro</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="text-sm text-[#9CA3AF] hover:text-[#F4F4F5] transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 px-4 py-2 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10">
        <div className="max-w-6xl mx-auto px-8 pt-16 pb-24">
          <div className="text-center mb-20">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 rounded-full bg-[#00F0FF]/5 border border-[#00F0FF]/10 px-4 py-1.5 mb-8">
              <Sparkles className="h-3.5 w-3.5 text-[#00F0FF]" />
              <span className="text-xs text-[#00F0FF] font-medium">
                Your Code. Visualized as a Brain.
              </span>
            </div>

            {/* Title */}
            <h1 className="font-heading text-5xl md:text-7xl font-bold text-[#F4F4F5] mb-6 leading-tight">
              Connect Your
              <br />
              <span className="neon-glow text-[#00F0FF]">Mind</span> to Code
            </h1>

            <p className="text-lg text-[#9CA3AF] max-w-2xl mx-auto mb-10 leading-relaxed">
              GitNeuro transforms your GitHub repositories into a living,
              breathing 3D neural network. Each repository becomes a dendritic
              branch, every commit a synaptic pulse. Watch your development
              brain grow in real-time.
            </p>

            <div className="flex items-center justify-center gap-4">
              <Link
                to="/login"
                className="flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 px-8 py-3.5 text-sm font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all"
              >
                <Brain className="h-5 w-5" />
                Launch Dashboard
              </Link>
              <a
                href="#features"
                className="flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-8 py-3.5 text-sm font-semibold text-[#F4F4F5] hover:bg-white/10 transition-all"
              >
                Learn More
              </a>
            </div>
          </div>

          {/* Feature cards */}
          <div
            id="features"
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            <FeatureCard
              icon={<GitBranch className="h-6 w-6" />}
              title="Neural Branches"
              description="Each repository maps to a dendritic branch extending from a central brain core. The more you develop, the more intricate your neural network becomes."
              color="#00F0FF"
            />
            <FeatureCard
              icon={<GitCommit className="h-6 w-6" />}
              title="Synaptic Commits"
              description="Every commit manifests as a glowing synaptic node that pulses with energy. Watch your coding activity come alive as bioluminescent neural pathways."
              color="#EC4899"
            />
            <FeatureCard
              icon={<Activity className="h-6 w-6" />}
              title="Private Repo Access"
              description="Connect with your GitHub Personal Access Token to visualize private repositories alongside public ones. Full control over your data."
              color="#8B5CF6"
            />
          </div>

          {/* How it works */}
          <div className="mt-24 text-center">
            <h2 className="font-heading text-3xl font-bold text-[#F4F4F5] mb-12">
              How It <span className="text-[#00F0FF]">Works</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                {
                  step: "01",
                  title: "Authenticate",
                  desc: "Sign in with OAuth or create a local account",
                },
                {
                  step: "02",
                  title: "Connect GitHub",
                  desc: "Add your Personal Access Token for repo access",
                },
                {
                  step: "03",
                  title: "Sync Data",
                  desc: "Fetch your repositories and commit history",
                },
                {
                  step: "04",
                  title: "Explore",
                  desc: "Navigate your 3D neural brain in real-time",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative flex flex-col items-center"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#00F0FF]/5 border border-[#00F0FF]/10 mb-4">
                    <span className="font-heading text-lg font-bold text-[#00F0FF]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#F4F4F5] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-24 pt-8 border-t border-white/5 text-center">
            <p className="text-xs text-[#9CA3AF]">
              GitNeuro — Transforming code into cognition. Built with Three.js,
              React, and tRPC.
            </p>
          </div>
        </div>
      </main>

      {/* CRT overlay */}
      <div className="crt-overlay" />
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <div className="glass-panel p-6 group hover:border-white/10 transition-all">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-xl mb-4"
        style={{
          backgroundColor: `${color}10`,
          border: `1px solid ${color}20`,
          color,
        }}
      >
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#F4F4F5] mb-2">{title}</h3>
      <p className="text-sm text-[#9CA3AF] leading-relaxed">{description}</p>
    </div>
  );
}
