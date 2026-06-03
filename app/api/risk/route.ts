import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { ruleBasedRisk } from "@/lib/agents";
import { Task } from "@/lib/types";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  const { tasks }: { tasks: Task[] } = await request.json();

  if (client) {
    try {
      const taskSummary = tasks
        .filter((t) => t.status !== "Done")
        .map(
          (t) =>
            `- ID:${t.id} "${t.title}" due:${t.dueDate} est:${t.estimatedMinutes}min risk:${t.risk} status:${t.status}`
        )
        .join("\n");

      const message = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `Analyze these tasks and identify risk alerts. Return ONLY a JSON array.

Tasks:
${taskSummary}

Return an array of risk alerts for tasks that need attention (Yellow, Red, or Black risk only):
[
  {
    "taskTitle": "task name",
    "taskId": "task id",
    "risk": "Yellow" | "Red" | "Black",
    "reason": "specific reason why this is at risk",
    "intervention": "specific actionable next step"
  }
]

Return only the JSON array. No markdown.`,
          },
        ],
      });

      const content = message.content[0];
      if (content.type === "text") {
        const jsonText = content.text.replace(/```json\n?|\n?```/g, "").trim();
        const alerts = JSON.parse(jsonText);
        return Response.json({ alerts });
      }
    } catch {
      // fall through
    }
  }

  const alerts = ruleBasedRisk(tasks);
  return Response.json({ alerts });
}
