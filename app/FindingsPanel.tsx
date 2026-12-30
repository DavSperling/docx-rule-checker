import type { Finding } from "../lib/schema.ts";
import { Icon } from "./icons.tsx";
import { countStatus, type CheckedRule } from "./RuleCard.tsx";

const STATUS = {
  violation: { icon: "alert", label: "Violation" },
  to_verify: { icon: "question", label: "To verify" },
  dismissed: { icon: "close", label: "Ruled out" },
  unverified_quote: { icon: "question", label: "Unverified quote" },
} as const;

type Props = {
  checked: CheckedRule[];
  closed: Record<string, boolean>; // by rule id
  focused: string | null;
  onShow: (key: string) => void;
  onToggle: (ruleId: string, open: boolean) => void;
};

export function FindingsPanel({ checked, closed, focused, onShow, onToggle }: Props) {
  const done = checked.flatMap(({ number, rule, outcome }) =>
    outcome.state === "done" ? [{ number, rule, result: outcome.result }] : [],
  );
  if (done.length === 0) {
    return (
      <div className="hint">
        <h3>No results yet</h3>
        <p>Each passage that breaks a rule will be listed here, with its exact quote and the reason.</p>
        <p>
          <strong>Violation</strong> means that two separate readings agree. <strong>To verify</strong> means that they
          do not, so you decide.
        </p>
      </div>
    );
  }
  const total = (status: Finding["status"]) => done.reduce((sum, { result }) => sum + countStatus(result, status), 0);

  return (
    <>
      <div className="tray">
        <h3>Summary</h3>
        <dl className="stats">
          <div className="violation"><dt>Violations</dt><dd>{total("violation")}</dd></div>
          <div className="to_verify"><dt>To verify</dt><dd>{total("to_verify")}</dd></div>
          <div className="ok">
            <dt>Rules respected</dt>
            <dd>
              {done.filter(({ result }) =>
                result.uncheckedBlocks.length === 0 && result.findings.every((f) => f.status === "dismissed")).length}
            </dd>
          </div>
        </dl>
      </div>
      {done.map(({ number, rule, result }) => {
        const findings = result.findings.map((finding, i) => ({ ...finding, key: `${rule.id}:${i}` }));
        const main = findings.filter((f) => f.status === "violation" || f.status === "to_verify");
        const aside = findings.filter((f) => f.status === "unverified_quote" || f.status === "dismissed");
        return (
          <details
            key={rule.id}
            className="group"
            open={!closed[rule.id]}
            onToggle={(event) => {
              if (event.target === event.currentTarget) onToggle(rule.id, event.currentTarget.open);
            }}
          >
            <summary><span>Rule {number}</span> {rule.text}</summary>
            {findings.length === 0 && result.uncheckedBlocks.length === 0 && (
              <p className="passed"><Icon name="check" /> Nothing to report.</p>
            )}
            {findings.length === 0 && result.uncheckedBlocks.length > 0 && (
              <p className="passed">The check is incomplete: {result.uncheckedBlocks.length} block(s) were not judged.</p>
            )}
            <ul>
              {main.map((finding) => (
                <li key={finding.key}>
                  <button
                    className={`finding ${finding.status}`}
                    aria-current={focused === finding.key}
                    disabled={finding.block === null}
                    onClick={() => onShow(finding.key)}
                  >
                    <FindingBody finding={finding} />
                  </button>
                </li>
              ))}
            </ul>
            {aside.length > 0 && (
              <details>
                <summary>{aside.length} passage{aside.length > 1 && "s"} ruled out or without a valid quote</summary>
                <ul>
                  {aside.map((finding) => (
                    <li key={finding.key} className={`finding ${finding.status}`}><FindingBody finding={finding} /></li>
                  ))}
                </ul>
              </details>
            )}
          </details>
        );
      })}
    </>
  );
}

function FindingBody({ finding }: { finding: Finding }) {
  const { icon, label } = STATUS[finding.status];
  return (
    <>
      <span className="finding-head">
        <span className="status"><Icon name={icon} /> {label}</span>
        <span>{finding.block === null ? "Missing content" : `Block ${finding.block}`}</span>
      </span>
      {finding.quote && <q>{finding.quote}</q>}
      <span className="reason">{finding.reason}</span>
      <span className="votes">
        First pass: <b>{finding.firstPass ?? "nothing"}</b> Review: <b>{finding.review ?? "nothing"}</b>
      </span>
    </>
  );
}
