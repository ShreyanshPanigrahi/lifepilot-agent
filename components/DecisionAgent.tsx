"use client";

import { useState } from "react";
import { DecisionResult, Task } from "@/lib/types";
import { GitBranch, Loader2, Send, Trophy } from "lucide-react";

interface DecisionAgentProps {
  tasks: Task[];
  onDecide: (question: string) => Promise<DecisionResult | null>;
  result: DecisionResult | null;
  loading: boolean;
}

const EXAMPLE_QUESTIONS = [
  "Should I study biology, write my essay, or go to the gym?",
  "Study or sleep or do laundry?",
  "Work on homework or clean my room first?",
];

export function DecisionAgent({ tasks, onDecide, result, loading }: DecisionAgentProps) {
  const [question, setQuestion] = useState("");

  const handleSubmit = async () => {
    if (!question.trim()) return;
    await onDecide(question);
  };

  const scoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-400";
    if (score >= 60) return "text-yellow-400";
    return "text-slate-500";
  };

  const scoreBar = (score: number) => {
    const pct = Math.min(100, score);
    const color = score >= 80 ? "bg-emerald-500" : score >= 60 ? "bg-yellow-500" : "bg-slate-600";
    return (
      <div className="w-full bg-black/30 rounded-full h-1.5 mt-1">
        <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-violet-800/40 bg-gradient-to-b from-violet-950/20 to-slate-900/50 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
          <GitBranch className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h2 className="font-bold text-white text-lg">Decision Agent</h2>
          <p className="text-slate-500 text-xs">Ask what you should do next</p>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="Should I study, write my essay, or go to the gym?"
          className="flex-1 bg-black/30 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-violet-500/50 transition-colors"
        />
        <button
          onClick={handleSubmit}
          disabled={!question.trim() || loading}
          className="w-10 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 flex items-center justify-center flex-shrink-0 transition-all active:scale-95"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Send className="w-4 h-4 text-white" />}
        </button>
      </div>

      {!result && !loading && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-slate-600">Examples:</p>
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => setQuestion(q)}
              className="text-xs text-slate-500 hover:text-violet-400 text-left transition-colors py-0.5"
            >
              · {q}
            </button>
          ))}
        </div>
      )}

      {result && !loading && (
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-2 bg-violet-900/20 border border-violet-700/30 rounded-xl p-3">
            <Trophy className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-violet-200 font-medium leading-relaxed">{result.recommendation}</p>
          </div>

          <div className="flex flex-col gap-2">
            {result.options.map((opt, i) => (
              <div key={i} className="bg-black/20 border border-slate-700/30 rounded-lg p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-white font-medium truncate">{opt.option}</p>
                  <span className={`text-sm font-bold ${scoreColor(opt.score)} flex-shrink-0`}>{opt.score}</span>
                </div>
                {scoreBar(opt.score)}
                <p className="text-xs text-slate-500 mt-1.5">{opt.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tasks.length === 0 && (
        <p className="text-xs text-slate-600 text-center py-2">Add tasks first for context-aware decisions.</p>
      )}
    </div>
  );
}
