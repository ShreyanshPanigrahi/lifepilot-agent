"use client";

import { useState, useCallback, useRef } from "react";
import {
  Task, DailyPlan, RiskAlert, RecoveryPlan, DecisionResult,
  DailyConstraints, TaskStatus, AgentLogEntry,
} from "@/lib/types";
import { ChaosCapture } from "@/components/ChaosCapture";
import { Constraints } from "@/components/Constraints";
import { TaskCard } from "@/components/TaskCard";
import { MissionPlan } from "@/components/MissionPlan";
import { RiskRadar } from "@/components/RiskRadar";
import { RecoveryMode } from "@/components/RecoveryMode";
import { DecisionAgent } from "@/components/DecisionAgent";
import { DailyDebrief } from "@/components/DailyDebrief";
import { AgentLog } from "@/components/AgentLog";
import { Rocket, Cpu, ChevronDown, Play, Loader2 } from "lucide-react";

const DEMO_TEXT =
  "I have a biology test Friday, English essay due Monday, robotics meeting tomorrow, need to work out, clean my room, do laundry, and I haven't started studying yet. I only have 2 hours today and I feel stressed.";

export default function LifePilotPage() {
  const [brainDumpText, setBrainDumpText] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [riskAlerts, setRiskAlerts] = useState<RiskAlert[]>([]);
  const [recoveryPlan, setRecoveryPlan] = useState<RecoveryPlan | null>(null);
  const [recoveryTask, setRecoveryTask] = useState<Task | null>(null);
  const [decisionResult, setDecisionResult] = useState<DecisionResult | null>(null);
  const [agentLog, setAgentLog] = useState<AgentLogEntry[]>([]);
  const [agentRecommendation, setAgentRecommendation] = useState("");
  const [constraints, setConstraints] = useState<DailyConstraints>({
    availableMinutes: 120,
    energy: "Medium",
    stress: "Medium",
  });

  const [captureLoading, setCaptureLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [agentLoading, setAgentLoading] = useState(false);

  const logRef = useRef<HTMLDivElement>(null);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleCapture = useCallback(async (text: string) => {
    setBrainDumpText(text);
    setCaptureLoading(true);
    try {
      const res = await fetch("/api/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      setTasks(data.tasks ?? []);
      setRiskAlerts([]);
      setPlan(null);
      setRecoveryPlan(null);
      setDecisionResult(null);
      setAgentLog([]);
      setAgentRecommendation("");

      if (data.tasks?.length > 0) {
        const riskRes = await fetch("/api/risk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tasks: data.tasks }),
        });
        const riskData = await riskRes.json();
        setRiskAlerts(riskData.alerts ?? []);
      }
    } finally {
      setCaptureLoading(false);
    }
  }, []);

  const handleRunAgent = useCallback(async () => {
    const text = brainDumpText.trim();
    if (!text) return;
    setAgentLoading(true);
    setAgentLog([]);
    setAgentRecommendation("");
    setTimeout(() => logRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, constraints }),
      });
      const data = await res.json();
      setTasks(data.tasks ?? []);
      setPlan(data.plan ?? null);
      setRiskAlerts(data.riskAlerts ?? []);
      setAgentLog(data.activityLog ?? []);
      setAgentRecommendation(data.topRecommendation ?? "");
      setRecoveryPlan(null);
      setDecisionResult(null);
    } finally {
      setAgentLoading(false);
    }
  }, [brainDumpText, constraints]);

  const handleGeneratePlan = useCallback(async () => {
    if (tasks.length === 0) return;
    setPlanLoading(true);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks, constraints }),
      });
      const data = await res.json();
      setPlan(data);
    } finally {
      setPlanLoading(false);
    }
  }, [tasks, constraints]);

  const handleRecovery = useCallback(async (task: Task) => {
    setRecoveryTask(task);
    setRecoveryLoading(true);
    setRecoveryPlan(null);
    setTimeout(() => {
      document.getElementById("recovery-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
    try {
      const res = await fetch("/api/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task }),
      });
      const data = await res.json();
      setRecoveryPlan(data);
    } finally {
      setRecoveryLoading(false);
    }
  }, []);

  const handleDecision = useCallback(async (question: string): Promise<DecisionResult | null> => {
    setDecisionLoading(true);
    try {
      const res = await fetch("/api/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, tasks }),
      });
      const data = await res.json();
      setDecisionResult(data);
      return data;
    } finally {
      setDecisionLoading(false);
    }
  }, [tasks]);

  const handleStatusChange = useCallback((id: string, status: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  }, []);

  const hasTasks = tasks.length > 0;
  const hasBrainDump = brainDumpText.trim().length > 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center">
              <Rocket className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-white text-lg leading-none">LifePilot Agent</h1>
              <p className="text-slate-500 text-xs leading-none mt-0.5">Agentic AI for daily execution</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {hasBrainDump && (
              <button
                onClick={handleRunAgent}
                disabled={agentLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-semibold text-sm transition-all active:scale-95 shadow-lg shadow-violet-900/30"
              >
                {agentLoading
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Running…</>
                  : <><Play className="w-4 h-4" /> Run Agent</>}
              </button>
            )}
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-violet-400" />
              <span className="text-xs text-slate-500 hidden sm:block">AI-Powered · Demo Mode</span>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-950/50 border border-violet-700/40 text-violet-300 text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
          Capture → Plan → Monitor → Intervene → Reflect
        </div>
        <h2 className="text-4xl sm:text-5xl font-black tracking-tight mb-4 bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
          Turn daily chaos into<br />a clear action plan.
        </h2>
        <p className="text-slate-400 text-lg max-w-xl mx-auto mb-8">
          Dump your responsibilities. LifePilot organizes, prioritizes, detects risk, and tells you exactly what to do next.
        </p>
        <a href="#app" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-white transition-colors">
          Get Started <ChevronDown className="w-4 h-4" />
        </a>
      </section>

      {/* Main App */}
      <main id="app" className="max-w-7xl mx-auto px-4 sm:px-6 pb-24 flex flex-col gap-4">

        {/* Capture + Constraints */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ChaosCapture
            onCapture={handleCapture}
            loading={captureLoading}
            onTextChange={setBrainDumpText}
            currentText={brainDumpText}
          />
          <Constraints
            constraints={constraints}
            onChange={setConstraints}
            onGenerate={handleGeneratePlan}
            loading={planLoading}
            disabled={!hasTasks}
            onRunAgent={handleRunAgent}
            agentLoading={agentLoading}
            hasBrainDump={hasBrainDump}
          />
        </div>

        {/* Run Agent CTA — shown when there's text but no tasks yet */}
        {hasBrainDump && !hasTasks && !captureLoading && (
          <div className="flex flex-col items-center gap-3 py-6">
            <button
              onClick={handleRunAgent}
              disabled={agentLoading}
              className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-bold text-base transition-all active:scale-95 shadow-xl shadow-violet-900/40"
            >
              {agentLoading
                ? <><Loader2 className="w-5 h-5 animate-spin" /> Agent is running…</>
                : <><Play className="w-5 h-5" /> Run Agent — Do Everything</>}
            </button>
            <p className="text-slate-600 text-xs">Or use &ldquo;Organize My Life&rdquo; above to extract tasks first</p>
          </div>
        )}

        {/* Agent Log */}
        {(agentLog.length > 0 || agentLoading) && (
          <div ref={logRef}>
            <AgentLog
              entries={agentLog}
              topRecommendation={agentRecommendation}
              loading={agentLoading}
            />
          </div>
        )}

        {/* Task Cards */}
        {hasTasks && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
                Extracted Tasks · {tasks.length} items
              </h2>
              <span className="text-xs text-slate-600">
                {tasks.filter((t) => t.status === "Done").length} done · {tasks.filter((t) => t.risk === "Red" || t.risk === "Black").length} at risk
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onStatusChange={handleStatusChange}
                  onRecovery={handleRecovery}
                />
              ))}
            </div>
          </section>
        )}

        {/* Plan + Risk */}
        {(plan || riskAlerts.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {plan && <MissionPlan plan={plan} />}
            {riskAlerts.length > 0 && (
              <RiskRadar alerts={riskAlerts} onRecovery={handleRecovery} tasks={tasks} />
            )}
          </div>
        )}

        {hasTasks && !plan && riskAlerts.length === 0 && (
          <div className="text-center py-6 text-slate-600 text-sm">
            Set constraints above and click &ldquo;Generate My Plan&rdquo;, or use &ldquo;Run Agent&rdquo; to do everything at once.
          </div>
        )}

        {/* Recovery + Decision + Debrief */}
        {hasTasks && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" id="recovery-section">
            <RecoveryMode
              tasks={tasks}
              recoveryTask={recoveryTask}
              onSelectTask={handleRecovery}
              plan={recoveryPlan}
              loading={recoveryLoading}
            />
            <DecisionAgent
              tasks={tasks}
              onDecide={handleDecision}
              result={decisionResult}
              loading={decisionLoading}
            />
            <DailyDebrief tasks={tasks} />
          </div>
        )}

        {/* Empty state */}
        {!hasTasks && !hasBrainDump && (
          <div className="flex flex-col items-center justify-center py-24 gap-6">
            <div className="grid grid-cols-3 gap-4 opacity-30">
              {["📚 Study biology", "✍️ Write essay", "🏋️ Gym"].map((t) => (
                <div key={t} className="bg-slate-800 rounded-xl p-4 text-center text-sm text-slate-400">{t}</div>
              ))}
            </div>
            <p className="text-slate-600 text-sm text-center max-w-sm">
              Brain-dump your responsibilities above, then click <strong className="text-slate-400">Run Agent</strong> to let LifePilot do everything for you.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/50 py-8 text-center">
        <p className="text-slate-700 text-xs">
          LifePilot Agent · Hackathon MVP · Capture → Plan → Monitor → Intervene → Reflect
        </p>
      </footer>
    </div>
  );
}
