import type { Block } from "./schema.ts";

const WINDOW_TOKENS = 2000;
const TOKENS_PER_VERDICT = 20;

/**
 * Groups whole blocks into windows of similar token cost, so each call to Claude judges a small part.
 * A block costs its text plus the verdict Claude must write for it. A block is never cut.
 */
export function splitIntoWindows(blocks: Block[], maxTokens = WINDOW_TOKENS): Block[][] {
  const windows: Block[][] = [];
  let used = Infinity;
  for (const block of blocks) {
    // shortcut: about 3 characters per token in English, use the API's token counter if this must be exact.
    const cost = Math.ceil(block.text.length / 3) + TOKENS_PER_VERDICT;
    if (used + cost > maxTokens) {
      windows.push([]);
      used = 0;
    }
    windows.at(-1)!.push(block);
    used += cost;
  }
  return windows;
}
