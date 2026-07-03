import { Link } from "react-router";
import { ArrowLeft, AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative min-h-screen bg-[#030303] flex items-center justify-center overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-[#00F0FF]/3 blur-3xl" />

      <div className="relative z-10 text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EF4444]/5 border border-[#EF4444]/10 mb-6">
          <AlertTriangle className="h-8 w-8 text-[#EF4444]" />
        </div>
        <h1 className="font-heading text-6xl font-bold text-[#F4F4F5] mb-2">
          404
        </h1>
        <p className="text-sm text-[#9CA3AF] mb-6">
          Neural pathway not found
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/20 px-5 py-2.5 text-sm font-medium text-[#00F0FF] hover:bg-[#00F0FF]/20 transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
