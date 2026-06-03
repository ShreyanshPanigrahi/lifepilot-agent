import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { runAutonomousAgent, ruleBasedCapture, computeRisk, ruleBasedPlan, ruleBasedRisk, ruleBasedRecovery } from "@/lib/agents";
import { DailyConstraints, AgentLogEntry, Task, RecoveryPlan } from "@/lib/types";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  const { text, constraints }: { text: string; constraints: DailyConstraints } =
    await request.json();

  if (!text?.trim()) {
    return Response.json({ error: "No brain dump text provided" }, { status: 400 });
  }

  // With LLM: run capture + plan via AI, scoring/risk rule-based
  if (client) {
    try {
      const log: AgentLogEntry[] = [];
      const info = (m: string) => log.push({ level: "info", message: m });
      const warn = (m: string) => log.push({ level: "warning", message: m });
      const success = (m: string) => log.push({ level: "success", message: m });
      const action = (m: string) => log.push({ level: "action", message: m });

      info("Starting AI-powered autonomous agent run…");

      // AI task extraction
      const captureMsg = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [{
          role: "user",
          content: `Extract structured tasks from this brain dump. Return ONLY a JSON array.
Each task: { title, category ("School"|"Work"|"Health"|"Chore"|"Personal"|"Other"), dueDate ("Today"/"Tomorrow"/"Friday"/etc), estimatedMinutes, priority ("Low"|"Medium"|"High"), nextAction, status: "Not Started" }
Brain dump: "${text}"
Return only the JSON array.`,
        }],
      });

      const rawCapture = captureMsg.content[0].type === "text"
        ? captureMsg.content[0].text.replace(/```json\n?|\n?```/g, "").trim()
        : null;

      let tasks: Task[] = [];
      if (rawCapture) {
        const parsed = JSON.parse(rawCapture) as Omit<Task, "id" | "risk">[];
        tasks = parsed.map((t, i) => {
          const partial = { ...t, id: `task-${Date.now()}-${i}`, risk: "Green" as const };
          return { ...partial, risk: computeRisk(partial as Task) };
        });
      } else {
        tasks = ruleBasedCapture(text);
      }

      info(`Captured ${tasks.length} responsibilities from your brain dump.`);
      tasks.forEach((t) => {
        if (t.risk === "Black") warn(`Marked "${t.title}" as Emergency — due ${t.dueDate}.`);
        else if (t.risk === "Red") warn(`Marked "${t.title}" as At Risk — due ${t.dueDate}, not started.`);
      });

      // Overload detection
      const total = tasks.reduce((s, t) => s + t.estimatedMinutes, 0);
      if (total > constraints.availableMinutes * 1.5) {
        warn(`Total work (${total}m) exceeds available time (${constraints.availableMinutes}m). Trimming health tasks.`);
      }

      const adjusted = tasks.map((t) => {
        if (t.category === "Health" && total > constraints.availableMinutes && t.estimatedMinutes > 20) {
          action(`Shortened "${t.title}" to 15m to protect study time.`);
          return { ...t, estimatedMinutes: 15 };
        }
        return t;
      });

      // AI plan generation
      const taskSummary = adjusted
        .filter((t) => t.status !== "Done")
        .map((t) => `- ${t.title} (due: ${t.dueDate}, ${t.estimatedMinutes}min, risk: ${t.risk})`)
        .join("\n");

      const planMsg = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [{
          role: "user",
          content: `Create a realistic daily schedule. Return ONLY JSON.
Tasks:\n${taskSummary}
Constraints: ${constraints.availableMinutes}min available, energy: ${constraints.energy}, stress: ${constraints.stress}
Return: { "todayMission": "...", "blocks": [{"time":"4:00–4:25","action":"...","reason":"..."}], "explanation": "..." }
Start at 4pm. Add short breaks when stress is High. Total time ≤ ${constraints.availableMinutes}min. Return only JSON.`,
        }],
      });

      const rawPlan = planMsg.content[0].type === "text"
        ? planMsg.content[0].text.replace(/```json\n?|\n?```/g, "").trim()
        : null;

      const plan = rawPlan
        ? { ...JSON.parse(rawPlan), availableMinutes: constraints.availableMinutes, energy: constraints.energy, stress: constraints.stress }
        : ruleBasedPlan(adjusted, constraints);

      const blockCount = plan.blocks.filter((b: { action: string }) => b.action !== "Break").length;
      action(`Created a ${constraints.availableMinutes}-minute plan with ${blockCount} task blocks.`);
      info(`Today's mission: ${plan.todayMission}`);

      const riskAlerts = ruleBasedRisk(adjusted);
      if (riskAlerts.length > 0) info(`Detected ${riskAlerts.length} risk alert(s).`);

      const highRisk = adjusted.filter((t) => t.risk === "Red" || t.risk === "Black");
      const recoveryPlans: RecoveryPlan[] = highRisk.map((t) => {
        action(`Generated recovery plan for "${t.title}".`);
        return ruleBasedRecovery(t);
      });

      const riskOrder = { Black: 0, Red: 1, Yellow: 2, Green: 3 };
      const topTask = adjusted.filter((t) => t.status !== "Done").sort((a, b) => riskOrder[a.risk] - riskOrder[b.risk])[0];
      const topRecommendation = topTask
        ? `Start with "${topTask.title}" for ${Math.min(25, topTask.estimatedMinutes)} minutes. ${topTask.nextAction}`
        : "All tasks complete. Great work!";

      success(`Final recommendation: ${topRecommendation}`);
      success(`Agent run complete. ${adjusted.length} tasks organized, ${plan.blocks.length} time blocks scheduled.`);

      return Response.json({ tasks: adjusted, plan, riskAlerts, recoveryPlans, topRecommendation, activityLog: log });
    } catch {
      // fall through to rule-based
    }
  }

  const result = runAutonomousAgent(text, constraints);
  return Response.json(result);
}
