import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import JSZip from "jszip";
import type { Block } from "./schema.ts";

export type ExtractedDocument = { blocks: Block[]; imageCount: number };
type Piece = Pick<Block, "kind" | "text">;

// A DOCX is a zip of XML files. These are the ones that hold text, in reading order.
const PARTS: [Block["source"], RegExp][] = [
  ["header", /^word\/header\d*\.xml$/],
  ["body", /^word\/document\d*\.xml$/],
  ["footnote", /^word\/footnotes\d*\.xml$/],
  ["endnote", /^word\/endnotes\d*\.xml$/],
  ["comment", /^word\/comments\d*\.xml$/],
  ["footer", /^word\/footer\d*\.xml$/],
];

// Paragraph settings, text removed with tracked changes, and Word's second copy of each text box.
const SKIPPED = new Set(["w:pPr", "w:del", "w:moveFrom", "mc:Fallback"]);

const INVALID_FILE = "This file is not a valid DOCX document.";

/** Runs in the browser, so the file itself never leaves the user's computer. */
export async function extractDocx(file: Uint8Array): Promise<ExtractedDocument> {
  const zip = await JSZip.loadAsync(file).catch(() => null);
  if (!zip || zip.file(/^word\/document\d*\.xml$/).length === 0) {
    throw new Error(INVALID_FILE);
  }

  const blocks: Block[] = [];
  for (const [source, pattern] of PARTS) {
    const pieces: Piece[] = [];
    for (const part of zip.file(pattern)) {
      pieces.push(...readBlocks(parseXml(await part.async("string"))));
    }
    // Word stores one header per page type (first, odd, even), often with the same text.
    const repeats = source === "header" || source === "footer";
    for (const [i, piece] of pieces.entries()) {
      if (repeats && pieces.findIndex((other) => other.text === piece.text) < i) continue;
      blocks.push({ id: blocks.length + 1, source, ...piece });
    }
  }
  if (blocks.length === 0) throw new Error("This document has no text to check.");
  // A chart or a SmartArt diagram is a drawing for the reader, so it counts as an image.
  return { blocks, imageCount: zip.file(/^word\/(media\/|charts\/chart\d*\.xml$|diagrams\/data\d*\.xml$)/).length };
}

function parseXml(xml: string): Node {
  try {
    return new DOMParser().parseFromString(xml, "text/xml");
  } catch {
    throw new Error(INVALID_FILE);
  }
}

/** One piece per paragraph and one per table row, in document order. */
function readBlocks(parent: Node): Piece[] {
  const pieces: Piece[] = [];
  for (const node of childElements(parent)) {
    if (node.nodeName === "w:p") {
      const textBoxes: Piece[] = [];
      pieces.push({ text: readText(node, textBoxes), ...(isHeading(node) && { kind: "heading" }) }, ...textBoxes);
    } else if (node.nodeName === "w:tr") {
      const cells = findCells(node).map((cell) => readBlocks(cell).map((piece) => piece.text).join(" "));
      if (cells.some(Boolean)) pieces.push({ text: cells.join(" | "), kind: "row" });
    } else {
      pieces.push(...readBlocks(node));
    }
  }
  return pieces
    .map((piece) => ({ ...piece, text: piece.text.replace(/\s+/g, " ").trim() }))
    .filter((piece) => piece.text);
}

// shortcut: knows Word's English style names only, read styles.xml to recognise renamed or translated headings.
function isHeading(paragraph: Element): boolean {
  const style = paragraph.getElementsByTagName("w:pStyle").item(0)?.getAttribute("w:val");
  return /^(heading|title)/i.test(style ?? "");
}

/** The text of a paragraph. Text boxes anchored in it are collected apart, as their own blocks. */
function readText(parent: Node, textBoxes: Piece[]): string {
  let text = "";
  for (const node of childElements(parent)) {
    if (node.nodeName === "w:t" || node.nodeName === "m:t") text += node.textContent;
    else if (["w:tab", "w:br", "w:cr"].includes(node.nodeName)) text += " ";
    else if (node.nodeName === "w:noBreakHyphen") text += "-";
    else if (node.nodeName === "w:txbxContent") textBoxes.push(...readBlocks(node));
    else text += readText(node, textBoxes);
  }
  return text;
}

/** The cells of one row, without the cells of a table nested inside them. */
function findCells(parent: Node): Element[] {
  return childElements(parent).flatMap((node) => (node.nodeName === "w:tc" ? [node] : findCells(node)));
}

function childElements(parent: Node): Element[] {
  return Array.from(parent.childNodes).filter(
    (node): node is Element => node.nodeType === node.ELEMENT_NODE && !SKIPPED.has(node.nodeName),
  );
}
