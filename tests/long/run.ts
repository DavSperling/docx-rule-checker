// Measures the checker on documents of 10, 20, 30 and 60 pages with planted passages. It calls Claude and costs money.
// Usage: npm run test:long -- [--doc proposal] [--rule price] [--fake] [--out folder]
// Claude's answers are saved in the folder and read again by the next run. The ones of our runs are in results*/, so
// scoring them is free and needs no key. Give an empty folder to call Claude again.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { checkRule, planSignals, type Ask } from "../../lib/check.ts";
import { claudeAsk, MODEL, REVIEW_MODEL } from "../../lib/claude.ts";
import { DetectionSchema, SignalPlanSchema, type Finding, type RuleResult, type TraceStep } from "../../lib/schema.ts";
import { buildCase, type Case, type Passage, type Rule } from "./build.ts";

const LIMIT = 6; // dollars, for all the results in the folder
const CALL_RESERVE = 0.03; // dollars set aside for each call in progress, a little above the average measured
const PARALLEL_RULES = 4;

const { values: options } = parseArgs({
  options: {
    doc: { type: "string" }, rule: { type: "string" }, fake: { type: "boolean" },
    out: { type: "string", default: "tests/long/results-haiku-opus" },
  },
});

type Job = { document: Case; rule: Rule };
type Saved = { result?: RuleResult; error?: string; seconds: number; trace: TraceStep[] };

const cost = (trace: TraceStep[]) => trace.reduce((sum, step) => sum + (step.call?.cost ?? 0), 0);
let spent = 0;
let running = 0;

/** Refuses a call that could go past the limit. */
const withLimit = (ask: Ask): Ask => async (question) => {
  if (spent + (running + 1) * CALL_RESERVE > LIMIT) throw new Error("Stopped before the spending limit.");
  running += 1;
  try {
    return await ask(question);
  } finally {
    running -= 1;
  }
};

/** Stands in for Claude to test this script: finds all but the first planted passage, and falls for one lookalike. */
function fakeAsk({ document, rule }: Job): Ask {
  const own = document.passages.filter((passage) => passage.rule === rule.name);
  const flagged = [...own.filter((p) => p.mark === "+").slice(1), ...own.filter((p) => p.mark === "-").slice(0, 1)];
  return async ({ schema, task }) => {
    if ((schema as unknown) === SignalPlanSchema) return schema.parse({ patterns: [], terms: [] });
    if ((schema as unknown) === DetectionSchema) {
      const ids = task.match(/as context: ([\d, ]+)/)![1].split(", ").map(Number);
      const verdicts = ids.map((block) => {
        const evidence = flagged.filter((p) => p.block === block).map((p) => ({ quote: p.text, reason: "fake" }));
        return { block, verdict: evidence.length ? "violation" : "ok", evidence };
      });
      return schema.parse({ verdicts, missing: rule.missing ? "fake" : null });
    }
    const judgements = flagged.map((_, i) => ({ candidate: i + 1, verdict: "confirmed", reason: "fake" }));
    return schema.parse({ judgements, verdicts: [], missing: rule.missing ? "fake" : null });
  };
}

async function check(job: Job): Promise<Saved> {
  const trace: TraceStep[] = [];
  const observe = (step: TraceStep) => {
    if (step.state === "done") trace.push(step);
    spent += step.call?.cost ?? 0;
  };
  const ask = options.fake ? fakeAsk(job) : withLimit(claudeAsk(observe));
  const start = Date.now();
  const outcome = await planSignals(job.rule.text, ask)
    .then((plan) => checkRule(job.document.blocks, job.rule.text, plan, ask, observe))
    .then((result) => ({ result }), (error: Error) => ({ error: error.message }));
  return { ...outcome, seconds: Math.round((Date.now() - start) / 1000), trace };
}

/** Compares the findings with the passages planted in the document. */
function score({ document, rule }: Job, { result, error, seconds, trace }: Saved) {
  const own = document.passages.filter((passage) => passage.rule === rule.name);
  const hits = (finding: Finding, passage: Passage) => {
    if (finding.block === null) return finding.reason.includes(passage.group); // "A-04 has no due date"
    if (finding.block !== passage.block || !finding.quote) return false;
    const start = document.blocks[finding.block - 1].text.indexOf(finding.quote);
    return start < passage.end && start + finding.quote.length > passage.start;
  };
  const findings = result?.findings ?? [];
  const shown = findings.filter((finding) => finding.status === "violation" || finding.status === "to_verify");
  const votes = (f: Finding) => `${f.status}, first pass ${f.firstPass}, review ${f.review}: ${f.reason}`;

  const groups = [...new Set(own.filter((passage) => passage.mark === "+").map((passage) => passage.group))];
  const planted = groups.map((group) => own.filter((passage) => passage.mark === "+" && passage.group === group));
  const about = planted.map((passages) => ({
    label: passages.map((passage) => `[${passage.block}] ${passage.text}`).join("  <->  "),
    findings: findings.filter((finding) => passages.some((passage) => hits(finding, passage))),
  }));
  if (rule.missing) about.push({ label: "(missing content)", findings: findings.filter((f) => f.block === null) });

  const status = (unit: (typeof about)[number]) =>
    ["violation", "to_verify"].find((wanted) => unit.findings.some((finding) => finding.status === wanted)) ?? "missed";
  const falseAlarms = shown.filter(
    (finding) =>
      !own.some((passage) => passage.mark !== "-" && hits(finding, passage)) && !(rule.missing && finding.block === null),
  );
  const total = (wanted: string) => about.filter((unit) => status(unit) === wanted).length;
  return {
    row: {
      document: document.name, pages: document.pages, blocks: document.blocks.length, rule: rule.name,
      planted: about.length, violation: total("violation"), "to verify": total("to_verify"), missed: total("missed"),
      "false alarms": falseAlarms.length, seconds, "cost $": +cost(trace).toFixed(3), ...(error && { error }),
    },
    details: [
      ...about.map((unit) => `${status(unit).toUpperCase()} ${unit.label}${unit.findings.map((f) => `\n      ${votes(f)}`).join("")}`),
      ...own.filter((passage) => passage.mark === "?").map((passage) => {
        const found = shown.filter((finding) => hits(finding, passage));
        return `DEBATABLE [${passage.block}] ${passage.text}\n      ${found.map(votes).join("\n      ") || "not shown"}`;
      }),
      ...falseAlarms.map((f) => {
        const trap = own.some((passage) => passage.mark === "-" && hits(f, passage)) ? " (planted lookalike)" : "";
        return `FALSE ALARM${trap} [${f.block}] ${f.quote}\n      ${votes(f)}`;
      }),
      ...(result?.uncheckedBlocks.length ? [`BLOCKS WITHOUT A VERDICT ${result.uncheckedBlocks}`] : []),
    ],
  };
}

const documents = await Promise.all(["proposal", "policy", "incident", "all"].map(buildCase));
// First rule of each document, then the second ones: a document keeps its cache warm between two rules.
const jobs = [0, 1, 2].flatMap((i) => documents.map((document) => ({ document, rule: document.rules[i] })))
  .filter(({ rule }) => rule)
  .filter(({ document, rule }) => (options.doc ?? document.name) === document.name && (options.rule ?? rule.name) === rule.name);

const path = ({ document, rule }: Job) => join(options.out, `${options.fake ? "fake-" : ""}${document.name}-${rule.name}.json`);
const load = (job: Job): Promise<Saved | null> => readFile(path(job), "utf8").then(JSON.parse, () => null);
await mkdir(options.out, { recursive: true });
const saved = new Map<Job, Saved>();
for (const job of jobs) {
  const earlier = options.fake ? null : await load(job);
  if (earlier) saved.set(job, earlier);
}
spent = [...saved.values()].reduce((sum, { trace }) => sum + cost(trace), 0);

const queue = jobs.filter((job) => !saved.has(job));
const models = options.fake ? "a fake" : [...new Set([MODEL, REVIEW_MODEL])].join(" then ");
console.log(`${queue.length} rules to check with ${models}, ${saved.size} read from ${options.out}`);
await Promise.all(Array.from({ length: PARALLEL_RULES }, async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const outcome = await check(job);
    saved.set(job, outcome);
    await writeFile(path(job), JSON.stringify(outcome, null, 2));
    console.log(`${job.document.name} ${job.rule.name}: ${outcome.error ?? "done"}, ${spent.toFixed(2)} $ in total`);
  }
}));

const scores = jobs.map((job) => score(job, saved.get(job)!));
console.table(scores.map(({ row }) => row));
for (const { row, details } of scores) console.log(`\n${row.document} ${row.rule}\n  ${details.join("\n  ")}`);
