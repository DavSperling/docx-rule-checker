import { z } from "zod";

export const BlockSchema = z.object({
  id: z.number().int().positive(),
  source: z.enum(["header", "body", "footnote", "endnote", "comment", "footer"]),
  kind: z.enum(["heading", "row"]).optional(), // absent for a plain paragraph
  text: z.string(),
});
export type Block = z.infer<typeof BlockSchema>;

// What the code should look for, chosen once per rule by Claude from a closed list.
export const SignalPlanSchema = z.object({
  patterns: z.array(z.enum(["number", "date", "money", "email", "phone", "url", "person_name"])),
  terms: z.array(z.string()),
});
export type SignalPlan = z.infer<typeof SignalPlanSchema>;

const VerdictSchema = z.object({
  block: z.number(),
  verdict: z.enum(["violation", "unsure", "ok"]),
  evidence: z.array(z.object({ quote: z.string(), reason: z.string() })),
});
export type Verdict = z.infer<typeof VerdictSchema>;

// First pass: one verdict for every block of the window.
export const DetectionSchema = z.object({
  verdicts: z.array(VerdictSchema),
  missing: z.string().nullable(),
});

// Second pass: a judgement on every candidate, and verdicts on the blocks to look at again.
export const ReviewSchema = z.object({
  judgements: z.array(
    z.object({
      candidate: z.number(),
      verdict: z.enum(["confirmed", "unsure", "rejected"]),
      reason: z.string(),
    }),
  ),
  verdicts: z.array(VerdictSchema),
  missing: z.string().nullable(),
});

type Vote = Verdict["verdict"] | null; // null when that pass gave no judgement

export type Finding = {
  status: "violation" | "to_verify" | "dismissed" | "unverified_quote";
  block: number | null; // null when the rule asks for content the document lacks
  quote: string | null;
  reason: string;
  firstPass: Vote;
  review: Vote;
};
export type RuleResult = { findings: Finding[]; uncheckedBlocks: number[] };

// One step of a check, shown to the user while it runs. The title identifies it within the check.
export type TraceStep = {
  title: string;
  by: "claude" | "code";
  state: "running" | "done";
  detail?: string;
  call?: {
    model: string;
    question: string;
    answer: unknown;
    reasoning: string; // a summary written by the API, the raw reasoning is never available
    seconds: number;
    tokens: { input: number; cached: number; output: number };
    cost: number | null; // dollars, null when the price of the model is unknown
  };
};
export type Observe = (step: TraceStep) => void;

// The lines the browser receives while a rule is checked.
export type CheckEvent = { step: TraceStep } | { result: RuleResult; plan: SignalPlan } | { error: string };
