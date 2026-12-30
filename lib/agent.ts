import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { z } from "zod";
import { checkRule, planSignals, type Ask } from "./check.ts";
import { extractDocx } from "./extract.ts";
import { GUIDE, renderDocument } from "./prompts.ts";
import { DetectionSchema, ReviewSchema, SignalPlanSchema, type Block, type Finding, type RuleResult } from "./schema.ts";

const VERDICTS =
  `"ok": [1, 2, 4], "verdicts": [{"block": 3, "verdict": "violation" or "unsure", ` +
  `"evidence": [{"quote": "...", "reason": "..."}]}], "missing": null or "..."`;
// "ok" lists the blocks that respect the rule, one number each: every block is judged, and the answer stays short.
const FORMATS = new Map<z.ZodType, string>([
  [SignalPlanSchema, `{"patterns": [any of ${SignalPlanSchema.shape.patterns.element.options.join(", ")}], "terms": ["..."]}`],
  [DetectionSchema, `{${VERDICTS}}`],
  [ReviewSchema, `{"judgements": [{"candidate": 1, "verdict": "confirmed", "unsure" or "rejected", "reason": "..."}], ${VERDICTS}}`],
]);
const OkSchema = z.looseObject({ ok: z.array(z.number()).default([]), verdicts: z.array(z.unknown()).default([]) });

/**
 * Runs the same check as the web app, with an agent in the place of the Claude API.
 * Each question waits for an answer file. The agent writes the files and runs this again, until it returns the report.
 */
export async function checkWithAgent(documentPath: string, rulesPath: string, folder: string): Promise<string> {
  const { blocks, imageCount } = await extractDocx(await readFile(documentPath));
  const rules = (await readFile(rulesPath, "utf8")).split("\n").map((line) => line.trim()).filter(Boolean);
  if (rules.length === 0) throw new Error("The rules file is empty. Write one rule per line.");

  await mkdir(folder, { recursive: true });
  const documentFile = resolve(folder, "document.txt");
  // Without the two tags around it, so that line 7 of the file is block 7.
  await writeFile(documentFile, renderDocument(blocks).split("\n").slice(1, -1).join("\n"));

  const questions: string[] = [];
  const outcomes = await Promise.allSettled(
    rules.map(async (rule, i) => {
      const ask = askByFile(folder, i + 1, questions);
      return checkRule(blocks, rule, await planSignals(rule, ask), ask);
    }),
  );
  if (questions.length > 0) {
    return [
      GUIDE,
      `Document to judge: ${documentFile} (${blocks.length} blocks). Read all of it before you judge a block.`,
      `Answers needed: ${questions.length}. Write each one as JSON in its answer file, then run the same command again.`,
      ...questions,
    ].join("\n\n");
  }

  const results = outcomes.map((outcome) => {
    if (outcome.status === "rejected") throw outcome.reason;
    return outcome.value;
  });
  const report = writeReport(basename(documentPath), blocks, imageCount, rules, results);
  await writeFile(join(folder, "report.md"), report);
  return report;
}

/** Reads the answer from a file named after the question, or adds the question to the list and stops the rule there. */
function askByFile(folder: string, ruleNumber: number, questions: string[]): Ask {
  return async ({ title, document, task, schema }) => {
    // The hash changes with the document and the rule, so an old answer is never used for a new question.
    const hash = createHash("sha256").update(renderDocument(document) + task).digest("hex").slice(0, 8);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const file = resolve(folder, `rule-${ruleNumber}-${slug}-${hash}.json`);
    let problem = "";
    // Read without waiting: questions asked together must all be listed before the first one stops the rule.
    if (existsSync(file)) {
      try {
        const { ok, verdicts, ...rest } = OkSchema.parse(JSON.parse(readFileSync(file, "utf8")));
        const accepted = ok.map((block) => ({ block, verdict: "ok", evidence: [] }));
        return schema.parse({ ...rest, verdicts: [...verdicts, ...accepted] });
      } catch (error) {
        const reason = error instanceof z.ZodError ? z.prettifyError(error) : String(error);
        problem = `The answer in this file cannot be used, write it again:\n${reason}\n`;
      }
    }
    questions.push(
      `## Rule ${ruleNumber}: ${title}\nAnswer file: ${file}\nFormat: ${FORMATS.get(schema)}\n${problem}\n${task}`,
    );
    throw new Error(`No answer yet: ${title}`);
  };
}

const LABELS: Record<Finding["status"], string> = {
  violation: "Violation",
  to_verify: "To verify",
  unverified_quote: "Quote not found in the document",
  dismissed: "Ruled out",
};

function writeReport(name: string, blocks: Block[], imageCount: number, rules: string[], results: RuleResult[]): string {
  const total = (status: Finding["status"]) =>
    results.flatMap((result) => result.findings).filter((finding) => finding.status === status).length;
  const violations = total("violation");
  const lines = [
    `# Rule check of ${name}`,
    "",
    `${violations} violation${violations === 1 ? "" : "s"}, ${total("to_verify") + total("unverified_quote")} to verify, ` +
      `${total("dismissed")} ruled out. Rules checked: ${rules.length}. Blocks read: ${blocks.length}.`,
    "A violation needs two separate readings to agree. When they do not, the passage is to verify.",
  ];
  if (imageCount > 0) lines.push(`Not analysed: ${imageCount} image${imageCount === 1 ? "" : "s"}.`);

  for (const [i, { findings, uncheckedBlocks }] of results.entries()) {
    lines.push("", `## Rule ${i + 1}: ${rules[i]}`, "");
    if (uncheckedBlocks.length > 0) lines.push(`Check incomplete, never judged: blocks ${uncheckedBlocks.join(", ")}.`, "");
    else if (findings.every((finding) => finding.status === "dismissed")) lines.push("Respected.", "");
    for (const status of Object.keys(LABELS) as Finding["status"][]) {
      for (const { block, quote, reason, ...finding } of findings) {
        if (finding.status !== status) continue;
        const passage = quote === null ? "" : `, "${quote}"`;
        lines.push(`- **${LABELS[status]}**${passage}, ${placeOf(block, blocks)}. ${reason}`);
      }
    }
  }
  return lines.join("\n").trimEnd();
}

/** Says where a block is in words the reader of the DOCX understands. */
function placeOf(id: number | null, blocks: Block[]): string {
  const block = blocks.find((other) => other.id === id);
  if (!block) return "whole document";
  if (block.source !== "body") return `block ${id}, in a ${block.source}`;
  const heading = blocks.findLast((other) => other.id < block.id && other.source === "body" && other.kind === "heading");
  return `block ${id}${heading ? `, under "${heading.text}"` : ""}`;
}
