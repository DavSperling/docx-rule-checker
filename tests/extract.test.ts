import { readFile } from "node:fs/promises";
import JSZip from "jszip";
import { beforeAll, describe, expect, test } from "vitest";
import { extractDocx, type ExtractedDocument } from "../lib/extract.ts";

const NAMESPACES = ["w", "mc"].map((prefix) => `xmlns:${prefix}="urn:${prefix}"`).join(" ");

// Smallest archive our reader accepts, to test XML that Word writes in special cases.
async function docxWithBody(body: string, extra: Record<string, string> = {}) {
  const zip = new JSZip();
  zip.file("word/document.xml", `<w:document ${NAMESPACES}><w:body>${body}</w:body></w:document>`);
  for (const [path, content] of Object.entries(extra)) zip.file(path, content);
  return zip.generateAsync({ type: "uint8array" });
}
const run = (text: string) => `<w:r><w:t>${text}</w:t></w:r>`;
const texts = (doc: ExtractedDocument) => doc.blocks.map((block) => block.text);

describe("sample document", () => {
  let doc: ExtractedDocument;
  beforeAll(async () => {
    doc = await extractDocx(await readFile("public/samples/sample.docx"));
  });

  test.each([
    ["header", "Aurora - 50 km surveillance system"],
    ["body", "The maximum detection range is 50 km."],
    ["footnote", "The 50 km range was measured in clear weather."],
    ["footer", "Aurora program - internal use only"],
  ])("reads the %s", (source, text) => {
    expect(doc.blocks).toContainEqual(expect.objectContaining({ source, text }));
  });

  test("keeps a table row in one block, so a value stays next to its label", () => {
    expect(texts(doc)).toContain("Maximum detection range | 50 km");
  });

  test("knows the headings and the table rows, to show them as such", () => {
    expect(doc.blocks).toContainEqual(expect.objectContaining({ kind: "heading", text: "Operation" }));
    expect(doc.blocks).toContainEqual(expect.objectContaining({ kind: "row", text: "Response time | 3 seconds" }));
  });

  test("numbers the blocks from 1 without gaps", () => {
    expect(doc.blocks.length).toBeGreaterThan(0);
    expect(doc.blocks.map((block) => block.id)).toEqual(doc.blocks.map((_, i) => i + 1));
  });
});

describe("special cases", () => {
  test("joins a sentence that Word split into several runs", async () => {
    const doc = await extractDocx(await docxWithBody(`<w:p>${run("The range is 5")}${run("0 km")}</w:p>`));
    expect(texts(doc)).toEqual(["The range is 50 km"]);
  });

  test("ignores text removed with tracked changes and keeps inserted text", async () => {
    const doc = await extractDocx(
      await docxWithBody(
        `<w:p>${run("Range: ")}<w:del><w:r><w:delText>40 km</w:delText></w:r></w:del>` +
          `<w:moveFrom>${run("moved away")}</w:moveFrom><w:ins>${run("50 km")}</w:ins></w:p>`,
      ),
    );
    expect(texts(doc)).toEqual(["Range: 50 km"]);
  });

  test("reads a text box once, as its own block", async () => {
    const box = `<w:txbxContent><w:p>${run("Range 50 km")}</w:p></w:txbxContent>`;
    const doc = await extractDocx(
      await docxWithBody(
        `<w:p>${run("See the box.")}<w:r><mc:AlternateContent><mc:Choice>${box}</mc:Choice>` +
          `<mc:Fallback>${box}</mc:Fallback></mc:AlternateContent></w:r></w:p>`,
      ),
    );
    expect(texts(doc)).toEqual(["See the box.", "Range 50 km"]);
  });

  test("keeps one copy of a header repeated on first, odd and even pages", async () => {
    const header = `<w:hdr ${NAMESPACES}><w:p>${run("Internal")}</w:p></w:hdr>`;
    const doc = await extractDocx(
      await docxWithBody("", { "word/header1.xml": header, "word/header2.xml": header }),
    );
    expect(texts(doc)).toEqual(["Internal"]);
  });

  test("reads the comments, which travel with the file", async () => {
    const comments = `<w:comments ${NAMESPACES}><w:comment><w:p>${run("The real range is 90 km")}</w:p></w:comment></w:comments>`;
    const doc = await extractDocx(await docxWithBody(`<w:p>${run("Text")}</w:p>`, { "word/comments.xml": comments }));
    expect(doc.blocks).toContainEqual({ id: 2, source: "comment", text: "The real range is 90 km" });
  });

  test("counts the images, charts and diagrams, which are not analysed", async () => {
    const doc = await extractDocx(
      await docxWithBody(`<w:p>${run("Text")}</w:p>`, {
        "word/media/image1.png": "x", "word/charts/chart1.xml": "x", "word/charts/style1.xml": "x", "word/diagrams/data1.xml": "x",
      }),
    );
    expect(doc.imageCount).toBe(3);
  });

  test("refuses a file that is not a DOCX", async () => {
    await expect(extractDocx(Buffer.from("plain text"))).rejects.toThrow("not a valid DOCX");
    const otherZip = await new JSZip().file("hello.txt", "hi").generateAsync({ type: "uint8array" });
    await expect(extractDocx(otherZip)).rejects.toThrow("not a valid DOCX");
  });

  test("refuses a DOCX without any text", async () => {
    await expect(extractDocx(await docxWithBody("<w:p/>"))).rejects.toThrow("no text to check");
  });

  test("refuses a DOCX whose XML is damaged", async () => {
    await expect(extractDocx(await docxWithBody("<w:p>"))).rejects.toThrow("not a valid DOCX");
  });
});
