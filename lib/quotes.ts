import type { Block } from "./schema.ts";

/**
 * Finds the passage Claude quoted, first in the block it named, then anywhere else.
 * Returns the document's own text, or null when the quote is not in the document.
 */
export function locateQuote(quote: string, blockId: number, blocks: Block[]) {
  const wanted = normalize(quote.replace(/\s+/g, " ").trim());
  if (!wanted) return null;
  const named = blocks.filter((block) => block.id === blockId);
  for (const block of [...named, ...blocks]) {
    const start = normalize(block.text).indexOf(wanted);
    if (start >= 0) return { block: block.id, quote: block.text.slice(start, start + wanted.length) };
  }
  return null;
}

// One character always replaces one character, so positions stay valid in the original text.
function normalize(text: string): string {
  return text
    .replace(/[“”„«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[‐‑‒–—−]/g, "-")
    .toLowerCase();
}
