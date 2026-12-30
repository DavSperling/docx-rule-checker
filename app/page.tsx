"use client";

import { useEffect, useRef, useState } from "react";
import { readEvents } from "../lib/events.ts";
import type { ExtractedDocument } from "../lib/extract.ts";
import { splitRules } from "../lib/rules.ts";
import type { TraceStep } from "../lib/schema.ts";
import { ActivityPanel } from "./ActivityPanel.tsx";
import { DocumentView, SAMPLES, type Mark, type Sample } from "./DocumentView.tsx";
import { FindingsPanel } from "./FindingsPanel.tsx";
import { Handle } from "./Handle.tsx";
import { Icon } from "./icons.tsx";
import { RuleCard, type Outcome, type Rule } from "./RuleCard.tsx";

const STORAGE_KEY = "docx-rule-checker.rules";
const THEME_KEY = "docx-rule-checker.theme";
const DOCUMENT_KEY = "docx-rule-checker.document";
const OUTCOMES_KEY = "docx-rule-checker.outcomes";
const read = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null");
const newRule = (text = ""): Rule => ({ id: crypto.randomUUID(), text });

export default function Home() {
  const [rules, setRules] = useState<Rule[] | null>(null); // null until the saved rules are read
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [document, setDocument] = useState<(ExtractedDocument & { name: string }) | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [tab, setTab] = useState<"findings" | "activity">("findings");
  const tabChosen = useRef(false); // true once the user picks a tab during a check
  const [closed, setClosed] = useState<Record<string, boolean>>({}); // rules folded in the findings, by id
  const [hidden, setHidden] = useState({ left: false, right: false });
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // shortcut: the saved theme is applied after the first paint, so a light-theme user sees dark for an instant. Move it to a cookie read by the layout if that bothers anyone.
  useEffect(() => {
    if (localStorage.getItem(THEME_KEY) === "light") setTheme("light");
  }, []);
  useEffect(() => {
    window.document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    setRules(read(STORAGE_KEY) ?? [newRule()]);
    setDocument(read(DOCUMENT_KEY));
    setOutcomes(read(OUTCOMES_KEY) ?? {});
  }, []);
  useEffect(() => {
    if (rules) localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  }, [rules]);

  const busy = Object.values(outcomes).some((outcome) => outcome.state === "running");
  const loaded = rules !== null;
  // shortcut: a document too large for localStorage (about 5 MB) is not kept after a refresh. Move it to IndexedDB if that happens.
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(DOCUMENT_KEY, JSON.stringify(document));
    } catch {
      localStorage.removeItem(DOCUMENT_KEY);
    }
  }, [loaded, document]);
  // Saved once the checks end: a check cut by a refresh cannot be resumed.
  useEffect(() => {
    if (!loaded || busy) return;
    try {
      localStorage.setItem(OUTCOMES_KEY, JSON.stringify(outcomes));
    } catch {
      localStorage.removeItem(OUTCOMES_KEY);
    }
  }, [loaded, busy, outcomes]);
  const ready = (rules ?? []).filter((rule) => rule.text.trim() && !rule.off);
  const checked = (rules ?? []).flatMap((rule, i) =>
    outcomes[rule.id] && !rule.off ? [{ number: i + 1, rule, outcome: outcomes[rule.id] }] : [],
  );
  const isSolo = (id: string) => checked.every(({ rule }) => !!closed[rule.id] === (rule.id !== id));

  async function openFile(file: File) {
    setFileError(null);
    try {
      const { extractDocx } = await import("../lib/extract.ts"); // loaded with the first file only
      const extracted = await extractDocx(new Uint8Array(await file.arrayBuffer()));
      setDocument({ ...extracted, name: file.name });
      setOutcomes({});
    } catch (error) {
      setFileError((error as Error).message);
    }
  }

  // Back to the start screen. The rules stay, the document and its results go.
  function goHome() {
    setDocument(null);
    setOutcomes({});
    setFileError(null);
    setFocused(null);
    setClosed({});
    setTab("findings");
  }

  function reset() {
    if (!confirm("Clear the rules, the document and the results?")) return;
    goHome();
    setRules([newRule()]);
  }

  async function openSample(sample: Sample) {
    const [file, ...lists] = await Promise.all([
      fetch(`/samples/${sample.file}`).then((response) => response.blob()),
      ...SAMPLES.map(({ rules }) => fetch(`/samples/${rules}`).then((response) => response.text())),
    ]);
    // Sample rules replace an empty list or the rules of another sample, never rules the user wrote.
    const known = new Set(lists.flatMap(splitRules));
    const written = (rules ?? []).filter((rule) => rule.text.trim());
    if (written.every((rule) => known.has(rule.text.trim()))) {
      setRules(splitRules(lists[SAMPLES.indexOf(sample)]).map(newRule));
    }
    await openFile(new File([file], sample.file));
  }

  function changeRule(id: string, text: string) {
    setRules((current) => current!.map((rule) => (rule.id === id ? { id, text, off: rule.off } : rule)));
    forget(id);
  }
  // A pasted list becomes one rule per line. The first line fills the rule it was pasted into when that rule is empty.
  function pasteRules(id: string, lines: string[]) {
    const texts = lines.map((line) => line.slice(0, 2000));
    setRules((current) =>
      current!.flatMap((rule) => {
        if (rule.id !== id) return [rule];
        const fill = !rule.text.trim();
        return [fill ? { id, text: texts[0], off: rule.off } : rule, ...texts.slice(fill ? 1 : 0).map(newRule)];
      }),
    );
  }
  function toggleRule(id: string) {
    setRules((current) => current!.map((rule) => (rule.id === id ? { ...rule, off: !rule.off } : rule)));
  }
  // Folds every other rule in the findings. A second click opens them all again.
  function showOnly(id: string) {
    setClosed(isSolo(id) ? {} : Object.fromEntries(checked.map(({ rule }) => [rule.id, rule.id !== id])));
    setTab("findings");
  }
  function removeRule(id: string) {
    setRules((current) => current!.filter((rule) => rule.id !== id));
    forget(id);
  }
  const forget = (id: string) => setOutcomes(({ [id]: _old, ...others }) => others);

  async function check(rule: Rule) {
    const start = Date.now();
    let steps: TraceStep[] = [];
    const update = (outcome: Partial<Outcome>) =>
      setOutcomes((current) => ({
        ...current,
        [rule.id]: { state: "running", ...outcome, steps, seconds: (Date.now() - start) / 1000 } as Outcome,
      }));
    update({});
    try {
      const body = JSON.stringify({ blocks: document!.blocks, rule: rule.text, plan: rule.plan });
      const response = await fetch("/api/check", { method: "POST", body }).catch(() => null);
      if (!response?.body) throw new Error("The server did not answer. Is it still running?");
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error ?? `The server refused the request (error ${response.status}).`);
      }

      let finished = false;
      for await (const event of readEvents(response.body)) {
        if ("error" in event) throw new Error(event.error);
        if ("step" in event) {
          const known = steps.findIndex((step) => step.title === event.step.title);
          steps = known < 0 ? [...steps, event.step] : steps.with(known, event.step);
          update({});
        } else {
          finished = true;
          setRules((current) => current!.map((other) => (other.id === rule.id ? { ...other, plan: event.plan } : other)));
          update({ state: "done", result: event.result });
        }
      }
      if (!finished) throw new Error("The connection was cut before the end of the check.");
    } catch (error) {
      update({ state: "failed", error: (error as Error).message });
    }
  }

  async function checkAll() {
    tabChosen.current = false;
    setTab("activity");
    setFocused(null);
    await Promise.all(ready.map(check));
    if (!tabChosen.current) setTab("findings");
  }

  function show(key: string) {
    setFocused(key);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.document
      .querySelector(`[data-marks~="${key}"]`)
      ?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }

  const shown = checked.flatMap(({ rule, outcome }) =>
    outcome.state === "done"
      ? outcome.result.findings.flatMap((finding, i) =>
          finding.status === "violation" || finding.status === "to_verify"
            ? [{ ...finding, status: finding.status, key: `${rule.id}:${i}`, folded: !!closed[rule.id] }]
            : [],
        )
      : [],
  );
  // A folded rule also loses its highlights in the document.
  const marks: Mark[] = shown.flatMap(({ key, block, quote, status, folded }) =>
    block && quote && !folded ? [{ key, block, quote, status }] : [],
  );
  const panelToggle = (side: "left" | "right", name: string) => (
    <button
      className="ghost"
      aria-pressed={!hidden[side]}
      aria-label={`Show the ${name} panel`}
      title={`${name[0].toUpperCase()}${name.slice(1)} panel`}
      onClick={() => setHidden((current) => ({ ...current, [side]: !current[side] }))}
    >
      <Icon name={side === "left" ? "panelLeft" : "panelRight"} />
    </button>
  );

  return (
    <div className="app" data-left={hidden.left ? "off" : "on"} data-right={hidden.right ? "off" : "on"}>
      <header className="bar">
        {panelToggle("left", "rules")}
        <h1>
          <button disabled={busy} title="Back to the home page" onClick={goHome}><Icon name="document" /> DOCX Rule Checker</button>
        </h1>
        {document && <span className="crumb">/ <b>{document.name}</b></span>}
        <p role="status">
          {!document ? "Open a document to start."
            : ready.length === 0 ? "Write at least one rule."
            : busy ? "Claude reads each rule twice. A long document can take a minute."
            : ""}
        </p>
        <button className="ghost text" disabled={busy} title="Clear the rules, the document and the results" onClick={reset}>
          <Icon name="trash" /> Reset
        </button>
        <button
          className="ghost"
          aria-label={theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme"}
          title="Dark or light"
          onClick={() => {
            const next = theme === "dark" ? "light" : "dark";
            setTheme(next);
            localStorage.setItem(THEME_KEY, next);
          }}
        >
          <Icon name="theme" />
        </button>
        <button className="primary" disabled={busy || !document || ready.length === 0} onClick={checkAll}>
          {busy ? "Checking the document" : "Check the document"}
        </button>
        {panelToggle("right", "results")}
      </header>

      <section className="panel rules" aria-labelledby="rules-title">
        <div className="scroll">
          <h2 id="rules-title">Rules</h2>
          <ol>
            {rules?.map((rule, i) => (
              <RuleCard
                key={rule.id}
                number={i + 1}
                rule={rule}
                outcome={outcomes[rule.id]}
                locked={busy}
                solo={checked.length > 1 && isSolo(rule.id)}
                onChange={(text) => changeRule(rule.id, text)}
                onPaste={(lines) => pasteRules(rule.id, lines)}
                onToggle={() => toggleRule(rule.id)}
                onSolo={() => showOnly(rule.id)}
                onRemove={() => removeRule(rule.id)}
                onRetry={() => check(rule)}
              />
            ))}
          </ol>
          <button className="secondary" disabled={busy} onClick={() => setRules((current) => [...(current ?? []), newRule()])}>
            <Icon name="plus" /> Add a rule
          </button>
          <p className="tip">Paste a list to add one rule per line.</p>
        </div>
        <Handle side="left" label="Resize the rules panel" />
      </section>

      <DocumentView
        document={document}
        marks={marks}
        focused={focused}
        error={fileError}
        locked={busy}
        onFile={openFile}
        onHome={goHome}
        onSample={openSample}
      />

      <section className="panel results" aria-label="Results">
        <Handle side="right" label="Resize the results panel" />
        <div className="scroll">
          <div className="tabs">
            {(["findings", "activity"] as const).map((name) => (
              <button
                key={name}
                aria-pressed={tab === name}
                onClick={() => {
                  tabChosen.current = true;
                  setTab(name);
                }}
              >
                {name === "activity" ? "AI activity" : shown.length > 0 ? `Findings (${shown.length})` : "Findings"}
              </button>
            ))}
          </div>
          {tab === "findings" ? (
            <FindingsPanel
              checked={checked}
              closed={closed}
              focused={focused}
              onShow={show}
              onToggle={(id, open) => setClosed((current) => (!current[id] === open ? current : { ...current, [id]: !open }))}
            />
          ) : (
            <ActivityPanel checked={checked} />
          )}
        </div>
      </section>
    </div>
  );
}
