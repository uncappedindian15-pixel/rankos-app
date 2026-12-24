# ICG CGCAT: PYQ sources and plan

Researched 2026-12-24. Status: **Official Model Paper made, hidden in the database; the owner publishes**. No question text or answers here (public repo).

## What exists

| Source | What it is | Use |
|---|---|---|
| Official GD model paper | 100 numbers, 91 distinct questions | Yes, as "Official Model Paper (not a PYQ)" |
| Official Technical model papers (Mechanical; Electrical & Electronics) | Q1-40 of each are the common subjects; Q41-100 are engineering | Common part only: 34 questions that are not in the GD paper (Mechanical 5, of which 2 need a missing figure; E&E 29) |
| Actual CGCAT papers | None found from the Coast Guard | - |
| "2022 paper" on testbook, freshersnow, pyqp, scribd | Copies of the GD model paper | Never label as PYQ 2022 |
| testbook "18 Sept 2025 memory-based" | Full paper is paid. 6 single questions were found on open pages; 5 of them have ids that date from 2020-21, before the exam (inferred from the id format) | Topic hint only. Do not copy |
| testbook "27 March 2022 Shift A", 45 questions | Mentioned on open pages; the paper itself was not opened | - |
| UPSC archive (upsc.gov.in) | Official CDS / NDA / CAPF papers; answer keys for recent sessions | Real PYQs of another exam, same basic subjects |

The official PDF links on joinindiancoastguard.cdac.in returned HTTP 500 from our tools; the papers were read from
the copies on files.freshersnow.com. Compare with the official PDF if the owner can download it.

## Decision of the owner (2026-12-24)

No actual paper exists, so upload the model paper under the name "Official Model Paper". The PYQ tab and its `PYQ` tag in the
app stay as they are for the other exams. No app code change.

## Official Model Paper (made 2026-12-24)

- Row: `icg-cgcat-official-model-paper`, category `PYQ`, `content_type` `pyq_full`, free, hidden. 100 questions, 4 x 25, +4/-1, 120 min.
- 84 questions are from the GD paper, 16 from the common part (and basic items) of the two Technical papers.
  Each question shows its source: `Official Model Paper` or `Official Model Paper (Technical)`.
- The original has no answer key. Every item was solved independently; solutions are our own, English + Hindi.
- Left out of the GD paper:
  - Q51-59: printed twice (the first copy is used).
  - Q18, Q68: no correct option as printed.
  - Q80, Q82, Q90: old news that is no longer true or useful as a current question.
  - Q95, Q96: the only answer source found was an exam-site key (95 C, 96 D); not confirmed elsewhere.
- Wording changed from the GD paper (original numbers), mostly so that only one answer is right:
  27, 29, 31, 35, 39, 44, 64, 66, 70, 76, 81, 85, 89, 92, 93, 98. In no. 89 option (d) was also replaced (SRBM could be defended).
  No. 48 had the letter (C) printed twice; the four values are unchanged. Small grammar and spelling fixes are not listed.
- Checked on 2026-12-24: all 100 questions, options, keys and the English and Hindi solutions were read after the upload.
- Not checked: the test was not run in the app; the text was read from a mirror copy, not from the Coast Guard site.

## Open

1. **Official Model Paper 2**: the unused Technical common items (vocabulary, spelling, analogies, unscrambling, blood relation, GK)
   are too few for a full paper. Make a short set only if the owner asks.
2. **CDS/NDA PYQ practice, by ICG section**: only if the owner agrees. Label `CDS <session> PYQ`, never `CGCAT PYQ`.
3. **After the exam (tentatively 16 Jan 2027)**: questions that students remember, as "Memory-based <date> (unofficial)".
   An item needs two separate reports.

Not planned: a "CGCAT 2025 PYQ" paper. There is no source we may use.
Rules: `content-engine/types/pyq.md`. Uploads stay hidden; the owner publishes.
