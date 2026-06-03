"use client";

import { DailyPlan } from "@/lib/types";
import { Target, Clock, Lightbulb } from "lucide-react";

interface MissionPlanProps {
  plan: DailyPlan;
}

export function MissionPlan({ plan }: MissionPlanProps) {
  return (
    <div className="rounded-2xl border border-blue-800/40 bg-gradient-to-b from-blue-950/30 to-slate-900/50 p-6 flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
          <Target className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Mission Plan</h2>
          <p className="text-slate-500 text-xs">Your optimized schedule for today</p>
        </div>
      </div>

      <div className="bg-blue-900/20 border border-blue-700/30 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <Target className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-blue-200 font-medium leading-relaxed">{plan.todayMission}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {plan.blocks.map((block, i) => (
          <div
            key={i}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${
              block.action === "Break"
                ? "bg-slate-800/30 border border-slate-700/30"
                : "bg-black/20 border border-slate-700/40 hover:border-blue-700/40 transition-colors"
            }`}
          >
            <div className="flex items-center gap-1.5 w-28 flex-shrink-0">
              <Clock className={`w-3 h-3 ${block.action === "Break" ? "text-slate-500" : "text-blue-400"}`} />
              <span className={`text-xs font-mono ${block.action === "Break" ? "text-slate-500" : "text-blue-300"}`}>
                {block.time}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium truncate ${block.action === "Break" ? "text-slate-500 italic" : "text-white"}`}>
                {block.action}
              </p>
              {block.reason && block.action !== "Break" && (
                <p className="text-xs text-slate-500 truncate">{block.reason}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {plan.explanation && (
        <div className="flex items-start gap-2 bg-black/20 rounded-lg p-3">
          <Lightbulb className="w-3.5 h-3.5 text-yellow-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-slate-400 leading-relaxed">{plan.explanation}</p>
        </div>
      )}
    </div>
  );
}
