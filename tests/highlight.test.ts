import { expect, test } from "vitest";
import { splitByMarks } from "../lib/highlight.ts";

const mark = (key: string, quote: string) => ({ key, quote });
const shape = (text: string, ...marks: { key: string; quote: string }[]) =>
  splitByMarks(text, marks).map((part) => [part.text, part.marks.map((m) => m.key).join("+")]);

test("leaves a block without marks in one piece", () => {
  expect(shape("The range is 50 km.")).toEqual([["The range is 50 km.", ""]]);
});

test("cuts the text around a quote", () => {
  expect(shape("The range is 50 km.", mark("a", "50 km"))).toEqual([["The range is ", ""], ["50 km", "a"], [".", ""]]);
});

test("keeps both marks where two quotes overlap", () => {
  expect(shape("abcdef", mark("a", "abcd"), mark("b", "cdef"))).toEqual([["ab", "a"], ["cd", "a+b"], ["ef", "b"]]);
});
