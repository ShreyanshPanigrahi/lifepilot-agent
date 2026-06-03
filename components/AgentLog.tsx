"use client";

import { useEffect, useState } from "react";
import { AgentLogEntry, AgentLogLevel } from "@/lib/types";
import { Terminal, CheckCircle2, AlertTriangle, Info, Zap } from "lucide-react";

const levelConfig: Record<AgentLogLevel, { icon: typeof Info; color: string; prefix: string }> = {
  info:    { icon: Info,          color: "text-slate-400",  prefix: "·" },
  warning: { icon: AlertTriangle, color: "text-yellow-400", prefix: "⚠" },
  success: { icon: CheckCircle2,  color: "text-emerald-400",prefix: "✓" },
  action:  { icon: Zap,           color: "text-violet-400", prefix: "→" },
};

interface AgentLogProps {
  entries: AgentLogEntry[];
  topRecommendation: string;
  loading: boolean;
}

export function AgentLog({ entries, topRecommendation, loading }: AgentLogProps) {
  const [visible, setVisible] = useState<AgentLogEntry[]>([]);

  useEffect(() => {
    if (entries.length === 0) { setVisible([]); return; }
    setVisible([]);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setVisible(entries.slice(0, i));
      if (i >= entries.length) clearInterval(id);
    }, 120);
    return () => clearInterval(id);
  }, [entries]);

  return (
    <div className="rounded-2xl border border-violet-800/40 bg-gradient-to-b from-violet-950/20 to-slate-900/50 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
          <Terminal className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Agent Activity Log</h2>
          <p className="text-slate-500 text-xs">What the agent did autonomously</p>
        </div>
        {loading && (
          <div className="ml-auto flex items-center gap-2 text-violet-400 text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
            Running…
          </div>
        )}
      </div>

      <div className="bg-black/30 rounded-xl border border-slate-800/50 p-4 font-mono text-xs flex flex-col gap-1.5 min-h-[160px]">
        {visible.length === 0 && !loading && (
          <span className="text-slate-600 italic">No activity yet. Click &quot;Run Agent&quot; to start.</span>
        )}
        {loading && visible.length === 0 && (
          <span className="text-violet-400 animate-pulse">Initializing agent…</span>
        )}
        {visible.map((entry, i) => {
          const cfg = levelConfig[entry.level];
          const Icon = cfg.icon;
          return (
            <div key={i} className={`flex items-start gap-2 ${cfg.color} leading-relaxed`}>
              <Icon className="w-3 h-3 mt-0.5 flex-shrink-0" />
              <span>{entry.message}</span>
            </div>
          );
        })}
        {!loading && visible.length > 0 && visible.length < entries.length && (
          <span className="text-slate-600 animate-pulse">…</span>
        )}
      </div>

      {topRecommendation && visible.length === entries.length && entries.length > 0 && (
        <div className="flex items-start gap-3 bg-violet-900/30 border border-violet-700/40 rounded-xl p-4">
          <Zap className="w-4 h-4 text-violet-300 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs text-violet-400 font-semibold uppercase tracking-wider mb-1">Agent Recommendation</p>
            <p className="text-sm text-violet-100 font-medium leading-relaxed">{topRecommendation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
