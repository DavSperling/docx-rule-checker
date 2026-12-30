import type { z } from "zod";
import { detectionTask, reviewTask, signalTask } from "./prompts.ts";
import { locateQuote } from "./quotes.ts";
import {
  DetectionSchema, ReviewSchema, SignalPlanSchema,
  type Block, type Finding, type Observe, type RuleResult, type SignalPlan, type Verdict,
} from "./schema.ts";
import { hasSignal } from "./signals.ts";
import { splitIntoWindows } from "./windows.ts";

type Question<T> = {
  title: string;
  review?: boolean; // the second reading, which may use another model
  document: Block[];
  task: string;
  schema: z.ZodType<T>;
  describe: (answer: T) => string; // one line for the observer
};
/** One question to Claude, with an answer that follows the schema. Tests replace it with a fake. */
export type Ask = <T>(question: Question<T>) => Promise<T>;

export const describePlan = ({ patterns, terms }: SignalPlan) =>
  `Kinds of data: ${patterns.join(", ") || "none"}. Words: ${terms.join(", ") || "none"}.`;

/** Decides once per rule what the code should look for. */
export const planSignals = (rule: string, ask: Ask): Promise<SignalPlan> =>
  ask({
    title: "Choose what to look for",
    document: [],
    task: signalTask(rule),
    schema: SignalPlanSchema,
    describe: describePlan,
  });

/** Checks one rule. The steps and the final decision are fixed here, Claude only judges the text. */
export async function checkRule(
  blocks: Block[], rule: string, plan: SignalPlan, ask: Ask, observe: Observe = () => {},
): Promise<RuleResult> {
  const report = (title: string, detail: string) => observe({ title, by: "code", state: "done", detail });

  // 1. First pass: every block gets a verdict. The first window runs alone so the others reuse its cache.
  const windows = splitIntoWindows(blocks);
  report("Split the document",
    `${count(blocks, "block")} in ${count(windows, "window")}, so Claude judges a small part at a time.`);
  const [first, ...rest] = windows;
  const detections = [await detect(blocks, first, rule, ask)];
  detections.push(...(await Promise.all(rest.map((window) => detect(blocks, window, rule, ask)))));

  const verdicts = detections.flatMap((detection) => detection.verdicts);
  const missing = detections.find((detection) => detection.missing)?.missing ?? null;
  const judged = new Set(verdicts.map((verdict) => verdict.block));
  const unchecked = blocks.filter((block) => !judged.has(block.id));
  const skipped = detections.flatMap((detection) => detection.skipped);
  report("Check the coverage",
    (skipped.length ? `Claude skipped ${count(skipped, "block")} and was asked again. ` : "") +
      (unchecked.length ? `${count(unchecked, "block")} still without a verdict.`
        : skipped.length ? "Every block now has a verdict." : "Every block has a verdict."));

  // 2. The code keeps only quotes that exist in the document, and lists the blocks to judge again.
  const { located: candidates, invented } = checkQuotes(verdicts, blocks);
  report("Check the quotes", `${count(candidates, "quote")} found in the document, ${invented.length} not found.`);
  const covered = new Set(candidates.map((candidate) => candidate.block));
  const again = blocks.filter(
    (block) =>
      !covered.has(block.id) &&
      (hasSignal(block.text, plan) || invented.some((finding) => finding.block === block.id)),
  );
  report("Pick the blocks to judge again",
    again.length
      ? `Sent to the reviewer because of a signal or a bad quote: ${again.map((block) => block.id).join(", ")}.`
      : "No other block holds a signal for this rule.");

  // 3. Second pass: an independent review of the evidence and of the whole document.
  // The reviewer may repeat in its verdicts a candidate it accepted. Anything else it flags is a new finding.
  const addedBy = ({ judgements, verdicts }: z.infer<typeof ReviewSchema>) => {
    const { located, invented } = checkQuotes(verdicts, blocks);
    const rejected = new Set(judgements.filter((j) => j.verdict === "rejected").map((j) => j.candidate));
    const isNew = ({ block, quote }: { block: number; quote: string }) =>
      !candidates.some((c, i) =>
        c.block === block && !rejected.has(i + 1) && (c.quote.includes(quote) || quote.includes(c.quote)));
    return { located: located.filter(isNew), invented };
  };
  const review = await ask({
    title: "Independent review",
    review: true,
    document: blocks,
    task: reviewTask(rule, candidates, again),
    schema: ReviewSchema,
    describe: (answer) => {
      const votes = (verdict: string) => answer.judgements.filter((judgement) => judgement.verdict === verdict).length;
      return `${votes("confirmed")} confirmed, ${votes("unsure")} unsure, ${votes("rejected")} rejected, ` +
        `${addedBy(answer).located.length} added.`;
    },
  });

  // 4. The code decides, from the votes of both passes.
  const VOTES = { confirmed: "violation", unsure: "unsure", rejected: "ok" } as const;
  const findings: Finding[] = candidates.map(({ block, quote, verdict, reason }, i) => {
    const second = review.judgements.find((judgement) => judgement.candidate === i + 1);
    return decide(verdict, second ? VOTES[second.verdict] : null, block, quote, second?.reason ?? reason);
  });
  const added = addedBy(review);
  for (const { block, quote, reason, verdict } of added.located) {
    findings.push(decide(covered.has(block) ? null : "ok", verdict, block, quote, reason));
  }
  const missingReason = review.missing ?? missing;
  if (missingReason) {
    findings.push(decide(missing ? "violation" : null, review.missing ? "violation" : null, null, null, missingReason));
  }
  const total = (status: Finding["status"]) => findings.filter((finding) => finding.status === status).length;
  report("Decide",
    `${total("violation")} violation${total("violation") === 1 ? "" : "s"}, ${total("to_verify")} to verify, ` +
      `${total("dismissed")} ruled out. A violation needs both passes to agree.`);

  return {
    findings: [
      ...findings,
      ...invented.map((finding) => ({ ...finding, review: null })),
      ...added.invented.map((finding) => ({ ...finding, firstPass: null, review: finding.firstPass })),
    ],
    uncheckedBlocks: unchecked.map((block) => block.id),
  };
}

/** The decision table: two sure votes make a violation, a clear "ok" from the reviewer rules it out. */
function decide(
  firstPass: Finding["firstPass"], review: Finding["review"], block: number | null, quote: string | null, reason: string,
): Finding {
  const status =
    firstPass === "violation" && review === "violation" ? "violation" : review === "ok" ? "dismissed" : "to_verify";
  return { status, block, quote, reason, firstPass, review };
}

/** Judges one window, and asks once more for the blocks Claude skipped. */
async function detect(blocks: Block[], window: Block[], rule: string, ask: Ask) {
  const askFor = (title: string, part: Block[]) =>
    ask({
      title: `${title}, ${part.length === 1 ? `block ${part[0].id}` : `blocks ${part[0].id} to ${part.at(-1)!.id}`}`,
      document: blocks,
      task: detectionTask(rule, part),
      schema: DetectionSchema,
      describe: ({ verdicts, missing }) => {
        const votes = (verdict: string) => verdicts.filter((v) => v.verdict === verdict).length;
        const lacks = missing ? " Reports missing content." : "";
        return `${votes("violation")} violation, ${votes("unsure")} unsure, ${votes("ok")} ok.${lacks}`;
      },
    });
  const answer = await askFor("First pass", window);
  const skipped = window.filter((block) => !answer.verdicts.some((verdict) => verdict.block === block.id));
  if (skipped.length === 0) return { ...answer, skipped };
  const retry = await askFor("First pass again", skipped);
  return { verdicts: [...answer.verdicts, ...retry.verdicts], missing: answer.missing ?? retry.missing, skipped };
}

/** Separates the passages found in the document from the quotes Claude made up. */
function checkQuotes(verdicts: Verdict[], blocks: Block[]) {
  const located: { block: number; quote: string; reason: string; verdict: Verdict["verdict"] }[] = [];
  const invented: Omit<Finding, "review">[] = [];
  for (const { block, verdict, evidence } of verdicts) {
    if (verdict === "ok") continue;
    const reject = (quote: string | null, reason: string) =>
      invented.push({ status: "unverified_quote", block, quote, reason, firstPass: verdict });
    if (evidence.length === 0) reject(null, "Flagged without a quote.");
    for (const { quote, reason } of evidence) {
      const place = locateQuote(quote, block, blocks);
      if (place) located.push({ ...place, reason, verdict });
      else reject(quote, reason);
    }
  }
  return { located, invented };
}

const count = (items: unknown[], word: string) => `${items.length} ${word}${items.length === 1 ? "" : "s"}`;
