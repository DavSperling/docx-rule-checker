// Turns a marked text file into a DOCX, its rules, and the list of passages planted in it.
//   rule name: text            a rule of the document, "rule name (missing):" when the document breaks it by omission
//   {+rule: words}             these words break the rule
//   {?rule: words}             debatable, never counted
//   {-rule: words}             a lookalike that must not be flagged
//   {+rule.group: words}       passages of the same group count as one: flagging any of them is enough
//   = heading, | row | row, ---  (page break), text.^ footnote
import { readFile, writeFile } from "node:fs/promises";
import {
  Document, Footer, FootnoteReferenceRun, Header, HeadingLevel, Packer, Paragraph,
  Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";
import { extractDocx } from "../../lib/extract.ts";
import type { Block } from "../../lib/schema.ts";

export type Rule = { name: string; text: string; missing: boolean };
export type Passage = { rule: string; group: string; mark: string; block: number; start: number; end: number; text: string };
export type Case = { name: string; pages: number; blocks: Block[]; rules: Rule[]; passages: Passage[] };

const MARK = /\{([+?-])(\w+)(?:\.([\w-]+))?: (.*?)\}/g;
const clean = (line: string) => line.replace(MARK, "$4");

const read = (name: string) => readFile(new URL(`${name}.txt`, import.meta.url), "utf8");

/** The three documents in one of 60 pages, with one rule whose violations are spread from the start to the end. */
async function joinAll(): Promise<string> {
  const rules = ["price", "bias", "address"];
  const texts = await Promise.all(["proposal", "policy", "incident"].map(read));
  const [settings, ...bodies] = [texts[2].split("\n\n")[0], ...texts.map((text) => text.trim().split("\n\n").slice(1).join("\n"))];
  const joined = [settings.replace(/^rule .*\n/gm, ""), bodies.join("\n---\n")].join("\n\n")
    .replace(MARK, (_, sign, rule, group, text) => rules.includes(rule) ? `{${sign}any${group ? `.${group}` : ""}: ${text}}` : text);
  return `rule any: The document must not contain any price or cost, any discriminatory wording, any IP address or any internal host name.\n${joined}`;
}

export async function buildCase(name: string): Promise<Case> {
  const source = name === "all" ? await joinAll() : await read(name);
  const [settings, ...rest] = source.trim().split("\n\n");
  const rules = [...settings.matchAll(/^rule (\w+)( \(missing\))?: (.*)$/gm)].map(
    ([, rule, missing, text]) => ({ name: rule, text, missing: Boolean(missing) }),
  );
  const header = settings.match(/^header: (.*)$/m)![1];
  const footer = settings.match(/^footer: (.*)$/m)![1];
  const pages = rest.join("\n").split("\n---\n").map((page) => page.split("\n"));

  const file = new URL(`${name}.docx`, import.meta.url);
  const docx = new Uint8Array(await makeDocx(clean(header), clean(footer), pages));
  const { blocks } = await extractDocx(docx);
  // A DOCX holds its creation time, so it is only written again when its text changed.
  const saved = await readFile(file).then((bytes) => extractDocx(new Uint8Array(bytes)), () => null);
  if (JSON.stringify(saved?.blocks) !== JSON.stringify(blocks)) await writeFile(file, docx);

  // Every line of the source must come back from the DOCX as one block, otherwise the extraction lost text.
  const lines = [header, footer, ...pages.flat().flatMap((line) => line.replace(/^[=|] /, "").split("^ "))];
  if (lines.length !== blocks.length) throw new Error(`${name}: ${lines.length} lines but ${blocks.length} blocks.`);
  const passages = lines.flatMap((line) => findPassages(line, blocks));
  return { name, pages: pages.length, blocks, rules, passages };
}

/** The marked passages of one line, with their position in the block extracted from the DOCX. */
function findPassages(line: string, blocks: Block[]): Passage[] {
  const block = blocks.find((candidate) => candidate.text === clean(line))?.id;
  if (!block) throw new Error(`Not found in the DOCX: ${line}`);
  return [...line.matchAll(MARK)].map((match) => {
    const [, mark, rule, group, text] = match;
    const start = clean(line.slice(0, match.index)).length;
    return { rule, group: group ?? `${block}:${start}`, mark, block, start, end: start + text.length, text };
  });
}

function makeDocx(header: string, footer: string, pages: string[][]): Promise<Buffer> {
  const footnotes: Record<string, { children: Paragraph[] }> = {};
  const children: (Paragraph | Table)[] = [];
  for (const lines of pages) {
    for (const [i, line] of lines.entries()) {
      const pageBreakBefore = i === 0 && lines !== pages[0];
      if (line.startsWith("| ")) {
        if (lines[i - 1]?.startsWith("| ")) continue; // already in the table
        const end = lines.findIndex((next, j) => j > i && !next.startsWith("| "));
        const rows = lines.slice(i, end < 0 ? undefined : end).map((row) => clean(row).slice(2).split(" | "));
        children.push(new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: rows.map((cells) => new TableRow({
            children: cells.map((text) => new TableCell({ children: [new Paragraph(text)] })),
          })),
        }));
      } else if (line.startsWith("= ")) {
        children.push(new Paragraph({ text: clean(line).slice(2), heading: HeadingLevel.HEADING_1, pageBreakBefore }));
      } else {
        const [text, note] = clean(line).split("^ ");
        const id = Object.keys(footnotes).length + 1;
        if (note) footnotes[id] = { children: [new Paragraph(note)] };
        children.push(new Paragraph({
          children: [new TextRun(text), ...(note ? [new FootnoteReferenceRun(id)] : [])], pageBreakBefore, spacing: { after: 160 },
        }));
      }
    }
  }
  return Packer.toBuffer(new Document({
    footnotes,
    sections: [{
      headers: { default: new Header({ children: [new Paragraph(header)] }) },
      footers: { default: new Footer({ children: [new Paragraph(footer)] }) },
      children,
    }],
  }));
}
