import { expect, test } from "vitest";
import { splitRules } from "../lib/rules.ts";

test("makes one rule per line and drops bullets, numbers and empty lines", () => {
  expect(splitRules("- No auto-renewal.\r\n2. Notice of 30 days.\n\n  3) Signed and dated.\n• Name a law.")).toEqual([
    "No auto-renewal.",
    "Notice of 30 days.",
    "Signed and dated.",
    "Name a law.",
  ]);
});

test("keeps a number that belongs to the rule", () => {
  expect(splitRules("1.5 km is the maximum range.\n-5 degrees is the lowest value.")).toEqual([
    "1.5 km is the maximum range.",
    "-5 degrees is the lowest value.",
  ]);
});
