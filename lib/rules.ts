/** One rule per line that has text, without its bullet or its "1." / "2)" number. */
export const splitRules = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);
