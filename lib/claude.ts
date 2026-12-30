import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Ask } from "./check.ts";
import { GUIDE, renderDocument } from "./prompts.ts";
import type { Observe } from "./schema.ts";

// Haiku makes the first pass and Opus the review: as many violations found as with Opus alone, for a third of the price.
export const MODEL = process.env.CLAUDE_MODEL ?? "claude-haiku-5-5";
export const REVIEW_MODEL = process.env.CLAUDE_REVIEW_MODEL ?? "claude-opus-5-6";

// Dollars per million tokens: input, cache write, cache read, output.
// shortcut: Haiku costs 5 times more for a prompt above 100,000 tokens, far above our 60 pages. Add it for longer files.
const PRICES: Record<string, [number, number, number, number]> = {
  "claude-opus-5-6": [4, 5, 0.2, 20],
  "claude-sonnet-5-6": [2, 2.5, 0.1, 10],
  "claude-haiku-5-5": [0.1, 0.125, 0.01, 0.5],
};

// If a safety filter declines the text, the API retries on another Claude model. Haiku does not support this.
const fallback = (model: string) => model.includes("haiku")
  ? {}
  : { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };

/** The real connection to Claude, which tells the observer about every call. The key stays on the server. */
export function claudeAsk(observe: Observe = () => {}, signal?: AbortSignal): Ask {
  const client = new Anthropic({ maxRetries: 4 });
  return async ({ title, review, document, task, schema, describe }) => {
    const model = review ? REVIEW_MODEL : MODEL;
    observe({ title, by: "claude", state: "running" });
    const start = Date.now();
    const content: Anthropic.Beta.BetaTextBlockParam[] = [{ type: "text", text: task }];
    if (document.length > 0) {
      // The document comes first and is cached: the next calls on it read it at a fraction of the price.
      content.unshift({ type: "text", text: renderDocument(document), cache_control: { type: "ephemeral" } });
    }
    // Streaming is required for long answers: the review of a very long document has one verdict per flagged block.
    const response = await client.beta.messages.stream(
      {
        model,
        max_tokens: 64000,
        system: GUIDE,
        messages: [{ role: "user", content }],
        thinking: { type: "adaptive", display: "summarized" },
        output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
        ...fallback(model),
      },
      { signal },
    ).finalMessage();
    const answer = response.parsed_output;
    if (response.stop_reason !== "end_turn" || !answer) {
      throw new Error(`Claude gave no usable answer (${response.stop_reason}).`);
    }

    const { input_tokens, cache_creation_input_tokens, cache_read_input_tokens, output_tokens } = response.usage;
    const written = cache_creation_input_tokens ?? 0;
    const cached = cache_read_input_tokens ?? 0;
    const price = PRICES[response.model];
    observe({
      title,
      by: "claude",
      state: "done",
      detail: describe(answer),
      call: {
        model: response.model,
        question: document.length > 0 ? `[The whole document, ${document.length} blocks]\n\n${task}` : task,
        answer,
        reasoning: response.content.flatMap((block) => (block.type === "thinking" ? block.thinking : [])).join("\n\n"),
        seconds: (Date.now() - start) / 1000,
        tokens: { input: input_tokens + written, cached, output: output_tokens },
        cost: price
          ? (input_tokens * price[0] + written * price[1] + cached * price[2] + output_tokens * price[3]) / 1e6
          : null,
      },
    });
    return answer;
  };
}
