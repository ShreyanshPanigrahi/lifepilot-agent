import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { ruleBasedPlan } from "@/lib/agents";
import { Task, DailyConstraints } from "@/lib/types";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  const { tasks, constraints }: { tasks: Task[]; constraints: DailyConstraints } =
    await request.json();

  if (client) {
    try {
      const taskSummary = tasks
        .filter((t) => t.status !== "Done")
        .map((t) => `- ${t.title} (due: ${t.dueDate}, ${t.estimatedMinutes}min, risk: ${t.risk})`)
        .join("\n");

      const message = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `Create a realistic daily schedule. Return ONLY a JSON object, no extra text.

Tasks to schedule:
${taskSummary}

Constraints:
- Available time: ${constraints.availableMinutes} minutes
- Energy level: ${constraints.energy}
- Stress level: ${constraints.stress}

Return this exact JSON shape:
{
  "todayMission": "one sentence about today's main focus",
  "blocks": [
    { "time": "4:00–4:25", "action": "task name", "reason": "why first" }
  ],
  "explanation": "2-3 sentences explaining the plan logic"
}

Rules:
- Start at 4:00 PM, use actual time blocks
- Add 5-10 min breaks between tasks when stress is High
- Keep blocks 20-35 minutes max based on energy level
- Total block time must not exceed ${constraints.availableMinutes} minutes
- Highest risk tasks go first
- Return only the JSON, no markdown.`,
          },
        ],
      });

      const content = message.content[0];
      if (content.type === "text") {
        const jsonText = content.text.replace(/```json\n?|\n?```/g, "").trim();
        const parsed = JSON.parse(jsonText);
        return Response.json({
          ...parsed,
          availableMinutes: constraints.availableMinutes,
          energy: constraints.energy,
          stress: constraints.stress,
        });
      }
    } catch {
      // fall through
    }
  }

  const plan = ruleBasedPlan(tasks, constraints);
  return Response.json(plan);
}
