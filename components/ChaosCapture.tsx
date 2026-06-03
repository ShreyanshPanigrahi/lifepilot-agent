"use client";

import { Brain, Loader2, Sparkles } from "lucide-react";

const DEMO_TEXT = `I have a biology test Friday, English essay due Monday, robotics meeting tomorrow, need to work out, clean my room, do laundry, and I haven't started studying yet. I only have 2 hours today and I feel stressed.`;

interface ChaosCaptureProps {
  onCapture: (text: string) => Promise<void>;
  loading: boolean;
  currentText: string;
  onTextChange: (text: string) => void;
}

export function ChaosCapture({ onCapture, loading, currentText, onTextChange }: ChaosCaptureProps) {
  const handleSubmit = async () => {
    if (!currentText.trim()) return;
    await onCapture(currentText);
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
          <Brain className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Chaos Capture</h2>
          <p className="text-slate-500 text-xs">Brain-dump everything. LifePilot will sort it out.</p>
        </div>
      </div>

      <textarea
        value={currentText}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="Dump everything on your mind... tests, deadlines, chores, gym, calls, worries — anything."
        className="w-full h-36 bg-black/30 border border-slate-700/50 rounded-xl p-4 text-sm text-slate-200 placeholder-slate-600 resize-none focus:outline-none focus:border-violet-500/50 transition-colors leading-relaxed"
      />

      <div className="flex items-center gap-3">
        <button
          onClick={handleSubmit}
          disabled={!currentText.trim() || loading}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all active:scale-95"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Organizing your life…</>
          ) : (
            <><Sparkles className="w-4 h-4" /> Organize My Life</>
          )}
        </button>
        <button
          onClick={() => onTextChange(DEMO_TEXT)}
          className="px-4 py-3 rounded-xl border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 text-sm font-medium transition-colors"
        >
          Demo
        </button>
      </div>
    </div>
  );
}
