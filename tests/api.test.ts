import { beforeEach, expect, test, vi } from "vitest";
import { POST as check } from "../app/api/check/route.ts";
import { DetectionSchema, SignalPlanSchema } from "../lib/schema.ts";

// Only the connection to Claude is replaced. Everything else is the real code.
const answer = vi.hoisted(() => vi.fn());
vi.mock("../lib/claude.ts", () => ({ claudeAsk: () => answer }));

const PLAN = { patterns: ["number"], terms: ["range"] };
beforeEach(() => {
  answer.mockReset().mockImplementation(async ({ schema }) => {
    if (schema === SignalPlanSchema) return PLAN;
    if (schema === DetectionSchema) return { verdicts: [{ block: 1, verdict: "ok", evidence: [] }], missing: null };
    return { judgements: [], verdicts: [], missing: null };
  });
});

const post = (body: unknown) =>
  check(new Request("http://localhost/api/check", { method: "POST", body: JSON.stringify(body) }));
const BLOCKS = [{ id: 1, source: "body", text: "The range is 50 km." }];

// The answer is a stream: one JSON event per line.
const events = async (response: Response) =>
  (await response.text()).trim().split("\n").map((line) => JSON.parse(line));

test("check streams its steps, then the result with the signals to keep with the rule", async () => {
  const all = await events(await post({ blocks: BLOCKS, rule: "No figures." }));
  expect(all[0]).toMatchObject({ step: { title: "Split the document" } });
  expect(all.at(-1)).toEqual({ result: { findings: [], uncheckedBlocks: [] }, plan: PLAN });
});

test("check reuses the signals saved with the rule", async () => {
  const all = await events(await post({ blocks: BLOCKS, rule: "No figures.", plan: PLAN }));
  expect(all[0]).toMatchObject({ step: { title: "Choose what to look for", by: "code" } });
  expect(answer.mock.calls.some(([question]) => question.schema === SignalPlanSchema)).toBe(false);
});

test("check refuses an empty rule and an empty document without calling Claude", async () => {
  expect((await post({ blocks: BLOCKS, rule: "  " })).status).toBe(400);
  expect((await post({ blocks: [], rule: "No figures." })).status).toBe(400);
  expect(answer).not.toHaveBeenCalled();
});

test("check reports a failure of Claude instead of an empty result", async () => {
  answer.mockRejectedValue(new Error("boom"));
  const all = await events(await post({ blocks: BLOCKS, rule: "No figures." }));
  expect(all).toEqual([{ error: expect.any(String) }]);
});
