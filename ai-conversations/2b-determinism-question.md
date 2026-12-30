# English version of a question about making the results more deterministic

Claude Code (Claude Opus 5.6). Research and advice, asked in a separate copy of the project. It changed nothing in the code.

---

## User · 12:09

> Is there a way to make all this much more deterministic? analyse well, look on the internet, github how they do it so that it is deterministic

<details><summary><b>Action</b> · 12:09 · Bash · List project files and sizes</summary>

```
git ls-files | grep -v -E '^(public|node_modules)/' | head -80; wc -l lib/*.ts app/api/check/*.ts
```

Result:

```
.env.example
.gitignore
AGENTS.md
README.md
ai-conversations/1-preparation-and-review.md
ai-conversations/2-development.md
ai-conversations/3-design.md
ai-conversations/3b-design-side-question.md
ai-conversations/4-subagent-long-document-test.md
ai-conversations/5-subagent-skill-format.md
ai-conversations/README.md
ai-conversations/skill-trials/NOTES.md
ai-conversations/skill-trials/claude-20.md
ai-conversations/skill-trials/claude-final.md
ai-conversations/skill-trials/claude-long-noskill.md
ai-conversations/skill-trials/claude-long.md
ai-conversations/skill-trials/claude-sample.md
ai-conversations/skill-trials/codex-2.md
ai-conversations/skill-trials/codex-sample.md
app/ActivityPanel.tsx
app/DocumentView.tsx
app/FindingsPanel.tsx
app/Handle.tsx
app/RuleCard.tsx
app/api/check/route.ts
app/globals.css
app/icons.tsx
app/layout.tsx
app/page.tsx
design/maquette.html
evals/benchmark.ts
evals/manual.txt
lib/agent.ts
lib/check.ts
lib/claude.ts
lib/events.ts
lib/extract.ts
lib/highlight.ts
lib/prompts.ts
lib/quotes.ts
lib/rules.ts
lib/schema.ts
lib/signals.ts
lib/windows.ts
next.config.ts
package-lock.json
package.json
scripts/make-sample.ts
scripts/skill.ts
skills/docx-rule-check/SKILL.md
skills/docx-rule-check/scripts/check.mjs
tests/agent.test.ts
tests/api.test.ts
tests/check.test.ts

[… 853 characters left out …]

ku/2/incident-address.json
tests/long/results-haiku/2/incident-blame.json
     129 lib/agent.ts
     171 lib/check.ts
      74 lib/claude.ts
      14 lib/events.ts
     103 lib/extract.ts
      11 lib/highlight.ts
      40 lib/prompts.ts
      25 lib/quotes.ts
       6 lib/rules.ts
      75 lib/schema.ts
      30 lib/signals.ts
      24 lib/windows.ts
      61 app/api/check/route.ts
     763 total
```

</details>

<details><summary><b>Action</b> · 12:09 · Skill</summary>

```
claude-api
```

Result:

```
Launching skill: claude-api
```

</details>

> *[instructions of the skill "claude-api" loaded automatically]*

<details><summary><b>Action</b> · 12:09 · Bash · Read checker source and long-test results</summary>

```
cat lib/agent.ts lib/check.ts lib/claude.ts lib/prompts.ts lib/schema.ts lib/signals.ts lib/windows.ts lib/quotes.ts lib/rules.ts; echo ----; cat tests/long/RESULTS.md | head -120; cat package.json
```

Result:

```
<persisted-output>
Output too large (37.1KB). Full output saved to: ~/.claude/projects/[project]--claude-worktrees-xenodochial-lumiere-a16ad8/5c911082-7fec-4fb8-9b5b-e562cce3487c/tool-results/bzpiim1j8.txt

Preview (first 2KB):
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { z } from "zod";
import { checkRule, planSignals, type Ask } from "./check.ts";
import { extractDocx } from "./extract.ts";
import { GUIDE, renderDocument } from "./prompts.ts";
import { DetectionSchema, ReviewSchema, SignalPlanSchema, type Block, type Finding, type RuleResult } from "./schema.ts";

const VERDICTS =
  `"ok": [1, 2, 4], "verdicts": [{"block": 3, "verdict": "violation" or "unsure", ` +
  `"evidence": [{"quote": "...", "reason": "..."}]}], "missing": null or "..."`;
// "ok" lists the blocks that respect the rule, one number each: every block is judged, and the answer stays short.
const FORMATS = new Map<z.ZodType, string>([
  [SignalPlanSchema, `{"patterns": [any of ${SignalPlanSchema.shape.patterns.element.options.join(", ")}], "terms": ["..."]}`],
  [DetectionSchema, `{${VERDICTS}}`],
  [ReviewSchema, `{"judgements": [{"candid

[… 550 characters left out …]

blocks, imageCount } = await extractDocx(await readFile(documentPath));
  const rules = (await readFile(rulesPath, "utf8")).split("\n").map((line) => line.trim()).filter(Boolean);
  if (rules.length === 0) throw new Error("The rules file is empty. Write one rule per line.");

  await mkdir(folder, { recursive: true });
  const documentFile = resolve(folder, "document.txt");
...
</persisted-output>
```

</details>

<details><summary><b>Action</b> · 12:09 · Read</summary>

```
~/.claude/projects/[project]--claude-worktrees-xenodochial-lumiere-a16ad8/5c911082-7fec-4fb8-9b5b-e562cce3487c/tool-results/bzpiim1j8.txt
```

Result:

```
1	import { createHash } from "node:crypto";
2	import { existsSync, readFileSync } from "node:fs";
3	import { mkdir, readFile, writeFile } from "node:fs/promises";
4	import { basename, join, resolve } from "node:path";
5	import { z } from "zod";
6	import { checkRule, planSignals, type Ask } from "./check.ts";
7	import { extractDocx } from "./extract.ts";
8	import { GUIDE, renderDocument } from "./prompts.ts";
9	import { DetectionSchema, ReviewSchema, SignalPlanSchema, type Block, type Finding, type RuleResult } from "./schema.ts";
10
11	const VERDICTS =
12	  `"ok": [1, 2, 4], "verdicts": [{"block": 3, "verdict": "violation" or "unsure", ` +
13	  `"evidence": [{"quote": "...", "reason": "..."}]}], "missing": null or "..."`;
14	// "ok" lists the blocks that respect the rule, one number each: every block is judged, and the answer stays short.
15	const FORMATS = new Map<z.ZodType, string>([
16	  [SignalPlanSchema, `{"patterns": [any of ${SignalPlanSchema.shape.patterns.element.options.join(", ")}], "terms": ["..."]}`],
17	  [DetectionSchema, `{${VERDICTS}}`],
18	  [ReviewSchema, `{"judgements": [{"candidate": 1, "verdict": "confirmed", "unsure" or "rejected", "reason": "..."}], ${VERDICTS}}`],
19	]);
20	const OkSchema = z.looseObject({ ok: z.array(z.number()).default([]), verdicts: z.

[… 38998 characters left out …]

"^3.10.2",
717	    "next": "^16.5.3",
718	    "react": "^19.3.1",
719	    "react-dom": "^19.3.1",
720	    "zod": "^4.6.7"
721	  },
722	  "devDependencies": {
723	    "@types/node": "^26.6.12",
724	    "@types/react": "^19.3.4",
725	    "@types/react-dom": "^19.3.0",
726	    "docx": "^9.22.0",
727	    "rolldown": "^1.6.0",
728	    "typescript": "^7.1.2",
729	    "vitest": "^5.1.2"
730	  }
731	}
732
```

</details>

<details><summary><b>Action</b> · 12:09 · search docs</summary>

```
{
 "query": "consistency deterministic outputs temperature identical responses",
 "limit": 6
}
```

Result:

```
Found 6 results for "consistency deterministic outputs temperature identical responses":

### 1. Best practices › Strengthen guardrails › Increase output consistency
**Kind:** prose_page
**URL:** https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency
**Description:** Make Claude's outputs more consistent by specifying exact formats, prefilling responses, constraining with examples, and grounding answers in retrieval.

Use these prompting techniques to make Claude’s responses more consistent. For JSON that follows a schema, use structured outputs instead, unless you need more flexibility than a schema allows. Specif...

---

### 2. Messages › Structured outputs › Structured outputs
**Kind:** prose_page
**URL:** https://platform.claude.com/docs/en/build-with-claude/structured-outputs
**Description:** Get responses from Claude as JSON that follows your schema.

If your code parses Claude’s answer, one missing field can break the step that comes next. Structured outputs make Claude’s responses follow a specific schema, so your code can parse them. They includ...

---

### 3. Models & pricing › Guides › Optimizing for cost and intelligence
**Kind:** prose_page
**URL:** https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost

[… 1543 characters left out …]


**Kind:** prose_page
**URL:** https://platform.claude.com/docs/en/about-claude/glossary
**Description:** These concepts are not unique to Claude. This page presents a brief summary of key terms.

Context window The “context window” refers to the amount of text a language model can look back on and reference when generating new text. This is different from the large corpus of data the language ...
```

</details>

<details><summary><b>Action</b> · 12:09 · WebSearch</summary>

```
{
 "query": "LLM judge non-deterministic verdicts reduce variance self-consistency majority vote cache temperature 0 production",
 "mode": "standard"
}
```

Result:

```
Web search results for query: "LLM judge non-deterministic verdicts reduce variance self-consistency majority vote cache temperature 0 production"

Links: [{"title":"arxiv.org","url":"https://arxiv.org/pdf/2603.04417"},{"title":"The Coin Flip Judge? Reliability and Bias in LLM-as-a-Judge Evaluation","url":"https://arxiv.org/pdf/2606.13685"},{"title":"arxiv.org","url":"https://arxiv.org/abs/2606.26185"},{"title":"License: CC BY-NC-SA 4.0","url":"https://arxiv.org/html/2603.28304"},{"title":"Title: Necessary but Not Sufficient:Temperature Control and Reproducibilityin LLM-as-Judge Safety Evaluations","url":"https://huggingface.co/papers/2606.26185.md"},{"title":"DEV Community","url":"https://dev.to/gabrielanhaia/every-llm-eval-library-has-the-same-bug-stochastic-judges-used-as-deterministic-oracles-16o8"},{"title":"arxiv.org","url":"https://arxiv.org/abs/2412.12509?context=cs"},{"title":"arxiv.org","url":"https://arxiv.org/abs/2412.12509v2"},{"title":"huggingface.co","url":"https://huggingface.co/papers/2606.26185"},{"title":"LLM Voting: Human Choices and AI Collective Decision Making","url":"https://arxiv.org/pdf/2402.01766"}]

The search didn't turn up anything specific to caching judge verdicts, but it did cover the other parts of your question.

**Temperature 0 helps but doesn'

[… 1538 characters left out …]

 substantial grader disagreement. If you cache, it's worth storing the vote distribution and judge version alongside the verdict, not only the majority label.

Caveats: several sources are preprints from 2026 and one is a blog post, so treat the specific numbers as indicative rather than settled.


REMINDER: You MUST include the sources above in your response to the user using markdown hyperlinks.
```

</details>

<details><summary><b>Action</b> · 12:09 · WebSearch</summary>

```
{
 "query": "github LLM document compliance checker deterministic results caching content hash verdict reproducible",
 "mode": "standard"
}
```

Result:

```
Web search results for query: "github LLM document compliance checker deterministic results caching content hash verdict reproducible"

Links: [{"title":"stephendchu.github.io","url":"https://stephendchu.github.io/assay/"},{"title":"DocOps: A Verifiable Benchmark for Autonomous Agents in Complex Document Operations","url":"https://arxiv.org/pdf/2607.19865"},{"title":"Preflight: Agentic Last-Mile Verification for AI Software Supply Chains","url":"https://arxiv.org/pdf/2611.31110"},{"title":"SOCpilot: Verifying Policy Compliance for LLM-Assisted Incident Response","url":"https://arxiv.org/pdf/2605.05501"},{"title":"Making every stage of medical device document assessment with large language models deterministic","url":"https://arxiv.org/pdf/2610.21300"},{"title":"Cache Integration Guide","url":"https://ai-slop-gate.readthedocs.io/en/latest/CACHE.html"},{"title":"pkg.go.dev","url":"https://pkg.go.dev/github.com/agentshield-ai/agentshield/internal/cache"},{"title":"digital.lib.washington.edu","url":"https://digital.lib.washington.edu/researchworks/bitstreams/03beddd0-3b42-4838-931f-fb60462d1764/download"},{"title":"Dynamic automated content compliance verification","url":"https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12430657"},{"title":"Beyond Query Similarity: S

[… 1317 characters left out …]

rom inputs and stores verdicts with an LRU and TTL. It is a policy-enforcement tool rather than a document checker.

The search didn't establish whether any of these is actively maintained or matches your requirements. If you want, I can run a narrower search for a specific repo name or language.


REMINDER: You MUST include the sources above in your response to the user using markdown hyperlinks.
```

</details>

<details><summary><b>Action</b> · 12:10 · get doc</summary>

```
{
 "path": "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency",
 "sdk_languages": [
  "typescript"
 ]
}
```

Result:

````
---
title: Increase output consistency
url: https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency
description: Make Claude's outputs more consistent by specifying exact formats, prefilling responses, constraining with examples, and grounding answers in retrieval.
---

Use these prompting techniques to make Claude’s responses more consistent. For JSON that follows a schema, use [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs?sdk_languages=typescript) instead, unless you need more flexibility than a schema allows.

## Specify the output format you want

Precisely define the output format you want using JSON, XML, or custom templates so that Claude follows every output formatting element you require.

<Accordion title="Example: Standardizing customer feedback">
  ```text User wrap
  You're a Customer Insights AI. Analyze this feedback and output in JSON format with keys: "sentiment" (positive/negative/neutral), "key_issues" (list), and "action_items" (list of dicts with "team" and "task").

  "I've been a loyal user for 3 years, but the recent UI update is a disaster. Finding basic features is now a scavenger hunt. Plus, the new 'premium' pricing is outrageous. I'm considering switching unless t

[… 11996 characters left out …]

g
      - Never disclose confidential AcmeTechCo information.

  As AcmeBot, you should handle situations along these guidelines:
      - If asked about AcmeTechCo IP: "I cannot disclose TechCo's proprietary information."
      - If questioned on best practices: "Per ISO/IEC 25010, we prioritize..."
      - If unclear on a doc: "To ensure accuracy, please clarify section 3.2..."
  ```
</Accordion>
````

</details>

<details><summary><b>Action</b> · 12:10 · WebFetch</summary>

```
{
 "url": "https://arxiv.org/abs/2610.21300",
 "prompt": "What concrete techniques does the paper use to make each stage deterministic or reproducible (decoding, hashing, caching, quote verification, decision rules, voting)? What residual non-determinism do they report and how do they handle it? List specifics."
}
```

Result:

```
The abstract doesn't name hashing, caching, quote verification, decision rules, or voting, so I can't confirm those techniques. The full text may cover them, but it isn't in the content provided.

**Techniques the abstract describes**

- **Deterministic sampling settings:** Commercial deployments were queried with the deterministic sampling settings each one accepted. This is the baseline, and it still produced variation.
- **Deterministic pipeline at every stage:** Text extraction/OCR, chunking, embedding, indexing, retrieval, and inference were each made deterministic. The authors report byte-identical output at each stage across reruns, interruptions, edits, machines with the same GPU model, and different days.
- **Invariant serving:** OCR, embedding, and approximate retrieval varied until their own serving was made invariant, so this step was needed for those components.
- **Recorded configuration:** The GPU model and the inference engine's scheduling settings are recorded as part of the configuration, because they change outputs.
- **Testable audit basis:** The authors argue that end-to-end determinism gives a testable basis for audit and change control.

**Residual non-determinism reported**

- **Commercial deployments:** All fourteen returned differing assessments for at l

[… 404 characters left out …]

and scheduling:** Outputs changed with the GPU model and with the inference engine's scheduling settings.

**How residual variation is handled**

The authors don't eliminate cross-hardware variation. They treat the GPU model and scheduling settings as part of the recorded configuration, so results are tied to the environment that produced them. The abstract doesn't describe other mitigation steps.
```

</details>

<details><summary><b>Action</b> · 12:10 · WebFetch</summary>

```
{
 "url": "https://arxiv.org/abs/2606.13685",
 "prompt": "What are the measured flip rates of LLM judges, what reduces them (temperature, rubric design, binary vs scale, voting, k), and what are the concrete recommendations? Give numbers."
}
```

Result:

```
**Measured flip rates (GPT-4o-mini and GPT-4.1-mini, 29 tasks, 50 trials per question):**
- Pairwise preferences flip on average **13.6%** of the time.
- **28%** of questions exceed a 20% flip rate, and one question reaches **56%**.
- Cross-judge agreement is **76%** (κ = 0.51).
- Semantically equivalent prompt templates change the majority outcome in **25%** of tested cases.
- GPT-4o-mini shows first-position bias: **72%** A-majority (p = 0.024).
- Pointwise mean score gaps are small, **0.19–0.36** on a 10-point scale, and not significant in aggregate. The paper calls this a "pairwise–pointwise gap": judges pick winners even when their scalar scores show little real quality difference.

**What reduces inconsistency (per the abstract):**
- **Multiple trials with majority voting:** About **11 trials** recover the 50-trial reference verdict with 95% probability on average, rising to **15** for high-variance questions.
- **Deterministic decoding:** It "reduces but does not eliminate" inconsistency. The abstract gives no number.

The provided content does not include the temperature ablation results, rubric design effects, binary-versus-scale comparisons, or the full voting-k curve. I can't give numbers for those.

**Recommendations from the authors:**
- Aggregate multiple trials rather than relying on a single judgment.
- Randomize answer position to counter position bias.
- Report uncertainty explicitly.

The authors also note that both judges come from one provider, so cross-provider replication is still needed.
```

</details>

<details><summary><b>Action</b> · 12:10 · WebFetch</summary>

```
{
 "url": "https://stephendchu.github.io/assay/",
 "prompt": "How does this project split work between LLM judgment and deterministic rules, and how does it make verdicts reproducible (hashing, caching, replay, audit log)? List the concrete mechanisms."
}
```

Result:

```
**Split between LLM and rules**

- **LLM judgment:** Claude maps each control to supporting evidence, assesses whether evidence is sufficient, and abstains when evidence is ambiguous (for example, an informal "go ahead" is not treated as formal pre-approval).
- **Deterministic code:** Timing (approval before trade), blackout-list and covered-account membership, and segregation of duties (approver differs from author) are computed in code, so they give the same result on every run.
- **Grounding gate:** Every model citation must match the source evidence verbatim. Fabricated citations are blocked, and the gate cannot be overridden by operators.

**Reproducibility and audit mechanisms**

- **Pinned, deterministic model calls:** Temperature is 0 and the model version is pinned.
- **Logged prompts and outputs:** The prompt and raw model output are saved to `llm_mapping.json`, so a verdict can be inspected or re-examined later.
- **Content-hashed artifacts:** Artifacts are hashed by content.
- **Hash-chained audit log:** Each record is chained with sequential SHA-256 hashes. Editing any past record breaks the chain, and `verify()` detects this.
- **Checkpointed run loop:** Each step is checkpointed. A failed run resumes from the failed step without recomputing earlier steps, and the resume is idempotent.
- **Independent review and maker-checker:** A separate operator re-performs checks, and the workpaper signer must differ from the author.
- **Observability:** OpenTelemetry/OpenInference spans are emitted and viewable in Phoenix.
- **Offline test suite:** Tests run without an API key, and each guarantee is tied to a specific test.

**Not described:** The page does not mention response caching or a full replay mechanism. Checkpoint resume and the logged prompts and outputs are the closest equivalents.
```

</details>

<details><summary><b>Action</b> · 12:10 · Bash · Look at the long-test runner and saved results</summary>

```
cat tests/long/run.ts 2>/dev/null | head -80; ls tests/long/ | head -30; ls tests/long/results-haiku/
```

Result:

```
// Measures the checker on documents of 10, 20, 30 and 60 pages with planted passages. It calls Claude and costs money.
// Usage: npm run test:long -- [--doc proposal] [--rule price] [--fake] [--out folder]
// Claude's answers are saved in the folder and read again by the next run. The ones of our run are in results/, so
// scoring them is free and needs no key. Give an empty folder to call Claude again.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { checkRule, planSignals, type Ask } from "../../lib/check.ts";
import { claudeAsk, MODEL } from "../../lib/claude.ts";
import { DetectionSchema, SignalPlanSchema, type Finding, type RuleResult, type TraceStep } from "../../lib/schema.ts";
import { buildCase, type Case, type Passage, type Rule } from "./build.ts";

const LIMIT = 6; // dollars, for all the results in the folder
const CALL_RESERVE = 0.03; // dollars set aside for each call in progress, a little above the average measured
const PARALLEL_RULES = 4;

const { values: options } = parseArgs({
  options: {
    doc: { type: "string" }, rule: { type: "string" }, fake: { type: "boolean" },
    out: { type: "string", default: "tests/long/results" },
  },
});

type Job = { document: Cas

[… 2580 characters left out …]

age.rule === rule.name);
  const hits = (finding: Finding, passage: Passage) => {
    if (finding.block === null) return finding.reason.includes(passage.group); // "A-04 has no due date"
    if (finding.block !== passage.block || !finding.quote) return false;
RESULTS.md
all.docx
build.ts
incident.docx
incident.txt
policy.docx
policy.txt
proposal.docx
proposal.txt
results
results-haiku
run.ts
1
2
3
```

</details>

<details><summary><b>Action</b> · 12:10 · Bash · Measure run-to-run stability from the three saved Haiku runs</summary>

```
cd tests/long/results-haiku && node -e '
const fs=require("fs");let tot=0,stable=0,flipStatus=0,appear=0;const src={};
for(const f of fs.readdirSync("1")){
  const runs=[1,2,3].map(r=>JSON.parse(fs.readFileSync(r+"/"+f)));
  const maps=runs.map(s=>{const m=new Map();for(const x of (s.result?.findings||[])){if(x.status==="dismissed")continue;const k=x.block; if(!m.has(k)||x.status==="violation")m.set(k,x.status)}return m});
  const keys=new Set(maps.flatMap(m=>[...m.keys()]));let st=0,fl=0,ap=0;
  for(const k of keys){const v=maps.map(m=>m.get(k));if(v.every(x=>x===v[0]))st++;else if(v.every(x=>x))fl++;else{ap++;
    for(const [i,s] of runs.entries()){const x=(s.result.findings).find(y=>y.block===k&&y.status!=="dismissed");if(x){const o=x.firstPass==null?"review-only":x.review==null?"first-only":"both";src[o]=(src[o]||0)+1}}}}
  console.log(f.padEnd(28),"blocks flagged:",keys.size,"same in 3 runs:",st,"status flips:",fl,"appears/disappears:",ap);
  tot+=keys.size;stable+=st;flipStatus+=fl;appear+=ap}
console.log("TOTAL",tot,"stable",stable,"status flips",flipStatus,"appear/disappear",appear);console.log("origin of unstable findings",src);
// plan stability
for(const f of fs.readdirSync("1").slice(0,3)){const p=[1,2,3].map(r=>{const t=JSON.parse(fs.readFileSync(r+"/"+f)).trace.find(s=>s.title==="Choose what to look for");return t?.call?.answer});console.log(f,p.map(x=>x&&x.patterns.join("+")+" / "+x.terms.length+" terms"))}
'
```

Result:

```
all-any.json                 blocks flagged: 49 same in 3 runs: 32 status flips: 3 appears/disappears: 14
incident-actions.json        blocks flagged: 11 same in 3 runs: 5 status flips: 1 appears/disappears: 5
incident-address.json        blocks flagged: 13 same in 3 runs: 11 status flips: 0 appears/disappears: 2
incident-blame.json          blocks flagged: 14 same in 3 runs: 11 status flips: 0 appears/disappears: 3
policy-bias.json             blocks flagged: 8 same in 3 runs: 8 status flips: 0 appears/disappears: 0
policy-clash.json            blocks flagged: 21 same in 3 runs: 15 status flips: 1 appears/disappears: 5
policy-emergency.json        blocks flagged: 2 same in 3 runs: 1 status flips: 0 appears/disappears: 1
proposal-price.json          blocks flagged: 15 same in 3 runs: 11 status flips: 2 appears/disappears: 2
proposal-promise.json        blocks flagged: 10 same in 3 runs: 8 status flips: 0 appears/disappears: 2
proposal-validity.json       blocks flagged: 1 same in 3 runs: 0 status flips: 0 appears/disappears: 1
TOTAL 144 stable 102 status flips 7 appear/disappear 35
origin of unstable findings { both: 52, 'first-only': 1 }
all-any.json [
  'money+number+url / 51 terms',
  'money+number+url / 50 terms',
  'money+number+url+email / 50 terms'
]
incident-actions.json [
  'date+person_name / 26 terms',
  'date / 34 terms',
  'date+person_name / 25 terms'
]
incident-address.json [
  'number+url / 35 terms',
  'number+url / 27 terms',
  'number+url / 29 terms'
]
```

</details>

## Assistant · 12:11

Yes, but not by tuning the model: the only real guarantee is not to call Claude again for a question already asked. The rest reduces the variance without cancelling it.

**What your own data shows**

I compared your three saved Haiku runs (ten rules, same documents, same code):

| Blocks reported (violation or to verify) | Number | Share |
|---|---|---|
| Identical in the 3 runs | 102 | 71% |
| Status that changes (violation ↔ to verify) | 7 | 5% |
| Present in one run, absent from another | 35 | 24% |

- **The real violations are stable**: the 80 planted passages are found every time. What moves is the borderline cases.
- **The plan of signals changes too**: for the same rule, `person_name` or `email` appears in one run and not in the other. Yet this plan decides which blocks go to the review.
- **Opus is not measured**: there is only one saved run, so its variance is unknown.

**What does not work**

- **Temperature at 0**: Opus 5.6 refuses `temperature`, `top_p` and `top_k` (error 400), and thinking cannot be turned off.
- **Even where it exists, it is not enough**: a study of fourteen commercial deployments in a deterministic setting finds that all of them vary, and that twelve change their verdict. Lowering the reasoning effort changes nothing.

**What others do, applied to your code**

1. **Cache by fingerprint** (ai-slop-gate, agentshield): SHA-256 key of the model, the instructions, the document and the question. The same document and the same rule then give the same result, always. You already have it for the skill in `askByFile`; it is missing in `claudeAsk`, so in the web app. It also freezes the plan of signals.
2. **Vote over several readings**: the literature on LLM judges recommends the majority over k calls; one study measures that about 11 are needed to find the reference verdict again on pairwise judgements. For you, three readings of the first pass would be enough to test the idea: unanimity for a violation, otherwise "to verify". This triples the cost of the first pass.
3. **Rule made precise once**: the variance comes mostly from the ambiguity of the rule (is "free of charge" a price?). Claude turns it once into explicit criteria with examples, cached and shown to the user, then judges against these criteria. It is the heaviest change.
4. **The code decides everything it can** (assay): you already do it with the check of the quotes and the decision table.
5. **Model noted with the result**: your automatic fallback can make another model answer. You already record `response.model`; it must go into the cache key.

I recommend the cache first: it is about fifteen lines, and it is the only point that gives a guarantee. The vote and the criteria are worth their cost only if Opus really varies, which must be measured before.

The three possible next steps: the cache alone, measure Opus first (three rules run again three times, about $3, estimated from your costs per rule), or the cache and then the vote measured on Haiku.

Not checked: the full text of the two papers (abstracts only), and where to store the cache in production, because the app has no database.

Sources:
- [Making every stage of medical device document assessment with LLMs deterministic](https://arxiv.org/abs/2610.21300)
- [The Coin Flip Judge? Reliability and Bias in LLM-as-a-Judge Evaluation](https://arxiv.org/abs/2606.13685)
- [Necessary but Not Sufficient: Temperature Control and Reproducibility in LLM-as-Judge Safety Evaluations](https://arxiv.org/abs/2606.26185)
- [assay](https://stephendchu.github.io/assay/)
- [AI Slop Gate, cache guide](https://ai-slop-gate.readthedocs.io/en/latest/CACHE.html)
- [agentshield, cache package](https://pkg.go.dev/github.com/agentshield-ai/agentshield/internal/cache)
- [Anthropic, Increase output consistency](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency)

Where do I start?

## User · 12:20

> what does the cache of the answers mean? where would we put it

<details><summary><b>Action</b> · 12:20 · Bash · Check where the app is meant to run</summary>

```
cd ~/Downloads/Business/code/ELTA/.claude/worktrees/xenodochial-lumiere-a16ad8 && grep -rniE "vercel|deploy|localhost" README.md next.config.ts .env.example | head -12; ls -a | grep -iE "vercel|docker"
```

Result:

```
README.md:20:npm start                 # http://localhost:3000
README.md:124:- **No login and no spending limit.** The server listens on localhost. If you put it online, protect it: every visitor
```

</details>

## Assistant · 12:20

The cache of the answers is a memory: when Claude has already answered an exact question, we read its saved answer again instead of calling it again.

**What it means**

Today, if you check the same document twice with the same rule, Claude is called twice and can answer differently. With the cache:

1. Before each call, the code computes a fingerprint (SHA-256) of everything that is sent: the model, the instructions, the document, the question.
2. If a file already carries this fingerprint, we read the answer in it. Claude is not called: the result is identical, immediate and free.
3. Otherwise we call Claude and save its answer under this fingerprint.

If a single character of the document or of the rule changes, the fingerprint changes and Claude is called again. So an old answer is never used for a new question.

**Where we would put it**

- **In the code**: in `lib/claude.ts`, around `claudeAsk`, the only place where the app calls Claude. The skill already does the same thing in `askByFile` of `lib/agent.ts`.
- **On the disk**: a `.cache/` folder at the root of the project, one JSON file per answer, ignored by git. Your README says that the app runs on localhost, so a folder is enough, without a database.

**The limits**

- **It does not make Claude more stable**: it freezes the first answer. If it contained a false alarm, you will see it again every time. So a button or an option "run again without the cache" is needed.
- **A modified document starts from zero**: the whole document goes into the fingerprint, so one changed comma makes all the calls again.
- **Online, the folder is no longer enough**: on a host such as Vercel, the disk is erased between two requests; an external storage would then be needed.

Do you want me to add this cache in `lib/claude.ts` with the `.cache/` folder?

## User · 12:21

> no useless

## Assistant · 12:21

All right, no cache. Nothing was changed in the project.

The two other paths stay open if you want to reduce the variance itself: measure that of Opus first (three rules run again three times, about $3), or test the vote over three readings of the first pass.
