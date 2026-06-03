"use client";

import { Task, DailyDebriefResult } from "@/lib/types";
import { computeDebrief } from "@/lib/agents";
import { BookOpen, CheckCircle2, XCircle, ArrowRight, TrendingUp } from "lucide-react";

interface DailyDebriefProps {
  tasks: Task[];
}

export function DailyDebrief({ tasks }: DailyDebriefProps) {
  const debrief: DailyDebriefResult = computeDebrief(tasks);
  const hasTasks = tasks.length > 0;
  const hasActivity = debrief.completed > 0 || debrief.missed > 0;

  return (
    <div className="rounded-2xl border border-emerald-800/40 bg-gradient-to-b from-emerald-950/20 to-slate-900/50 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Daily Debrief</h2>
          <p className="text-slate-500 text-xs">Mark tasks done/missed to see your summary</p>
        </div>
      </div>

      {!hasTasks && (
        <p className="text-sm text-slate-600 text-center py-4">Add and complete tasks to see your daily summary.</p>
      )}

      {hasTasks && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-xl p-3 text-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <p className="text-2xl font-bold text-emerald-400">{debrief.completed}</p>
              <p className="text-xs text-slate-500">Done</p>
            </div>
            <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-3 text-center">
              <XCircle className="w-5 h-5 text-red-400 mx-auto mb-1" />
              <p className="text-2xl font-bold text-red-400">{debrief.missed}</p>
              <p className="text-xs text-slate-500">Missed</p>
            </div>
            <div className="bg-yellow-950/30 border border-yellow-800/40 rounded-xl p-3 text-center">
              <ArrowRight className="w-5 h-5 text-yellow-400 mx-auto mb-1" />
              <p className="text-2xl font-bold text-yellow-400">{debrief.moved}</p>
              <p className="text-xs text-slate-500">In Progress</p>
            </div>
          </div>

          {hasActivity && (
            <div className="flex flex-col gap-2">
              <div className="flex items-start gap-2 bg-black/20 rounded-lg p-3">
                <TrendingUp className="w-3.5 h-3.5 text-blue-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-slate-300">{debrief.pattern}</p>
              </div>
              <div className="flex items-start gap-2 bg-violet-950/20 border border-violet-800/30 rounded-lg p-3">
                <ArrowRight className="w-3.5 h-3.5 text-violet-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-500 font-medium mb-0.5">Tomorrow:</p>
                  <p className="text-sm text-violet-200">{debrief.tomorrowAdvice}</p>
                </div>
              </div>
            </div>
          )}

          {!hasActivity && (
            <p className="text-sm text-slate-500 text-center py-2">
              Mark tasks as Done or Missed above to see your debrief.
            </p>
          )}

          <div className="pt-1">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
              <span>Progress</span>
              <span>{debrief.total > 0 ? Math.round((debrief.completed / debrief.total) * 100) : 0}%</span>
            </div>
            <div className="w-full bg-black/30 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${debrief.total > 0 ? (debrief.completed / debrief.total) * 100 : 0}%` }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
