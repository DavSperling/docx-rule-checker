import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { checkRule, describePlan, planSignals } from "../../../lib/check.ts";
import { claudeAsk } from "../../../lib/claude.ts";
import { BlockSchema, SignalPlanSchema, type CheckEvent, type Observe } from "../../../lib/schema.ts";

const RequestSchema = z.object({
  blocks: z.array(BlockSchema).min(1),
  rule: z.string().trim().min(1).max(2000),
  plan: SignalPlanSchema.optional(),
});

export const maxDuration = 300; // seconds, for hosts that limit it: a long document takes about a minute

/**
 * Checks one rule and streams one JSON event per line: each step as it happens, then the result.
 * The signals chosen for the rule come with the result, so the browser can keep them with it.
 */
export async function POST(request: Request) {
  const body = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "A document and a rule of at most 2000 characters are needed." }, { status: 400 });
  }
  const { blocks, rule, plan: savedPlan } = body.data;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: CheckEvent) => {
        // When the page was closed there is nobody left to write to.
        if (!request.signal.aborted) controller.enqueue(new TextEncoder().encode(JSON.stringify(event) + "\n"));
      };
      const observe: Observe = (step) => send({ step });
      try {
        const ask = claudeAsk(observe, request.signal);
        if (savedPlan) {
          const detail = `Saved with the rule. ${describePlan(savedPlan)}`;
          observe({ title: "Choose what to look for", by: "code", state: "done", detail });
        }
        const plan = savedPlan ?? (await planSignals(rule, ask));
        send({ result: await checkRule(blocks, rule, plan, ask, observe), plan });
      } catch (error) {
        if (!request.signal.aborted) console.error("Check failed:", error);
        send({ error: explain(error) });
      }
      if (!request.signal.aborted) controller.close();
    },
  });
  // "no-transform" stops compression, which would hold the steps back.
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache, no-transform" },
  });
}

function explain(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "The Anthropic API key was refused. Check ANTHROPIC_API_KEY on the server.";
  if (error instanceof Anthropic.RateLimitError) return "Too many requests to Claude. Wait a minute and try again.";
  if (error instanceof Anthropic.APIConnectionError) return "Claude could not be reached. Check the internet connection.";
  if (error instanceof Anthropic.APIError) return `Claude refused the request: ${error.message}`;
  if (!process.env.ANTHROPIC_API_KEY) return "No Anthropic API key found. Set ANTHROPIC_API_KEY on the server (in .env on your computer).";
  return "Claude gave no usable answer for this rule. Try again.";
}
