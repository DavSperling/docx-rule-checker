/** Cuts a text at the edges of the quotes to highlight, and says which quotes cover each piece. */
export function splitByMarks<M extends { quote: string }>(text: string, marks: M[]) {
  const ranges = marks
    .map((mark) => ({ mark, start: text.indexOf(mark.quote), end: text.indexOf(mark.quote) + mark.quote.length }))
    .filter((range) => range.start >= 0);
  const edges = [...new Set([0, text.length, ...ranges.flatMap((range) => [range.start, range.end])])].sort((a, b) => a - b);
  return edges.slice(0, -1).map((start, i) => ({
    text: text.slice(start, edges[i + 1]),
    marks: ranges.filter((range) => range.start <= start && range.end >= edges[i + 1]).map((range) => range.mark),
  }));
}
