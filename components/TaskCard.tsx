"use client";

import { Task, RiskLevel, TaskStatus } from "@/lib/types";
import { Clock, Calendar, Zap, CheckCircle2, XCircle, ArrowRight, AlertTriangle } from "lucide-react";

const riskConfig: Record<RiskLevel, { label: string; bg: string; text: string; border: string; dot: string }> = {
  Green: { label: "On Track", bg: "bg-emerald-950/40", text: "text-emerald-400", border: "border-emerald-800/50", dot: "bg-emerald-400" },
  Yellow: { label: "Watch", bg: "bg-yellow-950/40", text: "text-yellow-400", border: "border-yellow-700/50", dot: "bg-yellow-400" },
  Red: { label: "At Risk", bg: "bg-red-950/40", text: "text-red-400", border: "border-red-800/50", dot: "bg-red-400" },
  Black: { label: "Emergency", bg: "bg-red-950/60", text: "text-red-300", border: "border-red-600/70", dot: "bg-red-300 animate-pulse" },
};

const categoryColors: Record<string, string> = {
  School: "text-blue-400 bg-blue-950/50",
  Work: "text-purple-400 bg-purple-950/50",
  Health: "text-green-400 bg-green-950/50",
  Chore: "text-gray-400 bg-gray-800/50",
  Personal: "text-pink-400 bg-pink-950/50",
  Other: "text-slate-400 bg-slate-800/50",
};

interface TaskCardProps {
  task: Task;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onRecovery?: (task: Task) => void;
}

export function TaskCard({ task, onStatusChange, onRecovery }: TaskCardProps) {
  const risk = riskConfig[task.risk];
  const catColor = categoryColors[task.category] ?? categoryColors.Other;

  return (
    <div className={`rounded-xl border ${risk.border} ${risk.bg} p-4 flex flex-col gap-3 transition-all hover:scale-[1.01]`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${risk.dot}`} />
          <h3 className="font-semibold text-white text-sm leading-tight truncate">{task.title}</h3>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${risk.text} bg-black/30`}>
          {risk.label}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <span className={`px-2 py-0.5 rounded-full font-medium ${catColor}`}>{task.category}</span>
        <span className="flex items-center gap-1 text-slate-400">
          <Calendar className="w-3 h-3" />
          {task.dueDate}
        </span>
        <span className="flex items-center gap-1 text-slate-400">
          <Clock className="w-3 h-3" />
          {task.estimatedMinutes}m
        </span>
        <span className={`flex items-center gap-1 ${task.priority === "High" ? "text-orange-400" : task.priority === "Medium" ? "text-yellow-400" : "text-slate-500"}`}>
          <Zap className="w-3 h-3" />
          {task.priority}
        </span>
      </div>

      <div className="flex items-start gap-2 bg-black/20 rounded-lg px-3 py-2">
        <ArrowRight className="w-3.5 h-3.5 text-violet-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-slate-300">{task.nextAction}</p>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <select
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
          className="flex-1 text-xs bg-black/30 border border-slate-700/50 rounded-lg px-2 py-1.5 text-slate-300 focus:outline-none focus:border-violet-500/50 cursor-pointer"
        >
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Done">Done</option>
          <option value="Missed">Missed</option>
        </select>
        {(task.risk === "Red" || task.risk === "Black") && onRecovery && task.status !== "Done" && (
          <button
            onClick={() => onRecovery(task)}
            className="flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg bg-red-950/50 text-red-400 border border-red-800/50 hover:bg-red-900/50 transition-colors"
          >
            <AlertTriangle className="w-3 h-3" />
            Recover
          </button>
        )}
        {task.status === "Done" && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
        {task.status === "Missed" && <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
      </div>
    </div>
  );
}
