import { expect, test } from "vitest";
import type { Block } from "../lib/schema.ts";
import { splitIntoWindows } from "../lib/windows.ts";

const blocks = (...lengths: number[]): Block[] =>
  lengths.map((length, i) => ({ id: i + 1, source: "body", text: "x".repeat(length) }));
const ids = (windows: Block[][]) => windows.map((window) => window.map((block) => block.id));

test("keeps every block exactly once, in order", () => {
  const all = blocks(...Array.from({ length: 200 }, (_, i) => (i * 37) % 400));
  expect(splitIntoWindows(all, 500).flat()).toEqual(all);
});

test("fills a window by size, so long paragraphs make windows with fewer blocks", () => {
  const long = splitIntoWindows(blocks(...Array(40).fill(600)), 1000);
  const short = splitIntoWindows(blocks(...Array(40).fill(30)), 1000);
  expect(long[0].length).toBeLessThan(short[0].length);
});

test("counts the verdict each block costs, so tiny rows do not pile up", () => {
  expect(splitIntoWindows(blocks(...Array(100).fill(1)), 500).length).toBeGreaterThan(1);
});

test("never cuts a block, even when it is larger than a window", () => {
  expect(ids(splitIntoWindows(blocks(30, 9000, 30), 500))).toEqual([[1], [2], [3]]);
});

test("puts a small document in a single window", () => {
  expect(ids(splitIntoWindows(blocks(50, 50, 50)))).toEqual([[1, 2, 3]]);
});
