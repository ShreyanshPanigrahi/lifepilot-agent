"use client";

import { useState } from "react";
import { Task, RecoveryPlan } from "@/lib/types";
import { AlertTriangle, Loader2, CheckSquare, Zap } from "lucide-react";

interface RecoveryModeProps {
  tasks: Task[];
  recoveryTask: Task | null;
  onSelectTask: (task: Task) => void;
  plan: RecoveryPlan | null;
  loading: boolean;
}

export function RecoveryMode({ tasks, recoveryTask, onSelectTask, plan, loading }: RecoveryModeProps) {
  const [showSelector, setShowSelector] = useState(false);
  const activeTasks = tasks.filter((t) => t.status !== "Done");

  return (
    <div className="rounded-2xl border border-red-800/40 bg-gradient-to-b from-red-950/20 to-slate-900/50 p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h2 className="font-bold text-white text-lg">Recovery Mode</h2>
            <p className="text-slate-500 text-xs">Emergency plans when you&apos;re behind</p>
          </div>
        </div>
        {!plan && (
          <button
            onClick={() => setShowSelector(!showSelector)}
            disabled={activeTasks.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white font-semibold text-sm transition-all active:scale-95"
          >
            <Zap className="w-4 h-4" />
            I&apos;m Behind
          </button>
        )}
      </div>

      {showSelector && !plan && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-slate-400">Which task needs a recovery plan?</p>
          <div className="grid grid-cols-1 gap-2">
            {activeTasks.map((task) => (
              <button
                key={task.id}
                onClick={() => {
                  onSelectTask(task);
                  setShowSelector(false);
                }}
                className="flex items-center gap-3 p-3 rounded-xl bg-black/30 border border-slate-700/50 hover:border-red-700/50 text-left transition-all"
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  task.risk === "Black" ? "bg-red-300 animate-pulse" :
                  task.risk === "Red" ? "bg-red-400" :
                  task.risk === "Yellow" ? "bg-yellow-400" : "bg-emerald-400"
                }`} />
                <div className="min-w-0">
                  <p className="text-sm text-white font-medium truncate">{task.title}</p>
                  <p className="text-xs text-slate-500">Due {task.dueDate} · {task.estimatedMinutes}m</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-3 text-slate-400 py-4 justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-red-400" />
          <span className="text-sm">Building emergency recovery plan...</span>
        </div>
      )}

      {plan && !loading && (
        <div className="flex flex-col gap-4">
          <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-4">
            <p className="text-sm text-red-200 font-medium">{plan.goal}</p>
          </div>

          <div className="flex flex-col gap-2">
            {plan.steps.map((step, i) => (
              <div key={i} className="flex items-center gap-3 bg-black/20 rounded-lg px-3 py-2.5 border border-slate-700/30">
                <div className="w-6 h-6 rounded-full bg-red-900/50 border border-red-700/50 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-red-400">{i + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{step.action}</p>
                </div>
                <span className="text-xs text-slate-500 font-mono flex-shrink-0">{step.time}</span>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 bg-amber-950/20 border border-amber-800/30 rounded-lg p-3">
            <CheckSquare className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-200 italic">{plan.mindset}</p>
          </div>

          <button
            onClick={() => setShowSelector(true)}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors underline"
          >
            Generate plan for a different task
          </button>
        </div>
      )}

      {!plan && !loading && !showSelector && activeTasks.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-4">No active tasks. Add tasks above first.</p>
      )}

      {!plan && !loading && !showSelector && activeTasks.length > 0 && (
        <p className="text-sm text-slate-600 text-center py-2">Click &quot;I&apos;m Behind&quot; to generate an emergency recovery plan for any task.</p>
      )}
    </div>
  );
}
