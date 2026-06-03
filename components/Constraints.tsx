"use client";

import { DailyConstraints, EnergyLevel, StressLevel } from "@/lib/types";
import { Timer, Zap, Brain, Play, Loader2 } from "lucide-react";

interface ConstraintsProps {
  constraints: DailyConstraints;
  onChange: (c: DailyConstraints) => void;
  onGenerate: () => void;
  loading: boolean;
  disabled: boolean;
  onRunAgent: () => void;
  agentLoading: boolean;
  hasBrainDump: boolean;
}

const levelBtns = ["Low", "Medium", "High"] as const;

export function Constraints({
  constraints, onChange, onGenerate, loading, disabled,
  onRunAgent, agentLoading, hasBrainDump,
}: ConstraintsProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
          <Timer className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Today&apos;s Constraints</h2>
          <p className="text-slate-500 text-xs">How much time and energy do you have?</p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <label className="text-xs text-slate-400 font-medium mb-2 flex items-center gap-2">
            <Timer className="w-3.5 h-3.5" />
            Available Time: <span className="text-white">{constraints.availableMinutes} minutes</span>
          </label>
          <input
            type="range"
            min={30}
            max={480}
            step={15}
            value={constraints.availableMinutes}
            onChange={(e) => onChange({ ...constraints, availableMinutes: Number(e.target.value) })}
            className="w-full accent-violet-500"
          />
          <div className="flex justify-between text-xs text-slate-600 mt-1">
            <span>30m</span><span>2h</span><span>4h</span><span>6h</span><span>8h</span>
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 font-medium mb-2 flex items-center gap-2">
            <Zap className="w-3.5 h-3.5" />
            Energy Level
          </label>
          <div className="flex gap-2">
            {levelBtns.map((l) => (
              <button
                key={l}
                onClick={() => onChange({ ...constraints, energy: l as EnergyLevel })}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                  constraints.energy === l
                    ? "bg-blue-600 text-white border border-blue-500"
                    : "bg-black/20 text-slate-400 border border-slate-700/50 hover:border-slate-600"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 font-medium mb-2 flex items-center gap-2">
            <Brain className="w-3.5 h-3.5" />
            Stress Level
          </label>
          <div className="flex gap-2">
            {levelBtns.map((l) => (
              <button
                key={l}
                onClick={() => onChange({ ...constraints, stress: l as StressLevel })}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                  constraints.stress === l
                    ? l === "High"
                      ? "bg-red-700 text-white border border-red-600"
                      : l === "Medium"
                      ? "bg-yellow-700 text-white border border-yellow-600"
                      : "bg-emerald-700 text-white border border-emerald-600"
                    : "bg-black/20 text-slate-400 border border-slate-700/50 hover:border-slate-600"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Two action buttons */}
      <div className="flex flex-col gap-2">
        <button
          onClick={onRunAgent}
          disabled={!hasBrainDump || agentLoading}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm transition-all active:scale-95 shadow-lg shadow-violet-900/20"
        >
          {agentLoading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Agent Running…</>
            : <><Play className="w-4 h-4" /> Run Agent — Do Everything</>}
        </button>
        <button
          onClick={onGenerate}
          disabled={disabled || loading}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 font-medium text-sm transition-all active:scale-95 border border-slate-700/50"
        >
          {loading ? "Generating Plan…" : "Generate Plan Only"}
        </button>
      </div>
    </div>
  );
}
