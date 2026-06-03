import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { ruleBasedRecovery } from "@/lib/agents";
import { Task } from "@/lib/types";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  const { task }: { task: Task } = await request.json();

  if (client) {
    try {
      const message = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `Create an emergency recovery plan for a student who is behind on this task.

Task: "${task.title}"
Category: ${task.category}
Due: ${task.dueDate}
Estimated time: ${task.estimatedMinutes} minutes
Status: ${task.status}

Return ONLY this JSON shape:
{
  "taskTitle": "${task.title}",
  "goal": "one sentence: the recovery goal (done > perfect)",
  "steps": [
    { "time": "X min", "action": "specific action" }
  ],
  "mindset": "one motivating sentence for someone who is stressed and behind"
}

Rules:
- 5-8 steps max
- Steps should sum to roughly ${task.estimatedMinutes} minutes total
- Each step should be concrete and actionable
- The goal emphasizes completion over perfection
- Return only JSON, no markdown.`,
          },
        ],
      });

      const content = message.content[0];
      if (content.type === "text") {
        const jsonText = content.text.replace(/```json\n?|\n?```/g, "").trim();
        const plan = JSON.parse(jsonText);
        return Response.json(plan);
      }
    } catch {
      // fall through
    }
  }

  const plan = ruleBasedRecovery(task);
  return Response.json(plan);
}
