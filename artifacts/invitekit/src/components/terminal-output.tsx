import { ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface TerminalOutputProps {
  title?: string;
  loading?: boolean;
  children: ReactNode;
}

export function TerminalOutput({ title = "OUTPUT", loading, children }: TerminalOutputProps) {
  return (
    <div className="rounded-md border border-green-500/30 bg-black/80 overflow-hidden font-mono shadow-[0_0_15px_rgba(0,255,0,0.05)]">
      <div className="bg-green-900/30 px-4 py-2 border-b border-green-500/30 flex items-center gap-2">
        <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
        <span className="ml-2 text-xs font-bold text-green-600 tracking-widest">{title}</span>
        {loading && <Loader2 className="w-3 h-3 text-green-500 animate-spin ml-auto" />}
      </div>
      <div className="p-4 text-green-400 text-sm overflow-x-auto whitespace-pre-wrap">
        {loading ? (
          <div className="flex items-center gap-2 text-green-700 animate-pulse">
            <span>EXECUTING_PROCESS</span>
            <span className="flex gap-0.5">
              <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
              <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
              <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
            </span>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}