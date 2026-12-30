import { expect, test } from "vitest";
import type { SignalPlan } from "../lib/schema.ts";
import { hasSignal } from "../lib/signals.ts";

const plan = (patterns: SignalPlan["patterns"], ...terms: string[]): SignalPlan => ({ patterns, terms });

test.each([
  ["number", "The range is 50 km"],
  ["number", "as far as fifteen kilometres away"],
  ["date", "delivered on 12 March 2025"],
  ["date", "signed 2025-03-12"],
  ["money", "a budget of $4,000"],
  ["email", "write to dana@example.com"],
  ["phone", "call +1 555 0142"],
  ["url", "see https://example.com"],
  ["person_name", "ask Dana Miller"],
] as const)("the %s pattern sees: %s", (pattern, text) => {
  expect(hasSignal(text, plan([pattern]))).toBe(true);
});

test("a pattern the rule did not ask for stays silent", () => {
  expect(hasSignal("delivered on 12 March 2025", plan(["email"]))).toBe(false);
});

test("terms match whole words in any case, with a simple plural and glued units", () => {
  expect(hasSignal("Two KILOMETRES away", plan([], "kilometre"))).toBe(true);
  expect(hasSignal("a 50km class radar", plan([], "km"))).toBe(true);
  expect(hasSignal("the arrangement", plan([], "range"))).toBe(false);
});

test("a term with special characters is plain text, not a pattern", () => {
  expect(hasSignal("anything", plan([], ".*"))).toBe(false);
  expect(hasSignal("speed in m/s (max)", plan([], "m/s (max)"))).toBe(true);
});

test("an empty term never matches everything", () => {
  expect(hasSignal("anything", plan([], "", " "))).toBe(false);
});
