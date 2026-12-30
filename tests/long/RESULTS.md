# Long document test, 30 December 2026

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
  slightly longer document would have failed. The limit is now 64,000, with streaming.
- One run, on passages that the checker had already found in the separate documents. It measures the effect of length, not
  new kinds of violations.

## More on the first run

**Debatable passages:** 5 of 13 shown, all "to verify", none as a violation. **Lookalikes:** 26 of 27 left alone, including version 4.12.3.1, clause 10.2.4.1, "we cannot guarantee" and four weeks against twenty working days.

## What the second pass brought

All 53 passages were already found by the first pass. The reviewer judged 748 more blocks sent back by the signals and found nothing new. It ruled out two candidates, and did not stop the false alarm. For the address rule, 309 of 381 blocks were sent back: 42 % of the cost and 49 of the 64 seconds.

## Limits of this test

- **One or two runs per rule.** That is too few to measure how stable the answers are.
- **53 out of 53 is not 100 %.** Even if the passages were independent, a true miss rate of up to about 5.5 % would be compatible with this result.
- **Claude wrote the documents and Claude checked them.** The indirect passages may be the kind it finds easily, and they stand out from a neutral text. A real document chosen and marked by a person would be a harder and fairer test.
- Clean DOCX files made by a library: no tracked changes, text boxes, images, nested tables or scanned pages. English only, nothing over 30 pages.

Score the saved answers for free: `npm run test:long`. Call Claude again: `npm run test:long -- --out <empty folder>`
(about 4.50 $, stops before 6 $). Add `--fake` to test the script itself.
