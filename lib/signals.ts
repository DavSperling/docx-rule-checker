import type { SignalPlan } from "./schema.ts";

const MONTH = "jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?";
const NUMBER_WORD =
  "two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|" +
  "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|millions?|billions?|dozens?|half|twice|double|triple";

const PATTERNS: Record<SignalPlan["patterns"][number], RegExp> = {
  number: new RegExp(`\\d|\\b(${NUMBER_WORD})\\b`, "i"),
  date: new RegExp(`\\b(${MONTH})\\.? \\d|\\d (${MONTH})\\b|\\b\\d{1,4}[-/.]\\d{1,2}[-/.]\\d{1,4}\\b`, "i"),
  money: /[$€£₪]|\b(usd|eur|gbp|ils|dollars?|euros?|pounds?|shekels?)\b/i,
  email: /\S@\S+\.\S/,
  phone: /\+?\d[\d ().-]{5,}\d/,
  url: /https?:\/\/|\bwww\./i,
  person_name: /\b[A-Z][a-z]+ [A-Z][a-z]+\b|\b(Mr|Mrs|Ms|Dr|Prof)\b/,
};

/** True when the text holds something this rule cares about. It asks for a second look, it is not a violation. */
export function hasSignal(text: string, plan: SignalPlan): boolean {
  return (
    plan.patterns.some((name) => PATTERNS[name].test(text)) ||
    plan.terms.some((term) => term.trim() !== "" && termPattern(term.trim()).test(text))
  );
}

// Whole words only, but "50km" still matches "km".
function termPattern(term: string): RegExp {
  const literal = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z])${literal}(e?s)?(?![a-z])`, "i");
}
