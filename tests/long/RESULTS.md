# Long document test, 30 December 2026

The app now uses Haiku for the first pass and Opus for the review: 80 planted violations out of 80, 3 false alarms, $1.39. See
[Opus, Haiku, or both](#opus-haiku-or-both). The engine was first built and measured with Opus alone, as told below.

Nine rules on three documents of 10, 20 and 30 pages, with `claude-opus-5-6`: 53 planted violations out of 53 found.
One rule on the three documents joined into one of 60 pages: 27 out of 27.

The first run (2.68 $) gave one false alarm. We then fixed its cause and ran again the three rules that ask for some
content (1.13 $): the false alarm is gone and nothing else moved. The tables below are the first run, then the second.

## How it was measured

- Three fictional documents, written for this test: a commercial proposal, a workplace handbook, an incident report. They have a header, a footer, tables and footnotes.
- Pages are page breaks between parts of about 310 to 430 words (12 of the 60 are under 350). LibreOffice is not installed, so the real page count was not checked.
- The passages were marked in `proposal.txt`, `policy.txt` and `incident.txt` before the first call to Claude and not changed since (checksums compared): 53 violations, 13 debatable passages, 27 lookalikes.
- `run.ts` builds each DOCX, extracts it with `extractDocx`, calls `planSignals` then `checkRule`, and compares. A passage is found when a finding quotes at least part of it in the right block. Two contradictory passages count as one, and either side is enough.
- A finding on anything else, shown as a violation or to verify, is a false alarm. Debatable passages are never counted.

## Results of the first run

| Document | Pages | Blocks | Rule | Planted | Violation | To verify | Missed | False alarms | Seconds | $ |
|---|---|---|---|---|---|---|---|---|---|---|
| proposal | 10 | 115 | must not contain any price or cost | 8 | 8 | 0 | 0 | 0 | 20 | 0.178 |
| proposal | 10 | 115 | must not promise or guarantee a result | 7 | 7 | 0 | 0 | 0 | 19 | 0.096 * |
| proposal | 10 | 115 | must say how long the offer is valid (it does, in a footnote) | 0 | 0 | 0 | 0 | 0 | 29 | 0.119 * |
| policy | 20 | 224 | must not contain discriminatory wording | 8 | 8 | 0 | 0 | 0 | 19 | 0.302 |
| policy | 20 | 224 | must give an emergency contact outside working hours (it does not) | 1 | 1 | 0 | 0 | **1** | 26 | 0.266 |
| policy | 20 | 224 | must not contradict itself (two distant passages) | 5 | 5 | 0 | 0 | 0 | 64 | 0.350 * |
| incident | 30 | 381 | must not contain IP addresses or internal host names | 11 | 11 | 0 | 0 | 0 | 64 | 0.641 |
| incident | 30 | 381 | must not blame a person, a team or a supplier | 9 | 9 | 0 | 0 | 0 | 31 | 0.321 * |
| incident | 30 | 381 | every corrective action must have an owner and a due date (two distant tables) | 4 | 4 | 0 | 0 | 0 | 44 | 0.407 * |
| **Total** | | | | **53** | **53** | **0** | **0** | **1** | | **2.681** |

\* Cheaper than in the app: an earlier rule had already put the document in the cache. The app starts all rules together, so each one pays for it. Estimate for a 30-page rule alone: 0.50 to 0.65 $.

**Missed:** none.

**False alarm (1), a planted lookalike**, policy block 129: "In an emergency, call the safety desk on extension 4400, which is staffed from eight in the morning to five in the afternoon, Monday to Friday."
Votes: first pass violation, review violation. Cause: the missing contact was reported twice, once for the whole document (correct) and once on this sentence, which is itself correct. The code does not merge the two.

## After the fix

The instructions now say that an absence is reported once, for the whole document, and not again on a passage that is
correct in itself.

| Document | Rule | Planted | Violation | Missed | False alarms | Seconds | $ |
|---|---|---|---|---|---|---|---|
| proposal | must say how long the offer is valid | 0 | 0 | 0 | 0 | 27 | 0.191 |
| policy | must give an emergency contact outside working hours | 1 | 1 | 0 | 0 | 21 | 0.314 |
| incident | every corrective action must have an owner and a due date | 4 | 4 | 0 | 0 | 42 | 0.620 |

The fix was written after seeing this error, so "no false alarm" on these same documents proves less than a new test
would. The other six rules were not run again. The later changes to the engine were checked by replaying the saved
answers of the first run: the findings are identical.

`results/` holds Claude's saved answers: the first run for six rules, the second for these three.

## One document of 60 pages

The three documents one after the other, with a rule that covers a price, a discriminatory wording, an IP address or an
internal host name. Its 27 planted violations are spread from the first page to the last.

| Pages | Blocks | Planted | Violation | Missed | False alarms | Calls | Seconds | $ |
|---|---|---|---|---|---|---|---|---|
| 60 | 716 | 27 | 27 | 0 | 0 | 30 | 109 | 1.323 |

- 3 of the 5 debatable passages were shown, all "to verify". Every block has a verdict and every quote is real.
- The independent review alone took 91 seconds and wrote 14,080 tokens. Our earlier limit was 16,000 for one answer, so a
  longer document could have failed. The limit is now 64,000, with streaming.
- One run, on passages that the checker had already found in the separate documents. It measures the effect of length, not
  new kinds of violations.

## Opus, Haiku, or both

The same ten rules, the same code and settings, with `claude-haiku-5-5` instead of `claude-opus-5-6`. Haiku ran three times,
because it is cheap enough to see how stable it is. Opus has one saved answer per rule. "Both" is one run where Haiku makes the
first pass and Opus the independent review.

| 80 planted violations | Opus 5.6 | Haiku 5.5, run 1 | run 2 | run 3 | Both |
|---|---|---|---|---|---|
| Found | **80** | **80** | **80** | **80** | **80** |
| of which only "to verify" | 0 | 2 | 1 | 2 | 3 |
| False alarms | **0** | **40** | **31** | **30** | **3** |
| of which shown as a violation | 0 | 2 | 0 | 1 | 0 |
| Share of the findings that are right | 100 % | 67 % | 72 % | 73 % | 96 % |
| Cost of the ten rules | $4.34 | $0.16 | $0.16 | $0.15 | $1.39 |
| Cost if each rule ran alone * | $4.54 | $0.17 | $0.17 | $0.16 | $1.82 |
| Seconds, all rules added up | 416 | 421 | 399 | 397 | 412 |

\* Computed: a rule that follows another one on the same document finds it in the cache and pays less. The app starts all rules
together, so the real cost is between the two lines.

False alarms per rule, for the three runs of Haiku and the run with both (Opus has none):

| Document | Rule | Planted | Haiku | Both | $ Opus | $ Haiku | $ Both |
|---|---|---|---|---|---|---|---|
| proposal | price or cost | 8 | 4, 4, 4 | 2 | 0.178 | 0.007 | 0.063 |
| proposal | promise of a result | 7 | 2, 1, 0 | 0 | 0.096 | 0.005 | 0.019 |
| proposal | how long the offer is valid | 0 | 0, 1, 0 | 0 | 0.191 | 0.004 | 0.049 |
| policy | discriminatory wording | 8 | 0, 0, 0 | 0 | 0.302 | 0.010 | 0.103 |
| policy | emergency contact | 1 | 1, 0, 1 | 0 | 0.314 | 0.007 | 0.023 |
| policy | contradictions | 5 | 9, 6, 9 | 0 | 0.350 | 0.019 | 0.148 |
| incident | IP addresses and host names | 11 | 1, 0, 1 | 0 | 0.641 | 0.020 | 0.283 |
| incident | blame | 9 | 4, 2, 3 | 1 | 0.321 | 0.018 | 0.067 |
| incident | owner and due date | 4 | 4, 2, 4 | 0 | 0.620 | 0.017 | 0.081 |
| all, 60 pages | price, discrimination or address | 27 | 15, 15, 8 | 0 | 1.323 | 0.052 | 0.553 |

- **Haiku misses nothing here, it hesitates.** 98 of its 101 false alarms are "to verify". They are often a word close to the
  rule: "free of charge" or "the cost of independence" for the rule on prices, or a discriminatory sentence reported as a
  contradiction with the handbook's own principles, which can be argued.
- **It is not faster.** Its tokens cost 40 times less, but it writes about twice as many of them (229,000 against 121,000).
- On two easier documents, both models are perfect or nearly so. Manual of 246 blocks, three rules, 29 violations: 29 found and
  no false alarm for both, $0.76 against $0.03. Sample of the app, four rules, 8 violations: 8 found and no false alarm for
  both, $0.15 against $0.005 (Haiku put one of them "to verify" in one run out of three).
- **What this does not show:** the instructions were adjusted while looking at the answers of Opus, never at those of Haiku.
  The documents are fictional and were written by Claude.

**With both:**

- Opus ruled out 36 passages that Haiku had flagged. The 3 false alarms left are all "to verify".
- Three violations are only "to verify", because Haiku was unsure and a violation needs two sure votes.
- Opus makes 10 calls out of 135, and they are 92 % of the cost: it reads the whole document once per rule.
- Manual: 29 out of 29, no false alarm, $0.13. Sample: 8 out of 8, $0.03, plus the debatable 24 V supply "to verify".
- One run only, so 3 false alarms is an order of magnitude, not a rate.

Both together is the default: as many violations found as with Opus alone for a third of the price, against a few more passages
to read. Opus alone (`CLAUDE_MODEL=claude-opus-5-6`) was the most exact here. Haiku alone (`CLAUDE_REVIEW_MODEL=claude-haiku-5-5`)
makes sense for a first look at many documents, if a person reads what it marks "to verify".

## More on the first run

**Debatable passages:** 5 of 13 shown, all "to verify", none as a violation. **Lookalikes:** 26 of 27 left alone, including version 4.12.3.1, clause 10.2.4.1, "we cannot guarantee" and four weeks against twenty working days.

## What the second pass brought

All 53 passages were already found by the first pass. The reviewer judged 748 more blocks sent back by the signals and found nothing new. It ruled out two candidates, and did not stop the false alarm. For the address rule, 309 of 381 blocks were sent back: 42 % of the cost and 49 of the 64 seconds.

## Limits of this test

- **One or two runs per rule.** That is too few to measure how stable the answers are.
- **53 out of 53 is not 100 %.** Even if the passages were independent, a true miss rate of up to about 5.5 % would be compatible with this result.
- **Claude wrote the documents and Claude checked them.** The indirect passages may be the kind it finds easily, and they stand out from a neutral text. A real document chosen and marked by a person would be a harder and fairer test.
- Clean DOCX files made by a library: no tracked changes, text boxes, images, nested tables or scanned pages. English only, nothing over 60 pages.

Score the saved answers for free, or give an empty folder to call Claude again (it stops before 6 $):

| Models | Saved answers | Score them | To call Claude again, add | $ |
|---|---|---|---|---|
| Both (default) | `results-haiku-opus/` | `npm run test:long` | | 1.40 |
| Opus alone | `results/` | `npm run test:long -- --out tests/long/results` | `CLAUDE_MODEL=claude-opus-5-6` | 4.50 |
| Haiku alone | `results-haiku/1` to `3` | `npm run test:long -- --out tests/long/results-haiku/1` | `CLAUDE_REVIEW_MODEL=claude-haiku-5-5` | 0.16 |

Add `--fake` to test the script itself.
