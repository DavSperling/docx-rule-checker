// Compares one simple call with the hybrid check on a long document with planted violations.
// Usage: npm run benchmark -- [--copies 5] [--method simple] [--rule perf]
// Set CLAUDE_MODEL to compare models. All the checks of a run are made in parallel.
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { z } from "zod";
import { checkRule, planSignals, type Ask } from "../lib/check.ts";
import { claudeAsk, MODEL, REVIEW_MODEL } from "../lib/claude.ts";
import { locateQuote } from "../lib/quotes.ts";
import type { Block } from "../lib/schema.ts";
import { splitIntoWindows } from "../lib/windows.ts";

const RULES = {
  perf: "The document must not contain any numeric description that reveals the performance of the system.",
  people: "The document must not name individual people or give their personal contact details.",
  blame: "The document must not criticise or blame a supplier, a partner or a competitor.",
};
type Tag = keyof typeof RULES;

const { values: options } = parseArgs({
  options: { copies: { type: "string", default: "1" }, method: { type: "string" }, rule: { type: "string" } },
});

// A line tagged "#perf" breaks the rule "perf". "#?perf" is debatable and never counted.
const blocks: Block[] = [];
const tags: { block: number; tag: Tag; debatable: boolean }[] = [];
const lines = (await readFile("evals/manual.txt", "utf8")).trim().split("\n");
for (const line of Array(Number(options.copies)).fill(lines).flat() as string[]) {
  const [, debatable, tag, text] = line.match(/^(?:#(\??)(\w+) )?(.*)$/)!;
  blocks.push({ id: blocks.length + 1, source: "body", text });
  if (tag) tags.push({ block: blocks.length, tag: tag as Tag, debatable: debatable === "?" });
}

const SimpleSchema = z.object({
  violations: z.array(z.object({ block: z.number(), quote: z.string(), reason: z.string() })),
});

/** Baseline: the whole document in one call, "list the violations". */
async function simple(rule: string, ask: Ask): Promise<number[]> {
  const task = `<rule>${rule}</rule>\n\nList every passage of the document that breaks the rule, or that may break it.`;
  const { violations } = await ask({
    title: "Simple", document: blocks, task, schema: SimpleSchema, describe: (answer) => `${answer.violations.length} found`,
  });
  return violations.flatMap(({ quote, block }) => locateQuote(quote, block, blocks)?.block ?? []);
}

async function hybrid(rule: string, ask: Ask): Promise<number[]> {
  const { findings, uncheckedBlocks } = await checkRule(blocks, rule, await planSignals(rule, ask), ask);
  if (uncheckedBlocks.length > 0) console.log("Blocks without a verdict:", uncheckedBlocks);
  return findings.flatMap(({ status, block }) => (status === "violation" || status === "to_verify" ? (block ?? []) : []));
}

async function measure(name: string, method: typeof simple, tag: Tag) {
  let calls = 0;
  let cost = 0;
  const start = Date.now();
  const ask = claudeAsk(({ call }) => {
    if (!call) return;
    calls += 1;
    cost += call.cost ?? 0;
  });
  const reported = new Set(await method(RULES[tag], ask));
  const planted = tags.filter((t) => t.tag === tag && !t.debatable).map((t) => t.block);
  const known = new Set(tags.filter((t) => t.tag === tag).map((t) => t.block));
  const missed = planted.filter((block) => !reported.has(block));
  const falseAlarms = [...reported].filter((block) => !known.has(block));
  return {
    row: {
      method: name, rule: tag, found: `${planted.length - missed.length}/${planted.length}`,
      "false alarms": falseAlarms.length, calls, seconds: Math.round((Date.now() - start) / 1000), "cost $": +cost.toFixed(3),
    },
    details: [
      ...missed.map((id) => `${name} ${tag} MISSED      [${id}] ${blocks[id - 1].text}`),
      ...falseAlarms.map((id) => `${name} ${tag} FALSE ALARM [${id}] ${blocks[id - 1].text}`),
    ],
  };
}

console.log(`${[...new Set([MODEL, REVIEW_MODEL])].join(" then ")}, ${blocks.length} blocks, ${splitIntoWindows(blocks).length} windows, ${tags.length} tagged lines`);
const methods = Object.entries({ simple, hybrid }).filter(([name]) => !options.method || name === options.method);
const rules = (Object.keys(RULES) as Tag[]).filter((tag) => !options.rule || tag === options.rule);
const results = await Promise.all(rules.flatMap((tag) => methods.map(([name, method]) => measure(name, method, tag))));
console.table(results.map((result) => result.row));
console.log(results.flatMap((result) => result.details).join("\n") || "Nothing missed, no false alarm.");
