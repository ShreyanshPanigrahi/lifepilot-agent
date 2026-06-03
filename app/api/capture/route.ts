import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { ruleBasedCapture, computeRisk } from "@/lib/agents";
import { Task } from "@/lib/types";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  const { text } = await request.json();

  if (!text?.trim()) {
    return Response.json({ tasks: [] });
  }

  if (client) {
    try {
      const message = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `Extract structured tasks from this brain dump. Return ONLY a JSON array, no extra text.

Each task object must have these exact fields:
- title: string (clear action title)
- category: one of "School" | "Work" | "Health" | "Chore" | "Personal" | "Other"
- dueDate: string (like "Today", "Tomorrow", "Friday", "This Week", "Next Week")
- estimatedMinutes: number (realistic estimate)
- priority: "Low" | "Medium" | "High"
- nextAction: string (one specific first step, 5-10 words)
- status: "Not Started"

Brain dump:
"${text}"

Return only the JSON array. No markdown, no explanation.`,
          },
        ],
      });

      const content = message.content[0];
      if (content.type === "text") {
        const jsonText = content.text.replace(/```json\n?|\n?```/g, "").trim();
        const parsed: Omit<Task, "id" | "risk">[] = JSON.parse(jsonText);
        const tasks: Task[] = parsed.map((t, i) => {
          const partial = { ...t, id: `task-${Date.now()}-${i}`, risk: "Green" as const };
          return { ...partial, risk: computeRisk(partial as Task) };
        });
        return Response.json({ tasks });
      }
    } catch {
      // fall through to rule-based
    }
  }

  const tasks = ruleBasedCapture(text);
  return Response.json({ tasks });
}
