import { expect, test } from "vitest";
import { checkRule, type Ask } from "../lib/check.ts";
import { DetectionSchema, ReviewSchema, type Block, type TraceStep, type Verdict } from "../lib/schema.ts";

const RULE = "The document must not contain performance figures.";
const PLAN = { patterns: ["number" as const], terms: [] };
const BLOCKS: Block[] = [
  { id: 1, source: "body", text: "The maximum detection range is 50 km." },
  { id: 2, source: "body", text: "Delivered on 12 March 2025." },
  { id: 3, source: "body", text: "The cabinet is grey." },
];

const ok = (block: number): Verdict => ({ block, verdict: "ok", evidence: [] });
const found = (block: number, quote: string, verdict: "violation" | "unsure" = "violation"): Verdict => ({
  block,
  verdict,
  evidence: [{ quote, reason: "detector's reason" }],
});
type Detection = { verdicts: Verdict[]; missing: string | null };
type Review = {
  judgements: { candidate: number; verdict: "confirmed" | "unsure" | "rejected"; reason: string }[];
  verdicts: Verdict[];
  missing: string | null;
};

// Stands in for Claude: replays the given answers and records what it was asked.
function fakeClaude(detections: Detection[], review: Partial<Review> = {}) {
  const tasks: { detection: string[]; review: string[] } = { detection: [], review: [] };
  const ask: Ask = async ({ schema, task }) => {
    if ((schema as unknown) === ReviewSchema) {
      tasks.review.push(task);
      return schema.parse({ judgements: [], verdicts: [], missing: null, ...review });
    }
    expect(schema).toBe(DetectionSchema);
    tasks.detection.push(task);
    return schema.parse(detections[tasks.detection.length - 1]);
  };
  return { ask, tasks };
}
const judged = (verdict: "confirmed" | "unsure" | "rejected") => [{ candidate: 1, verdict, reason: "second pass" }];

test.each([
  ["violation", "confirmed", "violation"],
  ["violation", "unsure", "to_verify"],
  ["violation", "rejected", "dismissed"],
  ["unsure", "confirmed", "to_verify"],
] as const)("first pass %s + review %s = %s", async (first, second, status) => {
  const { ask } = fakeClaude([{ verdicts: [found(1, "50 km", first), ok(2), ok(3)], missing: null }], {
    judgements: judged(second),
  });
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(findings).toMatchObject([{ status, block: 1, quote: "50 km", reason: "second pass" }]);
});

test("the reviewer sees the quote but not the first pass's reason", async () => {
  const { ask, tasks } = fakeClaude([{ verdicts: [found(1, "50 km"), ok(2), ok(3)], missing: null }]);
  await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(tasks.review[0]).toContain("50 km");
  expect(tasks.review[0]).not.toContain("detector's reason");
});

test("a candidate the reviewer forgot stays visible, to verify", async () => {
  const { ask } = fakeClaude([{ verdicts: [found(1, "50 km"), ok(2), ok(3)], missing: null }]);
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(findings[0].status).toBe("to_verify");
});

test("asks again for the blocks Claude skipped", async () => {
  const { ask, tasks } = fakeClaude([
    { verdicts: [ok(1), ok(3)], missing: null },
    { verdicts: [ok(2)], missing: null },
  ]);
  const result = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(tasks.detection).toHaveLength(2);
  expect(result.uncheckedBlocks).toEqual([]);
});

test("reports the blocks that never got a verdict", async () => {
  const { ask } = fakeClaude([
    { verdicts: [ok(1), ok(3)], missing: null },
    { verdicts: [], missing: null },
  ]);
  expect((await checkRule(BLOCKS, RULE, PLAN, ask)).uncheckedBlocks).toEqual([2]);
});

test("sends blocks with a signal back to the reviewer when the first pass said ok", async () => {
  const { ask, tasks } = fakeClaude([{ verdicts: [ok(1), ok(2), ok(3)], missing: null }], {
    verdicts: [found(1, "50 km"), ok(2)],
  });
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(tasks.review[0]).toContain("again: 1, 2\n");
  expect(findings).toMatchObject([{ status: "to_verify", block: 1, quote: "50 km", reason: "detector's reason" }]);
});

test("an invented quote is shown as unverified and its block is judged again", async () => {
  const { ask, tasks } = fakeClaude([{ verdicts: [ok(1), ok(2), found(3, "range of 60 km")], missing: null }]);
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(findings).toMatchObject([{ status: "unverified_quote", block: 3, quote: "range of 60 km", reason: "detector's reason" }]);
  expect(tasks.review[0]).toContain("again: 1, 2, 3\n");
});

test("a violation announced without any quote does not disappear", async () => {
  const { ask, tasks } = fakeClaude([
    { verdicts: [ok(1), ok(2), { block: 3, verdict: "violation", evidence: [] }], missing: null },
  ]);
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(findings).toMatchObject([{ status: "unverified_quote", block: 3, quote: null }]);
  expect(tasks.review[0]).toContain("again: 1, 2, 3\n");
});

test.each([
  ["both passes", "No revision number.", "violation"],
  ["one pass", null, "to_verify"],
] as const)("missing content reported by %s", async (_name, second, status) => {
  const { ask } = fakeClaude([{ verdicts: [ok(1), ok(2), ok(3)], missing: "No revision number." }], { missing: second });
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(findings).toMatchObject([{ status, block: null, quote: null, reason: "No revision number." }]);
});

test("the review runs even when the first pass found nothing", async () => {
  const { ask, tasks } = fakeClaude([{ verdicts: [ok(1), ok(2), ok(3)], missing: null }]);
  expect(await checkRule(BLOCKS, RULE, PLAN, ask)).toEqual({ findings: [], uncheckedBlocks: [] });
  expect(tasks.review).toHaveLength(1);
});

test("each finding keeps the vote of both passes", async () => {
  const { ask } = fakeClaude([{ verdicts: [found(1, "50 km", "unsure"), ok(2), ok(3)], missing: null }], {
    judgements: judged("confirmed"),
    verdicts: [found(2, "2025", "unsure")],
  });
  const { findings } = await checkRule(BLOCKS, RULE, PLAN, ask);
  expect(findings).toMatchObject([
    { block: 1, firstPass: "unsure", review: "violation" },
    { block: 2, firstPass: "ok", review: "unsure" },
  ]);
});

test("a second problem found by the reviewer in a block already flagged is kept, a repeat is not", async () => {
  const blocks: Block[] = [{ id: 1, source: "body", text: "The range is 50 km and the response time is 3 seconds." }];
  const steps: TraceStep[] = [];
  const { ask } = fakeClaude([{ verdicts: [found(1, "50 km")], missing: null }], {
    judgements: judged("confirmed"),
    verdicts: [found(1, "The range is 50 km"), found(1, "3 seconds")],
  });
  const describing: Ask = async (question) => {
    const answer = await ask(question);
    steps.push({ title: question.title, by: "claude", state: "done", detail: question.describe(answer) });
    return answer;
  };
  const { findings } = await checkRule(blocks, RULE, PLAN, describing);
  expect(findings).toMatchObject([
    { status: "violation", quote: "50 km" },
    { status: "to_verify", quote: "3 seconds", firstPass: null, review: "violation" },
  ]);
  expect(steps.at(-1)!.detail).toBe("1 confirmed, 0 unsure, 0 rejected, 1 added.");
});

test("a longer passage flagged by the reviewer is kept when it rejected the short quote inside it", async () => {
  const { ask } = fakeClaude([{ verdicts: [found(1, "50 km"), ok(2), ok(3)], missing: null }], {
    judgements: judged("rejected"),
    verdicts: [found(1, "The maximum detection range is 50 km.")],
  });
  expect((await checkRule(BLOCKS, RULE, PLAN, ask)).findings).toMatchObject([
    { status: "dismissed", quote: "50 km" },
    { status: "to_verify", quote: "The maximum detection range is 50 km." },
  ]);
});

test("tells the observer what the code did, in order", async () => {
  const steps: TraceStep[] = [];
  const { ask } = fakeClaude(
    [
      { verdicts: [found(1, "50 km"), found(3, "invented")], missing: null },
      { verdicts: [ok(2)], missing: null },
    ],
    { judgements: judged("confirmed") },
  );
  await checkRule(BLOCKS, RULE, PLAN, ask, (step) => steps.push(step));
  expect(steps.map((step) => [step.title, step.detail])).toEqual([
    ["Split the document", "3 blocks in 1 window, so Claude judges a small part at a time."],
    ["Check the coverage", "Claude skipped 1 block and was asked again. Every block now has a verdict."],
    ["Check the quotes", "1 quote found in the document, 1 not found."],
    ["Pick the blocks to judge again", "Sent to the reviewer because of a signal or a bad quote: 2, 3."],
    ["Decide", "1 violation, 0 to verify, 0 ruled out. A violation needs both passes to agree."],
  ]);
  expect(steps.every((step) => step.by === "code" && step.state === "done")).toBe(true);
});
