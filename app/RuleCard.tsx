import type { Finding, RuleResult, SignalPlan, TraceStep } from "../lib/schema.ts";
import { splitRules } from "../lib/rules.ts";
import { Icon } from "./icons.tsx";

// `off` keeps the rule in the list but leaves it out of the check. `plan` is what Claude chose to look for last time.
export type Rule = { id: string; text: string; plan?: SignalPlan; off?: boolean };
export type Outcome = { steps: TraceStep[]; seconds: number } & (
  | { state: "running" }
  | { state: "failed"; error: string }
  | { state: "done"; result: RuleResult }
);
export type CheckedRule = { number: number; rule: Rule; outcome: Outcome };

export const countStatus = (result: RuleResult, status: Finding["status"]) =>
  result.findings.filter((finding) => finding.status === status).length;

type Props = {
  number: number;
  rule: Rule;
  outcome?: Outcome;
  locked: boolean;
  solo: boolean; // true when the results show this rule alone
  onChange: (text: string) => void;
  onPaste: (lines: string[]) => void;
  onToggle: () => void;
  onSolo: () => void;
  onRemove: () => void;
  onRetry: () => void;
};

const PATTERN_LABELS: Record<SignalPlan["patterns"][number], string> = {
  number: "numbers",
  date: "dates",
  money: "amounts of money",
  email: "email addresses",
  phone: "phone numbers",
  url: "links",
  person_name: "names of people",
};
// Claude can list dozens of terms, so only the first few are shown.
function describePlan({ patterns, terms }: SignalPlan) {
  const items = [...patterns.map((name) => PATTERN_LABELS[name]), ...terms.map((term) => `“${term}”`)];
  if (items.length === 0) return "nothing in particular, every block is read";
  return items.slice(0, 6).join(", ") + (items.length > 6 ? ` and ${items.length - 6} more` : "");
}

export function RuleCard({ number, rule, outcome, locked, solo, onChange, onPaste, onToggle, onSolo, onRemove, onRetry }: Props) {
  return (
    <li className={rule.off ? "rule off" : "rule"}>
      <div className="rule-head">
        <label htmlFor={rule.id}>Rule {number}</label>
        <input
          type="checkbox"
          className="switch"
          checked={!rule.off}
          disabled={locked}
          aria-label={`Check rule ${number}`}
          title="Check this rule"
          onChange={onToggle}
        />
        <button className="icon-button" disabled={locked} aria-label={`Remove rule ${number}`} onClick={onRemove}>
          <Icon name="trash" />
        </button>
      </div>
      <textarea
        id={rule.id}
        placeholder="The document must not contain…"
        value={rule.text}
        maxLength={2000}
        readOnly={locked}
        rows={2}
        onChange={(event) => onChange(event.target.value)}
        onPaste={(event) => {
          const lines = splitRules(event.clipboardData.getData("text"));
          if (lines.length < 2 || locked) return; // a single line pastes as usual
          event.preventDefault();
          onPaste(lines);
        }}
      />
      {rule.plan && <p className="plan"><b>Claude looks for:</b> {describePlan(rule.plan)}</p>}
      <div className="chips" aria-live="polite">
        {outcome?.state === "done" ? (
          <button className="solo" aria-pressed={solo} title="Show only this rule in the results" onClick={onSolo}>
            <RuleStatus outcome={outcome} />
          </button>
        ) : (
          outcome && <RuleStatus outcome={outcome} />
        )}
        {outcome?.state === "failed" && <button className="link" disabled={locked} onClick={onRetry}>Try again</button>}
      </div>
    </li>
  );
}

function RuleStatus({ outcome }: { outcome: Outcome }) {
  if (outcome.state === "running") {
    const current = outcome.steps.findLast((step) => step.state === "running") ?? outcome.steps.at(-1);
    return <span className="chip busy"><span className="spinner" /> {current?.title ?? "Waiting"}</span>;
  }
  if (outcome.state === "failed") {
    return <span className="chip violation"><Icon name="alert" /> Not checked. {outcome.error}</span>;
  }
  const { result } = outcome;
  const violations = countStatus(result, "violation");
  const toVerify = countStatus(result, "to_verify");
  const unverified = countStatus(result, "unverified_quote");
  const unchecked = result.uncheckedBlocks.length;
  return (
    <>
      {violations > 0 && (
        <span className="chip violation"><Icon name="alert" /> {violations} violation{violations > 1 && "s"}</span>
      )}
      {toVerify > 0 && <span className="chip to_verify"><Icon name="question" /> {toVerify} to verify</span>}
      {unverified > 0 && (
        <span className="chip to_verify"><Icon name="question" /> {unverified} unverified quote{unverified > 1 && "s"}</span>
      )}
      {unchecked > 0 && (
        <span className="chip violation"><Icon name="alert" /> Check incomplete, {unchecked} block{unchecked > 1 && "s"} not judged</span>
      )}
      {violations + toVerify + unverified + unchecked === 0 && (
        <span className="chip ok"><Icon name="check" /> No violation found</span>
      )}
    </>
  );
}
