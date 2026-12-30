import { expect, test } from "vitest";
import { locateQuote } from "../lib/quotes.ts";
import type { Block } from "../lib/schema.ts";

const blocks: Block[] = [
  { id: 1, source: "header", text: "Aurora – “internal” use" },
  { id: 2, source: "body", text: "The maximum detection range is 50 km." },
];

test("finds an exact quote in its block", () => {
  expect(locateQuote("range is 50 km", 2, blocks)).toEqual({ block: 2, quote: "range is 50 km" });
});

test("accepts other spaces, quotation marks, dashes and capitals, and returns the document's own text", () => {
  expect(locateQuote('aurora -  "Internal"\nuse', 1, blocks)).toEqual({ block: 1, quote: "Aurora – “internal” use" });
});

test("corrects the block number when the quote is elsewhere", () => {
  expect(locateQuote("50 km", 1, blocks)).toEqual({ block: 2, quote: "50 km" });
});

test("rejects invented, altered and empty quotes", () => {
  expect(locateQuote("range is 60 km", 2, blocks)).toBeNull();
  expect(locateQuote("The maximum ... 50 km", 2, blocks)).toBeNull();
  expect(locateQuote(" ", 2, blocks)).toBeNull();
});
