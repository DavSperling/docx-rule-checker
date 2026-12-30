import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { beforeEach, expect, test } from "vitest";
import { checkWithAgent } from "../lib/agent.ts";

const SAMPLE = resolve("public/samples/sample.docx");
let folder: string;
let rules: string;
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "docx-check-"));
  rules = join(folder, "rules.txt");
  await writeFile(rules, "The document must not contain performance figures.\n\n");
});

const run = () => checkWithAgent(SAMPLE, rules, folder);
const files = (output: string) => [...output.matchAll(/^Answer file: (.+)$/gm)].map((match) => match[1]);
/** Plays the agent: runs the command, then writes the answer to the only question it asks. */
async function answer(content: unknown) {
  const [file, ...others] = files(await run());
  expect(others).toEqual([]);
  await writeFile(file, typeof content === "string" ? content : JSON.stringify(content));
}

async function blockNumbers() {
  const lines = (await readFile(join(folder, "document.txt"), "utf8")).split("\n");
  expect(lines.every((line, i) => line.startsWith(`[${i + 1}] `))).toBe(true); // line 7 of the file is block 7
  const range = lines.findIndex((line) => line.includes("The maximum detection range is 50 km")) + 1;
  return { range, others: lines.map((_, i) => i + 1).filter((block) => block !== range) };
}

test("an agent answers three questions, then gets the report", async () => {
  await answer({ patterns: [], terms: ["range"] });
  const { range, others } = await blockNumbers();
  await answer({
    ok: others,
    verdicts: [{ block: range, verdict: "violation", evidence: [{ quote: "50 km", reason: "A range." }] }],
    missing: null,
  });
  await answer({
    judgements: [{ candidate: 1, verdict: "confirmed", reason: "It gives the detection range." }],
    ok: others, verdicts: [], missing: null,
  });

  const report = await run();
  expect(files(report)).toEqual([]);
  expect(report).toContain("1 violation, 0 to verify");
  expect(report).toContain(`- **Violation**, "50 km", block ${range}, under "Operation". It gives the detection range.`);
  expect(await readFile(join(folder, "report.md"), "utf8")).toBe(report);
});

test("an answer in the wrong format is explained and asked again", async () => {
  await answer({ patterns: ["speed"], terms: [] });
  expect(await run()).toMatch(/cannot be used.*patterns/s);
  await answer("not JSON");
  expect(await run()).toContain("cannot be used");
});

test("blocks left out of an answer are asked again", async () => {
  await answer({ patterns: [], terms: [] });
  const { range, others } = await blockNumbers();
  await answer({ ok: others, verdicts: [], missing: null });
  expect(await run()).toContain(`First pass again, block ${range}`);
});

test("an answer is never reused for another rule", async () => {
  await answer({ patterns: [], terms: [] });
  await writeFile(rules, "The document must state a revision number.");
  expect(await run()).toContain("Choose what to look for");
});

test("the script shipped with the skill runs without node_modules", async () => {
  const script = resolve("skills/docx-rule-check/scripts/check.mjs");
  const call = (...args: string[]) => promisify(execFile)(process.execPath, [script, ...args], { cwd: folder });
  expect((await call(SAMPLE, rules, folder)).stdout).toBe(`${await run()}\n`);
  await expect(call()).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("Usage") });
  await expect(call("missing.docx", rules, folder)).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("missing.docx") });
});
