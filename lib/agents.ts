import {
  Task,
  RiskLevel,
  Priority,
  TaskCategory,
  DailyPlan,
  PlanBlock,
  RiskAlert,
  DecisionResult,
  RecoveryPlan,
  DailyDebriefResult,
  DailyConstraints,
  EnergyLevel,
  StressLevel,
  AgentLogEntry,
  AgentRunResult,
} from "./types";

// ── helpers ──────────────────────────────────────────────────────────────────

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

function parseDueDays(dueDate: string): number {
  const lower = dueDate.toLowerCase().trim();
  if (lower === "today") return 0;
  if (lower === "tomorrow") return 1;
  const dayMap: Record<string, number> = {
    monday: 0, tuesday: 1, wednesday: 2, thursday: 3,
    friday: 4, saturday: 5, sunday: 6,
  };
  const today = new Date().getDay(); // 0=Sun
  const adjustedToday = today === 0 ? 6 : today - 1; // Mon=0
  for (const [name, idx] of Object.entries(dayMap)) {
    if (lower.includes(name)) {
      const diff = (idx - adjustedToday + 7) % 7;
      return diff === 0 ? 0 : diff;
    }
  }
  const match = lower.match(/in (\d+) days?/);
  if (match) return parseInt(match[1]);
  // "next week", "this week" etc.
  if (lower.includes("next week")) return 7;
  if (lower.includes("this week") || lower.includes("week")) return 5;
  if (lower.includes("month")) return 30;
  return 7; // default unknown
}

function scoreTask(task: Task): number {
  let score = 0;
  const days = parseDueDays(task.dueDate);
  if (days === 0) score += 40;
  else if (days === 1) score += 35;
  else if (days <= 3) score += 25;
  else if (days <= 7) score += 15;

  if (task.priority === "High") score += 30;
  else if (task.priority === "Medium") score += 20;
  else score += 5;

  if (task.estimatedMinutes > 90) score += 15;

  const titleLower = task.title.toLowerCase();
  if (titleLower.includes("test") || titleLower.includes("exam") || titleLower.includes("quiz")) score += 20;
  if (titleLower.includes("behind") || titleLower.includes("urgent")) score += 25;

  return score;
}

export function computeRisk(task: Task): RiskLevel {
  const score = scoreTask(task);
  if (score >= 86) return "Black";
  if (score >= 61) return "Red";
  if (score >= 31) return "Yellow";
  return "Green";
}

// ── Capture Agent (rule-based fallback) ─────────────────────────────────────

export function ruleBasedCapture(text: string): Task[] {
  const lines = text
    .split(/[,;\n]/)
    .map((l) => l.replace(/^(and |also |i have |i need to |need to |have to |must )/gi, "").trim())
    .filter((l) => l.length > 3);

  const categoryKeywords: Record<TaskCategory, string[]> = {
    School: ["essay", "test", "exam", "quiz", "study", "homework", "assignment", "class", "lecture", "robotics", "project", "biology", "english", "math", "science", "history"],
    Work: ["meeting", "email", "report", "presentation", "client", "deadline", "work", "office"],
    Health: ["gym", "workout", "exercise", "run", "walk", "sleep", "meditate", "doctor", "dentist"],
    Chore: ["laundry", "clean", "dishes", "grocery", "vacuum", "cook", "trash", "room"],
    Personal: ["call", "text", "friend", "family", "read", "journal", "hobby"],
    Other: [],
  };

  const dueDateKeywords: Record<string, string> = {
    today: "Today",
    tonight: "Today",
    tomorrow: "Tomorrow",
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
    "this week": "This Week",
    "next week": "Next Week",
  };

  return lines.slice(0, 10).map((line) => {
    const lower = line.toLowerCase();

    let category: TaskCategory = "Other";
    for (const [cat, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some((k) => lower.includes(k))) {
        category = cat as TaskCategory;
        break;
      }
    }

    let dueDate = "This Week";
    for (const [keyword, label] of Object.entries(dueDateKeywords)) {
      if (lower.includes(keyword)) {
        dueDate = label;
        break;
      }
    }

    let estimatedMinutes = 30;
    if (lower.includes("essay") || lower.includes("study") || lower.includes("test") || lower.includes("exam")) {
      estimatedMinutes = 90;
    } else if (lower.includes("meeting") || lower.includes("presentation")) {
      estimatedMinutes = 60;
    } else if (lower.includes("laundry") || lower.includes("clean")) {
      estimatedMinutes = 45;
    } else if (lower.includes("gym") || lower.includes("workout")) {
      estimatedMinutes = 60;
    }

    const priority: Priority =
      lower.includes("test") || lower.includes("exam") || lower.includes("quiz") || lower.includes("due")
        ? "High"
        : lower.includes("meeting") || lower.includes("deadline")
        ? "Medium"
        : "Low";

    const title = line.charAt(0).toUpperCase() + line.slice(1);
    const nextAction = `Start with the first 25 minutes of "${title}"`;

    const partialTask: Task = {
      id: randomId(),
      title,
      category,
      dueDate,
      estimatedMinutes,
      priority,
      risk: "Green",
      nextAction,
      status: "Not Started",
    };

    return { ...partialTask, risk: computeRisk(partialTask) };
  });
}

// ── Planning Agent (rule-based fallback) ─────────────────────────────────────

export function ruleBasedPlan(tasks: Task[], constraints: DailyConstraints): DailyPlan {
  const sorted = [...tasks]
    .filter((t) => t.status !== "Done")
    .sort((a, b) => scoreTask(b) - scoreTask(a));

  const blocks: PlanBlock[] = [];
  let remaining = constraints.availableMinutes;
  const startHour = 16; // 4 PM default
  let currentMinute = startHour * 60;

  // Adjust block sizes based on energy
  const blockSize = constraints.energy === "Low" ? 20 : constraints.energy === "Medium" ? 25 : 35;
  const breakSize = constraints.stress === "High" ? 10 : 5;

  for (const task of sorted) {
    if (remaining <= 0) break;
    const allocate = Math.min(task.estimatedMinutes, remaining, blockSize);

    const startH = Math.floor(currentMinute / 60);
    const startM = currentMinute % 60;
    const endMinute = currentMinute + allocate;
    const endH = Math.floor(endMinute / 60);
    const endM = endMinute % 60;

    blocks.push({
      time: `${startH}:${String(startM).padStart(2, "0")}–${endH}:${String(endM).padStart(2, "0")}`,
      action: task.title,
      reason: task.risk === "Red" || task.risk === "Black"
        ? `High risk – due ${task.dueDate}`
        : `Priority: ${task.priority} – due ${task.dueDate}`,
      taskId: task.id,
    });

    currentMinute = endMinute;
    remaining -= allocate;

    if (remaining > breakSize && blocks.length < sorted.length) {
      const bStart = currentMinute;
      const bEnd = bStart + breakSize;
      blocks.push({
        time: `${Math.floor(bStart / 60)}:${String(bStart % 60).padStart(2, "0")}–${Math.floor(bEnd / 60)}:${String(bEnd % 60).padStart(2, "0")}`,
        action: "Break",
        reason: constraints.stress === "High" ? "Stress relief" : "Rest and recharge",
      });
      currentMinute = bEnd;
      remaining -= breakSize;
    }
  }

  const topTask = sorted[0];
  const todayMission = topTask
    ? `Focus on "${topTask.title}" first — it has the highest impact today.`
    : "All caught up! Use today to get ahead on upcoming tasks.";

  const energyNote = constraints.energy === "Low" ? "Short 20-min focused sessions work best for low energy." : "";

  return {
    todayMission,
    availableMinutes: constraints.availableMinutes,
    energy: constraints.energy,
    stress: constraints.stress,
    blocks,
    explanation: `Tasks sorted by deadline urgency and priority. ${energyNote}`.trim(),
  };
}

// ── Risk Agent (rule-based) ───────────────────────────────────────────────────

export function ruleBasedRisk(tasks: Task[]): RiskAlert[] {
  return tasks
    .filter((t) => t.status !== "Done" && (t.risk === "Red" || t.risk === "Black" || t.risk === "Yellow"))
    .sort((a, b) => {
      const order = { Black: 0, Red: 1, Yellow: 2, Green: 3 };
      return order[a.risk] - order[b.risk];
    })
    .map((t) => ({
      taskTitle: t.title,
      taskId: t.id,
      risk: t.risk,
      reason: `Due ${t.dueDate}, estimated ${t.estimatedMinutes} minutes, status: ${t.status}`,
      intervention: t.risk === "Black"
        ? `Emergency: Start ${t.title} immediately. Cancel non-essential tasks.`
        : t.risk === "Red"
        ? `Start today. Break into 25-min sessions. "${t.nextAction}"`
        : `Schedule at least one focused session this week. "${t.nextAction}"`,
    }));
}

// ── Recovery Agent (rule-based fallback) ─────────────────────────────────────

export function ruleBasedRecovery(task: Task): RecoveryPlan {
  const totalMin = task.estimatedMinutes;
  const steps: { time: string; action: string }[] = [];

  if (task.category === "School" && (task.title.toLowerCase().includes("essay") || task.title.toLowerCase().includes("paper"))) {
    steps.push(
      { time: "10 min", action: "Pick a clear thesis statement" },
      { time: "15 min", action: "Create rough outline (3 bullet points per section)" },
      { time: "30 min", action: "Write body paragraph 1" },
      { time: "30 min", action: "Write body paragraph 2" },
      { time: "20 min", action: "Write intro and conclusion" },
      { time: "15 min", action: "Proofread and fix top errors" },
    );
  } else if (task.category === "School") {
    steps.push(
      { time: "10 min", action: "List the most important topics to review" },
      { time: "25 min", action: "Study topic 1 — notes and key concepts" },
      { time: "5 min", action: "Quick break" },
      { time: "25 min", action: "Study topic 2 — practice problems" },
      { time: "5 min", action: "Quick break" },
      { time: `${Math.max(10, totalMin - 70)} min`, action: "Review all topics and create a summary sheet" },
    );
  } else {
    const chunkCount = Math.max(2, Math.floor(totalMin / 30));
    const chunkSize = Math.floor(totalMin / chunkCount);
    for (let i = 1; i <= chunkCount; i++) {
      steps.push({ time: `${chunkSize} min`, action: `Work block ${i} of ${chunkCount} on ${task.title}` });
      if (i < chunkCount) steps.push({ time: "5 min", action: "Short break" });
    }
  }

  return {
    taskTitle: task.title,
    goal: "Complete a submittable, good-enough version. Perfection is not the goal tonight.",
    steps,
    mindset: "In Recovery Mode, done is better than perfect. You are not trying to master this — you are trying to finish it.",
  };
}

// ── Decision Agent (rule-based fallback) ─────────────────────────────────────

export function ruleBasedDecision(options: string[], tasks: Task[]): DecisionResult {
  const scored = options.map((opt) => {
    const lower = opt.toLowerCase();
    let score = 50;
    let reason = "Standard priority";

    // Match against tasks
    const matchedTask = tasks.find((t) =>
      lower.includes(t.title.toLowerCase().substring(0, 10)) ||
      t.title.toLowerCase().includes(lower.substring(0, 10))
    );

    if (matchedTask) {
      const taskScore = scoreTask(matchedTask);
      score = Math.min(99, taskScore + 50);
      reason = `Due ${matchedTask.dueDate}, risk: ${matchedTask.risk}`;
    } else {
      if (lower.includes("gym") || lower.includes("workout") || lower.includes("exercise")) {
        score = 45;
        reason = "Good habit but lower urgency than academic tasks";
      } else if (lower.includes("study") || lower.includes("essay") || lower.includes("test")) {
        score = 85;
        reason = "Academic deadlines have direct consequences";
      } else if (lower.includes("sleep") || lower.includes("rest")) {
        score = 60;
        reason = "Rest improves future performance";
      }
    }

    return { option: opt, score, reason };
  });

  const sorted = scored.sort((a, b) => b.score - a.score);
  const top = sorted[0];

  return {
    recommendation: `${top.option} first. Score: ${top.score}/100 — ${top.reason}.`,
    options: sorted,
  };
}

// ── Daily Debrief ─────────────────────────────────────────────────────────────

export function computeDebrief(tasks: Task[]): DailyDebriefResult {
  const completed = tasks.filter((t) => t.status === "Done").length;
  const missed = tasks.filter((t) => t.status === "Missed").length;
  const moved = tasks.filter((t) => t.status === "In Progress").length;
  const total = tasks.length;

  const longMissed = tasks.filter((t) => t.status === "Missed" && t.estimatedMinutes > 45);
  const pattern = longMissed.length > 1
    ? `You missed ${longMissed.length} tasks that were each over 45 minutes. Large tasks were harder to complete.`
    : missed > completed
    ? "More tasks missed than completed today. Consider reducing scope for tomorrow."
    : completed > 0
    ? `Great work! You completed ${completed} of ${total} tasks.`
    : "No tasks marked complete yet. Try marking off your wins!";

  const tomorrowAdvice = longMissed.length > 0
    ? "Tomorrow, break long tasks into 25-minute focused blocks."
    : missed > 0
    ? "Tomorrow, prioritize the missed tasks first thing."
    : "You're on a great streak. Keep the momentum!";

  return { completed, missed, moved, total, pattern, tomorrowAdvice };
}

// ── Autonomous Agent ──────────────────────────────────────────────────────────

export function runAutonomousAgent(
  brainDumpText: string,
  constraints: DailyConstraints
): AgentRunResult {
  const log: AgentLogEntry[] = [];
  const info = (message: string) => log.push({ level: "info", message });
  const warn = (message: string) => log.push({ level: "warning", message });
  const success = (message: string) => log.push({ level: "success", message });
  const action = (message: string) => log.push({ level: "action", message });

  info("Starting autonomous agent run…");

  // ── Step 1: Extract tasks ──
  const tasks = ruleBasedCapture(brainDumpText);
  info(`Captured ${tasks.length} responsibilit${tasks.length === 1 ? "y" : "ies"} from your brain dump.`);

  // ── Step 2: Score & risk ──
  const scored = tasks.map((t) => ({ ...t, risk: computeRisk(t) }));
  const blackCount = scored.filter((t) => t.risk === "Black").length;
  const redCount = scored.filter((t) => t.risk === "Red").length;
  const yellowCount = scored.filter((t) => t.risk === "Yellow").length;

  scored.forEach((t) => {
    if (t.risk === "Black") {
      warn(`Marked "${t.title}" as Emergency (Black) — due ${t.dueDate} and needs immediate attention.`);
    } else if (t.risk === "Red") {
      warn(`Marked "${t.title}" as At Risk (Red) — due ${t.dueDate}, not started.`);
    }
  });

  if (blackCount === 0 && redCount === 0) {
    success("All tasks are on track or need light attention. Good position!");
  } else {
    info(`Risk summary: ${blackCount} emergency, ${redCount} at-risk, ${yellowCount} watch.`);
  }

  // ── Step 3: Detect overloaded plan ──
  const totalEstimated = scored.reduce((s, t) => s + t.estimatedMinutes, 0);
  if (totalEstimated > constraints.availableMinutes * 1.5) {
    warn(
      `Total estimated work (${totalEstimated}m) is ${Math.round(totalEstimated / constraints.availableMinutes * 100)}% of your available time (${constraints.availableMinutes}m). Plan trimmed to fit.`
    );
  }

  // ── Step 4: Adjust health tasks when overloaded ──
  const adjusted = scored.map((t) => {
    if (
      t.category === "Health" &&
      totalEstimated > constraints.availableMinutes &&
      t.estimatedMinutes > 20
    ) {
      action(`Shortened "${t.title}" from ${t.estimatedMinutes}m to 15m to protect study time.`);
      return { ...t, estimatedMinutes: 15 };
    }
    return t;
  });

  // ── Step 5: Generate plan ──
  const plan = ruleBasedPlan(adjusted, constraints);
  const blockCount = plan.blocks.filter((b) => b.action !== "Break").length;
  action(
    `Created a ${constraints.availableMinutes}-minute plan with ${blockCount} task blocks based on ${constraints.energy.toLowerCase()} energy.`
  );
  info(`Today's mission: ${plan.todayMission}`);

  // ── Step 6: Risk alerts ──
  const riskAlerts = ruleBasedRisk(adjusted);
  if (riskAlerts.length > 0) {
    info(`Detected ${riskAlerts.length} risk alert${riskAlerts.length > 1 ? "s" : ""} requiring attention.`);
  }

  // ── Step 7: Recovery plans for Red/Black tasks ──
  const highRiskTasks = adjusted.filter((t) => t.risk === "Red" || t.risk === "Black");
  const recoveryPlans: RecoveryPlan[] = highRiskTasks.map((t) => {
    action(`Generated recovery plan for "${t.title}" — focused on completion, not perfection.`);
    return ruleBasedRecovery(t);
  });

  // ── Step 8: Top recommendation ──
  const topTask = adjusted
    .filter((t) => t.status !== "Done")
    .sort((a, b) => scoreTask(b) - scoreTask(a))[0];

  const topRecommendation = topTask
    ? `Start with "${topTask.title}" for ${Math.min(25, topTask.estimatedMinutes)} minutes. ${topTask.nextAction}`
    : "All tasks are complete. Take a well-earned break!";

  success(`Final recommendation: ${topRecommendation}`);
  success(`Agent run complete. ${adjusted.length} tasks organized, ${plan.blocks.length} time blocks scheduled.`);

  return {
    tasks: adjusted,
    plan,
    riskAlerts,
    recoveryPlans,
    topRecommendation,
    activityLog: log,
  };
}
