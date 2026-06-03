import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { ruleBasedDecision } from "@/lib/agents";
import { Task } from "@/lib/types";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  const { question, tasks }: { question: string; tasks: Task[] } =
    await request.json();

  const options = question
    .split(/[,\/]|or /i)
    .map((o) => o.trim())
    .filter((o) => o.length > 1);

  if (client) {
    try {
      const taskContext = tasks
        .filter((t) => t.status !== "Done")
        .slice(0, 8)
        .map((t) => `- "${t.title}" due:${t.dueDate} risk:${t.risk}`)
        .join("\n");

      const message = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `You are a smart student advisor. The student is asking: "${question}"

Their current tasks:
${taskContext}

Analyze the options and return ONLY this JSON:
{
  "recommendation": "one sentence final recommendation",
  "options": [
    { "option": "option name", "score": 0-100, "reason": "why this score" }
  ]
}

Score each option from 0-100 based on: urgency, deadline proximity, impact, and health.
Sort options from highest to lowest score.
Return only JSON, no markdown.`,
          },
        ],
      });

      const content = message.content[0];
      if (content.type === "text") {
        const jsonText = content.text.replace(/```json\n?|\n?```/g, "").trim();
        const result = JSON.parse(jsonText);
        return Response.json(result);
      }
    } catch {
      // fall through
    }
  }

  const result = ruleBasedDecision(options, tasks);
  return Response.json(result);
}
