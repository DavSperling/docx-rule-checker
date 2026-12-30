import type { TraceStep } from "../lib/schema.ts";
import { Icon } from "./icons.tsx";
import type { CheckedRule } from "./RuleCard.tsx";

const formatSeconds = (seconds: number) => `${seconds.toFixed(1)} s`;

/** The observer: everything Claude and the code do during a check, as it happens. */
export function ActivityPanel({ checked }: { checked: CheckedRule[] }) {
  if (checked.length === 0) {
    return (
      <div className="hint">
        <h3>How a rule is checked</h3>
        <ol className="timeline">
          <Planned by="claude" title="First pass">Claude gives a verdict on every block of the document.</Planned>
          <Planned by="code" title="Quote check">The code keeps only quotes that exist in the document.</Planned>
          <Planned by="claude" title="Independent review">Claude reads again, without seeing the first reasons.</Planned>
          <Planned by="code" title="Decision">A fixed table turns the two votes into a result.</Planned>
        </ol>
        <p>During a check, each step appears here with what was asked, what Claude answered, the time and the cost.</p>
      </div>
    );
  }
  const calls = checked.flatMap(({ outcome }) => outcome.steps.flatMap((step) => step.call ?? []));
  const tokens = calls.reduce((sum, { tokens }) => sum + tokens.input + tokens.cached + tokens.output, 0);
  const cost = calls.reduce((sum, call) => sum + (call.cost ?? 0), 0);

  return (
    <>
      <dl className="stats">
        <div><dt>Calls to Claude</dt><dd>{calls.length}</dd></div>
        <div><dt>Tokens</dt><dd>{tokens.toLocaleString("en")}</dd></div>
        <div><dt>Cost</dt><dd>{calls.some((call) => call.cost === null) ? "Unknown" : `$${cost.toFixed(2)}`}</dd></div>
      </dl>
      <p className="model">{[...new Set(calls.map((call) => call.model))].join(", ")}</p>
      {checked.map(({ number, rule, outcome }) => (
        <details key={rule.id} className="group" open>
          <summary>
            <span>Rule {number}</span> {rule.text}
            <small>
              {outcome.state === "running" ? "Running" : outcome.state === "failed" ? "Stopped" : `Done in ${formatSeconds(outcome.seconds)}`}
            </small>
          </summary>
          <ol className="timeline">
            {outcome.steps.map((step) => <Step key={step.title} step={step} stopped={outcome.state === "failed"} />)}
          </ol>
          {outcome.state === "failed" && <p className="error">{outcome.error}</p>}
        </details>
      ))}
    </>
  );
}

const ACTORS = { claude: "Claude", code: "Code" };

const Planned = ({ by, title, children }: { by: TraceStep["by"]; title: string; children: string }) => (
  <li className={by}>
    <span className="actor"><Icon name={by} /></span>
    <div><p className="step-head"><b>{title}</b> <span>{ACTORS[by]}</span></p><p>{children}</p></div>
  </li>
);

function Step({ step: { title, by, state, detail, call }, stopped }: { step: TraceStep; stopped: boolean }) {
  const running = state === "running" && !stopped;
  return (
    <li className={by}>
      <span className="actor">{running ? <span className="spinner" /> : <Icon name={by} />}</span>
      <div>
        <p className="step-head">
          <b>{title}</b> <span>{ACTORS[by]}{call && `, ${formatSeconds(call.seconds)}`}</span>
        </p>
        <p>{detail ?? (running ? "Reading and judging" : "Stopped before the answer")}</p>
        {call && (
          <details>
            <summary>See the exchange</summary>
            <h4>Claude's reasoning, in summary</h4>
            <p className="reasoning">{call.reasoning || "Claude answered directly, without a separate reasoning step."}</p>
            <h4>What Claude was asked</h4>
            <pre>{call.question}</pre>
            <h4>What Claude answered</h4>
            <pre>{JSON.stringify(call.answer, null, 2)}</pre>
            <p>
              {call.tokens.input.toLocaleString("en")} tokens read, {call.tokens.cached.toLocaleString("en")} from the
              cache, {call.tokens.output.toLocaleString("en")} written
              {call.cost !== null && `, $${call.cost.toFixed(3)}`}
            </p>
          </details>
        )}
      </div>
    </li>
  );
}
