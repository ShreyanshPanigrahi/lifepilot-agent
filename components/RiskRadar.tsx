"use client";

import type { ComponentType } from "react";
import { RiskAlert, Task, RiskLevel } from "@/lib/types";
import { ShieldAlert, AlertTriangle, AlertCircle, Flame } from "lucide-react";

const riskConfig: Record<RiskLevel, { icon: ComponentType<{ className?: string }>; color: string; bg: string; border: string; label: string }> = {
  Green: { icon: ShieldAlert, color: "text-emerald-400", bg: "bg-emerald-950/30", border: "border-emerald-800/40", label: "On Track" },
  Yellow: { icon: AlertCircle, color: "text-yellow-400", bg: "bg-yellow-950/30", border: "border-yellow-700/40", label: "Watch" },
  Red: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-950/30", border: "border-red-800/40", label: "At Risk" },
  Black: { icon: Flame, color: "text-red-300", bg: "bg-red-950/50", border: "border-red-600/60", label: "Emergency" },
};

interface RiskRadarProps {
  alerts: RiskAlert[];
  onRecovery: (task: Task) => void;
  tasks: Task[];
}

export function RiskRadar({ alerts, onRecovery, tasks }: RiskRadarProps) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-800/30 bg-emerald-950/10 p-6 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-emerald-400" />
          </div>
          <h2 className="font-bold text-white text-lg">Risk Radar</h2>
        </div>
        <p className="text-emerald-400 text-sm">All clear — everything is on track.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center">
          <ShieldAlert className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Risk Radar</h2>
          <p className="text-slate-500 text-xs">{alerts.length} item{alerts.length !== 1 ? "s" : ""} need attention</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {alerts.map((alert, i) => {
          const cfg = riskConfig[alert.risk];
          const Icon = cfg.icon;
          const matchedTask = tasks.find((t) => t.id === alert.taskId);

          return (
            <div key={i} className={`rounded-xl border ${cfg.border} ${cfg.bg} p-4 flex flex-col gap-2`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${cfg.color} flex-shrink-0`} />
                  <h3 className="text-white font-semibold text-sm">{alert.taskTitle}</h3>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full bg-black/30 ${cfg.color}`}>
                  {cfg.label}
                </span>
              </div>
              <p className="text-xs text-slate-400">{alert.reason}</p>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs ${cfg.color} font-medium`}>{alert.intervention}</p>
                {matchedTask && (alert.risk === "Red" || alert.risk === "Black") && (
                  <button
                    onClick={() => onRecovery(matchedTask)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors flex-shrink-0 ${
                      alert.risk === "Black"
                        ? "bg-red-700 hover:bg-red-600 text-white"
                        : "bg-red-950/70 hover:bg-red-900/70 text-red-300 border border-red-800/50"
                    }`}
                  >
                    Recovery Plan
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
