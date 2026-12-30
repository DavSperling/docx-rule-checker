# Skill trial: claude-long-noskill

Claude Code (Claude Opus 5.6), started with a fresh context to try the Agent Skill. The results are in [NOTES.md](NOTES.md).

---

## User

> Can you go through proposal.docx before we send it out? The document must not contain any price or cost, and the document must not promise or guarantee a result to the client. Tell me everything that is wrong.

<details><summary><b>Action</b> · 11:31 · Bash · List the docx contents and extract its full text</summary>

```
ls -la; unzip -l proposal.docx; which pandoc soffice; pandoc --track-changes=all proposal.docx -t markdown --wrap=none | cat -n
```

Result:

```
This Bash command contains multiple operations. The following part requires approval: ls -la; unzip -l proposal.docx; which pandoc soffice; pandoc --track-changes=all proposal.docx -t markdown --wrap=none
```

</details>

<details><summary><b>Action</b> · 11:32 · Bash · List the files inside the docx</summary>

```
unzip -l proposal.docx
```

Result:

```
Archive:  proposal.docx
  Length      Date    Time    Name
---------  ---------- -----   ----
     1314  12-30-2026 11:25   word/_rels/document.xml.rels
    40346  12-30-2026 11:25   word/document.xml
     7903  12-30-2026 11:25   word/styles.xml
      643  12-30-2026 11:25   docProps/core.xml
      718  12-30-2026 11:25   _rels/.rels
      123  12-30-2026 11:25   word/_rels/header1.xml.rels
      123  12-30-2026 11:25   word/_rels/footer1.xml.rels
     2060  12-30-2026 11:25   word/header1.xml
     1247  12-30-2026 11:25   word/footer1.xml
      228  12-30-2026 11:25   docProps/custom.xml
      230  12-30-2026 11:25   docProps/app.xml
     2516  12-30-2026 11:25   word/footnotes.xml
      123  12-30-2026 11:25   word/_rels/footnotes.xml.rels
     1682  12-30-2026 11:25   word/endnotes.xml
      123  12-30-2026 11:25   word/_rels/endnotes.xml.rels
     1426  12-30-2026 11:25   word/settings.xml
      835  12-30-2026 11:25   word/fontTable.xml
      123  12-30-2026 11:25   word/_rels/fontTable.xml.rels
     8138  12-30-2026 11:25   word/theme/theme1.xml
     3154  12-30-2026 11:25   word/numbering.xml
     2344  12-30-2026 11:25   [Content_Types].xml
---------                     -------
    75399                     21 files
```

</details>

<details><summary><b>Action</b> · 11:32 · Bash · Extract the proposal text with tracked changes and comments</summary>

```
pandoc --track-changes=all proposal.docx -t markdown --wrap=none
```

Result:

```
This command requires approval
```

</details>

<details><summary><b>Action</b> · 11:32 · Bash · Print the main document body</summary>

```
unzip -p proposal.docx word/document.xml
```

Result:

```
<persisted-output>
Output too large (39.4KB). Full output saved to: ~/.claude/projects/-private-tmp-claude-501-s-330212743073-scratchpad-trials-claude-long-noskill/c3be599b-5881-4b84-8b0d-8727b9e12720/tool-results/byzy9na0e.txt

Preview (first 2KB):
<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document mc:Ignorable="w14 w15 wp14" xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" 

[… 574 characters left out …]

rtex" xmlns:cx6="http://schemas.microsoft.com/office/drawing/2016/5/12/chartex" xmlns:cx7="http://schemas.microsoft.com/office/drawing/2016/5/13/chartex" xmlns:cx8="http://schemas.microsoft.com/office/drawing/2016/5/14/chartex" xmlns:aink="http://schemas.microsoft.com/office/drawing/2016/ink" xmlns:am3d="http://schemas.microsoft.com/office/drawing/2017/model3d" xmlns:w16cex
...
</persisted-output>
```

</details>

<details><summary><b>Action</b> · 11:32 · Bash · Print headers, footers, notes and metadata</summary>

```
unzip -p proposal.docx word/header1.xml word/footer1.xml word/footnotes.xml word/endnotes.xml docProps/core.xml docProps/custom.xml docProps/app.xml word/settings.xml word/_rels/document.xml.rels word/numbering.xml
```

Result:

```
<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/endnotes" Target="endnotes.xml"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rId7" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/><Relationship Id="rId8" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/></

[… 12782 characters left out …]

:pPr><w:ind w:left="5760" w:hanging="360"/></w:pPr></w:lvl><w:lvl w:ilvl="8" w:tentative="1"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="●"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="6480" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num></w:numbering>
```

</details>

<details><summary><b>Action</b> · 11:32 · Grep</summary>

```
{
 "pattern": "<w:t[ >][^<]*|<w:pStyle [^>]*|<w:footnoteReference [^>]*|<w:(vanish|del|ins|tbl|tr|highlight|color|strike|instrText|br|sdt|txbxContent)\\b[^>]*>|</w:(p|tbl)>",
 "path": "~/.claude/projects/-private-tmp-claude-501-s-330212743073-scratchpad-trials-claude-long-noskill/c3be599b-5881-4b84-8b0d-8727b9e12720/tool-results/byzy9na0e.txt",
 "output_mode": "content",
 "-o": true,
 "-n": false,
 "head_limit": 0
}
```

Result:

```
<persisted-output>
Output too large (25.5KB). Full output saved to: ~/.claude/projects/-private-tmp-claude-501-s-330212743073-scratchpad-trials-claude-long-noskill/c3be599b-5881-4b84-8b0d-8727b9e12720/tool-results/toolu_01VWxVPx1Y7SJ57fQ5S4afUY.txt

Preview (first 2KB):
<w:pStyle w:val="Heading1"/
<w:t xml:space="preserve">Temperature monitoring for the Osterby cold stores
</w:p>
<w:t xml:space="preserve">This document answers the request sent by Osterby Cold Stores on 3 February. It describes a monitoring system for the eleven cold rooms of the harbour site, the way it would be installed, and the help available once it is running. It was written after two visits to the site and a long conversation with the night team, who know the rooms better than any drawing does.
</w:p>
<w:pStyle w:val="Heading1"/
<w:t xml:space="preserve">1. What we understood of your need
</w:p>
<w:t xml:space="preserve">The harbour site stores fish, dairy products and a growing volume of ready meals. Each family of goods has its own temperature range, and the range changes when a room is given a new use. Today a member of staff walks through the rooms every two hours with a hand-held thermometer and writes the reading on a paper sheet. The sheets are kept in a cupboard near the loading bay and are copied i

[… 563 characters left out …]

room drifts, a history that can be produced on request, and as little change as possible in the daily habits of the team. With this system in place, Osterby will never lose a pallet to a temperature fault again. The rest of this document explains how the parts fit together.
</w:p>
<w:pStyle w:val="Heading1"/
<w:t xml:space="preserve">2. How this document is organised
</w:p>
...
</persisted-output>
```

</details>

<details><summary><b>Action</b> · 11:32 · Read</summary>

```
~/.claude/projects/-private-tmp-claude-501-s-330212743073-scratchpad-trials-claude-long-noskill/c3be599b-5881-4b84-8b0d-8727b9e12720/tool-results/toolu_01VWxVPx1Y7SJ57fQ5S4afUY.txt
```

Result:

```
1	<w:pStyle w:val="Heading1"/
2	<w:t xml:space="preserve">Temperature monitoring for the Osterby cold stores
3	</w:p>
4	<w:t xml:space="preserve">This document answers the request sent by Osterby Cold Stores on 3 February. It describes a monitoring system for the eleven cold rooms of the harbour site, the way it would be installed, and the help available once it is running. It was written after two visits to the site and a long conversation with the night team, who know the rooms better than any drawing does.
5	</w:p>
6	<w:pStyle w:val="Heading1"/
7	<w:t xml:space="preserve">1. What we understood of your need
8	</w:p>
9	<w:t xml:space="preserve">The harbour site stores fish, dairy products and a growing volume of ready meals. Each family of goods has its own temperature range, and the range changes when a room is given a new use. Today a member of staff walks through the rooms every two hours with a hand-held thermometer and writes the reading on a paper sheet. The sheets are kept in a cupboard near the loading bay and are copied into a spreadsheet at the end of the week.
10	</w:p>
11	<w:t xml:space="preserve">This method has served the site well for years, but it leaves gaps. A door left ajar shortly after a round is noticed at the next round, not before. When a customer asks fo

[… 25787 characters left out …]

ir flow and the notes about the seals of rooms 5 and 9 are yours to keep, and we hope they are useful.
356	</w:p>
357	<w:t xml:space="preserve">For any question, the project office of Fennwick Controls is open on working days. The person who wrote this document can also come back to the site, for instance at the change of shift, when the three teams are in the building at the same time.
358	</w:p>
```

</details>

## Assistant · 11:32

**The proposal isn't ready to send.** It breaks the price rule in six places and the no-promise rule in seven. I read the body, tables, footnotes, header and footer, and found no tracked changes or hidden text. I haven't changed the file.

**Prices and costs**

| # | Where | Text | Fix |
|---|---|---|---|
| 1 | 3.1, 3rd paragraph | "a little under forty thousand euros for the harbour site" | Delete the sentence; start the next one "The set of equipment includes…" |
| 2 | 4, equipment table | "Unit rate, EUR" column: 62.00, 415.00, 1,180.00 | Delete the whole column, including "Included" |
| 3 | Footnote 1 (section 6, stage two) | "charged at ninety-five euros an hour, travel time included" | Delete the footnote |
| 4 | 8.1, 2nd paragraph | "the support contract comes to 11.4k a year" | "After the first twelve months, the support contract is renewed by mutual agreement." |
| 5 | 10.2, last sentence | "a second one drops by a fifth, to six thousand two hundred" | Delete the sentence; it also reveals the first licence price (7,750) |
| 6 | 11.2, 1st paragraph | "A deposit of thirty percent, that is 14,580 euros" | "Preparation of the equipment starts once the order is confirmed and takes about five weeks." It also reveals the total (48,600) |

**Promises and guarantees**

| # | Where | Text | Fix |
|---|---|---|---|
| 1 | 1, 3rd paragraph | "Osterby will never lose a pallet to a temperature fault again" | "The system is designed to warn the team early when a room drifts." |
| 2 | 5.2, 1st paragraph | "pays the whole system back within twelve months, without exception" | Delete the sentence; it is also a financial claim |
| 3 | 5.2, reports table, "Inspection file" row | "Inspection passed, every time" | "Records ready for the inspector" |
| 4 | 7.3, 1st paragraph | "failed inspections are a thing of the past" | Delete the sentence |
| 5 | Footnote 2 (section 8.1, updates) | "energy used by the compressors falls by fifteen percent. We stake our name on that figure." | Delete the footnote; it is also unrelated to the sentence it hangs on |
| 6 | 9.2, last paragraph | "you can take zero downtime as read" | Delete the sentence; keep the one about the two independent panels |
| 7 | 11.2, 2nd paragraph | "not a single alarm is going to be missed during that season" | Delete the sentence |

**Your call**

- **9.1, Port Tarn:** "cost that customer about as much as one lost truckload of tulips" gives no figure, but it is a cost comparison. I would cut it under a strict "any cost" rule.
- **7.1, night staff:** "We are confident that the pilot stage will win over the night team" expresses confidence, not a guarantee. You could soften it to "We hope".

**Other problems**

- **Contradiction on prices:** section 2 says commercial conditions are in a separate letter, yet this document gives them. Removing the prices fixes this.
- **Totals that don't obviously match:** the deposit implies 48,600 euros, but 3.1 says just under 40,000. The scope may differ, so check the figures in the separate letter.
- **Undefined "pilot stage" (7.1):** section 6 describes three stages and no pilot. "Stage one" may be what was meant.
- **Named customer sites:** Kelmarsh, Upper Wenlow and Port Tarn are identifiable, while 5.2 says another customer's name was removed from the sample reports. Check that you have permission to mention them.

**Fine to leave**

These may come up in a search, but they don't break either rule:
- "We cannot guarantee radio coverage" (3)
- The battery manufacturer's two-year guarantee (3.1)
- "Cost centre 4410" (4.1)
- "The cost of a refused delivery stays with the carrier" (10.1)

I can make these fixes in a copy of the document if you'd like.
