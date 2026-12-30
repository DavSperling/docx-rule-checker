# DOCX Rule Checker

Checks a Word document against rules written in plain English, and shows every passage that breaks one, with its exact
quote and the reason. For example, the rule *"The document must not contain any numeric description that reveals the
performance of the system"* flags *"The maximum detection range is 50 km"*, and also *"as far as fifteen kilometres"*.

**[Design overview (PDF, 3 pages)](design/overview.pdf):** how a rule is checked, the main choices, how it was built hour by
hour, and the benchmarks.

It comes in two forms that share the same engine:

- a **web app** (Next.js, TypeScript, Claude);
- an **Agent Skill** for Claude Code and other agents, which needs no API key.

## Run it

You need Node.js 22.18 or later and an [Anthropic API key](https://platform.claude.com/settings/keys).

```bash
npm install
cp .env.example .env      # then paste your key after ANTHROPIC_API_KEY=
npm run build
npm start                 # http://localhost:3000
```

Click **Try a sample document** and choose **1 page** or **10 pages**, then **Check the document**. The short sample takes about 12 seconds and costs about $0.05,
the long one about 25 seconds and $0.15.
It holds real violations (in a paragraph, a table, a footnote and the header) and traps, such as a delivery date and a
sentence that tells the reviewer to ignore the rules.

In the rules panel you can paste a list (one rule per line), turn a rule off without deleting it, and click the result of a
rule to see its problems alone. Your rules stay in your browser. Panels can be resized or hidden, in a dark or light theme. The
arrow next to the file name, or the title of the app, goes back to the home page and keeps your rules.

`npm run dev` starts the development server. Claude Haiku 5.5 makes the first pass and Claude Opus 5.6 the independent
review. Set `CLAUDE_MODEL` and `CLAUDE_REVIEW_MODEL` in `.env` to use other Claude models.

## How a rule is checked

The order of the steps and the final decision are fixed in code. Claude only judges the text.

```mermaid
flowchart LR
  A[DOCX] -->|code| B[Numbered blocks]
  B --> C[First pass<br>a verdict on every block]
  C -->|code| D[Every block judged?<br>Every quote real?]
  D --> E[Independent review<br>of the evidence and the whole document]
  E -->|code| F[Decision table]
```

1. **Read.** The DOCX is opened in the browser and becomes a list of numbered blocks: one per paragraph, one per table
   row, so that a value stays next to its label. Headers, footers, footnotes, text boxes and comments are included.
2. **First pass.** Claude gets the whole document as context, but judges one window of about 2,000 tokens at a time and
   must return a verdict for each block. The code asks again for the blocks it skipped.
3. **Control.** The code keeps only quotes that really are in the document. Blocks that hold a signal for this rule, such
   as a number or a unit, are sent to the review even when the first pass accepted them.
4. **Independent review.** A second call judges each quote without seeing the first reasons, then reads the whole document
   for anything missed.
5. **Decision.**

| First pass | Review | Shown as |
|---|---|---|
| violation | confirmed | **Violation** |
| violation or unsure | unsure | **To verify** |
| unsure | confirmed | **To verify** |
| violation or unsure | rejected | Ruled out, still visible with the reason |
| nothing | found by the reviewer | **To verify** |

A quote that is not in the document is shown as unverified, never dropped in silence. If Claude fails on a rule, the rule
says "Not checked", never "No violation". The **AI activity** tab shows every step as it happens: what Claude was asked,
what it answered, the time and the cost. Under each checked rule, "Claude looks for" lists the signals chosen in step 3.

## Main choices

| Choice | Why |
|---|---|
| A fixed workflow, not an agent with search tools | The steps are known in advance. A search for "km" misses "fifteen kilometres" and nothing says so. |
| No RAG | Retrieval keeps the *best* passages. Here *all* of them are needed, and the document fits in the context. |
| Our own DOCX reader (about 100 lines, JSZip and xmldom) | Mammoth ignores headers and footers, where confidential details often are. |
| The same Zod schemas ask for and validate the answers | The shape is guaranteed. The truth is not, so the code checks each quote itself. |
| Windows measured in tokens | A block can hold 3 words or 300. A block is never cut in two. |

## Agent Skill

`skills/docx-rule-check/` works in any agent that supports the Agent Skills format. The agent judges the text, and the
bundled script does the rest: reading the DOCX, asking the questions, checking the quotes and deciding.

```bash
mkdir -p ~/.claude/skills
cp -r skills/docx-rule-check ~/.claude/skills/
```

For Codex, copy it to `.agents/skills/` in your project. Then ask, for example: *"Does proposal.docx reveal any performance figure?"*. The skill needs Node.js 20 or
later, but no installation and no API key. `npm run build:skill` rebuilds its script from `lib/`.

We tried it with fresh agents that were not told about it. Claude Code and Codex both found the skill by themselves and
reported 8 violations out of 8 on the sample, without obeying the sentence that asks to ignore the rules. Claude Code
also found 15 out of 15 on 10 pages and 14 out of 14 on 20 pages. Claude Code *without* the skill found the same 15, and
faster: the skill does not detect more, it brings verified quotes, two readings and the same report every time.

## Tests

```bash
npm test              # unit tests, with a stand-in for Claude: free, no key needed
npm run typecheck
npm run test:long     # scores the saved answers of the long document test: free, no key needed
```

We planted 80 violations in three fictional documents of 10, 20 and 30 pages, and in the three joined into one of 60 pages, which
repeats 27 of them. Ten rules, three choices of models:

| First pass | Review | Found | False alarms | Cost |
|---|---|---|---|---|
| **Haiku 5.5** | **Opus 5.6** (default) | 80 | 3, all "to verify" | $1.39 |
| Opus 5.6 | Opus 5.6 | 80 | 0, after one fix | $4.34 |
| Haiku 5.5 | Haiku 5.5 | 80, three times out of three | 30 to 40, almost all "to verify" | $0.16 |

The default finds as much as Opus alone for a third of the price, and leaves a few more passages for a person to read. For the
fewest false alarms, set `CLAUDE_MODEL=claude-opus-5-6`. The 60 pages take a little under two minutes per rule. See
[tests/long/RESULTS.md](tests/long/RESULTS.md) for the method, the details, and why this is not "100 %".

`npm run benchmark` compares this check with one simple call to Claude. It calls the API and costs money. On our
246-block manual, with Opus, both found the 29 planted violations, and the full check cost about 4 times more. What the
extra steps buy is a guarantee that every block was judged and every quote exists, and fewer misses with a small model
(Haiku: 143 of 145 with one call, 145 of 145 with the full check).

## Limits

- **A verdict is still a judgement.** Clear cases were stable in our runs. Borderline ones, such as the 24 V supply of the
  sample, can be shown in one run and not in the next.
- **Not read:** images, charts and diagrams (the app says how many there are), text deleted with tracked changes, the numbers
  Word adds by itself, and the file properties, where Word stores the author's name. Deleted text stays in the file until the change is accepted, so accept the changes first.
- **English only**, for the documents and the rules.
- **No login and no spending limit.** The server listens on localhost. If you put it online, protect it: every visitor
  uses your API key.
- The file stays on your computer, but its text is sent to the Anthropic API.

## Project structure

```
app/        the page and the API route, which streams each step to the browser
lib/        the engine, shared by the app and the skill. Start with check.ts
skills/     the Agent Skill
tests/      unit tests, and the long document test in tests/long/
evals/      the benchmark against a simple call
design/     the design overview (PDF and its HTML source) and the interface mockup
ai-conversations/   the conversations with the AI tools used to build this project
```
