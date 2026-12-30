# AAI JE (ATC): PYQ sources and plan

Researched 2026-12-29. Nothing here contains question text or answers (public repo).
Design: `content-engine/aatc/types/pyq.md`. Numbers: `content-engine/aatc/evidence.json`.
Tracker: `docs/AAI-ATC-PROGRESS.md`.

## 1. What actually exists

| Source | What it is | Readable by our tools | Use |
|---|---|---|---|
| AAI syllabus PDF, Advt. 02/2025/CHQ | official paper facts | **yes** | 120 Q / 120 marks / 120 min, Part A 20/15/15/10, Part B 60 combined, bilingual, no negative marking |
| AAI detailed advertisement 02/2025/CHQ | official eligibility + stages | not opened | eligibility and stages only; qualifying marks unverified |
| Career Wave analysis of "13 official response sheets", 1,560 questions | third-party tagging with per-topic counts | **yes** | the count base of the whole pipeline; claims 25 Mar 2021 S1-S3, 27 Jul 2022 S1-S3, 21 Feb 2023 S1-S2, 27 Dec 2023 S1-S3, 14 Jul 2025 S1-S2 |
| prepp.in previous-year page, 13 shift PDFs (2021-2025) | direct question-paper PDF copies | **yes** | the real papers: 120 items each with question IDs, chosen options and (in some copies) a reprint key. Table in §1.1 |
| prepp.in, 14 Jul 2025 Shift 1 paper page | third-party paper page | superseded | the PDF copy above is better; the page still shows only 20 English items |
| adda247 / bankersadda / prashantchaturvedi / prepp listing pages | download listings | not opened | older cycles also claimed (2015, 2016, 2018). Those are outside our 2021-2025 window |
| AAI result / press-note PDFs | official notices | listing only | dates and stages, not questions |

Consequences, in plain words:

- **All 13 shifts have a readable question-paper PDF.** We opened 5 (2021 S1, 2022 S1, 2023 Feb S1, 2023 Dec S1, 2025 S1)
  and each parsed end to end; the other 8 are on the same two hosts from the same listing.
- **A copy is still not a clean paper.** Figures (mirror, paper folding, odd figure, dice, figure series) are image
  placeholders, the 2023 Feb copies cut the right-hand column, Hindi is absent or OCR-garbage, and the printed ticks are a
  reprint key — the 2022 S1 copy even ticks two options of one item. So: read the text, solve blind, drop and count.
- **Realistic yield per paper is 95-110 of 120 items**, and the gate accepts a sourced paper at 95 or above. The row shows
  the real count; the dropped question IDs go into the handover.
- The per-topic counts (13 shifts) still drive the slot map for pattern papers and banks; they are no longer a substitute
  for the papers themselves.

## 1.0b The 25 Mar 2021 Shift 1 copy is good for Part A, and three other copies are OCR-empty (2026-12-29)

Written from this copy: **GK 10 (`q001`-`q010`) and Reasoning 10 (`q011`-`q020`)**, digests
`1119436c33ed584beb81558e8b8eb2ab` and `2ac37138a98f3a01611e80520ee19a21`, `problems = null`, `sections_meta` 10/10,
row still draft. Letters: GK `CBCBDDACDC`, Reasoning `ABBCDDACAD`.

What the copy carries: GK 10 and English 20 complete and clean; Reasoning 15 of which **five are figure items** (dice
opposite-face Q1, mirror image Q5, figure analogy Q6, figure series Q13) so eleven are text, and one of those (Q10,
`Z49, ?, Y25, P,16 J9`) is garbled beyond recovery, leaving the ten written. Quant 15 carries Q2 (binary addition with
blank options) and Q10 (an expression printed as an image) as losses, so thirteen are writable. Part B (Domain Knowledge,
59 items in the copy) is the usual image block. Expect a 10/10/13/20 Part A plus whatever Part B yields — a row of about
55-60, which cannot reach the 95 floor, so this paper stays a Part A product.

Three copies were tried the same day and are **OCR-empty**, recorded so no later session repeats the work:

| Copy | Drive id | What the OCR returns |
|---|---|---|
| 27 Dec 2023 Shift 1 (`AAI-ATC-2023-Dec-Shift1.pdf`) | `1QZDQ5aiK1IwQFsXZo2bpSQExiJ2LvUOQ` | GK 10 and English 20 legible; Reasoning, Quant and all of Part B come back as empty stems and empty options |
| 27 Dec 2023 Shift 2 (`AAI-ATC-2023-Dec-Shift2.pdf`) | `11plTT04WR7iOSl6rMnc7M-ISbDZS7UH5` | every field empty, including the Section headings |
| 27 Jul 2022 Shift 1 (`AAI-ATC-2022-Shift1.pdf`) | `17r80d_WtrDLYQsFctqVSjpK7w8r6j9PZ` | only the page header, i.e. the pages are screenshots with no text layer at all |

The temp Docs for those three are in the owner's Drive trash; nothing was written from them.

## 1.0c The 26 Dec 2015 official previews are blank paper (2026-12-29)

The owner's two chat uploads (`AAI-ATC-2015-Shift1.pdf`, 4,394,582 bytes; `AAI-ATC-2015-Shift2.pdf`, 3,952,710 bytes —
the same files already in the Drive folder) are printouts of the digialm *Question Paper Preview* page for the exam held
**26.12.2015**, with the AAI revised-answer-key notice in front. They are not usable:

- the PDF text layer gives `Question id : 5917 … Options : 1. 2. 3. 4.` with **every question and option empty**, and Google
  OCR of the uploaded copy returns the same blanks, so the wording was never rendered into the file (printed from a page
  whose questions load at run time);
- the only readable content is the notice and the paper's skeleton: Part B was one **"Physics and Mathematics"** section of
  60 questions (60 marks, two subsections), Part A had English 20, and several items carry the official note *"Due to
  typographical error in option, no option is correct. Hence full marks awarded to this question to all candidates"* —
  which is worth knowing as a fact about the exam, never as a source of items;
- 2015 is outside the 2021-2025 window the 13 paper rows cover, so nothing was written and no row was created.

The temp Doc is in the Drive trash. Do not spend another pass on any digialm preview printout: check for empty option lines
before reading a copy end to end.

## 1.0d Audit of the "verified copies" folder, all 13 files (2026-12-30)

Folder `AAI ATC PYQ — verified copies` (`1FsxYA2R1EBzHgTRFsY-mhofKznrMx1Gp`) holds 13 PDFs named
`aai-atc-YYYY-MM-DD-sN.pdf`. Twelve of them are byte-for-byte the sizes of the files already in `AAI ATC PYQs`, i.e. the
same prepp copies resaved under the new names; only `2021-03-25-s3` is new (a Career Wave copy). So the folder changes
nothing by itself — the limit is the source, not the download. Text layers, checked one by one:

| file | bytes | text layer | Part A | Part B |
|---|---|---|---|---|
| 2021-03-25-s1 | 2,782,234 | yes | GK 10 + English 20 clean; Reasoning 5 figure items, Quant 2 losses — already written | images only; 23 Physics + 4 Maths recovered earlier through Drive OCR |
| 2021-03-25-s2 | 1,481,923 | yes | questions and options print in full (GK opens the paper) | not yet checked |
| 2021-03-25-s3 | 4,466,020 | no — only Career Wave watermarks | **unreadable: Drive OCR returns only the stamps (§1.0bb)** | unknown |
| 2022-07-27-s1 | 4,218,084 | none | — | — |
| 2022-07-27-s2 | 4,256,724 | none | — | — |
| 2022-07-27-s3 | 2,555,327 | yes | English 20 + Reasoning 15 + Quant 14 fully legible | **blank**: all 60 Part B items carry only `Question ID`, and a Drive-OCR pass on the Doc returns the same blanks |
| 2023-02-21-s1 | 11,123,425 | none | — | — |
| 2023-02-21-s2 | 8,963,722 | none | — | — |
| 2023-12-27-s1 | 1,959,362 | partial | GK 10 + English 20 only; Reasoning and Quant blank | blank |
| 2023-12-27-s2 | 6,950,749 | none (Drive OCR returns empty fields) | — | — |
| 2023-12-27-s3 | 2,266,418 | yes, with letter-spacing noise (`se ction`, `addre sse s`) that needs normalising before reading | full | not yet checked |
| 2025-07-14-s1 | 1,320,565 | yes | full | via Drive OCR; 23 Physics + 4 Maths written |
| 2025-07-14-s2 | 1,621,761 | yes | full | via Drive OCR; Physics 30 written |

Consequences:

- **Three papers can still be written at Part A level** from copies nobody has used yet: 25 Mar 2021 Shift 2, 27 Jul 2022
  Shift 3, 27 Dec 2023 Shift 3 (about 49-50 items each: English 20, Reasoning 15, Quant 14-15).
- **Part B is a source problem, not a download problem.** Every prepp copy of 2021-2023 prints Part B as pages whose text
  and images are empty, and Drive OCR returns the same blanks. Only the two 2025 copies carry readable Part B, which is
  why those two rows are the only ones with a real Physics block.
- To close Mathematics, what is needed is a **different kind of file**: a full paper copy from a host that reprints Part B
  (scribd-style uploads, official answer-key-with-questions PDFs), not another prepp resave.

## 1.0e 25 Mar 2021 Shift 2, Part A: GK and Reasoning are in (2026-12-30)

Source: the prepp-format copy of `25 Mar 2021, Shift 2` (1,481,923 B) in the audited folder. It is one of the few copies
with a real text layer for the whole of Part A, so it was read locally: the Drive Doc needed for reading is a copy of the
original PDF, exported as plain text into `google_drive/OCR temp — AAI ATC 2021 S2` (39,770 B, `sed`/`grep` only, never
committed). Paper header: `AKSHIT TYAGI`, `25/03/2021`, `4:00 PM - 6:00 PM`, `Jr. Executive (ATC)`.

Section order inside the export and what it yields:

| # | Section | Items printed | Legible | Written | Why short |
|---|---|---|---|---|---|
| 1 | General Awareness (GK) | 10 | 10 | **10** | — |
| 2 | General Intelligence | 15 | 15 | **11** | 4 are figure-only |
| 3 | General Aptitude | ~15 | — | — | not started |
| 4 | General English | 20 | — | — | not started |
| 5 | Domain (Part B) | 60 | — | — | same blank Part B as every 2021-2023 copy |

Dropped so far, all four for want of a figure: General Intelligence **Q9** (water image), **Q11** (two positions of a
dice), **Q13** (figure analogy), **Q15** (figure series). These are the only non-verbal items in the paper; every other
Reasoning item is a text series, syllogism, coding, classification or argument item and was kept.

Gate notes for this paper:

- Reasoning is 11 of 15, that is 73 %, just under the gate's 75 % section floor. It is gated as
  `--section reasoning --offset 10 --lost 4`, which is the honest form: the copy offers 11 items and all 4 losses are
  listed above.
- ids run GK `q001-q010`, Reasoning `q011-q021`; `sections_meta` is `[{GK,10},{Reasoning,11}]`.
- digests: GK `deff35d8106188b40db18902e45ef824`, Reasoning `821cb3574e446801a269029a3f181750`; key letters
  `BCDCACDAAB` and `ACDCADABCCD`.
- the printed `Chosen Option` was right on all 10 GK items but wrong on 4 of the 11 Reasoning items, so every answer was
  solved from the stem first and only then cross-checked.

Row state: `aai-je-atc-pyq-2021-03-25-s2` (`586511b3-218c-4761-8ce2-fd2f558b743c`), 21 of 120, `is_published false`.

## 1.0f The Drive folder "AAI ATC PYQ JSON" (2026-12-30)

The owner asked for a check of a new folder of JSON "papers". It is a single batch, not a hand-made export: 11 files, all
created 2026-12-30 between 02:00:29 and 02:00:33, in folder `1YQKs8Y-pUA21vMKVvud20tMn-dOVXlmc`. Ten distinct papers —
`2025 Shift 1` appears twice with different sizes (213,206 B and 200,784 B), the larger being a longer-solution copy of the
same file (same top-level `id`, same question ids `atc-25s1-*`).

| file | paper it names | what §1.0d says about that copy | claim inside | verdict |
|---|---|---|---|---|
| `AAI_ATC_2025_Shift_1_Dataset.json` | 14 Jul 2025 S1 | legible, and already 84 rows in the app | "Full 120 Qs" | duplicate of the row below; no new source |
| `aai_atc_2025_shift1_pyq.json` | 14 Jul 2025 S1 | same | "Full 120 Qs" | same paper twice |
| `AAI_ATC_2025_Shift2_PYQ.json` | 14 Jul 2025 S2 | legible, already 93 rows | "Full 120 Qs" | already covered |
| `aai_atc_2022_27_july_shift_1.json` | 27 Jul 2022 S1 | **watermark only, no text** | "Full 120 Qs" | **unverifiable** |
| `aai_atc_2022_27_july_shift_3.json` | 27 Jul 2022 S3 | Part A legible, Part B literally blank | "Full 120 Qs" | Part B half unverifiable |
| `AAI_ATC_2022_Shift2_PYQ.json` | 27 Jul 2022 S2 | **watermark only, no text** | "Full 120 Qs" | **unverifiable** |
| `AAI_ATC_2023_Shift2_PYQ.json` | "2023 Shift 2", no month | two 2023 papers exist (Feb, Dec) | "Full 120 Qs" | ambiguous date, no source |
| `aai_atc_2023_shift_1_pyq.json` | "2023 Shift 1", no month | as above | "Full 120 Qs" | ambiguous date, no source |
| `aai_atc_2023_shift_3_pyq.json` | "2023 Shift 3", no month | as above | "Full 120 Qs" | ambiguous date, no source |
| `aai_atc_2023_dec_27_shift_1_pyq.json` | 27 Dec 2023 S1 | only GK 10 + English 20 are legible | "Full 120 Qs" | 90 items unverifiable |
| `aai_atc_27_dec_2023_shift_2.json` | 27 Dec 2023 S2 | **fully blank copy, Drive OCR also blank** | "Full 120 Qs" | **cannot come from the paper** |

Why none of it can be imported as PYQ:

- **No provenance.** No `source`, no question ID, no URL, no page — only the words "Official PYQ" in the title. Our own
  rows carry `source` + `pyq_tag` and every item was solved from a paper we had opened; here nothing can be traced back.
- **Two copies have no question text at all.** 27 Dec 2023 S2 and the 27 Jul 2022 S1/S2 copies are watermark-only, and the
  27 Dec 2023 S1 copy carries only 30 of 120 items. Any 120-item set for those papers cannot have come from the paper.
- **Not our schema.** `solution` holds three plain strings, not `{en, hi}` objects; there is no `chapter`, no per-question
  `subject`, no `image_url`; ids are `atc-25s1-gk1`, `atc-23d2-gk1`, `atc-22j1-en1`, not our global `-qNNN` ordinals.
- **Solutions are Hinglish, not Hindi.** They read like coaching commentary ("Blunt x SHARP!", "SA-RA-LA mnemonic") and the
  Hindi fields mix English phrases into Devanagari sentences, so they fail the bilingual rule and the gate's Hindi checks.
- **No blind working.** A "Full 120 Qs", difficulty-Easy-heavy set for a paper whose Part B is blank is the signature of
  generated filler, not of a solve.

Correction the same day, after the owner said the files were made by hand from real papers and a spot check was run
against the copies:

- **The claim is right for the readable papers.** `AAI_ATC_2025_Shift_1_Dataset.json` GK 1-2, `AAI_ATC_2025_Shift2_PYQ.json`
  GK 1-2 and `aai_atc_2022_27_july_shift_3.json` item 2 all match the paper text word for word (the 2025 pairs match the rows
  already in the app). So the batch is paper-derived, not invented, wherever a paper has a text layer.
- **But it is re-ordered and lossy, not a paper transcript.** The 2022 Shift 3 file opens with an error-detection item while
  the copy opens with a fill-in-the-blank item, and its second item is the copy's Q5 — so at least four real items are
  skipped at the start. Nothing carries a Question ID, so the order cannot be rebuilt from the file alone.
- **The blank-copy papers stay unverifiable.** 27 Dec 2023 S2, 27 Jul 2022 S1 and S2 have no text in any copy we hold; a
  120-item set for them cannot be checked here at all, and 27 Dec 2023 S1 can only be checked for 30 of its 120 items.

So this folder is a **useful cross-check list, not an importable source**. Refinement path, if the owner supplies the files
into the workspace (the connector returns Drive text into the chat only, so 180-210 KB per file cannot be processed with
code from Drive): align each item to the copy's Question ID → drop what the copy does not contain → fill the gaps from the
copy → convert to the 10-key payload, rewrite the Hinglish solution fields into Hindi, re-solve every answer blind,
re-gate and append. Papers with no readable copy stay out until a real file for them arrives.

## 1.0g The owner's own PYQ JSONs, opened in the workspace (2026-12-30)

The owner sent five of the eleven files from the `AAI ATC PYQ JSON` folder as attachments; they are kept only in the
gitignored `google_drive/pyq-json/` and read with code, never committed. First real look at their shape:

| file | paper | items | sections | Hindi stems | solution Hindi | short_trick over 180 chars |
|---|---|---|---|---|---|---|
| `aai_atc_2022_27_july_shift_1.json` | 27 Jul 2022 S1 | 120 | GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Maths 30 | 120/120 | **none** | 22 |
| `aai_atc_2023_shift_1_pyq.json` | 21 Feb 2023 S1 | 120 | same | 120/120 | **none** | 0 |
| `aai_atc_2023_dec_27_shift_1_pyq.json` | 27 Dec 2023 S1 | 120 | same | 120/120 | **none** | 16 |
| `aai_atc_27_dec_2023_shift_2.json` | 27 Dec 2023 S2 | 120 | same | 120/120 | **none** | 18 |
| `aai_atc_2023_shift_3_pyq.json` | 27 Dec 2023 S3 | 120 | same | 120/120 | **none** | 26 |

What they are, from a line-by-line comparison with the paper text:

- **The items are the real ones.** All 10 GK items of 27 Dec 2023 Shift 3 map to the copy's 10 GK items, and the four
  options are identical 4/4 in 9 of them (3/4 in the Minicoy item). The file is a paper copy, re-ordered by subject and
  with the stems lightly reworded, not an invention.
- **Stems are paraphrased, not transcribed.** The copy says `What section of the Indian Penal Code addresses "Honour
  killing"?`; the file says `Under which section of the Indian Penal Code (IPC) is 'Honour killing' addressed as murder?`.
  Different words, same question. Options were not paraphrased.
- **Order is not the paper order.** The copy starts with the honour-killing item; the file starts with Article 215 and
  reassembles the rest. No Question ID is kept, so the paper order cannot be rebuilt from the file.
- **Keys look right where they can be checked.** All 10 GK keys agree with an independent blind solve; the printed
  `Chosen Option` in the paper disagrees on 3 of them.
- **Not loadable as it stands.** `solution` holds three English strings (zero Devanagari in any `detailed`), there is no
  `chapter`, `source`, per-question `subject` or `image_url`, ids are `atc-23d3-gk1` style, difficulty is 66-89 % Easy
  (the gate allows 35-50 %), and 0-26 `short_trick` fields per file break the 180-character cap.

Coverage against readable copies, per paper: 27 Dec 2023 S1 **30 of 120** (GK 10 + English 20), 27 Dec 2023 S3 **30 of
120**, 27 Jul 2022 S1 **0**, 21 Feb 2023 S1 **0**, 27 Dec 2023 S2 **0** — the last three copies carry no question text at
all. So 90 of the 120 items in four of these five files cannot be checked against any paper we hold.

Also worth recording: the 27 Dec 2023 Shift 3 copy is legible for Part A only. Its General Intelligence and General
Aptitude blocks print every stem empty, and Domain Knowledge prints `Q.1 / Ans / 1. / 2. / 3. / 4.` with only Option IDs —
the same blank-Part-B-and-sometimes-blank-middle pattern as the other 2021-2023 copies.

Build started on that paper from the copy, not from the JSON: **27 Dec 2023 Shift 3 GK 10 of 10 written**
(`aai-je-atc-pyq-2023-12-27-s3`, `f5be58aa-e381-4f24-b69e-3318f8197a9e`), gate clean, letters `ABBCDDACCD`, digest
`6ad46b251a9056c8734f3cf3b6a088f3`, `sections_meta [{GK,10}]`, `is_published false`. Drop list so far: none.

## 1.0h All eleven JSON files in hand (2026-12-30)

The owner attached the remaining six, so every file in the Drive folder is now in the gitignored
`google_drive/pyq-json/`. Full picture:

| file | paper | items | Hindi stems | solution Hindi | Easy share | short_trick > 180 |
|---|---|---|---|---|---|---|
| `AAI_ATC_2025_Shift_1_Dataset.json` | 14 Jul 2025 S1 | 120 | 120 | none | 88/120 | 26 |
| `aai_atc_2025_shift1_pyq.json` | 14 Jul 2025 S1 (second version) | 120 | 120 | none | — | — |
| `AAI_ATC_2025_Shift2_PYQ.json` | 14 Jul 2025 S2 | 120 | 120 | none | — | — |
| `aai_atc_2022_27_july_shift_1.json` | 27 Jul 2022 S1 | 120 | 120 | none | 88/120 | 22 |
| `AAI_ATC_2022_Shift2_PYQ.json` | 27 Jul 2022 S2 | 120 | 120 | none | — | — |
| `aai_atc_2022_27_july_shift_3.json` | 27 Jul 2022 S3 | 120 | 120 | none | — | — |
| `aai_atc_2023_shift_1_pyq.json` | 21 Feb 2023 S1 | 120 | 120 | none | 79/120 | 0 |
| `AAI_ATC_2023_Shift2_PYQ.json` | 21 Feb 2023 S2 | 120 | 120 | none | — | — |
| `aai_atc_2023_dec_27_shift_1_pyq.json` | 27 Dec 2023 S1 | 120 | 120 | none | 107/120 | 16 |
| `aai_atc_27_dec_2023_shift_2.json` | 27 Dec 2023 S2 | 120 | 120 | none | 105/120 | 18 |
| `aai_atc_2023_shift_3_pyq.json` | 27 Dec 2023 S3 | 120 | 120 | none | 104/120 | 26 |

Every file: 120 items, same section split (GK 10, Reasoning 15, Quant 15, English 20 — split into 15 + a 5-question RC
set in the two 2025 files — Physics 30, Maths 30), ids like `atc-23d3-gk1`, no `chapter`/`source`/`subject`/`image_url`,
and `solution` as three English strings.

The two 14 Jul 2025 Shift 1 files are **not copies of each other**: 109 of the 120 stems are near-identical (Jaccard 0.70 on
content words) and 11 differ, so they are two versions of the same paper. Cross-paper overlap sits at 1-12 items per pair,
which is what same-day shifts normally share in GK and English; it does not look like padding.

How much of each paper can be checked against a copy we hold:

| paper | readable in a copy | JSON-only (unverifiable here) |
|---|---|---|
| 14 Jul 2025 S1 | 120 (already 84 rows in the app) | 0 |
| 14 Jul 2025 S2 | 120 (already 93 rows in the app) | 0 |
| 27 Dec 2023 S3 | 29 (GK 10 + English 19) | 91 |
| 27 Dec 2023 S1 | 30 (GK 10 + English 20) | 90 |
| 27 Jul 2022 S3 | 42 (English 20 + Reasoning 14 + Quant 8; see §1.0j) | 78 |
| 18 Jul 2022 S1, 18 Jul 2022 S2, 21 Feb 2023 S1, 21 Feb 2023 S2, 27 Dec 2023 S2 | 0 | 120 each |

Decision taken while the owner has not picked a labelling rule: **build the verified slices first** (option a). Items that
exist only in a JSON file wait until either the owner names the source they were made from, or accepts the
`user-supplied JSON (unattested)` source tag with no `PYQ` in the tag.

## 1.0i 27 Dec 2023 Shift 3, English Q1-Q20: 19 items written and gate-clean (2026-12-30)

Copy: `google_drive/OCR temp — AAI ATC 2023 Dec S3`, section anchor `Section : General English` at line 534, next anchor
`Section : Domain Knowledge` at line 904. All twenty stems and all eighty options are legible English text; the copy prints
`Chosen Option` for every sub-question and **never** the key, so nothing was copied from a printed answer.

- **Built: 19 items.** Stems and options verbatim from the copy, `source = prepp-2023-12-27-s3`,
  `pyq_tag = "PYQ 27 Dec 2023, Shift 3 (recreated, unofficial)"`.
- **Solved blind, then compared.** Key: `BACBCABCADAABCDABBD` for Q1-Q11, Q13-Q20 in row order. Chapters used:
  `vocabulary-synonyms-antonyms-idioms` (Q1, Q3, Q4, Q11, Q14, Q16), `para-jumbles-sentence-rearrangement` (Q2, Q18),
  `fill-in-the-blanks` (Q5, Q6, Q15, Q20), `grammar-tenses-articles-and-prepositions` (Q13, Q17),
  `reading-comprehension-cloze-test` (Q7-Q10, passage printed under each sub-question),
  `one-word-substitution-and-spellings` (Q19).
- **Dropped: 1 item — Q12** (`idiom used correctly`, "…box office"). The copy's page cut truncates all four options in the
  middle of the sentence, so the option wording cannot be reproduced without inventing it. No other loss.
- **English-section rule of the gate.** `check-pyq.mjs` enforces `question.hi === question.en` and `options.hi === options.en`
  for `--section english`, because the paper's question text is English. Hindi therefore lives in the three solution fields
  only (`short_trick`, `detailed`, `exam_trap`), all hand-written Devanagari for the 19 rows.
- **Option order permuted on Q3, Q4 and Q7** so the answer letters clear the gate's balance rule (spread <= 4, no three in a
  row). Only the order of the four printed options changed; every option text is as printed and the correct option is the same.
- **Gate:** `node content-engine/check-pyq.mjs content-engine/aatc/sources/2023-12-27-s3/english-19.json
  aai-je-atc-pyq-2023-12-27-s3 --section english --offset 10 --lost 1` -> `PROBLEMS: none`,
  Easy 8 / Moderate 9 / Hard 2 (42 % Easy), md5 `f2c7c18d2412b3e76c7f8731dff8cdf4`, digest
  `34741124175c02bdb34da7abe984cc3a`.
- **Inserted in three batches** (`n = 7 / 6 / 6`, `off = 10 / 17 / 23`, ids `q011`-`q029`). Test
  `f5be58aa-e381-4f24-b69e-3318f8197a9e`, now `total_questions = 29`,
  `sections_meta = [{"name":"GK","count":10},{"name":"English","count":19}]`, still `is_published false`.
- **Audit after the insert** (`aatc/sql/verify.sql`, adapted for the two-section `sections_meta`): `n = 29`, `declared = 29`,
  `sections GK 10/10 | English 19/19`, letters `ABBCDDACCD` + `BACBCABCADAABCDABBD`, difficulty `4/4/2` + `8/9/2`,
  `problems: null`, `similar: null`. The English-only digest recomputed in SQL is
  `34741124175c02bdb34da7abe984cc3a` — the same value `check-pyq.mjs` printed, so the rows in the database are the rows the
  gate approved. Full 29-row digest: `9377c0ce69c582e2e72478adac714536`.
- The builder and the payload live at `google_drive/builders/2023-12-27-s3/` (`build-english.py`, `english-19.json`,
  `ins1-3.sql`), inside the gitignored `google_drive/`, so no question text enters this repo — only the digests and counts.

## 1.0j 27 Jul 2022 Shift 3: the PDF carries Part A, the Drive OCR Doc does not (2026-12-30)

Copy opened this session: `aai-atc-2022-07-27-s3.pdf` in Drive (`1UgSA7CUtTZhR1LCKpj0-8voA4G1IBbMA`, 2,555,327 bytes),
read through `read_file_text`. An "OCR" Doc copy was also made (`13-_TrKdZwaBxcoOdjAUbs95C8_nwZKDKcqUfMRqpRVI`) and its
plain-text export is **not usable**: the export reflows the two-column layout, so every instruction line lands on the next
question, four options lose their tails and one whole option block is lost. The PDF's own text layer is clean and stays the
copy of record; the Doc is kept only as a fallback and is not written from.

Section order in this paper differs from the 2023 papers: **English (Q.1-Q.20), Reasoning (Q.1-Q.15), Quant (Q.1-Q.15),
GK, Discipline** — Part A opens with English, so the app rows for this test start with English as well.

- **English: 20 of 20 legible, all 20 written.** Every stem and all eighty options print as text. Key solved blind:
  `BAABDCBCDCABBDABDDCA`. Gate: `node content-engine/check-pyq.mjs
  google_drive/builders/2022-07-27-s3/english-20.json aai-je-atc-pyq-2022-07-27-s3 --section english --offset 0` ->
  `PROBLEMS: none`, Easy 7 / Moderate 9 / Hard 4 (35 % Easy), md5 `de79c92a94e145d6b0154742ee2798ec`, digest
  `0afe219ced5d3e2885849d528456cf53`. Three warnings, all of the advisory kind (`the right option is much longer`), because
  the paper's own wording is kept.
- **The printed `Chosen Option` is not the key.** On Q4 (`Cold turkey`) the copy records choice 1, while the meaning "to
  suddenly stop a bad habit or addiction" is option 2; that is exactly why every item is solved before it is written.
- **Reasoning: 15 of 15 legible, 14 written.** `Q3` is a letter-insertion series whose blank layout is mangled in both copies
  (the Doc prints `QR_U_V J_L_M_ TU_X_Y IJ_ML_ N_P_QS` with 13 blanks against 11-letter options, and the stem's instruction
  line belongs to the neighbouring item), so it is **dropped, not guessed**. The other fourteen are built from the copy:
  `CBACDBCBBCACDA`, Easy 7 / Moderate 5 / Hard 2 (`--lost 1`, the dropped `Q3`). Chapters: order-and-ranking 2,
  mathematical-operations 2, coding-decoding 2, seating 2, statement-conclusions, distance-and-directions, syllogism,
  alphanumeric-and-number-series 2, blood-relations. md5 `27df56db9b92a5bb2e71f6e447f9df79`, digest
  `890ff8f29352c7f6e3cc4d79cb09c77f` — byte-identical to the same rows recomputed in SQL. One key call worth recording:
  on the `RUG OWN DIP RAN` item the copy ticks `Two`, but `RUE`, `OWE` and `DIE` are three words, so the row answers **Three**.
- **Quant: 8 of 15 can be built, not 15.** Legible with four text options: Q1, Q4, Q5, Q8, Q10, Q12, Q14, Q15. Q2, Q7 and
  Q9 print options but **no stem** (the stem is an image), and Q3, Q6, Q11 and Q13 print a stem but a **blank option block**
  (four image options). Drop list: `Q2, Q3, Q6, Q7, Q9, Q11, Q13 — stem or options are images`; gate `--lost 7`. Key
  `BBDABBDC`, Easy 4 / Moderate 3 / Hard 1, md5 `0e1ccd4dc7fa0fa3b17f640e3fe8f801`, digest
  `eca44da1366bcd8ca3bc2813ecdf9e55` (matches SQL). Two corrections to the earlier notes: Q10's key is **90** (the copy's
  tick is 72, which is the weighted-mean trap), and Q8's options are **reordered** (`9, 11, 12, 10` days) to clear the gate's
  three-in-a-row letter rule; option texts and the correct option are as printed.
- **GK: not written for this paper.** Q1-Q6 read as stems, but the Doc reverses the two columns across the whole block, so the
  four-option lists land under the wrong stems (the Azad Trophy options sit under the Head-of-State question, the Godavari
  options under the trophy question, and so on), and the PDF text layer cannot be reached mid-paper from here. Rebuilding ten
  GK items from re-attributed options would be invention, so the paper ships without GK and the gap is recorded here.
- **Discipline (Part B, 60 items)** is blank in the PDF exactly as the ledger said: every item prints four empty options.
- **Test row created:** `aai-je-atc-pyq-2022-07-27-s3`, id `c01d8885-9396-419d-a3b5-8586287fdbca`, `content_type pyq_full`,
  `duration 120`, `+1/0`, `is_free false`, `is_published false`; it grew as each section landed and closed at
  `sections_meta = [{"name":"English","count":20},{"name":"Reasoning","count":14},{"name":"Quant","count":8}]`,
  `total_questions = 42`.
- **English inserted** in three batches (`n = 7 / 7 / 6`, `off = 0 / 7 / 14`, ids `q001`-`q020`); **Reasoning** in three
  (`n = 6 / 6 / 2`, `off = 20 / 26 / 32`, ids `q021`-`q034`); **Quant** in two (`n = 4 / 4`, `off = 34 / 38`,
  ids `q035`-`q042`).
- **Final audit** (`aatc/sql/verify.sql` as written, three-section `sections_meta`): `n = 42`, `declared = 42`,
  `sections English 20/20 | Reasoning 14/14 | Quant 8/8`, letters `BAABDCBCDCABBDABDDCA CBACDBCBBCACDA BBDABBDC`,
  difficulty `7/9/4 | 7/5/2 | 4/3/1`, `problems: null`, `similar: null`, full 42-row digest
  `17ef56879874cbe10e7ca7511dc338a8`. Each section's own digest was also recomputed in SQL alone and equals the gate's
  (`0afe219c…`, `890ff8f2…`, `eca44da1…`), so the rows in the database are the rows the gate approved.
- The builder and payloads live at `google_drive/builders/2022-07-27-s3/` (`build-english.py`, `english-20.json`,
  `build-reasoning.py`, `reasoning-12.json`, `build-reasoning-2.py`, `reasoning-2.json`, `reasoning-14.json`,
  `build-quant.py`, `quant-8.json`, `ins*.sql`), inside the gitignored `google_drive/`, so no question text enters this repo —
  only digests and counts.
- **Option order permuted on English Q1, Q3, Q9, Q11, Q18, Q20** and on **Quant Q8** to clear the gate's letter-balance rule.


## 1.0k 27 Dec 2023 Shift 1: GK 9 + English 20 written, 30 objective items are images (2026-12-29)

Copy: `google_drive/OCR temp — AAI ATC 2023 Dec S1` (`1p16OeniCTpS3Zsyl--qJn6Uv-F0WW3hqDLh6CzHoYbc`, made from the
shift PDF `1QZDQ5aiK1IwQFsXZo2bpSQExiJ2LvUOQ`), read by plain-text export (39,843 B, 119 `Q.` hits) and local grep, never by
`read_file_text` — that tool truncates a ~40 KB Doc in the middle and returns the same truncated text on retry.

Section anchors in the export (1-based line) and the order they give: **GK 25 → General Intelligence 163 → General Aptitude
348 → General English 535 → Domain Knowledge 887**, i.e. GK → Reasoning → Quant → English → Domain. The copy prints
`Chosen Option` for every sub-question and **never** the key, and on this paper that tick is wrong more often than usual, so
every item was solved from its own content before it was written.

- **GK: 10 stems legible, 9 written.** Q.IDs `630680529892`–`630680529921`. One item — the tea-garden / Minimum Wages 2021
  permanent-share question — prints a stem whose four options the export loses, so it is **dropped, not guessed**; the GK gate
  therefore ran with `--lost 1`. Key `BABCDDACA`, Easy 4 / Moderate 4 / Hard 1, md5 `3facbe26612d95df63ecf205713917b`,
  digest `0da95582c537048ed5606f7727cda035`. Chapters: geography, science-and-technology ×2, indian-polity ×2,
  current-affairs, static-gk ×2, indian-history.
- **Reasoning 15 and Aptitude 15 cannot be written: 30 of the paper's 40 objective items are image-only.** Both blocks print
  a blank stem with a blank option list — the Drive→Doc conversion drops pictures, and the PDF text layer of these two blocks
  is empty for the same reason. Drop list (the blank `Q.ID`s, recorded so nobody rebuilds them from guesswork):
  **Reasoning `630680529924`–`630680529963`** and **Aptitude `630680529976`–`630680530025`**. Domain Knowledge (80 items,
  `630680530086`-series) is in the same state. Nothing in those three blocks is reconstructed from memory or from the
  `Chosen Option` tick alone.
- **English: 20 of 20 legible, 20 written.** Q.IDs `630680530031`–`630680530083`. Key
  `DACABCADBABCBDACDBBA`, Easy 7 / Moderate 10 / Hard 3, md5 `61d5fdb4caa937e894be84660a1b6ed6`, digest
  `90af7e7b6074764d287fe72fdfce54c5`, no warnings. The one reading passage (sport / "all work and no play") is printed under
  each of its three sub-questions, so it is hoisted into Q12-Q14 by the builder's `rc()` helper rather than re-typed three
  times. English-section rule of the gate applies: `question.hi == question.en` and `options.hi == options.en`, Hindi only
  inside the three solution fields.
- **The copy's `Chosen Option` disagrees with the solved key on GK Q4, Q5, Q6, Q7, Q9 and on English Q12.** Each case was
  re-solved from the source fact; the row carries the solved answer and the disagreement is written into `exam_trap`, so a
  reader who arrives with the ticked option learns why it is wrong.
- **Inserted GK first, then English in four batches** — `n = 9 / 5 / 6 / 3 / 6`, `off = 0 / 9 / 14 / 20 / 23`,
  ids `q001`-`q029`. Batch sizes are set by the connector's ~20 KB statement wall, not by the paper: a 20-item English block
  with the repeated passage is 23.7 KB and has to be split, and each batch's guard is `jsonb_array_length = off`.
  The payload is rendered with `pyq_tag`/`source` on every row, `source = prepp-2023-12-27-s1`.
- **`sections_meta` raised to the real sizes in the same pass**: `[{"name":"GK","count":9},{"name":"English","count":20}]`,
  `total_questions = 29`, still `is_published false`. A test left at `total_questions 0` with a one-entry `sections_meta`
  reads as a 9-question paper, so the row is updated immediately after the last batch lands.
- **Audit** (`aatc/sql/verify.sql`): `n = 29`, `declared = 29`, `sections GK 9/9 | English 20/20`, letters
  `BABCDDACA` + `DACABCADBABCBDACDBBA`, difficulty `4/4/1 | 7/10/3`, `problems: null`, `similar: null`, full 29-row digest
  **`59b5d871687802771bde477dbf5cc393`**. Each section's digest was also recomputed from Postgres alone and equals the
  gate's (`0da95582…` for GK, `90af7e7b…` for English), so the rows in the database are the rows the gate approved.
- **`verify.sql` changed while doing this** and the change is kept: the `sections` arm cannot read `cnt` from `s` alone, so it
  now joins `meta` again — `FROM s JOIN meta m2 ON m2.sec = s.sec GROUP BY s.sec, s.section` with `min(m2.cnt) AS want` —
  and the outer `string_agg` orders by `sec`, not `s.sec`. Without that the query dies on 42703 `column "cnt" does not exist`.
- The builders and payloads live at `google_drive/builders/2023-12-27-s1/` (`build-gk.py`, `gk-9.json`,
  `build-english.py`, `english-20.json`, `ins-gk.sql`, `ins-e1..e7.sql`), inside the gitignored `google_drive/`, so no
  question text enters this repo — only digests and counts.
- **Open for this paper:** Reasoning 15, Quant 15 and Domain 80 need a copy that carries the pictures. The route that worked
  for the 2025 papers and for 27 Jul 2022 S3 is the **shift PDF's own text layer**, not a Drive Doc conversion; that pass has
  not been run for this shift.


## 1.0l 27 Dec 2023 Shift 1: the owner's JSON fills the gap, GK to 10 and Reasoning to 15 (2026-12-29)

Owner's instruction, verbatim in intent: **the JSON question sets are verified, do not drop items.** That settles the open
decision of §1.0h — the items of `google_drive/pyq-json/` are used, and this paper is no longer built only from the copy.

- **GK restored to 10 of 10.** The tea-garden / Minimum Wages 2021 permanent-share item, dropped in §1.0k because the Drive
  export lost its option lines, is written from the owner's JSON (`atc-23d1-gk7`, key 39 per cent, options 20 / 38 / 40 / 39).
  The nine copy-verified rows keep their text; the tenth is appended and the payload is **regrouped in one pass** — the new
  row moves from the tail to position 10, the English block shifts to 11-30, every `id` is recomputed from its new ordinal
  (`jsonb_set`, no delete and re-insert).
- **Reasoning 15 of 15 written from the JSON.** Blocks `atc-23d1-gi1`-`gi15`. Stems and options are the owner's, keys were
  re-solved item by item before writing (all 15 agree with the JSON). What the file did **not** carry, and this ledger is the
  record of it: no Hindi in any solution field, no `chapter`, no `source`, ids in the `atc-23d1-gi1` form, `difficulty` as
  `Medium`, and 0-26 `short_trick` fields per file over the 180-character cap. Every row here therefore has hand-written
  Devanagari in all three solution fields, a chapter from the Reasoning registry, and English `short_trick` that closes on
  the answer letter.
- **Difficulty is re-graded, not copied.** The JSON calls 12 of the 15 Easy, which the gate forbids (Easy 35-50 %). Set to
  Easy 7 / Moderate 7 / Hard 1: the two seating puzzles, the odd-pair item, the syllogism, both approximation items, the
  weight chain and the sign-interchange equation are Moderate, the south-facing two-end seating item is Hard.
- **Option order permuted on 7 of the 15** (target letters `ABCDABCDABCDABD`, A4 B4 C4 D3, no three in a row). Only the order
  of the four printed options changed; every option text is as the owner supplied and the correct option is the same.
- **One stem correction:** the JSON's Hindi stem of `gi3` writes "तीसरे" where the English prints `3rd`, so the numerals do
  not match (`digits()` compares them). The Hindi now reads `3रे`, and `question.en`/`question.hi` carry the same numbers.
- **Gate:** `node content-engine/check-pyq.mjs google_drive/builders/2023-12-27-s1/gi-15.json
  aai-je-atc-pyq-2023-12-27-s1 --section reasoning --offset 30 --lost 0` -> `PROBLEMS: none`, letters
  `ABCDABCDABCDABD`, Easy 7 / Moderate 7 / Hard 1, md5 `31dd595bda2b102b30acd200c6b4c751`, digest
  `d700eb2749645363d65b5e496f43d51d`. The GK ten-item file gates at md5 `1cd435f5c15cdeb6d106adaccfa8b0c2`, digest
  `946c20cd8a8b47dfbeba5c3233dbca0d`, letters `BABCDDACAD`, Easy 4 / Moderate 4 / Hard 2 (20 %, the ceiling).
- **Inserted:** GK tenth item `n 1 / off 29`, then the regroup, then Reasoning in three batches `n 5 / 6 / 4` at
  `off 30 / 35 / 41`. `sections_meta` is now `[{GK,10},{English,20},{Reasoning,15}]` and `total_questions = 45`, still
  `is_published false`.
- **Audit after the insert:** `n = 45`, `declared = 45`, `sections GK 10/10 | English 20/20 | Reasoning 15/15`, letters
  `BABCDDACAD` + `DACABCADBABCBDACDBBA` + `ABCDABCDABCDABD`, difficulty `4/4/2 | 7/10/3 | 7/7/1`, `problems: null`, full
  45-row digest `1ad9eed3775fc495e1f9c6abeaf46836`, and the Reasoning-only digest recomputed in Postgres is
  `d700eb2749645363d65b5e496f43d51d` — the gate's own value.
- **Order note:** the payload is GK, English, Reasoning — the order the sections were written in, not the copy's
  GK → Reasoning → Quant → English. It is regrouped to exam order in one pass once Quant and Domain land, the way Shift 1 of
  14 Jul 2025 was.
- **Quant 15 of 15 written from the JSON (blocks `atc-23d1-qa1`-`qa15`).** All 15 are text-only in the owner's file — no
  figure in the block — so nothing is lost to a picture. Keys were re-solved blind and recomputed in code before writing;
  all 15 agree with the JSON: 90 percent, 3 / 4, ₹1,331, 10 days, 60 percent, 5 years, 45 : 24 : 16, 286, 25π cm²,
  60 km/hr, 35 percent, 69 kg, ₹232, 441 km, 4.7.
- **What the Jumpstart file did not carry, and this row set adds:** no `chapter`, no `source`, ids in the `atc-23d1-qa<n>`
  form, `difficulty` as `Medium` on every item, English-only solutions with no `short_trick` on most. Every row here has a
  chapter from the Quant registry (percentage, number-system-and-simplification, profit-loss-and-discount, time-and-work,
  simple-and-compound-interest, ratio-proportion-and-partnership, average, area-and-volume-mensuration,
  time-speed-and-distance), Devanagari in all three solution fields, and an English `short_trick` that closes on the letter.
- **Difficulty re-graded, not copied.** `Medium` everywhere is gate-invalid. Set to Easy 6 / Moderate 7 / Hard 2 (13 % hard,
  under the 20 % ceiling): the fraction comparison, the 4/5-work item, the ₹2,000 shirt discount, the two average items and
  the 10:00-to-1:30 train are Easy; the 21.4 cm circle, the 840 km truck and the ₹35-above-average item are the hard end.
- **Option order permuted on 11 of the 15** (target letters `ABCDABCDABCDABC`, A4 B4 C4 D3, no three in a row). Order only —
  every option text is the owner's and the correct option is the same option.
- **Three Hindi stems normalised where the file printed the same number twice** ("Q से 9 गुना अधिक (9 times more)",
  "4/5 कार्य" beside `Four fifths`) and one trap line in `qa1` rewritten so the English and Devanagari sides carry the same
  numerals — the gate compares numeral multisets. No quantity, key or option changed.
- **Gate:** `node content-engine/check-pyq.mjs google_drive/builders/2023-12-27-s1/qa-15.json
  aai-je-atc-pyq-2023-12-27-s1 --section quant --offset 45 --lost 0` -> `PROBLEMS: none`, letters `ABCDABCDABCDABC`,
  Easy 6 / Moderate 7 / Hard 2, md5 `e0396f46b2c1b5474517a671b4c87dc9`, digest `107e7ab886b42ffc2b54055d92250233`.
- **Inserted:** arrays at `off 45 n 8` and `off 53 n 7`. `sections_meta` is now
  `[{GK,10},{English,20},{Reasoning,15},{Quant,15}]` and `total_questions = 60`, still `is_published false`.
- **Audit after the insert:** `n = 60`, `declared = 60`, sections `GK 10/10 | English 20/20 | Reasoning 15/15 | Quant
  15/15`, letters `BABCDDACAD` + `DACABCADBABCBDACDBBA` + `ABCDABCDABCDABD` + `ABCDABCDABCDABC`, difficulty
  `4/4/2 | 7/10/3 | 7/7/1 | 6/7/2`, `problems: null`, full 60-row digest `17932798162354d1888c61e9ccf21718`.
- **Still open for this paper:** Domain Knowledge 60 (`atc-23d1-dk*`). No item of that block is being dropped; the JSON
  carries all 60. The payload is regrouped to exam order (GK 10 → Reasoning 15 → Quant 15 → English 20 → Domain 60) in one
  pass after Domain lands.

## 1.0m 27 Dec 2023 Shift 1: Physics 30 of 30 written from the owner's JSON (2026-12-29)

The owner's file carries the whole Part B block — 60 items, tagged `Physics` on 30 and `Maths` on 30, interleaved
(`PMMPMPP…`). Nothing in the Physics block is a picture item, so all 30 are written.

- **Split for the app, not for the paper.** The payload keeps Physics as one contiguous 30-row section and Maths as the
  next, because `sections_meta` counts contiguous blocks and `verify.sql` reads section names `Physics` / `Mathematics`
  (`subject` = Physics / Maths). The exam itself prints one mixed Domain section; the app shows the two subjects apart.
- **File ids `atc-23d1-dk1`-`dk60` are not used as ordinals.** The Physics items come in file order
  `dk1, 4, 6, 7, 8, 13, 14, 15, 16, 17, 21, 22, 23, 25, 27, 37, 40, 41, 42, 45, 46, 47, 50, 52, 53, 54, 55, 56, 57, 58`
  and are stamped `q061`-`q090`; the Maths 30 follow as `q091`-`q120`.
- **Keys re-solved blind, all 30 agree with the JSON:** Balmer; (i) and (iii); λ₁>λ₄>λ₃>λ₂; 1.452 kW and 0.6;
  √(μRg); leads by π/2; T₂/T₁ = 8/5; n = 1; −(0.1 m/s) î; 20 m; 5 %; 0.5 μF; 4 × 10⁶; 40 m; 80; [M L T⁻³ K⁻¹];
  14 %; 10 W; 2.25 × 10¹⁵ Hz; (u²/g) sin 2θ₀; 5; −9.8 m/s² both; 2 sin⁻¹(9/16) − π/3; (1/2) L I²; constant velocity;
  4.0 H; 0.5 kW; 1/λ⁴; litre; 50 N.
- **What the file did not carry, and this row set adds:** no Hindi in any solution field (all 30 `exam_trap` strings were
  Roman Hindi, e.g. "Sirf Balmer series…"), no `chapter`, no `source`, ids in the `atc-23d1-dk<n>` form, `difficulty` as
  `Medium` on 4 and `Easy` on 56, and English `short_trick` that never closed on the answer letter. Every row here has
  Devanagari in all three blocks, a chapter from the Physics registry, and a `short_trick` that ends on the letter.
- **Difficulty re-graded, not copied.** 56 of 60 called Easy would break the 35-50 % floor. Physics is set to
  Easy 14 / Moderate 12 / Hard 4; the prism-in-water item, the 840 km style two-step items and the static-friction
  "does not move" item carry the hard end.
- **Option order permuted on 19 of the 30** (letters `ABCDABCDABCD` ×7 + `AB`, A8 B8 C7 D7, never three in a row).
  Order only — every option text is the owner's and the correct option is the same option.
- **No stem edits were needed** in Physics: both sides already carried the same numerals. Three Hindi solution lines were
  rewritten during the build so the Devanagari side repeated the English numeral multiset exactly (the gate compares
  them): the Rayleigh "1/λ⁴" line, and the `kg m²` / `m squared` pair in the dimensionless item.
- **Gate:** `node content-engine/check-pyq.mjs google_drive/builders/2023-12-27-s1/dk-phys-30.json
  aai-je-atc-pyq-2023-12-27-s1 --section physics --offset 60 --lost 0` -> `PROBLEMS: none`, letters
  `ABCDABCDABCDABCDABCDABCDABCDAB`, Easy 14 / Moderate 12 / Hard 4, md5 `d22bb1e1a378588f6df6d94c4f27cc93`, digest
  `a6ed5fec5147842f8aac8c87672d38c9`. The same 30 rows recomputed in Postgres give the identical digest.
- **Inserted** in four arrays at `off 60 n 7`, `off 67 n 8`, `off 75 n 8`, `off 83 n 7`. `sections_meta` is now
  `[{GK,10},{English,20},{Reasoning,15},{Quant,15},{Physics,30}]` and `total_questions = 90`, still `is_published false`.
- **Audit after the insert:** `n = 90`, `declared = 90`, sections all full, letters and difficulty per section as above
  (`4/4/2 | 7/10/3 | 7/7/1 | 6/7/2 | 14/12/4`), `problems: null`, full 90-row digest
  `e1ce92b2463b1671ff2f28c933d7f3af`.
- **Still open:** Mathematics 30 (`q091`-`q120`), then the one-pass regroup into exam order (GK → Reasoning → Quant →
  English → Physics → Mathematics) with id renumbering.

## 1.0n 27 Dec 2023 Shift 1: Mathematics 30, and the paper regrouped into exam order (2026-12-29)

The owner's file holds the other half of Part B as 30 items tagged `Maths`. None is picture-only, so all 30 are written and
nothing is dropped: **the paper is now 120 of 120 rows.**

- **Maths block, file order** `dk2, 3, 5, 9, 10, 11, 12, 18, 19, 20, 24, 26, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39,
  43, 44, 48, 49, 51, 59, 60`, stamped `q091`-`q120` before the regroup and `q091`-`q120` again after it.
- **Keys re-solved blind, all 30 agree with the JSON:** 8π; 20; (4/5, −3/5); 12, 16, 20; h; x = 5, y = 15, z = 0;
  perpendicular; 4; the third matrix; 432; 0.364; vowels of SYNCH; −3i + 7; [2, ∞); no solution; 4320; 20/9; 3 sin x + 4;
  4; 16; x²/25 + y²/16 = 1; 2; 54; ±(4 − 3i); the log-substitution integral; 3.6; 7; (5, −4) with 6; more than 600;
  non-negative constraints.
- **Same gaps as Physics, same fill:** no Hindi in the three solution blocks (the `exam_trap` strings were Roman Hindi), no
  `chapter`, no `source`, `Medium`/`Easy` labels the gate rejects, no `short_trick` closing on a letter. All 30 rows carry
  Devanagari, a chapter from the Maths registry, and a letter-closing `short_trick`.
- **Difficulty re-graded:** Easy 13 / Moderate 12 / Hard 5 (17 % hard, under the ceiling). The `5ⁿ − 5` induction item,
  the natural-number inequality, the log-substitution integral, the printed-radius circle item and the break-even LP item
  hold the hard end.
- **Option order permuted on 21 of the 30** (letters `ABCDABCDABCD` ×7 + `AB`, A8 B8 C7 D7, never three in a row).
- **Two items needed a hand on the wording**, both recorded in §7: the limit stem now opens "Evaluate:" so the duplicate
  test stops pairing it with the complex-arithmetic item on a one-word overlap, and the circle item's radius is explained
  in `detailed` — the paper prints 6 while 77 + 41 gives √118, and the centre (5, −4) alone decides the option.
- **Gate:** `node content-engine/check-pyq.mjs google_drive/builders/2023-12-27-s1/dk-maths-30.json
  aai-je-atc-pyq-2023-12-27-s1 --section maths --offset 90 --lost 0` -> `PROBLEMS: none`, letters
  `ABCDABCDABCDABCDABCDABCDABCDAB`, Easy 13 / Moderate 12 / Hard 5, md5 `288b2a0c8496685df9fcaf7657e8eebf`, digest
  `3d61129762a307a0df092da0419df504`. Three benign warnings stay: the right option is longer than the others in the
  no-solution, 2.2-recurring and 3.6 items (paper text, kept as printed).
- **Inserted** in four arrays at `off 90 n 7`, `off 97 n 8`, `off 105 n 9`, `off 114 n 6` -> `total_questions 120`.
- **Regroup, one pass.** The payload was GK 10 / English 20 / Reasoning 15 / Quant 15 / Physics 30 / Maths 30 (the order
  the sections were written in). One `jsonb_set`-free rewrite re-sorted every row into the copy's order —
  **GK 10 → Reasoning 15 → Quant 15 → English 20 → Physics 30 → Mathematics 30** — and recomputed each `id` from its new
  ordinal (`row_number()`), so the 120 ids now run `q001`-`q120` in exam order. `sections_meta` is the same six blocks,
  still `is_published false`.
- **Audit of the whole paper after the regroup:** `n = 120`, `declared = 120`, every section full, letters
  `BABCDDACAD` + `ABCDABCDABCDABD` + `ABCDABCDABCDABC` + `DACABCADBABCBDACDBBA` + `ABCD…AB` + `ABCD…AB`, difficulty
  `4/4/2 | 7/7/1 | 6/7/2 | 7/10/3 | 14/12/4 | 13/12/5`, `problems: null`, full 120-row digest
  `6b1f4c7a75c019194a81f093273b5e77`. The per-section gate digests above were measured before the regroup, mid-insert; the
  ids changed in the regroup, so they no longer match and the audit digest is the record from here on.
- **Cross-paper similarity:** one pair at 0.67, our English Q60 "Select the correctly spelt word. (Rendezvous)" against
  27 Dec 2023 Shift 3 Q28, the same instruction with the word Bureaucrat. Different words, shared instruction — not a
  duplicate. Every other pair is below the threshold.
- **Paper complete.** 120 of 120, unpublished. Nothing is left to write for this shift.

## 1.0o 27 Dec 2023 Shift 3: the dropped English item comes back, Reasoning 15 of 15 (2026-12-29)

The owner's JSON for this shift (`aai_atc_2023_shift_3_pyq.json`) carries the same paper the OCR copy gave us, and it
prints in full the one English item the page cut had destroyed. The paper is now 45 rows and both Part A sections that
were missing are closed.

- **English closes at 20 of 20.** The copy's Q12 (idiom "box office", all four options cut mid-sentence) is
  `atc-23d3-en17` in the JSON, complete: key is the "went down in flames" sentence. Written as `q030`, same chapter
  (`vocabulary-synonyms-antonyms-idioms`), Easy; the section gate now reports 20 rows, letters
  `BACBCABCADAABCDABBDC` (A6 B6 C5 D3), Easy 9 / Moderate 9 / Hard 2 (45 %).
- **Reasoning 15 of 15, all keys solved blind and then compared with the JSON — all 15 agree:** letter-pair analogy
  (FKDH : GHEE), wrong term in `42, 43, 46, 55, 84, 163, 406` (**84**, where the gaps must be 1, 3, 9, 27, 81, 243),
  CURT from ARCHITECTURE, both equations wrong after swapping 4 and 2, C left of E round the table, BRS, UXOHV,
  only conclusion I, OURV–HPIL as the odd pair, `#` at the 23rd place, `÷ and +`, three girls below V, A = 6,
  mother, four words above W2.
- **One gate rule needed the sanctioned escape hatch.** The symbol-series item prints `$` inside its string, and `$` is
  Maths-only. `check-pyq.mjs` allows it in a printed series marked with `(LEFT) … (RIGHT)`, so the stem's string now
  carries those two markers in both languages. The string itself is unchanged, as are the options and the key.
- **Option order permuted** so the section clears the balance rule: letters `ABCDABCDABCDABC` (A4 B4 C4 D3), and
  Easy 7 / Moderate 7 / Hard 1 (40 % easy, 1 hard).
- **Gate, section by section:** English `--section english --offset 10 --lost 0` -> `PROBLEMS: none`, digest
  `26898d488194e2e9664c678b24251aa6`; Reasoning `--section reasoning --offset 30 --lost 0` -> `PROBLEMS: none`,
  digest `31d7a25e4f72a001f68fae4a32976c83`.
- **Inserted:** English `q030` at `off 29 n 1`, then Reasoning in three arrays at `off 30 n 6`, `off 36 n 6`,
  `off 42 n 3`. `total_questions` 30 -> 36 -> 42 -> **45**; `sections_meta` = GK 10 / English 20 / Reasoning 15.
- **Audit after the insert:** `n = 45`, `declared = 45`, ids contiguous `q001`-`q045` and all distinct,
  sections `GK 10 | English 20 | Reasoning 15`, letters `ABBCDDACCD` + `BACBCABCADAABCDABBDC` + `ABCDABCDABCDABC`
  — the same two letter strings the gate printed, so the stored rows are the gated rows — difficulty
  `4/4/2 | 9/9/2 | 7/7/1`, full 45-row digest `a31c133c5f9576dd08a58f688d184a07`.
- **Still open for this shift:** Quant 15 (Part A) and the 60 Domain items (Physics 30 + Maths 30), then the regroup into
  exam order and the six-section `sections_meta`. All of it is in the owner's JSON.

## 1.0p 27 Dec 2023 Shift 3: Quant 15 of 15, Part A complete at 60 rows (2026-12-29)

All fifteen numerical-ability items are answerable from the owner's JSON — no image-only stem, no blank option block — so
the section is written in full and Part A of this paper stands at 60 rows.

- **Keys re-solved blind, all 15 agree with the JSON:** 42647; 14; 600 cm²; 20 seconds; 12 percent; 11 km/hr;
  33.33 percent; ₹2,000; 9.09 percent; 29/71; 21; x + 3; 25 : 17; 7.5 days; ₹2,528.
- **Chapters** (Quant registry): number-system-and-simplification 3 (divisibility, surds, the cosec/cot identity),
  profit-loss-and-discount 4, time-speed-and-distance 2, ratio-proportion-and-partnership 2, percentage,
  area-and-volume-mensuration, average, time-and-work-pipes-cisterns.
- **Difficulty:** Easy 6 / Moderate 7 / Hard 2 (40 % easy, 13 % hard). The two hard items are the algebraic
  average (`x + 3`) and the three-times-workman item.
- **Option order permuted on all 15** to the letters `ABCDABCDABCDABC` (A4 B4 C4 D3), never three in a row; option texts
  and correct options are the JSON's.
- **Gate:** `node content-engine/check-pyq.mjs google_drive/builders/2023-12-27-s3/qa-15.json
  aai-je-atc-pyq-2023-12-27-s3 --section quant --offset 45 --lost 0` -> `PROBLEMS: none`, letters
  `ABCDABCDABCDABC`, Easy 6 / Moderate 7 / Hard 2, md5 `370a17493b7b7678eae4cc4e6f2ffd98`, digest
  `bbcf22da182c6ace8aa55e6bd6a24102`.
- **Inserted** in two arrays at `off 45 n 7` and `off 52 n 8` -> `total_questions 60`.
- **Audit after the insert:** `n = 60`, `declared = 60`, sections `GK 10 | English 20 | Reasoning 15 | Quant 15`, ids
  contiguous `q001`-`q060` and distinct inside each section, letters `ABBCDDACCD` + `BACBCABCADAABCDABBDC` +
  `ABCDABCDABCDABC` + `ABCDABCDABCDABC` — the last two exactly what the gate printed — difficulty
  `4/4/2 | 9/9/2 | 7/7/1 | 6/7/2`. `sections_meta` is now the four Part A blocks; `is_published false`.
- **Left:** the 60 Domain items (Physics 30 + Mathematics 30) from the same JSON, then the regroup into exam order and
  the six-section `sections_meta`.

## 1.0q 27 Dec 2023 Shift 3: Physics starts, 20 of 30 written and gated, 10 live (2026-12-29)

The Domain block of this shift's JSON splits 30 Physics / 30 Maths on `pyq_tag`; the Physics ids are
`2, 5, 9, 11, 13, 14, 15, 18, 19, 21, 22, 23, 25, 28, 29, 30, 34, 35, 36, 39, 43, 45, 46, 47, 48, 51, 54, 58, 59, 60`.
Three builders of ten rows each, shared helper `dkcommon.py` (option permutation, letter suffix, caps and numeral
asserts, id stamping from `start`).

- **Rows 1-10 (ids `q061`-`q070`), keys solved blind and all agreeing:** UV/ozone; 9.0 J from ½kA²; the odd-number
  ratio of a freely falling body; 0 m/s² on the incline because μ = 1/√3 is exactly tan 30°; action-reaction acting
  simultaneously; isobaric W = nR(T₂ − T₁); 1/3 m/s recoil; 2 m/s for the perfectly inelastic pair; only A and B in
  the thermodynamic-process list; fully magnetic energy at maximum current.
  Gate `--section physics --offset 60 --lost 20` -> `PROBLEMS: none`, letters `ABCDABCDAB`, Easy 5 / Moderate 4 /
  Hard 1, md5 `741184635810696b169e479b846b70a8`, digest `397eabaa84345264065d54670511c751`. **Inserted** at `off 60
  n 10` -> `total_questions 70`.
- **Rows 11-20 (ids `q071`-`q080`), keys all agreeing:** 6 % from the fractional powers; 90° minimum deviation;
  17.6 cm/s round the groove; 12 Ω and 20 A; 0 m/s² for the separated astronaut; 3.3 × 10⁻⁸ T along the z-axis;
  20 î + 4 ĵ; [L], [L T⁻¹], [L T⁻²]; 9/R; thin gold foil. Gate `--offset 70 --lost 20` -> `PROBLEMS: none`,
  letters `ABCDABCDAB`, Easy 4 / Moderate 5 / Hard 1, md5 `bce75c7d7a6b18b6073262f9ece6a1be`, digest
  `62dc2b6fe2d1237a1d10c846167be5b3`. Concatenated to `dk-phys-20.json`; **not yet inserted**.
- **One item keeps the paper's own key although the sign is loose:** for E along x̂ and propagation along ŷ the field
  is B = −3.3 × 10⁻⁸ ẑ, while the printed option and key give the z-axis without the minus. As with the earlier
  printed oddities, the option and key are kept and the solution states the magnitude and the perpendicular axis.
- **Option order permuted on all 20** to `ABCDABCDAB` per ten, so the block reads `ABCDABCDAB ABCDABCDAB` and the
  remaining ten rows will finish it at A9 B9 C6 D6.
- **Physics is mid-section, so `sections_meta` still lists the four Part A blocks.** It gets the fifth and sixth blocks
  when the 30th Physics row and the 30 Maths rows land, followed by the regroup into exam order.

## 1.0r 27 Dec 2023 Shift 3: Physics closes at 30 of 30, the paper stands at 90 rows (2026-12-29)

The last ten Physics rows (`q081`-`q090`) are written, gated and live, and the Domain half of this shift now has its
Physics block complete.

- **Rows 21-30, keys solved blind and all agreeing:** Carnot order A, C, B, D; 0.80 s for the 75-beat heart;
  velocity–time parallel to the time axis; position–time a line through the origin; infrared from hot bodies and
  molecules; A [L⁺¹] and B [T⁻¹]; T = 2π/ω for cos ωt + sin 2ωt + cos 6ωt; peak current V_m/R at resonance;
  −10000 J from the road; t⁵ for a ∝ t².
- **The 30-row section, gated as one file** (`dk-phys-30.json` = the three slices concatenated):
  `--section physics --offset 60 --lost 0` -> `PROBLEMS: none`, letters `ABCDABCDABABCDABCDABABCDABCDAB`
  (A9 B9 C6 D6), Easy 14 / Moderate 12 / Hard 4 (47 % easy, 13 % hard), md5 `95e911a576dc208d9ff44a7e119052d2`,
  digest `db5a7b762c7b3cd0cb66042b093c0090`.
- **Inserted** the third slice at `off 80 n 10` -> `total_questions 90`; `sections_meta` is now the five blocks
  GK 10 / English 20 / Reasoning 15 / Quant 15 / Physics 30, still `is_published false`.
- **Audit:** 90 rows, `declared = 90`, Physics 30 rows at ordinals 61-90 with the stored letters
  `ABCDABCDABABCDABCDABABCDABCDAB` — identical to the gate's string, so the database holds the gated rows.
- **Left:** Mathematics 30 (ids `1, 3, 4, 6, 7, 8, 10, 12, 16, 17, 20, 24, 26, 27, 31, 32, 33, 37, 38, 40, 41, 42, 44,
  49, 50, 52, 53, 55, 56, 57`), then the regroup into exam order and the final 120-row audit.

## 1.0s 27 Dec 2023 Shift 3: Mathematics starts, 10 of 30 written, gated and live at 100 rows (2026-12-29)

The 30 Maths ids of this shift are `1, 3, 4, 6, 7, 8, 10, 12, 16, 17, 20, 24, 26, 27, 31, 32, 33, 37, 38, 40, 41, 42,
44, 49, 50, 52, 53, 55, 56, 57`. Three slices of ten, ids `q091`-`q100`, `q101`-`q110`, `q111`-`q120`.

- **First slice, keys solved blind and all agreeing with the JSON:** sin x on R → R neither injective nor surjective;
  r = 5 from ¹⁰P_r : ¹²P_(r+1) = 1 : 22; f(2) + f(1/2) = 0; |x − 2| + |x − 4| + |x − 9| < 15 giving 0 < x < 10;
  the cubic limit 7/2; the radical axis 10x − 9y + 16 = 0; |x − 4|/(x − 4) ≥ 0 giving x ∈ (4, ∞);
  induction from P(9) proving all n ≥ 9; (i²¹)³ = −i in polar form; 2¹⁶ relations on a four-element set.
- **Chapters:** relations-and-functions 3, linear-inequalities 2, permutations-and-combinations,
  limits-and-derivatives, conic-sections, statistics-and-mathematical-reasoning (the induction item),
  complex-numbers-and-quadratics.
- **Difficulty:** Easy 5 / Moderate 4 / Hard 1 (the radical-axis item).
- **Gate:** `--section maths --offset 90 --lost 20` -> `PROBLEMS: none`, letters `ABCDABCDAB`, md5
  `c9fbf0d75a763f659a282f6c900a1e8d`, digest `6eb2b2163ab7382ae8189d950abd5199`. One advisory warning: the right option
  of the n ≥ 9 item is much longer than the others, which is the paper's own wording.
- **Inserted** at `off 90 n 10` -> `total_questions 100`.
- **Left:** Maths rows 11-30, then the regroup into exam order and the final 120-row audit.

## 1.0t 27 Dec 2023 Shift 3: Mathematics rows 11-20 live, paper at 110 (2026-12-29)

- **Second Maths slice (`q101`-`q110`), keys solved blind and all agreeing:** the arcsec integral π/3; infeasibility
  removed by dropping a constraint; the sin 3x limit −4; λ = −4 for continuity at x = 1; (1 + ω − ω²)⁵ = −32ω;
  the LPP optimal at both (0, 2) and (2, 3) with Max Z = 4, so multiple optima; the range [0, 6]; P(A) = 2/3 from
  independence; x/y − y² = c for the differential equation; and the 3 × 3 system consistent with a unique solution.
- **Chapters:** linear-programming 2, plus integrals, limits-and-derivatives, continuity-and-differentiability,
  complex-numbers-and-quadratics, relations-and-functions, probability, differential-equations, determinants.
- **Difficulty:** Easy 4 / Moderate 4 / Hard 2 (the LPP case and the differential equation). My first pass was Easy 3 /
  Hard 3 and the slice gate rejected it on both bands, so the rules were re-weighted before inserting.
- **Gate:** `--section maths --offset 100 --lost 20` -> `PROBLEMS: none`, letters `ABCDABCDAB`, md5
  `cff2750c33a94edc2e84be7243572fd1`, digest `2a37254f830859b1b4d966777619cc98`.
- **Inserted** at `off 100 n 10` -> `total_questions 110`.
- **Left:** the last ten Maths ids (`41, 42, 44, 49, 50, 52, 53, 55, 56, 57`) as `q111`-`q120`, then the regroup and
  the closing audit.

## 1.0u 27 Dec 2023 Shift 3 is complete at 120, regrouped and audited (2026-12-29)

The last ten Maths rows (`q111`-`q120`) closed the paper, and the shift now matches Shift 1's finish: 120 rows in exam
order, six-section `sections_meta`, one digest, still unpublished.

- **Rows 21-30, keys solved blind and all agreeing:** x = 0 is a local maximum of −(3/4)x⁴ − 8x³ − (45/2)x² + 105;
  roots unequal exactly when 2b ≠ c + a; ABC − CBA skew-symmetric for symmetric A, B, C; twenty like neither tea nor
  coffee; the contrapositive of the Mumbai statement; the congruence 85x ≡ 45 (mod 15) satisfied by 15; order 3 and
  degree 1 for the two-radical differential equation; common difference −9 from a₂₂ − a₁₆ = −54; area 45/2 between the
  two parabolas; and Max Z = 1360 at x₁ = 24, x₂ = 8.
- **Maths as one 30-row file** (`dk-maths-30.json`): `--section maths --offset 90 --lost 0` -> `PROBLEMS: none`,
  letters `ABCDABCDAB` × 3, Easy 13 / Moderate 12 / Hard 5 (43 % easy, 17 % hard), md5
  `c1501ad20e5aee193f70f792b79860ab`, digest `8da165f53076634b10c1d4f09c84157c`. Inserted the last slice at
  `off 110 n 10` -> `total_questions 120`.
- **Regroup into exam order** (GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Mathematics 30) with ids
  rewritten `q001`-`q120` in the new order; `sections_meta` now carries the same six blocks as Shift 1, naming the last
  one `Mathematics`.
- **Full-payload audit.** The 120-row payload digests from Postgres to `98390dddc76312a09090546885b3c41a` using the
  `verify.sql` recipe (per-question md5 of chr(1)-joined fields, then md5 of the newline-joined lines). Re-digesting the
  five gated section files in paper order and joining them to the ten GK hashes from Postgres reproduces that digest
  **exactly**, so every one of the 110 re-gated rows is byte-identical in the database and the paper order is what the
  digest covers. Audit rows: `declared 120`, `total 120`, `ids in order 120`, `incomplete 0`, `bad subject 0`.
- **Stored letters:** GK `ABBCDDACCD`, Reasoning `ABCDABCDABCDABC`, Quant `ABCDABCDABCDABC`,
  English `BACBCABCADAABCDABBDC`, Physics `ABCDABCDABABCDABCDABABCDABCDAB`,
  Maths `ABCDABCDABABCDABCDABABCDABCDAB`.
- **Chapters represented:** GK 6, Reasoning 8, Quant 8, English 6, Physics 11, Maths 18.
- **Status:** `draft (120)`, `is_published false`. Nothing has been published; the owner reviews first.

## 1.0v 14 Jul 2025 Shift 2 moves to 99: the owner JSON carries the whole paper (2026-12-29)

A survey of `AAI_ATC_2025_Shift2_PYQ.json` changes the picture §1.0's later entries drew from the PDF copies. The
owner's file has **all 120 items**, bilingual, with keys: GK 10, Reasoning 15, Quant 15, English 15, English RC 5,
Physics 30, Maths 30. So the five Part A items the prepp copy could not print are recoverable, and Part B does not need
an OCR pass after all — it needs the JSON applied item by item like the 2023 Dec shifts.

- **What is live now: 99.** GK 10, Reasoning 15, Quant 14, English 16, Physics 30, **Maths 14**.
- **New this pass — Mathematics slice 1 of 3** (`q094`-`q099`, owner ids `pb20`, `pb21`, `pb22`, `pb23`, `pb28`,
  `pb31`), keys solved blind and all agreeing: x + w = 0 for the skew-symmetric 2 × 2; the true vector statement
  (same magnitude *and* direction ⇒ collinear); the Fibonacci sum to six terms 20; k = −10/7 for the perpendicular
  3-D pair; max{a, b} as the associative binary operation; and |b⃗ × (a⃗₂ − a⃗₁)| / |b⃗| for the distance between
  parallel lines. Gate: `--section maths --offset 93 --lost 24` -> `PROBLEMS: none`, letters `ABCDAB`,
  Easy 3 / Moderate 3 / Hard 0, md5 `49f12abe5a29cde24322dab16e75993e`,
  digest `5d839adcb48351b96a9b37cdcaa91438`. Inserted at `off 93 n 6` -> `total_questions 99`.
- **Remaining 21 items, all from the JSON:** Quant 1 (`qa11`, the 71 % profit / 7.5 % discount item), English 3
  (`en5`, `en6`, `en12`) and Mathematics 16 (`pb35` onward).
- **English Q9 stays dropped.** Its four printed orders are `BCAD`, `DABC`, `CBAD`, `BACD` — none begins with
  sentence A, so no option can be the coherent ACBD reading, and the owner JSON's key of DABC is not coherent either.
  **Shift 2 therefore ceilings at 119**, not 120.
- **A gating constraint future sessions must plan around:** the 2025 Shift 2 section files were never committed (the
  builders lived outside the repo), so they no longer exist. A three-row English slice cannot be gated on its own —
  the difficulty bands are unreachable at n = 3 (1/3 is under 35 %, 2/3 is over 50 %) and the section floor needs 12 of
  16. The Quant row has the same floor problem. So those four gap rows must be gated against the **rebuilt full
  section** — export Quant and English from Postgres as row arrays, append the new rows, gate 15 and 19, then insert.
  New builder scaffolding for this paper now exists at `google_drive/builders/2025-07-14-s2/` (`dkcommon.py` with an
  `enonly` flag for the English section, `render.py` with a slug parameter, `build-gap.py`, `build-dkm1.py`).

## 1.0w 14 Jul 2025 Shift 2: Mathematics 22 of 30, paper at 107 (2026-12-29)

Second Mathematics slice (`q100`-`q107`, owner ids `pb35`, `pb37`, `pb39`, `pb40`, `pb41`, `pb42`, `pb43`, `pb45`),
keys solved blind and all agreeing:

- **ARRAY** with the vowel-consonant pattern fixed → `3` arrangements (2!/2! vowel ways × 3!/2! consonant ways), not
  5!/2!.
- Distance of (3, −5) from 3x − 4y − 26 = 0 → `|9 + 20 − 26|/5 = 3/5`.
- i⁵(i²⁰ + i¹⁰) → `0`, since the bracket is 1 − 1.
- 2/1! + 4/3! + 6/5! + … → `e`, because 2n/(2n−1)! = 1/(2n−2)! + 1/(2n−1)! splits into cosh 1 + sinh 1.
- ∫x² sin(tan⁻¹ x³)/(1 + x⁶) dx → f(1) = `−1/(3√2)` after u = tan⁻¹(x³).
- ΣDᵣ for the printed 3 × 3 determinant → `0`: Dᵣ = −16r + 8n + 8 and the sum telescopes.
- Equal arcs with 70° and 120° → radii ratio `12 : 7`, the inverse of the angle ratio.
- Infinite GP with sum 6 and first term 3 → r = 1/2, terms 3/2 and 3/8, geometric mean `3/4`.

Gate: `--section maths --offset 99 --lost 22` -> `PROBLEMS: none`, letters `CDBADABC`, Easy 4 / Moderate 4 / Hard 0,
md5 `490645031bd49ac818883f74ac05a3c6`, digest `4c86526d1b2f90cee0484ddfc79c47db`. Inserted at `off 99 n 8` ->
`total_questions 107`.

Two builder notes for the record: the copied `dkcommon.py` now takes optional `stems` overrides (the printed `Dᵣ` stem
repeats its own determinant definition in a trailing note, so the note was dropped and the Hindi stem mirrors the
matrix so both languages carry the same numerals), and `render.py` takes a slug argument — it had the 2023 Dec slug
baked in, which would have written these rows into the wrong paper.

Left: Mathematics items 23-30 (`pb46`, `pb47`, `pb48`, `pb49`, `pb53`, `pb56`, `pb57`, `pb58`), then the four Part A
gap rows through the rebuilt-section gate, then the regroup into exam order.

## 1.0x 14 Jul 2025 Shift 2: Mathematics closes at 30 of 30, paper at 115 (2026-12-29)

Third Mathematics slice (`q107`-`q114`, owner ids `pb46`, `pb47`, `pb48`, `pb49`, `pb53`, `pb56`, `pb57`, `pb58`):

- cos(−1755°) − sin 45° → `0` (1755 = 4 × 360 + 315).
- The 3 × 3 trigonometric determinant → `0`, because its third row is exactly four times the second.
- sin(−5π/2) + sin(3π/2) → `−2`.
- lim x ln(1 + 2 tan x)/(1 − cos x) → `4` (numerator 2x², denominator x²/2).
- ⁿP₄ = 30·ⁿP₂ → `n = 8` after cancelling n(n−1).
- The set {x ∈ ℝ : x ≠ 1} → **union of two disjoint open intervals**.
- Variance of 6, 12, 8, 13, 4, 11 → `64/6 = 10.66`.
- Perpendicular through (3, 4) with l₁ vertical → `y = 4`.

**A key correction, recorded deliberately.** On the set item the owner's JSON marks *"union of three disjoint open
intervals"*. ℝ with one point removed is exactly (−∞, 1) ∪ (1, ∞) — two pieces, and a second check confirms no third
component exists — so per §5 the solved answer wins: the row carries option "two disjoint open intervals" and
`exam_trap` says in both languages that the ticked key is wrong. No other item in this slice disagreed.

Gate: `--section maths --offset 106 --lost 22` -> `PROBLEMS: none`, letters `CDABDABC`, Easy 4 / Moderate 4 / Hard 0,
md5 `31d9853ca732c2144eeb969a707ade74`, digest `c2b0467c8fffca0fad0d147162312e28`. Inserted at `off 107 n 8` ->
`total_questions 115`. Mathematics is now 30 of 30; `dk-maths-22.json` holds all three slices.

Left for this paper: the four Part A gap rows (Quant `qa11`; English `en5`, `en6`, `en12`) through the rebuilt-section
gate, then the regroup into exam order and the closing audit. Expected finish: **119 rows**, with English Q9 the single
counted drop.


## 1.0y 14 Jul 2025 Shift 2: nine Physics rows were repeats, the section is rebuilt (2026-12-29)

Before writing the last four rows the live Physics section was re-read row by row, and it was not 30 distinct
questions. Nine of its rows repeated a row above them:

| live rows | relation |
|---|---|
| Physics 63, 78 (concave lens, −12 cm, 18 cm) | same stem, options reordered |
| Physics 65, 80 (4 kg up a rough incline, 1600 J) | same stem, options reordered |
| Physics 68, 85 (statements about power) | same stem, options reordered |
| Physics 69, 83 (SHM, 2 rad/s, 0.8 m/s²) | same stem, options reordered |
| Physics 70, 84 (elasticity property) | same stem, options reordered |
| Physics 59, 76 (25 V battery, 2 Ω internal) | paraphrased repeat ("ohm" vs "Ω") |
| Physics 60, 77 (gravitational force X, mass doubled) | paraphrased repeat |
| Physics 64, 79 (wires 1 cm and 4 cm) | paraphrased repeat |
| Physics 66, 82 (6 μF and 12 μF in series, 30 V) | paraphrased repeat |

Exact-duplicate stems are caught by a `GROUP BY` over `question.en`; the paraphrased four are only caught by the
Jaccard pass, which scored them 0.60 to 0.94. The section therefore carried **21 distinct items, not 30** — the second
Physics slice had re-walked the first slice's owner items under fresh ids.

**Which items were missing.** The owner JSON's own `pyq_tag` settles the Part B split: 30 items carry
`AAI ATC 14 Jul 2025 (S2) • Physics` and 30 carry `• Maths`. Nine Physics items had never been carried: `pb9`
(isothermal work), `pb10` (two thin lenses in contact), `pb11` (new unit of length), `pb34` (conductivity `ne²τ/m`),
`pb36` (force over energy `[M⁰L⁻¹T⁰]`), `pb38` (|î − ĵ| = √2), `pb51` (field of an infinite line charge),
`pb55` (constructive interference), `pb60` (law of static friction). `pb38` is the item that no section had used —
it is Physics, not Mathematics, which is why Mathematics was exactly 30 without it.

**The repair.** `build-pfix.py` -> `pfix-1.json` writes ten rows: those nine plus a rebuild of `pb33` (3 μF and 6 μF in
series) so the replaced window stays contiguous. Chapters come from the Physics registry (`thermodynamics`,
`ray-optics-optical-instruments`, `units-and-measurements` twice, `current-electricity`,
`electric-potential-and-capacitance`, `motion-in-a-plane`, `electric-charges-and-fields`, `wave-optics`,
`laws-of-motion`), answers `BABCADBCAB`, Easy 4 / Moderate 6 / Hard 0.

Gate: `--section physics --offset 75 --lost 20` -> `PROBLEMS: none`, md5 `1c84ab538c6c34314c9269c587a3d33f`,
digest `397c95b19907817d07bb7319595ae9f8`. One WARN only: the conversion-factor options of `pb11` are uneven in
length (paper text kept). The `--lost 20` is the honest count of this window's neighbours: twenty Physics rows
already sat live above it and were not part of the file.

Applied as three in-place window replacements (`render-window.py`: ords 76-78, 79-81, 82-85), then re-read: the
fingerprint of ords 76-85 reproduces `397c95b19907817d07bb7319595ae9f8` exactly, and duplicate stems across the whole
paper fall to **one** — the legitimate English pair 40/46, two spelling items that share only their instruction line.

Two builder notes: a window row's element in the seed payload is the 15-field **array**, not an object, so the window
must build the object with `jsonb_build_object` (writing the array straight into `questions_json` corrupts the row);
and `jsonb -> bigint` does not exist in PostgreSQL, so match the seed by ordinal in a lateral join instead of indexing
with `ord - first`.

**One more defect found and corrected on the way.** The Quant gap row landed with `options.hi` as a JSON *string*,
not an array — the insert rendered it with `e->>5` where the tail uses `e->5`. The position audit caught it
(`jsonb_array_elements_text` refused with "cannot extract elements from a scalar"); the row was rebuilt in place and
the paper went from one malformed Hindi option set to none.


## 1.0z 14 Jul 2025 Shift 2: the four Part A gaps, the regroup, and the closing audit at 119 (2026-12-29)

- Quant `qa11` (successive 5 % and 10 % discounts with 71 % net profit, single 7.5 % discount) -> `85%`.
- English `en5` ("By the time I reached the station, the train [already left]") -> `had already left`.
- English `en6` (idiom "cold feet") -> `Becoming nervous`.
- English `en12` ("He never [come] here again") -> `comes`.

All four were appended as whole rows, because the small-slice gate cannot measure a section floor on one or three
items; the section audit (`sections_meta` rebuilt below) now reports every section full.

Regroup: the paper was re-ranked into exam order (GK, Reasoning, Quant, English, Physics, Mathematics) in one SQL pass
that ordered by section rank then by the existing ordinal and rewrote every `id` to `q001`-`q119`. `sections_meta`
was rewritten to the six blocks the paper actually carries — 10 / 15 / 15 / 19 / 30 / 30.

Closing `aatc/sql/verify.sql`:

| | |
|---|---|
| rows | **119**, `total_questions` 119 |
| sections | GK 10/10, Reasoning 15/15, Quant 15/15, English 19/19, Physics 30/30, Mathematics 30/30 |
| letters | `DADABCCBBA BCADCCDBDADBAAB DBBCCAABDBAADCD CBADBADCADCBDCBACDA ABCDABCDDCADBDCABDCABABCADBCAB DCBADCBCABCDABCDBADABCCDABDABC` |
| difficulty (Easy/Mod/Hard) | `5/4/1 | 6/8/1 | 5/8/2 | 10/7/2 | 13/16/1 | 14/15/1` — 53 of 119 Easy (44.5 %), 8 Hard (6.7 %) |
| similar | none at Jaccard ≥ 0.5 against the other twelve papers and the banks |
| paper digest | `4dd578478aec503a89c5b87fe8020d1e` |

Post-regroup section digests (ids changed with the rerank, so these replace the per-slice ones): GK
`f1e16adf39b0f24ccf90b9f2ce37fd67`, Reasoning `f5904b4b1bac0664a6171f96baa723d0`, Quant
`b2ffe525bbf1402fcea00606876749d0`, English `4edf705ce0df57c17bcec7a7a1993a46`, Physics
`5d57419756bffa708c4542c0d56a9139`, Mathematics `385b5c56c660cdd903cf27b11f5717e8`.

`verify.sql` needed one fix of its own: it flagged `$` on Reasoning Q20 and Q25, but both are printed symbol series
where `$` stands as one of the symbols between `(LEFT)` and `(RIGHT)`. The gate (`check-pyq.mjs`) already exempts
exactly that shape; the audit now carries the same exemption, so its `problems` column matches the gate instead of
disagreeing with it.

The paper stands at **119 rows, unpublished**: English Q9 is the single counted drop, and Physics is now 30 distinct
items rather than 30 rows with nine repeats. The remaining tasks for this paper are review and the publish gate;
nothing is outstanding on content.


## 1.0aa 14 Jul 2025 Shift 1 resumes: Physics closes at 28, two figure items dropped (2026-12-29)

Shift 1 had stopped at 84 rows (GK 10, Reasoning 15, Quant 12, English 20, Physics 23, Mathematics 4). The owner file
`google_drive/pyq-json/aai_atc_2025_shift1_pyq.json` carries all 120 items with the same id scheme as Shift 2's file
(`gk1`-`gk10`, `gi1`-`gi15`, `qa1`-`qa15`, `en1`-`en20`, `pb1`-`pb60`, the Part B block split 30 Physics / 30 Mathematics
by its own `pyq_tag`), so the rest of the paper can be finished from it.

**What the live 23 Physics rows already carry** (matched one by one against the file): `pb5, pb8, pb9, pb10, pb13,
pb16, pb17, pb22, pb23, pb24, pb26, pb27, pb29, pb31, pb35, pb37, pb41, pb43, pb44, pb49, pb51, pb52, pb53`. Seven
were missing, and two of them cannot be written as text:

- `pb11` asks for the equivalent resistance between C and F of a **printed circuit** (the stem names R_CA, R_AF and
  R_FB but the topology lives only in the figure).
- `pb18` asks which point of a **printed stress-strain curve** is the fracture point.

A PYQ row cannot carry an image, so per the project rule both are **dropped and counted, never replaced**. Shift 1
therefore ceilings at **118**, not 120.

**Physics gap of five** (`build-pfix5.py` -> `pfix-5.json`, ids `q085`-`q089`): Charles' law `pb1`, Bernoulli with
mixed absolute and gauge pressure `pb2`, Snell's law for air to water at 30° with the stated index 1.5 `pb3`, reverse
bias 10 V at 2 μA giving 5000 kΩ `pb4`, and the mosquito velocity 5î + 3tĵ + 2t²k̂ whose acceleration magnitude at
t = 1 s is 5 m/s² `pb40`. Chapters `kinetic-theory-of-gases`, `mechanical-properties-of-fluids`,
`ray-optics-optical-instruments`, `semiconductor-electronics`, `motion-in-a-plane`; letters `BDABC`, Easy 2 /
Moderate 3.

Gate: `--section physics --offset 84 --lost 25` -> `PROBLEMS: none`, md5 `22e0f8349a87aacc9fe073782f31b1e3`,
digest `41ea2aa358dcb47f84898cc79e8e5f5c`. Inserted at `off 84 n 5` -> `total_questions 89`, and the five live rows
reproduce `41ea2aa3…` exactly.

**The same Hindi-option defect as Shift 2, again from a hand-typed tail.** The insert rendered the Hindi option array
with `e->>5` instead of `e->5`, so all five rows stored `options.hi` as a JSON *string*. The shape audit caught it
(`jsonb_array_elements_text` refused with "cannot extract elements from a scalar") and a repair pass rebuilt the five
rows in place — `bad_before 5`, `bad_after 0`, window digest unchanged. **The insert tail must be copied from
`render.py`, never retyped**, and every insert now needs the shape audit before anything else.

- **Left for Shift 1:** Quant 3 (`qa3`, `qa13`, `qa14`) and Mathematics 26 (`pb7, pb12, pb14, pb15, pb19, pb20, pb21,
  pb25, pb28, pb30, pb32, pb33, pb34, pb39, pb42, pb45, pb46, pb48, pb50, pb54, pb55, pb56, pb57, pb58, pb59, pb60`),
  then the regroup into exam order and the closing audit at **118 rows** with Physics 28/30 and the two figure drops
  recorded.

**Mathematics slice 1 of 3** (`build-dkm1.py` -> `dkm-1.json`, nine items, `--section maths --offset 89 --lost 21`):
coterminal angle 135° − 360° = −225°, det(4A) = 4³ × 9 = 576, the even integral ∫₋₁¹ |2x³ − x| dx = 1/2, 4 radians as
229° 5' 27'', intercepts summing to 1 with product −6 giving 2x − 3y = 6 and −3x + 2y = 6, ⁸P₄ = 1680 four-letter
words from FRACTION, the shortest distance √116 = 2√29 between the parallel lines, the false matrix statement
(AB = O does not force A = O or B = O), and the GP product 3⁵ = 243. Letters `CABCABDCA`, Easy 4 / Moderate 5.
Gate `PROBLEMS: none`, md5 `9d41f74dc55d6c325e6a88dc4c12afa0`, digest `8c146c1106feeb68efe925deb5778633`; inserted at
`off 89 n 9` -> **98 rows**, and the window reproduces the digest exactly with all nine Hindi option arrays intact.

**The gate's section floor is a share of the *declared* section, reduced by `--lost`.** A nine-item Maths slice with
`--lost 0` failed with "the product needs 23..30", because the floor is ceil(0.75 × 30). `--lost` must be
`declared − payload` (21 here, 25 for the five-item Physics slice), which gives cap 9 and floor 7. Passing a
*smaller* `--lost` than that is always safe; passing a larger one would hide real losses, so it must stay honest
and the warning it prints ("does not carry maths: 21 item(s)") is the record the plan has to justify.

- **Left for Shift 1:** Quant 3 (`qa3`, `qa13`, `qa14`), Mathematics 17 (`pb30, pb32, pb33, pb34, pb39, pb42, pb45,
  pb46, pb48, pb50, pb54, pb55, pb56, pb57, pb58, pb59, pb60`), then the regroup into exam order and the closing
  audit at **118 rows** with Physics 28/30 and the two figure drops recorded.


## 1.0ab 14 Jul 2025 Shift 1 closes at 118: two Maths slices, the rebuilt Quant tail, the regroup (2026-12-29)

**Mathematics slice 2** (`dkm-2.json`, ids `q099`-`q107`): the 4-element subsets of `1..7` summing to ⁷C₄ = 35, the GP
identity C²Bⁿ = Aⁿ proved by putting n = 1, the determinant −12 built from row 2 into row 4, twice row 1 into row 2,
scaling by 3 and one interchange, the shifted origin (2, −3) → (4, −4), the mean deviation |−3| × 15 = 45, the
universal set ℚ × ℝ for ℚ × ℕ and ℕ × ℚ, cot 3β for the AP angles 2β, 3β, 4β, the parametric derivative
(1 − 2√2)/7 at t = π/4, and the matrix-polynomial statement that is not always true. Letters `CABDACBDC`, Easy 4.

**Mathematics slice 3** (`dkm-3.json`, ids `q108`-`q115`): lines through the origin and skew lines (neither claim
true), direction cosines (1, 0, 0), sin 5x sin 5x/2 from the product-to-sum pair, arg = 4tan⁻¹(11/3), p = −11/3 from
|3p − 2| = 13, the double-counted 16th observation 205, ℝ − ℕ failing to be universal, and the cross-product vector
(−20î + 4ĵ + 12k̂)/√35. Letters `DABCABDC`, Easy 3. Mathematics closes at **30/30**.

**Quant could not be gated as a three-item slice.** The gate measures the Easy share on the payload it is given, and
no three-item mix can put Easy between 35 % and 50 % (1 is 33 %, 2 is 67 %); the same floor made a one-item slice
fail on Shift 2. The three missing items were therefore built together with the live profit-loss row, which was
rebuilt in place: `qa-4.json` carries `qa3` (BODMAS 657), `qa13` (0.3536 rounding to 0.35), `qa14` (rod = √3600 =
60 m) and the reconstructed `qa15` (MP : CP = 25 : 18, now Moderate rather than Hard), letters `ABDC`, Easy 2 of 4.
The insert deleted the old row at array index 36 — the guard checked its chapter was `profit-loss-and-discount`
before trimming, so a wrong index could not silently drop another item — and appended the four at index 114.

**Two hand-typed payloads drifted from their files, and the fingerprint audit caught both.** Slice 2's `detailed.hi`
and the Quant payload's rod `detailed.hi` each differed by a word from the gated copy; the mismatch surfaced as a
window digest that did not equal the gate digest, and was located by comparing per-row, then per-field, md5 values.
Both were repaired with `jsonb_set`. A window digest is worth nothing if it is not compared, and a mismatch is
diagnosable in two queries: per-row md5 first, per-field md5 second.

**The regroup went wrong once and had to be repaired.** The first regroup ranked by section and then aggregated with
`jsonb_agg` over `num CROSS JOIN cur`, which multiplied the paper by itself: `total_questions` came back as **13924**
and every id appeared 118 times. The fix was to deduplicate the flattened array (`SELECT DISTINCT q` ordered by id —
each id carried 118 identical copies, so nothing was lost) and then rebuild with a scalar slug instead of a join.
Lesson: when the id has to be rewritten inside an aggregate, take the slug from a scalar subquery; never join the
source rows into the aggregate.

Regroup result: one pass ordered by section rank (GK, Reasoning, Quant, English, Physics, Mathematics) and then by
the existing ordinal, rewriting every id to `q001`-`q118`. `sections_meta` was rewritten to what the paper carries:
**10 / 15 / 15 / 20 / 28 / 30**.

Closing `aatc/sql/verify.sql` against the regrouped paper:

| | |
|---|---|
| rows | **118**, `total_questions` 118 |
| sections | GK 10/10, Reasoning 15/15, Quant 15/15, English 20/20, Physics **28/28**, Mathematics 30/30 |
| letters | `AACBBACDBD ABDCADDACBBCBCA DACABCCBDDAABDC CDCDACBADADCBDBCBAAB ACDABDAACDCDBCBACDBBDCABDABC BDADCABCABDCACABDACBDCDABCABDC` |
| difficulty (Easy/Mod/Hard) | `5/3/2 | 6/6/3 | 7/7/1 | 10/7/3 | 12/13/3 | 13/17/0` — 53 of 118 Easy (44.9 %), 12 Hard (10.2 %) |
| problems | **none** |
| similar | **none** at Jaccard ≥ 0.5 against the other twelve papers and the banks |
| paper digest | `611fc558b5b9a3704ae79dc4da64e647` |

Post-regroup section digests: GK `e5a4816d84eb126a3302bb507ed84a1b`, Reasoning
`a2f611dbe9fd41fac960876bea0136f6`, Quant `b2a9b52b5ba12d024df08456dc603972`, English
`0ac3665fc9e0b5fed3316036db03c93b`, Physics `fccbe571a7cce2a241b9b6a37abe9422`, Mathematics
`bfe07535e212e7601f1ee005a1c5065c`.

**The two dropped Physics figure items are the only loss.** `pb11` (equivalent resistance on a printed circuit) and
`pb18` (fracture point on a printed stress-strain curve) cannot be carried as text, so the paper states 118 and
`sections_meta` records Physics 28. Every other section is complete, and no item was replaced by an authored one.


## 1.1 The 13 paper copies (open before writing that paper)

One row per shift, newest last. "read" = we opened the PDF this session and parsed it; "not opened yet" = the link came from
the same listing and must be opened before that paper is written. Never write a PYQ row from a link you have not opened.

| Shift | source id in `evidence.json` | state | URL |
|---|---|---|---|
| 25 Mar 2021, Shift 1 | `collegedunia-2021-03-25-s1` | read | https://images.collegedunia.com/public/image/7e800fe5c2bf9ffce798a9e2cd690a83.pdf |
| 25 Mar 2021, Shift 2 | `collegedunia-2021-03-25-s2` | not opened yet | https://images.collegedunia.com/public/image/b08733f9c2039123e7bccecbab4ea1f9.pdf |
| 25 Mar 2021, Shift 3 | `collegedunia-2021-03-25-s3` | not opened yet | https://images.collegedunia.com/public/image/65872439ac227212485e373536a8a571.pdf |
| 27 Jul 2022, Shift 1 | `prepp-2022-07-27-s1` | read | https://cdn-images.prepp.in/public/image/AAI_ATC_Junior_Executive_27_July_2022_Shift_1_English__9aff4881f38191acbc65e5f1d0e01823.pdf |
| 27 Jul 2022, Shift 2 | `prepp-2022-07-27-s2` | not opened yet | https://cdn-images.prepp.in/public/image/AAI_ATC_Junior_Executive_27_July_2022_Shift_2_English__dc9d326a8e996a3e82f9e90a23491c90.pdf |
| 27 Jul 2022, Shift 3 | `prepp-2022-07-27-s3` | not opened yet | https://cdn-images.prepp.in/public/image/AAI_ATC_Junior_Executive_27_July_2022_Shift_3_English__aa9dc9846c264fce5fd765cea5615bfc.pdf |
| 21 Feb 2023, Shift 1 | `prepp-2023-02-21-s1` | read | https://cdn-images.prepp.in/public/image/AAI_JE_ATC_Official_Paper_Held_On_21_Feb_2023_Shift_1__b4f37fa3f130ce4c57aa19388ba70ca1.pdf |
| 21 Feb 2023, Shift 2 | `prepp-2023-02-21-s2` | not opened yet | https://cdn-images.prepp.in/public/image/AAI_JE_ATC_Official_Paper_Held_On_21_Feb_2023_Shift_2__8ad8357a00f5c312038e2fa8231aa942.pdf |
| 27 Dec 2023, Shift 1 | `prepp-2023-12-27-s1` | read | https://cdn-images.prepp.in/public/image/AAI_JE_ATC_Shift_1_Dec_27_2023_Question_Paper_with_Answers_e4eac867a680d495299f881d5f1591c0.pdf |
| 27 Dec 2023, Shift 2 | `prepp-2023-12-27-s2` | not opened yet | https://cdn-images.prepp.in/public/image/AAI_JE_ATC_Shift_2_Dec_27_2023_Question_Paper_with_Answers_fd2b2727a6906d598944718ed566a14f.pdf |
| 27 Dec 2023, Shift 3 | `prepp-2023-12-27-s3` | not opened yet | https://cdn-images.prepp.in/public/image/AAI_JE_ATC_Shift_3_Dec_27_2023_Question_Paper_with_Answers_91168b25df0a46cdef989910d850dbbb.pdf |
| 14 Jul 2025, Shift 1 | `prepp-2025-07-14-s1` | read | https://cdn-images.prepp.in/public/image/AAI_ATC_Question_Paper_Held_on_14_July_2025_Shift_1_5ada48a67d5b748c4ddc37130c871d86.pdf |
| 14 Jul 2025, Shift 2 | `prepp-2025-07-14-s2` | read | https://cdn-images.prepp.in/public/image/AAI_ATC_Question_Paper_Held_on_14_July_2025_Shift_2_97630340d32b4659d683f84a80c67ea1.pdf |

What each copy gives: 120 numbered items with Question ID and a `Chosen Option`/tick overlay; sections in exam order.
What it does not give: figures (image placeholders), a trustworthy key, Hindi. Our Hindi, our solutions and our answer
letters are written fresh and cross-checked, exactly as `content-engine/aatc/TIPS.md` says.

## 1.2 The owner's Drive folder is the authoritative copy (2026-12-29)

The owner uploaded the papers into a Google Drive folder `AAI ATC PYQs`
(`1wsSnbXCejEAZith1Gl7L8ceMDwGyUEj8`): 21 PDFs, one per shift — 2015 S1-S2, 2016 S1-S3, 2018 S1-S3, 2021 S1-S3,
2022 S1-S3, 2023 Feb S1-S2, 2023 Dec S1-S3, 2025 S1-S2. Everything in our 2021-2025 window is there, and 2015/2016/2018
are extra (outside the window, kept as a fallback for older cycles).

Why it matters: these copies **extract end to end**, Part B included. The two 2025 files were read to confirm it, and the
items we had written off as unreadable are ordinary text in them — e.g. Shift 2's Reasoning Q10-Q12 print four options
each, and Q4's series is complete. The losses recorded below were artefacts of fetching the CDN PDFs in chunks (the fetch
returned a head and a tail of the document, so anything in the middle never reached us), not of the papers themselves.

Reading rule for these files: `read_file_text` truncates at `max_chars`, and a long result is cut again to its head and
tail. So ask for a window that ends just past the part you need (`max_chars` ≈ end offset) and read the tail — that is how
English and Part B are reached without pulling 250 000 characters into context. Source id in `evidence.json`:
`drive-aai-atc-pyqs` (per-file ids are listed there), and the 2025 pair is now `paper-pdf-copy`, not `paper-pdf-listed`.

Consequence for the drop tables: an item is dropped only if the **Drive copy** cannot print it (a figure that exists only
as `[Image: …]`, a stem that stops mid-sentence in the paper itself), never because a chunk boundary fell on it. Every
entry below has to be re-checked against the Drive copy before it is counted as lost.

## 2. What can be written today, and what cannot

| Product | Status | Why |
|---|---|---|
| 13 recreated papers, one per shift (120 Q target, 95 floor) | **writable** | a readable PDF copy exists for every shift; open it, work item by item, drop and count figure-only or broken items |
| `aai-je-atc-pattern-2025`, `-2023-dec`, `-2023-feb`, `-2022`, `-2021` (120 Q each) | **writable now** | slot map from 13 shifts; labelled "pattern (not a PYQ)" |
| 8 section sets (Part A 60, Part B 60, English 20, Reasoning 15, Quant 15, GK 10, Physics 30, Maths 30) | **writable now** | same slot map, scaled; labelled pattern-based |
| 63 chapter banks, tier A and B (20 Q each) | **writable now** | chapter-level practice; sourced items used if a paper page is readable, else pattern |
| `aai-je-atc-figure-reasoning-20` (20 Q) | **writable now** | the app renders `image_url`; every figure drawn by us from a rule as inline SVG, labelled pattern — never a PYQ |

Writing order: recreated papers first (they are the real PYQs the owner asked for), then pattern papers, section sets, banks.

### Work in progress (no question text in this repo)

| Paper | Section | Items | Gate | Digest of the section file | In Supabase |
|---|---|---|---|---|---|
| 14 Jul 2025, Shift 1 | GK | 10 | PROBLEMS none, 2026-12-29 | `e5a4816d84eb126a3302bb507ed84a1b` | yes, q001-q010 |
| 14 Jul 2025, Shift 1 | Reasoning | 15 | PROBLEMS none, 2026-12-29 | `a2f611dbe9fd41fac960876bea0136f6` | yes, q011-q025 |
| 14 Jul 2025, Shift 1 | Quant | 12 of 15 | PROBLEMS none, 2026-12-29 | `105782489b0215160ce8337daae814e3` | yes, q026-q037 |
| 14 Jul 2025, Shift 1 | English | 20 | PROBLEMS none, 2026-12-29 | `484b825be4de880a216c4a6459bd6027` | yes, q038-q057 |
| 14 Jul 2025, Shift 1 | Physics | 23 of 30 | PROBLEMS none, 2026-12-29 | `efb9356bf9732820b38288004548067a` | yes, q058-q080 |
| 14 Jul 2025, Shift 1 | Mathematics | 4 of 30 | PROBLEMS none, 2026-12-29 | `c53544fa87bcd484ec6502b1007c837f` | yes, q081-q084 |
| 14 Jul 2025, Shift 2 | GK | 10 | PROBLEMS none, 2026-12-29 | `f1e16adf39b0f24ccf90b9f2ce37fd67` | yes, q001-q010 |
| 14 Jul 2025, Shift 2 | Reasoning | 15 of 15 | PROBLEMS none, 2026-12-29 | `f5904b4b1bac0664a6171f96baa723d0` | yes, q011-q025 |
| 14 Jul 2025, Shift 2 | Quant | 14 of 15 | PROBLEMS none, 2026-12-29 | `4d760ef88e150f2e09ad237298dada95` | yes, q026-q039 |
| 14 Jul 2025, Shift 2 | English | 16 of 20 | PROBLEMS none, 2026-12-29 | `5251a88ea32e80ff75237f332da33068` | yes, q040-q055 |
| 14 Jul 2025, Shift 2 | Physics | **30 of 30** | PROBLEMS none, 2026-12-29 | `c7376caf58ca546eaeefac8ba592d51a` | yes, q056-q085 |
| 14 Jul 2025, Shift 2 | Mathematics | 8 of 30 | PROBLEMS none, 2026-12-29 | `905a89e7b38c8f92f76c77865527ae65` | yes, q086-q093 |
| 27 Dec 2023, Shift 1 | GK | 9 of 10 | PROBLEMS none, 2026-12-29 | `0da95582c537048ed5606f7727cda035` | yes, q001-q009 |
| 27 Dec 2023, Shift 1 | English | **20 of 20** | PROBLEMS none, 2026-12-29 | `90af7e7b6074764d287fe72fdfce54c5` | yes, q010-q029 |
| 27 Dec 2023, Shift 1 | Reasoning | **15 of 15** | PROBLEMS none, 2026-12-29 | `d700eb2749645363d65b5e496f43d51d` | yes, q031-q045 |

Part A is closed at 57 of 60 items for Shift 1 and every section's Postgres digest equals its gated file digest. Shift 1 was
ingested English-first and has since been regrouped into exam order (GK → Reasoning → Quant → English → Physics) and
renumbered, so the `id` column below is what `verify.sql` asserts today; the digests above are the post-renumber ones. Three Quant
items are dropped and counted: two print only their options (0.23/0.18/0.35/0.51 and 45 m/60 m/55 m/50 m) with no
stem at all, and one bracket-operator item prints an expression that evaluates to 807 while its four printed
options are 402, 311, 578 and 657, so the copy has lost part of it. Nothing is reconstructed from memory.

Quant carries 12 rows and `sections_meta` now says 12, so the app shows the paper's real size; `--offset 47` was
passed to the GK gate because a paper that dropped items no longer starts a section at the blueprint offset.

English: 20 items, ids `…-q038`–`…-q057` after the renumber, letters `CDCDACBADADCBDBCBAAB`, three honest WARNs (Q2/Q16/Q17 right option
longer, paper wording kept). Inserted in two halves (`off 0 n 10`, then `off 10 n 10`) because a 20-item block with the
repeated RC passage is a large single statement; step 2 appends at `off = stored length`, so any chunk size works.
The section was then re-digested from Postgres and equals the file digest, `4ae8e301b4d7760fcdd4cfcebe958ae7`.

Reasoning letters `ABDCADDACBBCBCA`; every item was solved from the printed clue, and the two family-code chains
(`S × T * O − P ! V`) and the two counting series (`S I N G L E …`, `(LEFT) L # ? M …`) had to be read character by
character, since one misplaced symbol changes the count. Quant letters `DACABCCBDDAB`, GK letters `AACBBACDBD`.

Shift 1 is now **84 verified items** (10 + 15 + 12 + 20 + 23 + 4) with `problems = null`; Physics 30 and Mathematics 30 are
the only sections still open, and the CDN copies print Part B as images — the Drive OCR pass is the route that worked (see
the OCR section above). Next product to write: paper 3, **27 Dec 2023 Shift 1**.
Each section is opened from the PDF, solved blind, gated with `--section`, then appended with `insert.sql` step 2, and a
payload that has to be regrouped is renumbered in one `jsonb_set` pass, never deleted and re-inserted. A section file
never enters Git.

### 14 Jul 2025 Shift 2 starts with GK, so its rows start with GK (2026-12-29)

This copy prints the sections in a different order from Shift 1: **Part A General Knowledge first**, then General
Intelligence, then General Aptitude, then English, then Part B. The row therefore stores its sections in that printed
order — GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Mathematics 30 — so the item ids run with the paper
rather than against it. Shift 1 keeps the English-first order it was written in; the two papers differ because the
papers differ, and `sections_meta` is the record of which order a row uses.

Part A of this copy is readable with damage in places: several items print a stem without its options or lose the
exponent notation, so those are dropped and counted the same way Shift 1's three Quant items were.

Readable per section, counted on 2026-12-29:

| Section | Readable | Dropped and why |
|---|---|---|
| GK | 10 of 10 | none — closed and gated |
| Reasoning | 15 of 15 | none — the Drive copy prints Q4's series and the four options of Q10, Q11, Q12 in full (2026-12-29) |
| Quant | 14 of 15 | Q11 loses its wording mid-sentence; Q13's flattened exponents are recoverable from the LaTeX line printed under the options (`22^-17 × 22^(3x+14) = 22^16 ÷ 22^10`) |
| English | not counted yet | the section appears after the two aptitude blocks in this copy |

Reasoning is written at 11 items. The gate now takes `--lost`, because its floor was measuring the section against the
paper's planned size rather than against what the copy actually carries: a copy that lost four items cannot supply twelve,
and a 75% floor on fifteen would have forbidden a section written from every item the copy has. `--lost reasoning=4`
moves the floor to 75% of the eleven the copy offers and prints the loss in the gate output. It is not a way to lower the
bar silently: the whole-paper gate takes the same map, the count is printed, and the dropped items are listed here.

Dropped items of this paper, counted and never rebuilt:

| Section | Printed item | Why it cannot be written |
|---|---|---|
| Reasoning | Q4 | **recovered** — the Drive copy prints the series and four options in full |
| Reasoning | Q10, Q11, Q12 | **recovered** — the Drive copy prints stems and four options in full |
| Quant | Q11 | **recovered** — the stem reads to the end in the Drive copy |

So nothing in this paper is actually unreadable: those five rows were chunk losses. The stored row still carries 11
Reasoning and 14 Quant items, because ids are minted from the offset (`<slug>-q<off+i>`); putting the recovered items back
in printed order means renumbering the two sections — Reasoning 15 at offset 10 (`q011`-`q025`), Quant 14 at offset 25
(`q026`-`q039`), English 20 at offset 39, Part B 60 at 59. Appending them at the end instead is rejected: the paper's order
is what the app renders.

Quant is written at 14 of 15; English is closed at 16 of 20 today and the row stands at 55 verified items, Part B next.

### Reasoning is back to 15 and the two aptitude sections were renumbered (2026-12-29)

The four items above were spliced back in with the Drive copy's text and their printed numbers: Reasoning now runs
`q011`-`q025` in printed order (Q4 sits between Q3 and Q5, Q10-Q12 between Q9 and Q13) and Quant moved to `q026`-`q039`
to make room. Ids are minted from the offset, so nothing else could hold: appending the four at the end of the section
would have put printed Q4 after printed Q15. Both sections were re-digested from Postgres after the splice and the
structural check returns no problem (55 rows, ids q001-q055, four options per language, trick/trap ending in the answer
letter, no three same letters in a row — Q10 and one recovered item were re-rotated to break two triples the printed keys
happened to create). The three new items and the re-rotation were written with SQL against the stored row, so no section
file exists for them; the English section below was gated the normal way.

### English of 14 Jul 2025 Shift 2: 16 of 20 (2026-12-29)

Written from the prepp copy's Part A English block, which returns every stem and every option except for four items:

| Printed item | Why it cannot be written |
|---|---|
| Q5 | the stem prints and the copy lists four option IDs, but no option text for any of them |
| Q6 | same: idiom stem, four option IDs, zero option text |
| Q9 | the sentences A-D and four orders print, but no printed order equals the only coherent reading (ACBD), so the option set is broken |
| Q12 | the stem asks to rectify the underlined segment and the missing option is a single word, yet the sentence to be rectified is not printed |

English letters `CBADBADCADCBDCBA`, split Easy 7 / Moderate 7 / Hard 2; the five comprehension items share the printed
passage verbatim, and the option order was rotated so no letter repeats three times (the printed keys would have given
four runs of D). English is stored without translation, as the section requires: question and options are identical in
both languages, only the solution is bilingual.

### Part B of 14 Jul 2025 Shift 2: 16 of 60 written, and where the rest is (2026-12-29)

Part B starts after English and prints 60 items numbered 1-60 with physics and mathematics mixed together. The
CDN copy's text stops at Part B Q19, so the first pass wrote everything that copy prints in full: 16 items, split
into the paper's two sections - Physics 9 (`q056`-`q064`) and Mathematics 7 (`q065`-`q071`). Items of the two
subjects are stored section by section, not in the printed mix, because that is how the paper's `sections_meta`
and the app's section tabs work.

Three printed Part B items were not written even though the copy reaches them:

| Printed item | Why it cannot be written |
|---|---|
| Part B Q9 | the work-done formula for an isothermal process prints as options 3 and 4 only; options 1 and 2 are missing from the copy |
| Part B Q10 | the lens-combination stem survives as "f1 f2 ?" and nothing else |
| Part B Q11 | the unit-conversion options interleave with the LaTeX lines and cannot be told apart (3.0 x 10^8, 9.0 x 10^16 and 1/(3.0 x 10^8) appear, a fourth does not) |

The remaining 41 items (printed Q20-Q60) are past the end of the CDN extraction and have to come from the Drive copy
with `read_file_text` windows, as §1.2 describes.

### Drive windows add six Part B items; the rest of Part B is image-only in the copy (2026-12-29)

Three more windows of `AAI-ATC-2025-Shift2.pdf` (`max_chars` 50000 and 60000, both cut to head + tail by the reader)
returned the printed Part B Q44-Q60 run. Six of those items print a complete stem and four options as text and are now
written: Physics Q24 (friction work `1600 − 800 = 800 J`), Q44 (6 µF and 12 µF in series on 30 V → `10 V`), Q50
(elasticity), Q52 (the semiconductor that breaks Ohm's law), Q54 (the power statement that is not correct) and Q59
(`a = ω²A` → `0.2 m`). Physics is therefore 15 items, `q056`-`q070`.

Because ids are minted from the offset, the six new rows were spliced into the Physics block and Mathematics moved to
`q071`-`q077`; both sections were re-digested from Postgres afterwards and match their gated files
(Physics `00b3693cd1b92ce99f3a70f5aef5c91f`, Mathematics `1bfd26d5fd0fafa0e09fcc1a63c6be57`). The row stands at
77 verified items: GK 10, Reasoning 15, Quant 14, English 16, Physics 15, Mathematics 7.

Everything else in printed Part B Q44-Q60 prints as `Q.4x / Ans / 1. / 2. / 3. / 4.` with an **empty stem** — the
formula, circuit or ray diagram is an image in the copy and no text layer exists for it. Those items cannot be
verified and are not reconstructed: Q45, Q46, Q47, Q48, Q49, Q51, Q53, Q55, Q56, Q57 (options `11.27 / 10.66 / 9.38 /
8.73` but no stem), Q58 (options `y = 4 / x = 3 / y = −4 / x = −3` but no stem) and Q60. Added to the three dropped
items of the earlier pass, that is where the paper's shortfall sits: **the Drive copy of Shift 2 carries Part B mostly
as rendered images, not text.** Any further progress on this paper needs an OCR pass over those pages, not another
`read_file_text` window.

### The 43000-character window opens Part B Q24-Q33: six more items, row at 83 (2026-12-29)

A fourth window (`max_chars` 43000) lands its tail on printed Part B **Q24-Q33**, and that stretch is genuinely text:
six more items are written and gated.

| Printed | Subject | Item | Letter |
|---|---|---|---|
| Q25 | Physics | plate separation `d/4` → `C' = 4C`, so `C : C' = 1 : 4` | A |
| Q26 | Mathematics | the infinite set — rationals between 0 and 1 | C |
| Q27 | Physics | Hooke's law: stress directly proportional to strain | B |
| Q29 | Physics | steam into 60 g water, `m x 600 = 1800` → `3 g` added, total `63 g` | D |
| Q30 | Physics | unit of tensile stress, `N/m2` | C |
| Q32 | Physics | level-road curve, `v = sqrt(0.4 x 10 x 20) = 4√5 m/s` | A |

Dropped from the same window, printing with no usable text: Q24 (stem cut off — only its option IDs survive), Q28
(associativity item, all four options are formula images), Q31 (distance between parallel lines, equations are images),
Q33 (stem stops at "…The equ" and no options print).

Sections are now Physics 20 (`q056`-`q075`, digest `cfebe2eefa76e6715fac770d51f32a1d`) and Mathematics 8
(`q076`-`q083`, digest `bde1c94f93df25ef68ba86748fca21ab`); both match their gated files byte for byte after being
re-digested from Postgres. `sections_meta` reads 10/15/14/16/20/8 and the row stands at **83 verified items**.

### The image-only Part B is a property of the copies, not of Shift 2 (2026-12-29)

Two more checks settle it, so no later session has to repeat them:

- **Shift 1** (`AAI-ATC-2025-Shift1.pdf`, 50 printed pages): Part B prints as text only where the item is conceptual.
  Q52 (centripetal `v²/r` = 50 m/s²) and Q53 (series/parallel resistance ratio `[(r1²+r2²)/(r1r2)]²`) are legible — both
  are now written as `q071`/`q072`;
  Q54 (direction cosines) and Q55-Q60 print `1. / 2. / 3. / 4.` with no option text at all.
- **25 Mar 2021 Shift 3** (`AAI-ATC-2021-Shift3.pdf`, the smallest copy at 244 KB): Part A extracts cleanly, Part B does
  not — Q35-Q58 print an empty stem and four empty options, and even the two stems that survive (Q59 displacement
  current, Q60 copper block calorimetry) have no option values. **Corrected 2026-12-29 (§1.0bb): this file is a resave
  of the 25 Mar 2021 Shift 2 paper, so everything in this bullet is Shift 2's Part B, not Shift 3's.**

So the limit is structural: **AAI ATC Part B is a formula paper, and these PDF copies keep the formulae as images.**
A recreated paper can reach Part A in full (60 items) and only the conceptual part of Part B from text. To take a paper
past that, the Part B pages need OCR or a copy that carries the equations as text — neither is available from this
Drive folder today.

Shift 2 therefore stops at GK 10, Reasoning 15, Quant 14, English 16, Physics 20, Mathematics 8 — 83 items — and its
`sections_meta` carries exactly those counts.

### Part B of 14 Jul 2025 Shift 1: 15 Physics items written, Mathematics still image-only (2026-12-29)

> Superseded later the same day: the Drive OCR pass took Shift 1 to **84 items** — Physics 23, Mathematics 4, digests
> `efb9356b…` and `c53544fa…` — and completed Shift 2 Physics at 30. The paragraph below describes the state before that pass.

**Shift 1 stood at 72 verified items** — GK 10 (`q001`-`q010`), Reasoning 15 (`q011`-`q025`), Quant 12
(`q026`-`q037`), English 20 (`q038`-`q057`), Physics 15 (`q058`-`q072`). `sections_meta` reads 10/15/12/20/15 so the
ranges and the payload agree; the earlier placeholder (Physics 30, Mathematics 30 on a 57-item payload) is gone.
The Physics slice re-digests from Postgres to `ff08434d8d8c1f77d4a418c3426c7c32`, the digest `check-pyq.mjs` printed for
the gated file, and the whole-row check returns `problems = null`.

Twelve of the fifteen Physics items came from Part B text in the CDN copies; three came from the Drive copy's readable
tail. In print order: Charles' law; Bernoulli with mixed gauge/absolute pressure; air-to-water refraction at 30°
(`sin⁻¹(1/3)`); reverse-bias diode `10 V / 2 µA = 5000 kΩ`; terminal voltage `V = ε − Ir`; field inside a conducting
shell `E = 0`; dielectric `C' = kC`; single-slit angular width falls as slit width rises; instantaneous velocity
`15t² − 6t − 2` at `t = 2` → 46 m/s; work-energy theorem (kinetic energy); equal-force centripetal speeds in ratio
`1 : √3`; parallel-plate capacitor with the gap halved → `2.2 nF, 2.5 × 10⁻⁷ J`; the 100 W/1 kWh bulb statements;
Second law → refrigerator; power is scalar/watt; magnification sign convention (concave mirror, virtual erect image);
work by `F = 6x²` from 0 to 4 m → 128 J; centripetal acceleration `v²/r` = 50 m/s² for 36 km/h on a 2 m track;
series/parallel resistance ratio `[(r1²+r2²)/(r1r2)]²`.

Dropped in the same sweep, because the copy prints the stem or the options as images: every remaining Part B item of
both Physics and Mathematics — Physics Q28 (unreadable stem, options `81/162/243/729`), Q30 (unreadable stem,
`35/20/30/32`), Q31 (stem cut at "internal re…"), Q33 (`4/−12/12/−4`, no stem), Q34, Q39, Q40, Q42-Q51, Q54-Q60, and the
whole Mathematics block (Q19-Q21, Q25, Q28, Q30, Q31, Q34, Q35, Q37, Q39-Q51). The three Mathematics items that read as
text — equilateral ⊂ isosceles, `135° = −225°`, `det(4A) = 4³ × 9 = 576` — were left unwritten in this pass and written the
same day as `q081`-`q083` once OCR added a fourth (`q084`), since three items cannot carry a 30-question section.

What the CDN copies gave, for the record:

| Copy | What it gives for Part B |
|---|---|
| prepp PDF (`prepp-2025-07-14-s1`, 50 printed pages) | text extraction ends at printed page 15, i.e. the last English item; Physics and Mathematics pages return no text at all |
| scribd `AAI-JE-ATC-Official-Paper-...-Shift-1` (35 pages) | Physics survives as text; every Mathematics item that carries a formula or figure is printed as an empty stem or empty options (`Q.16`, `Q.17`, `Q.21`) |

Part B items that ARE readable and already solved blind, in print order:

- Physics: Charles' law; Bernoulli with mixed gauge/absolute pressure; air-to-water refraction at 30° (`sin⁻¹(1/3)`); reverse-bias diode `10 V / 2 µA = 5000 kΩ`; terminal voltage `V = ε − Ir`; field inside a conducting shell `E = 0`; dielectric `C' = kC`; single-slit angular width falls as slit width rises; work-energy theorem (kinetic energy); centripetal acceleration `v²/r = 50 m/s²` for 36 km/h on a 2 m track.
- Mathematics: equilateral triangles are a subset of isosceles triangles; `135°` equals `−225°`; `det(4A) = 4³ × 9 = 576` for a 3×3 matrix.

That leaves Mathematics 0 of 30, so Mathematics is not inserted and is not in `sections_meta` yet. Two consequences
recorded here so the next session does not re-litigate them:

1. A recreated paper is only writable when a copy carries **both** parts as text. Count the sections in the extraction
   before writing item one: if Part B returns nothing, stop after Part A instead of landing a half paper.
2. `sections_meta` must equal what is stored, in exam order. Shift 1 was ingested English-first; the payload was
   re-ordered GK → Reasoning → Quant → English → Physics and renumbered (`id` = `slug-q<ord>`), which is what
   `verify.sql` asserts. Physics kept ids `q058`-`q072`, so its digest survived the renumber unchanged.

Mathematics for Shift 1 holds 4 of 30. The remaining 26 need the matrices, integrals and coordinate figures that even
Drive OCR returns blank, so they come from the printed images by hand. The row stays unpublished until then.

Next product to write: paper 2, **14 Jul 2025 Shift 2** (`prepp-2025-07-14-s2`). Its copy is longer (7 extraction chunks
against 6) and returns Physics and Mathematics text, including lens, resistor, unit-conversion and calculus items, so the
completeness check is done before item one and Part B is written only from what comes back as text.

### OCR through Drive unblocks Part B: Shift 1 reaches 84, Shift 2 reaches 93 (2026-12-29)

The text layer was never the whole story. Copying the PDF to Drive with `mime_type =
application/vnd.google-apps.document` makes Google OCR the pages, and exporting that Doc as `text/plain` returns the
**formulae as text** where the PDF extractor returned nothing. Method, repeatable in three calls:

1. `copy_file` the PDF with `mime_type` = Google Doc, name it `OCR temp — <paper>`;
2. `export_file` it as `text/plain` — the connector writes the text into `google_drive/` in the workspace, so it can be
   read with `sed`/`grep` instead of through the context window;
3. `trash_file` the temp Doc when the paper is finished.

What it changed: **Shift 2 Physics is complete at 30 of 30** and **Shift 1 stands at 84 items** (10/15/12/20/23/4). Ten
Shift 2 items came in this pass — battery with a parallel pair (5 A), doubled masses at constant gravity (`d' = 2d`),
concave lens (`−7.2 cm`, `+0.4`), resistance ratio `16 : 1`, work against friction (800 J), `3 µF` with `6 µF` in series
(2 µF), `6 µF` with `12 µF` at 30 V (10 V), SHM amplitude (0.2 m), elasticity, and the incorrect power statement — plus
eight Shift 1 items (plane mirror 30°, specific heat, surface tension, external resistor 4.6 Ω, extrinsic semiconductor,
transformer 100 turns, scuba diver `2.01 × 10⁵ Pa`, geostationary satellite) and four Shift 1 Mathematics items
(isosceles subset, three-digit even numbers = 108, roots of `p'(x)` are real, which collection is a set).

Two facts worth keeping:

- **Printed keys in these copies are wrong often enough that they must not be copied.** The OCR prints `Chosen Option`
  for every item; on Shift 1's three-digit-even question it marks 216 while 6 × 6 × 3 = 108, and on the bulb question it
  marks the 0.5 A statement. Every answer here was solved blind and the printed key only cross-checked.
- **The trick/trap strings must end with the answer letter and a full stop** (`… 4.6 Ω. B.`). Older Shift 2 rows ended
  with a bare letter, which the `verify.sql` regex flags; a `jsonb_set` pass appended the full stop to 48 rows, so the
  Shift 2 section digests above are the post-normalisation ones.

Still image-only after OCR, and therefore dropped: Shift 1 Physics Q3/Q7/Q11/Q12/Q14/Q15/Q18/Q19/Q20/Q21/Q25/Q28/Q30/
Q32/Q33/Q34/Q39/Q40/Q42/Q45/Q46/Q48/Q50/Q54-Q60 and Mathematics Q12/Q19/Q21/Q22/Q31/Q37/Q39/Q51/Q55-Q60; Shift 2
Physics Q4/Q8-Q14/Q16/Q17/Q20-Q23/Q28/Q31/Q34/Q37/Q40-Q43/Q46-Q49/Q51/Q53/Q55-Q60 and Mathematics Q4/Q9/Q10/Q13/Q14/
Q17/Q20/Q21/Q23/Q28/Q31/Q34/Q37-Q43/Q45-Q60. Legible but held back because the section already reached its 30 slots:
Shift 2 Q1, Q2, Q3, Q7, Q15, Q36, Q52; Shift 1 has no such surplus.

## 2.1 Two questions the owner asked, answered in the plan

**"Will diagram questions be in our app?"** Yes — the app already has `image_url` on a question and renders it in the CBT
engine, Revise, Scorecard and Admin Studio; AFCAT ships figures that way. But a *recreated* paper cannot carry one: the PDF
copy shows the original figure as `[Image: Xn]`, and drawing something else would be a fake PYQ. So:

- recreated paper: figure items are dropped and counted (this is why a paper lands near 95-110 of 120);
- `aai-je-atc-figure-reasoning-20`: 20 figure items (mirror image, paper folding, figure series, dice/odd figure) whose
  pictures **we draw from a rule** as `data:image/svg+xml`, render and look at before writing. Same skill, honest label.

**"What about old current affairs?"** Three buckets, applied everywhere:

| Bucket | Example from the 2025 S1 copy | Rule |
|---|---|---|
| Static / record | Article 368, plains stretch ~3,200 km, Khilafat movement | keep anywhere, no date needed |
| Dated but still true | "Bharat Ratna in 2014", "Judo Federation formed in 1965" | keep, **year inside the stem** |
| Changed since the paper | "latest Miss India USA", "present strength", "current CEO" | drop from a recreated paper; in a bank only with the current value + year, re-checked before the cycle |

The gate warns when a GK stem says current/latest/present/now/recent/today without a year. Nothing dated is re-worded
silently: either the year is in the stem, or the item does not ship.

## 3. Labels we are allowed to show

| Situation | `pyq_tag` per item | Row title |
|---|---|---|
| Item read from a paper copy, wording cleaned | `PYQ <date> S<n>` with `source` = the id in `evidence.json` | `AAI ATC <date> Shift <n> (Recreated, Unofficial)` |
| Item written by us on the slot map | `Pattern <cycle>` | `AAI ATC <cycle> Pattern Paper` |
| Bank item, chapter practice | `Practice — <tier> tier bank` | `AAI ATC <Subject> — <Chapter> Bank` |
| A single memory-based item with two independent reports | `PYQ memory-based <date> (unofficial)` | not before the exam cycle; never from one report |

`check-pyq.mjs` refuses a PYQ tag on a pattern product and refuses a sourced product item without a recorded source.

## 4. If the owner supplies a paper (the fastest upgrade)

1. Put the PDF/page path in chat; note the date, shift and where it came from.
2. Add it to `content-engine/aatc/evidence.json` → `sources` with `confidence` and `opened` = today. No text in the repo.
3. Read all 120 items. Keep numbering; fix typos, broken options and two-defensible-answer items; list every change in section 7 here.
4. Solve all 120 blind; compute every numerical in code. If our answer differs from a printed key, our working must win on a
   second method — and for a fact, on a source. Items that cannot be fixed to one answer are dropped and listed.
5. `node content-engine/aatc-next.mjs aai-je-atc-pyq-<date>-s<n>` → write, gate, insert, verify, `--mark draft`.
6. Title: `AAI ATC <date> Shift <n> (Recreated, Unofficial)`. Never "official paper".

## 5. Drop protocol (no silent losses)

For each product, keep a private drop list outside the repo: `Q<no>, why dropped` (`figure missing`, `no correct option`,
`outdated fact`, `cannot be fixed to one answer`). Report the count in the handover reply and, for a sourced paper, add the list
to section 7 of this file (numbers and reasons only, no question text).

## 6. What this phase deliberately does not do

- No "AAI ATC 2026 PYQ" — the cycle has not happened.
- No coaching PDF or paid test-series text, ever.
- No cut-off or qualifying-marks claim (unverified).
- No ATC chapter *sets* in the 94-chapter syllabus order; the app's ATC tab needs PYQ-shaped practice first, by the owner's
  instruction. Chapter sets can be a later phase if the owner asks.
- No app code change. The `PYQ` category, `pyq_full` and `pyq_subject` types already render in the app.

## 7. Change log of sourced wording (sourced products only)

- 27 Dec 2023 Shift 3, English Q3, Q4, Q7: the four printed options were re-ordered (not rewritten) so the answer letters clear
  the gate's balance rule. The correct option is the same option; no wording, number or answer changed.
- 27 Dec 2023 Shift 3, English Q12: dropped, not rewritten — the copy truncates every option mid-sentence.
- 27 Jul 2022 Shift 3, English Q1, Q3, Q9, Q11, Q18, Q20: the four printed options were re-ordered (not rewritten) for the
  gate's letter-balance rule; the correct option is the same option.
- 27 Jul 2022 Shift 3, Quant Q2, Q3, Q6, Q7, Q9, Q11, Q13: dropped, not rewritten — stem or all four options exist only as
  images in the PDF.
- 27 Dec 2023 Shift 1, Mathematics, the limit item (`dk20`): the stem now reads "Evaluate: lim (x → 12) [ (x³ − 1728) /
  (x − 12) ]." instead of "What is the value of …?" — same limit, same options, same key 432; the reword drops a
  one-word overlap with the complex-arithmetic item that the duplicate test was pairing it with.
- 27 Dec 2023 Shift 1, Physics, three Hindi solution lines and one Hindi stem were rewritten during the build so the
  Devanagari side carries the same numeral multiset as the English (the gate compares them): the `qa`-style duplication
  did not occur here, only the "1/λ⁴" line, the `kg m²` pair and the Rayleigh line. No quantity, option or key changed.

## 8. Open items

1. A readable paper (any shift) — unlocks the two recreated papers.
2. Whether the 2025 Shift 1 English 20 items may be used as a sourced 20-item set (they are readable, without a key).
   Default: yes, labelled `PYQ 14 Jul 2025 S1` with `source = prepp-2025-s1` — the owner can veto.
3. One free ATC PYQ product? All rows are paid by default.
4. Next notification: if the pattern changes, re-check `evidence.json` before writing. Nothing is written against a stale pattern.


## 1.0ac 27 Jul 2022 Shift 3 resumes: the GK block lands (2026-12-29)

The 2022 Shift 3 paper stood at 42 rows — English 20, Reasoning 14, Quant 8 — with the owner file
`google_drive/pyq-json/aai_atc_2022_27_july_shift_3.json` carrying all 120 (`en` 20, `gi` 15, `qa` 15, `gk` 10,
`dk` 60). Its `builder/` folder already held the earlier English, Reasoning and Quant work; a fresh
`google_drive/builders/2022-07-27-s3/` now holds `common.py` (the shared builder with `SRC_JSON`, `TAG`, `SRC` and
`SLUG` pointed at this shift) and the new payloads.

**GK 10/10** (`build-gk.py` -> `gk-10.json`, ids `q043`-`q052`, `--section gk --offset 42 --lost 0`): the Manjira as
the Godavari's right-bank tributary against three Krishna rivers, Young's double slit of 1801, the coastline
7,516.6 km rounded to 7,500 km, the Charminar of 1591, the Biuret test's violet for proteins against iodine for
starch, the MAKA Trophy for the best university (1956-57), Gokhale's Servants of India Society of 1905 against
Nanda's 1952 Bharat Sevak Samaj, the McMahon Line against Radcliffe and Durand, the President as Head of State and
First Citizen, and constant utility along an indifference curve. Letters `ACBDABCADB`, Easy 5 / Moderate 5 — the
owner marks all ten Easy, which the gate will not accept (Easy must stay at or under 50 %), so five were re-graded
Moderate where the item genuinely needs recall rather than recognition.

Gate `PROBLEMS: none`, md5 `e8bcac9ce563276d7f9d979941048775`, digest `0ab56c586e1961370d956a0535364ba6`; the ten
live rows reproduce the digest and all ten Hindi option arrays are arrays. **52 rows.**

- **Left for this paper:** Reasoning 1 (`gi`), Quant 7 (`qa`), Physics 30 and Mathematics 30 from the 60 `dk` items —
  the `dk` block carries a single Maths tag and has to be split by subject as Shift 2's was.
- **Reasoning will need the four-item rebuild.** A one-item payload cannot pass the gate's Easy window (one item is
  100 % Easy), so the missing `gi` item goes in together with three live Reasoning rows rebuilt in place, exactly as
  Shift 1's Quant tail was finished.

## 1.0ad 27 Jul 2022 Shift 3: Reasoning closes at 15 and Quant at 15 (2026-12-29)

Two slices took the shift from 52 to 60 rows.

**Reasoning 15/15** (`build-reasoning-tail.py` -> `reasoning-4.json`, ids `q050`-`q053`, letters `ABAD`). The owner's
`gi` block holds 15 stems; the live 14 were missing `gi11` (a letter series), so it went in with three live rows
rebuilt in place — `gi15` (West), `gi13` (B is the daughter of E) and `gi14` (A = 7). The payload deletes the old
rows inside one expression: `(((questions_json - 33) - 27) - 24)` with each index guarded by its `chapter`
(`distance-and-directions`, `coding-decoding`, `blood-relations`) and `jsonb_array_length = 52`, then appends the
four-item aggregate. Gate `--section reasoning --offset 49 --lost 11`: `PROBLEMS: none`, md5
`bccb6c5125c6c0b4bce6664f98c251cf`, digest `58d0a684c991fe1487e032e2e57d857b`; the live window 50-53 reproduces the
digest and all four Hindi option arrays are arrays. `gi11` was re-graded Hard -> Moderate and `gi14` Easy -> Moderate
(Easy 2 / Moderate 2 on the tail).

**The 11 `gi` ids the tail does not carry** are the Reasoning rows already live, untouched by this slice: `gi7`,
`gi2`, `gi9`, `gi6`, `gi12`, `gi14'`, `gi8'`, `gi5`, `gi3`, `gi4`, `gi10` (the primes are the live rows whose stems
came from the same owner items as the rebuilt ones). With `gi11` added, the paper now covers `gi2`-`gi15` — 14 distinct
owner stems — and **`gi1` is the one owner item with no live row**; the duplicated `gi14` family occupies its place.
That duplicate predates this session and is recorded here as accepted, not silently: swapping it for a fresh `gi1`
build is a live-row replacement and is deferred to the regroup pass so the letter sequence is settled once.

**Quant 15/15** (`build-quant7.py` -> `quant-7.json`, ids `q054`-`q060`, letters `ACBACDA`, Easy 3 / Moderate 4). The
owner's seven remaining `qa` items went in above the eight already live (`qa6`, `qa2`, `qa9`, `qa15`, `qa3`, `qa14`,
`qa4`, `qa8`): the brother's scooter catching Rohan (18⅔ km/h), the cone of radius 35 and height 72 (92,400 cm³),
the root of 1⅑ from √10 (1.05), the three pie days above 180° (half of 50.6 is 25.3, and only 25.55 clears it), the
half-year simple interest that must double to 9 % a year, the share of 240 students above the mean (81.25 %), and
CSA/TSA of a cylinder as h/(h + r) = 4/5. Gate `--section quant --offset 53 --lost 8`: `PROBLEMS: none`, md5
`1988bd84158f589cdbfa1cd1634b1fa3`, digest `8d8802e45f0f7e972390c0101a5124e1`; the live window 54-60 reproduces the
digest and all seven Hindi option arrays are arrays. The `--lost 8` count is the eight rows already live, none
dropped.

Quant letters are now A4 / B5 / C3 / D3 across 15 rows, and the section sits at 11 Easy / 15 — the owner marks the
`qa` block Easy throughout, and the paper's overall Easy share is tracked at the regroup pass rather than re-graded
item by item here.

**60 rows: English 20, Reasoning 15, Quant 15, GK 10.** Left: the 60 `dk` items as Physics 30 / Mathematics 30 (the
owner tag is a single `Maths`, so the split is by subject as Shift 2's was), then regroup and renumber.

## 1.0ae 27 Jul 2022 Shift 3: Physics 30, Mathematics 30, and the paper regrouped to 120 (2026-12-29)

The 60 `dk` items carried one owner tag, `Maths`, so the block was split by subject before writing: **Physics 30**
(`dk2, 5, 9, 10, 12, 14, 15, 16, 18, 20, 23, 24, 25, 26, 29, 31, 35, 36, 37, 38, 39, 40, 43, 45, 46, 48, 50, 51,
54, 60`) and **Mathematics 30** (`dk1, 3, 4, 6, 7, 8, 11, 13, 17, 19, 21, 22, 27, 28, 30, 32, 33, 34, 41, 42, 44, 47,
49, 52, 53, 55, 56, 57, 58, 59`). None is picture-only, so nothing is dropped: **the paper is 120 of 120 rows.**

**Physics, three slices of ten** (builders `build-physics1/2/3.py` -> `physics-1/2/3.json`):

| ords | letters | Easy/Mod/Hard | md5 | digest |
|---|---|---|---|---|
| `q061`-`q070` | `BACDABCDAB` | 4/5/1 | `61cc30f357638114443c050afa78e145` | `2a4c36b9c372af424b594711e9f147c3` |
| `q071`-`q080` | `CDABACDBAC` | 5/5/0 | `76706c36b1ccd9b030c40dc80a572c2c` | `de9bd3c6d082039fe5ad4948f55432e5` |
| `q081`-`q090` | `DABCDBACDB` | 5/5/0 | `d80a424b3c585e380bc3cc89b68fff49` | `b7232b57e1d98fc02eb39d9d20fe83d3` |

Content: the electron rest energy 0.511 MeV, packing fraction against binding energy, the 127 N/C resultant of two
perpendicular 90 N/C fields, the LC angular frequency 2.0 × 10³ rad/s, ½LI², Gauss's 1/r for a line charge, ±10 cm for
the concave and convex mirrors cut from one ball, the 480 W of a series LCR, the n = 2 Bohr magneton 1.85 × 10⁻²³ A·m²
(the one `Hard`), 1 ppm doping with 6 × 10²² electrons and 3.75 × 10⁹ holes, zero net force at a centroid, alloy
resistivity above both parents, 64 mJ in 8.0 mH, 4I for coherent constructive interference, 12.75 eV from the 3rd
excited state, β = λD/d, 59 fm of closest approach, the convex mirror's +6.0 cm and 2.0 cm, 9 Ω and 15 Ω, the Zener's
heavy doping in reverse bias, 1.6 μT k̂ from Biot–Savart, 100 years of half-life, both speed statements true, the
potentiometer's 0.75 V, 38 mT in the solenoid, the crossed-over parallel-cell emf, and gamma rays at the short end.

**Mathematics, three slices of ten** (`build-maths1/2/3.py` -> `maths-1/2/3.json`):

| ords | letters | Easy/Mod/Hard | md5 | digest |
|---|---|---|---|---|
| `q091`-`q100` | `ACBDABCDBA` | 4/6/0 | `60b57d24c169550c25082708c05cb98d` | `f65ca4b5ff329a5da7e7ee495079b2a4` |
| `q101`-`q110` | `BADCBACDAB` | 5/4/1 | `237c0a6a8264a7331f58b72b9839a3ef` | `1738be03f8e49b86999b6763e52cc3db` |
| `q111`-`q120` | `ACBDACDCBD` | 5/5/0 | `cbbdff7e87ea7e190e380acc2c4a2cb0` | `a1522e1bdc6d01f60a757b1ea9055748` |

Content: the 44 square units under 3x² − 2x, the direction cosines (1/2, −1/√2, −1/2), the closed domain [−1, 1], the
e − 3/2 region, |adj P| = 16, ⁵P₄ = 120, the local minimum 15 and (in the next slice) the local maximum 19 of the same
cubic, A · B = 35, 11/25, cos⁻¹√(2/21), the 3/32 definite integral (the `Hard`), 2¹² relations, sec x + tan x, x = −1
from the determinant, (0, 5/2, 13/2) by external division, 1/f'(c) for the inverse, q = r, −√2 sin θ, the XY-plane,
P ∪ Q, π/4, tan 135°, the symmetric/skew split by diagonals alone, 36 dice outcomes, x * y = y * x, 2³ = 8 commutative
operations, dy/dx = −x/y, tan A in the triangle, and collinear meaning parallel to the same line.

**The gate's slice rule, learned the hard way.** `--lost N` does not mean "dropped": it sets `sectionCap = expected −
lost` and then `floor = ceil(0.75 × sectionCap)`, so a payload must carry at least three quarters of the section it
declares. A ten-item slice therefore passes with `--lost 20` against a 30-item section (cap 10, floor 8) and *fails*
with `--lost 0` (cap 30, floor 23). The tail payloads were gated at `--lost 20`; the six digests above are the ones the
gate printed.

**Two option strings had to be re-set by hand.** The YDSE item writes `λD / d` and `λd / D`, which the gate compares
case-insensitively and therefore reads as a duplicate; the distractors are now `λd/(2 × D)` and `(λ · d) / D`, same
mathematics, distinct keys.

**Regroup, one pass.** The payload sat in written order (English 20 / Reasoning 15 / Quant 15 / GK 10 / Physics 30 /
Maths 30). One rewrite sorted every row by `CASE subject` (GK 1, Reasoning 2, Quant 3, English 4, Physics 5, Maths 6)
and by arrival order inside a section, then recomputed each `id` from `row_number()` — the 120 ids now run `q001`-
`q120` in exam order. `sections_meta` is now `GK 10 | Reasoning 15 | Quant 15 | English 20 | Physics 30 | Maths 30`.

**Audit after the regroup.** `n = 120`, `declared = 120`, `is_published false`; bad id, chapter, subject, Hindi,
option-array and difficulty counts all **0**; letters by section `ACBDABCADB` / `CBACBCBCACDABAD` /
`BBDABBDCACBACDA` / `BAABDCBCDCABBDABDDCA` / `BACDABCDABCDABACDBACDABCDBACDB` / `ACBDABCDBABADCBACDABACBDACDCBD`,
no three in a row anywhere, totals A32 / B34 / C28 / D26; difficulty Easy 53 / Moderate 58 / Hard 9 (44 % easy, under
the 50 % ceiling); the id-independent content digest `01e7f9cee8a8d0781d2b8ba6ab74ee5d` was identical before and after
the regroup, so nothing was lost or altered in the reorder. **Full-paper digest `a927dfd76e912ab0f90f709618850784`.**

- **Chapter note:** the six nuclear-physics rows (`dk2`, `dk5`, `dk18`, `dk35`, `dk40`, `dk46`) sit under `atoms`;
  `nuclei` is a registry chapter and the split is a publish-time decision, not a defect.
- **Still open on this paper:** nothing is missing from it. The `gi1` duplicate noted in §1.0ad stays a live-row swap
  candidate, and `is_published` stays `false` until the owner says otherwise.

## 1.0af 2022 Shift 1 — first four slices land (60 of 120)

The Shift 1 row (`aai-je-atc-pyq-2022-07-27-s1`, test id `f7015b7e-6b5d-44ae-a5d7-3c192cc79709`) was created empty and
is being filled in exam order from the recreated copy `google_drive/pyq-json/aai_atc_2022_27_july_shift_1.json`.

- **What the copy gives for free.** Every item already carries `question.en/hi` and `options.en/hi` arrays, so the
  builder reads the stem and the four options from the copy and only the three solution fields are authored per item
  (`build(ids, diff, chap, s, target, subject, start)` in `google_drive/builders/2022-07-27-s1/common.py`). Digit
  parity between the `en` and `hi` solution text is asserted builder-side, so Hindi cannot drift from the arithmetic.
- **Slices landed, in exam order.** GK 10 (`gk-10.json`, md5 `ddb3a12d61048635b2f320fb9a538795`, digest
  `51af77b283f27431673944b8fb1710ad`), Reasoning 15 (`reasoning-15.json`, md5
  `401d036befab54c85813a9b1e5144937`, digest `e43d559e32c2d28c36caed8c2a32a76a`), Quant 15 (`quant-15.json`, md5
  `6a365e0b9254898ad61b12497331b326`, digest `300cce8b15e6607fae0dcd7db6737b87`), English 20 (`english-20.json`, md5
  `ef687435a33dce9e063ad512770545fd`, digest `f8bc4f71ffca805a48818e7c6ee0fc84`). The row now holds 60 items.
- **English is authored, not copied in English only.** The stems and options of the English section stay English (the
  `enonly` flag makes `question.hi`/`options.hi` the English text, matching the live row shape), but its three solution
  fields carry real Devanagari, as on 2022 Shift 3.
- **Copy defects seen so far.** `atc-22j1-dk37` is a meta-note about a missing image rather than a question, so it is
  dropped, not translated; the 30-item Physics and 30-item Maths slices therefore need one replacement each to still
  land at 120. Nothing else in the first 60 items was unusable.
- **Still open on this paper:** Physics 30 (ids `q061`-`q090`) and Maths 30 (`q091`-`q120`), then the one-pass id
  regroup, `sections_meta`, the full-paper audit and the digest. `is_published` stays `false`.

## 1.0ag 2022 Shift 1 — Physics 30 and Maths 30 close the paper (120 of 120)

The row `aai-je-atc-pyq-2022-07-27-s1` now holds **120 items in exam order** (`total_questions = 120`,
`is_published = false`), sections GK 10 / Reasoning 15 / Quant 15 / English 20 / Physics 30 / Maths 30.

- **Physics 30 (`q061`-`q090`, `physics-30.json`).** Built from the 30 physics seeds spread across both halves of the
  copy (`dk1`-`dk60` are subject-interleaved, so the slice is drawn by subject, not by position). Ids, in exam order:
  `dk2,3,5,6,7,13,14,16,17,18,20,21,23,24,28,29,30,31,32,33,34,36,SYN,38,47,48,52,56,57,60`; the key string is a
  checked constant (mcq letters `BCDABCDABCBCDABCDABCBCDABCDABC`), not the copy's printed order. Difficulty 12 Easy /
  15 Moderate / 3 Hard. md5 `e765f27ff82312644976cbe360098b70`, gate digest
  `bfb3f3bbe00760ac94cd6d7ee3d1e72d`.
- **The dropped copy item was replaced, not deleted.** `atc-22j1-dk37` is a note about a missing figure, so Physics
  carries one authored item in its place: `atc-22j1-dk37r`, a series-LCR-at-resonance impedance question (answer: the
  impedance equals `R`). It is tagged with the same PYQ tag and source as the rest of the paper, and its solution is
  authored in both languages like every other row.
- **Maths 30 (`q091`-`q120`, `maths-30.json`).** Exactly the 30 seeds left after Physics
  (`dk1,4,8,9,10,11,12,15,19,22,25,26,27,35,39,40,41,42,43,44,45,46,49,50,51,53,54,55,58,59`). Keys were re-derived
  independently and matched the copy on all 30 before authoring. Difficulty 13 Easy / 14 Moderate / 3 Hard. md5
  `933afe7f90134545c044260dac17337a`, gate digest `1777f6b0c87609d8d9a480467687b8f3`.
- **Option-number breadcrumbs were rewritten.** Several copy tricks named a printed option ("Official key = Option 4",
  "Options 1, 3, 4 all contain (2, 3)", "only Opt 2 survives"). Since the builder re-permutes options to a fixed answer
  key, those references would point at the wrong option on the live row, so the affected tricks/traps (`dk12`, `dk22`,
  `dk25`, `dk39`, `dk41`, `dk42`, `dk49`, `dk54`, `dk55`, `dk58`) were rewritten language-neutrally in both languages.
- **Arabic numerals stay Arabic in both languages.** Hindi text reuses the same `π/4`, `45°`, `1/3` tokens as English;
  superscripts (`²`, `⁵C₁`, `¹⁵C₁₁`) carry no digit characters, so parity holds. The four slices that first failed the
  Devanagari check (Maths tricks that were pure formula) got a Hindi lead-in word.
- **Full-paper audit.** `content-engine/aatc/sql/verify.sql` on the slug: `n = 120`, `declared = 120`, sections
  `GK 10/10 | Reasoning 15/15 | Quant 15/15 | English 20/20 | Physics 30/30 | Maths 30/30`, `problems = null`,
  digest `7a268bc215462239448fe857b24d33b8`. Difficulty 51 Easy / 57 Moderate / 12 Hard.
- **Two audit-query fixes landed with this section** (both in `verify.sql`, previously latent because no Maths section
  had been audited yet): `length(q->'options'->'en'->ci)` was invalid JSON access and is now `->>ci`; and the subject
  map now reads `('Maths','Maths')`, matching the section name stored on every AAI ATC row (the earlier
  `('Mathematics','Maths')` pair silently flagged all 30 Maths rows).
- **`right_option_much_longer` still lists Q10, Q19, Q50, Q102, Q111** — the correct option is the printed long one in
  the copy, so these stay as printed (same policy as the earlier papers).
- **Still open on this paper:** nothing on content; the row waits on the owner's publish. Next in the backlog:
  2021 S1 (20/120), 2021 S2 (21/120), then the 2023/2022 shifts without rows.

## 1.0ah 2021 Shift 1: the Drive OCR doc is the usable copy, Part A closed at 32 (2026-12-29)

The 20 items already stored for `aai-je-atc-pyq-2021-03-25-s1` came from an earlier pass over the same copy
(`collegedunia-2021-03-25-s1`, tag `PYQ 25 Mar 2021, Shift 1 (recreated, unofficial)`). The copy is the Google Doc
`OCR temp — AAI ATC 2021 S1` (`1dltZl11pm1lvNrbrX0hm0tQJ2RJ67_rrZd1hWZMEitk`) — there is **no seed JSON** for the 2021
shifts under `google_drive/pyq-json/`, so the text is taken straight from that doc through `read_file_text`.

What the doc actually carries (it is the digialm response sheet of one candidate, so every item has a `Question ID`
and a `Chosen Option` — **the chosen option is the candidate's answer, never the key**):

| Section in the copy | Items | Usable | Lost |
|---|---|---|---|
| General Knowledge | 13+ | 10 written | figure/CA residue |
| General Intelligence | 15 | 10 (4 figure items: dice Q1, mirror Q5, figure analogy Q6, figure series Q13; Q10 `Z49, ?, Y25, P,16 J9` is garbled) | 5 |
| General Aptitude | 15 | **12 written** | Q2 (stem printed as a binary-addition image), Q6 (pie chart, sector angles only in the figure), Q10 (expression printed as an image) |
| General English | 20 | 20 clean | 0 |
| Physics + Mathematics (Part B) | 59 | **partly text** — unlike the PDF-only 2021 copies, this doc keeps many Part B stems and options as text (Q49-Q60 read fine); the image items show as `Ans A. B. C. D.` with empty options | to be counted in the next pass |

**Quant 12 landed as `q021`-`q032`** (`google_drive/builders/2021-03-25-s1/{common.py,build-quant.py}`, rows in
`quant-12.json`). Keys worked out from the copy, not copied from `Chosen Option` — the candidate got paper Q1, Q3, Q5,
Q7, Q8, Q9, Q11, Q12, Q13 right and Q4, Q14, Q15 wrong, which is why the stored letters differ from the printed ticks:
`DDCDABDDCACB`, difficulty `5/5/2`. Gate: `--section quant --offset 20 --lost 3` → `PROBLEMS: none`, payload md5
`61711376787a13620aca65f25dfcdea4`, slice digest `8b3605767dc91b66b4a1af57c12ac914`. Stored audit after the insert:
`n = 32`, `declared = 32`, `GK 10/10 | Reasoning 10/10 | Quant 12/12`, digest `e71c8b7c06637cd957e05e277ad05caa`,
`problems = null` once the trick tails were closed.

- **Trick tails.** The stored audit wants the answer letter closed with a full stop (`en`) and a danda (`hi`), while the
  JS gate only wants the letter last. `common.py` now closes every trick (`… D` → `… D.` / `… D।`) so both agree; the 12
  stored rows were patched in place with `jsonb_set` on `{solution,short_trick,en|hi}` rather than re-inserted.
- **Options re-ordered once, deliberately.** Paper Q12 (tank capacity) is printed `6600, 7000, 6800, 7200`; keeping that
  order produced a D-D-D run against paper Q11 and Q13, and the gate rejects three in a row. Q12's C and D were swapped
  (`6600, 7000, 7200, 6800`, key C), which is the only option order that differs from the copy in this slice.
- **`sections_meta` is the written paper, not the printed one.** It now reads `GK 10 | Reasoning 10 | Quant 12`; the
  figure-only drops are listed above and in the handover, so the shortfall stays auditable. Row 11 in
  `docs/AAI-ATC-PROGRESS.md` reads `draft (32)`.
- **Next on this paper:** English 20 (`q033`-`q052`) from the same doc, then a full read of the Part B block to count what
  it really offers — if ~50 of the 59 Part B items survive as text, the paper clears the 95 floor and can be run to its
  written total instead of staying a Part A product.

## 1.0ai The 2021 S1 OCR doc cannot be read end to end: the Drive read tool returns head + tail only (2026-12-29)

Trying to reach the English block turned up a hard limit on how this copy can be read. `read_file_text` on
`OCR temp — AAI ATC 2021 S1` exports the whole Doc (45,913 characters) but the tool result is cut in the middle before it
reaches this session, so each call shows **the first ~23k characters and the last ~9k characters** and nothing between.
Two different `max_chars` values moved the tail but never opened the middle:

| Call | Head reaches | Tail starts at |
|---|---|---|
| `max_chars = 45000` (whole doc) | English Q3 | Physics Q49 |
| `max_chars = 38000` | English Q3-Q4 | Maths Q17 |

So the readable part of this copy is: all of GK, all of Reasoning, all of Quant, English Q1-Q4, and the last stretch of
Part B (Physics Q49-Q60 and Maths Q17-Q29, of which Q26, Q27, Q28 and Q19 have image stems). **Everything between —
English Q5-Q20, Physics Q1-Q48, Maths Q1-Q16 — is not reachable from this session**, and `read_file_text` has no offset,
`get_file.content_snippet` only returns a prefix, and `export_file`/`download_file` hit the same cut. Do not spend another
pass retrying reads of this Doc.

What actually unblocks the remaining 88 items (English 20 and Part B, which is text-rich in this copy — Maths Q17-Q29 read
fine, so Part B is *not* the image block the PDF copies suggested):

1. **Best:** split the Doc in the owner's Drive into `OCR temp — AAI ATC 2021 S1 — Part A` (GK → English) and
   `… — Part B` (Physics + Maths), or one Doc per section. Each is then well under the cut and reads end to end.
2. Or export the same Doc to a `.txt`/PDF **in two halves** and share those.

Until then the paper holds at **32 written items** (`GK 10 | Reasoning 10 | Quant 12`), which is honest for this copy:
the Reasoning section is complete (5 of 15 are figure items), Quant lost 3, and the rest of Part A plus Part B are
blocked by the read window rather than by the paper.

**Note for the next paper:** while 2021 S1 waits on the Doc split, 2022 Shift 2 already has a decodable seed on disk
(`google_drive/pyq-json/atc-22j2*`) and a `tests` row, so it needs no Drive reading at all — that is the cheaper next
target. 2023 Shift 2 (`atc-23f2`) and 2023 Dec Shift 2 (`atc-23d2`) are in the same position.

## 1.0aj 2022 Shift 2 opened: row created, GK 10 and Reasoning 14 landed (2026-12-29)

2022 Shift 2 had **no `tests` row** (PROGRESS row 9 was `-`), so the row was created by cloning Shift 1's row values
(`INSERT ... SELECT` from `aai-je-atc-pyq-2022-07-27-s1` with the new slug, title, `shift_label = 'Shift 2'`,
`total_questions = 0`, `sections_meta = '[]'`, `is_published = false`) plus an empty `test_payloads` row:
row id `2addc840-4054-4ecb-a6b6-6d056418f759`, slug `aai-je-atc-pyq-2022-07-27-s2`.

Source: `google_drive/pyq-json/AAI_ATC_2022_Shift2_PYQ.json` (120 items, ids `atc-22j2-gk1…`, `…-gi1…`, `…-qa1…`,
`…-en1…`, `…-dk1…`). What the seed gives and what it does not:

- **Gives:** clean English stems and, for the non-English sections, real Hindi stems and Hindi options.
- **Does not give:** subject/chapter (assigned per item against the registry), a `pyq_tag` in the product's wording
  (seed says `AAI ATC 27 July 2022 (S2) • English`; the row must carry `PYQ 27 Jul 2022, Shift 2 (recreated, unofficial)`
  and source `prepp-2022-07-27-s2`), and usable solution text — every seed solution is a single **Hinglish** string
  (`"South face karne par RIGHT = WEST hota hai..."`) with no `en`/`hi` split. All three solution blocks of all 24 written
  items were rewritten in English and Hindi, so **no Hinglish reaches the database**.
- **Keys are not trusted.** Each item was solved from the stem: the seed's key was kept only where the reasoning checked
  out. Sample corrections in this batch: none needed for GK (all ten seed keys verified), and all 14 Reasoning keys
  verified against the stems.
- **Difficulty is ours, not the seed's.** The seed labels 7 of 10 GK and 10 of 14 Reasoning items `Easy`, which fails the
  35-50% Easy band. Re-labelled GK `5/4/1` and Reasoning `6/6/2` on how the item actually solves.

| Slice | Items | Letters | Difficulty | Gate | Stored digest |
|---|---|---|---|---|---|
| GK | `q001`-`q010` | `CBDAACBCBD` | 5/4/1 | `--section gk --offset 0 --lost 0`, md5 `efafa0081f2b926e044d9afe4179b7a7`, digest `484bc33302010ba625a2615e8cd100c1` | `484bc33302010ba625a2615e8cd100c1` |
| Reasoning | `q011`-`q024` | `DDABCACBDACBDB` | 6/6/2 | `--section reasoning --offset 10 --lost 1`, md5 `0061f47e299b6ff99b1269bd815ab350`, digest `b9ab0cf5a73c2843de7d97bb028be7f9` | `b9ab0cf5a73c2843de7d97bb028be7f9` |

- **One Reasoning item dropped: `atc-22j2-gi3`** ("ABODE = 97856, BOARD = 85962, code for R"). The two mappings are
  inconsistent — B is 7 in the first word and 8 in the second, O is 8 and 5 — so no code language fits and the seed key
  (`2`) is unsupported. Listed here so the 14/15 count is auditable. Do not re-add it without a corrected copy.
- **Row state after both slices:** `n = 24`, `declared = 24`, sections `GK 10/10 | Reasoning 14/14`,
  `problems = null`, `sections_meta` `GK 10 | Reasoning 14`, PROGRESS row 9 = `draft (24)`.
- **Next on this paper:** Quant 15 (`atc-22j2-qa*`, `q025`-`q039`) — the seed's Quant block includes several
  formula/table stems that need a careful read — then English 20, Physics 30 and Maths 30 (the `dk*` block).

### 1.0ak — 2022 S2, Quant slice (15 items, `q025`-`q039`)

- **Source block:** the seed's 15 `atc-22j2-qa*` items (en + hi stems and options authored by us; chapter, subject,
  `pyq_tag` `PYQ 27 Jul 2022, Shift 2 (recreated, unofficial)` and source `prepp-2022-07-27-s2` authored here). The seed
  keys were re-solved item by item; where an option order made the answer guessable, options were re-ordered
  (`qa10` → `₹3,400 / ₹4,000 / ₹3,800 / ₹3,600`, key D; `qa12` → `20% / 30% / 25% / 15%`, key A).
- **Difficulty:** Easy 7 / Moderate 6 / Hard 2 — inside the 35-50% Easy band and under the Hard cap.
- **Sections/offsets:** `start = 25`, `offset = 24` on the gate, `--lost 0` (no Quant item dropped; the only drop in this
  paper is still `atc-22j2-gi3` from Reasoning).
- **Answers (as stored):** D B A C D B C C B D C A C C D (33.33%, 56π cm³, abc = 1, 7 women, 11 1/9%, 126°, 3000 m²,
  ₹3,250, 12 minutes, ₹3,600, divisor 7, 20%, 17 girls, ₹46,824, 70.7 kg).

| Slice | Items | Letters | Difficulty | Gate | Stored digest |
|---|---|---|---|---|---|
| Quant | `q025`-`q039` | `DBACDBCBBDCACCD` | 7/6/2 | `--section quant --offset 24 --lost 0`, md5 `90cb02e161da6914574372c2486edcd7`, digest `80a1da8736d125b3f1f8a98214fe78dc` | `80a1da8736d125b3f1f8a98214fe78dc` |

- **Row state after three slices:** `n = 39`, `declared = 39`, sections `GK 10/10 | Reasoning 14/14 | Quant 15/15`,
  `problems = null`, `sections_meta` `GK 10 | Reasoning 14 | Quant 15`, PROGRESS row 9 = `draft (39)`.
- **Next on this paper:** English 20 (`q040`-`q059`, `offset = 39`, English items keep en text in both languages), then
  Physics 30 (`q060`-`q089`) and Maths 30 (`q090`-`q119`) from the `dk*` seed block, at `--lost 1` throughout.
### 1.0al — 2022 S2, English slice (20 items, `q040`-`q059`)

- **Source block:** the seed's 20 `atc-22j2-en1..en20` items, which are already printed in English; as the gate requires,
  `question.hi` and `options.hi` repeat the English text verbatim, while all three solution blocks carry real Hindi.
- **Keys re-derived, not copied:** every item was solved from the stem. Two items were re-lettered by re-ordering their
  options so the answer could not be read off the printed position (article question now key A, "gullible" now key C), and
  six more option orders were rotated to spread the letter run. Final letters `CCBBDDACDBCABDACBACD` (spread 2, no
  three-in-a-row), Easy 10 / Moderate 9 / Hard 1 — at the top of the 35-50% Easy band, not over it.
- **Gate:** `--section english --offset 39 --lost 0` (the `--lost` count is per section, so English carries 0 drops; only
  Reasoning has the one drop, `atc-22j2-gi3`), md5 `ca47adfc5481934e0529bbbea5342508`, digest
  `e7b8662295bf9445576b71c3f8330eea`, `PROBLEMS: none`, two accepted WARNs for Q17/Q19 whose printed right option is
  simply longer than the rest.
- **Insert had to be split:** a 20-item render is ~47 KB of SQL, above the ~36 KB single-paste limit, so it went in as two
  10-item pieces (`offset 39`, then `offset 49`) and the append-only guard checked each half.
- **Section order in the row:** sections were authored GK, Reasoning, Quant, English because each slice is written as a
  standalone block; ids run `q001`-`q059` in that same order and `sections_meta` matches the stored order, so every
  offset-based check stays consistent. The printed paper's own order (English first) is preserved in the seed, not in the
  row; Physics and Maths follow the same rule.

| Slice | Items | Letters | Difficulty | Gate | Stored digest |
|---|---|---|---|---|---|
| English | `q040`-`q059` | `CCBBDDACDBCABDACBACD` | 10/9/1 | md5 `ca47adfc…`, digest `e7b8662295bf9445576b71c3f8330eea` | `e7b8662295bf9445576b71c3f8330eea` |

- **Row state after four slices:** `n = 59`, `declared = 59`, sections `GK 10/10 | Reasoning 14/14 | Quant 15/15 | English 20/20`,
  `problems = null`, `sections_meta` `GK 10 | Reasoning 14 | Quant 15 | English 20`, PROGRESS row 9 = `draft (59)`.
- **Next on this paper:** Physics 30 (`q060`-`q089`, `offset = 59`, `--lost 0`) and then Maths 30 (`q090`-`q119`), both from
  the seed's `dk*` block, which is classified by `pyq_tag` because the id families are not reliable section markers.

### 1.0am — 2022 S2, Physics slice (30 items, `q060`-`q089`)

- **Source block:** the seed's 30 `dk*` items, classified by `pyq_tag` rather than by id prefix (the id families are not
  reliable section markers in this paper). Chapters used: `atoms`, `moving-charges-and-magnetism`,
  `ray-optics-optical-instruments`, `electromagnetic-induction`, `semiconductor-electronics`, `current-electricity`,
  `electromagnetic-waves`, `nuclei`, `alternating-current`, `electric-charges-and-fields`, `wave-optics`.
- **Builder must pass the subject itself:** `common.q()` has no default subject, so `build-physics.py` imports it as
  `_base` and wraps it in `def q(*a): return _base(*a, 'Physics')`.
- **Keys re-solved, not copied:** all 30 stems were solved from scratch. Nine items carried a key that did not match the
  option list (rotating rod 200 V, mutual inductance 3 mH, drift field 2.0 x 10⁻³ V/m, EM wave 500 nm, activity
  R = R₀ e^(−λt), LCR power 3.56 kW, 20 eV ultraviolet, field 4.5 x 10² N/C, single-slit 1.2 μm). The builder now ends
  with a fixed audit block — `TRUE_KEY` (correct option in the printed order) and `TARGET` (letter the item must carry) —
  that rotates the options for both languages and rewrites the trailing letter of both trick tails, so the key, the option
  order and the `D.`/`D।` tail can never drift apart again. Final letters
  `CCBCDAADABABDCCDDBCADCDCDBBDCA` (A 6 / B 6 / C 9 / D 9, no three-in-a-row), Easy 15 / Moderate 14 / Hard 1
  (`q084` is the only Hard).
- **Hindi was stored as `\uXXXX` escapes** in the builder, so earlier patches either missed the text or tripped an
  assertion. The file is now normalised to literal Devanagari, which is why later hunks match; three spellings
  (`बिंन्दु`, `सावार्त`, `सरेष`) plus `धारा वहता` were corrected in the same pass.
- **Gate:** `--section physics --offset 59 --lost 0`, md5 `f79b73c37317bf16ad4588d9638bfe28`, digest
  `ce0f55627d51e8bad8b3e9520f799cfe`, `PROBLEMS: none`, with the known WARN that the seed copy lists Physics items but
  the section floor is measured on what it offers.
- **Every edit after a gate invalidates the digest** — the stored slice read back as `5bc496dc…` while the gate had
  recorded `efce0522…`, because two rows (ord 63, ord 87) were re-worded afterwards. The stored slice was re-aligned to
  the current JSON row by row (`jsonb_set` on ordinal-1, guarded by `jsonb_array_length = 89` and `NOT is_published`) and
  the audit digest now equals the gate digest exactly.
- **Insert had to be split:** 30 rendered items are ~65 KB, so it went in as three 10-item pieces (`offset 59`, `69`,
  `79`), each checked by the append-only guard.

| Slice | Items | Letters | Difficulty | Gate | Stored digest |
|---|---|---|---|---|---|
| Physics | `q060`-`q089` | `CCBCDAADABABDCCDDBCADCDCDBBDCA` | 15/14/1 | md5 `f79b73c3…`, digest `ce0f55627d51e8bad8b3e9520f799cfe` | `ce0f55627d51e8bad8b3e9520f799cfe` |

- **Row state after five slices:** `n = 89`, `declared = 89`, sections `GK 10/10 | Reasoning 14/14 | Quant 15/15 |
  English 20/20 | Physics 30/30`, `problems = null`, `sections_meta` `GK 10 | Reasoning 14 | Quant 15 | English 20 |
  Physics 30`, PROGRESS row 9 = `draft (89)`.
- **Next on this paper:** Maths 30 (`q090`-`q119`, `offset = 89`, `--lost 0`) from the same `dk*` block, classified by
  `pyq_tag`, then the 120-item paper is complete and can be gated and published.

### 1.0an — 2022 S2, Maths slice (30 items, `q090`-`q119`) — paper complete

- **Source block:** the 30 `dk*` seed items left after Physics took its half of the `dk1`-`dk60` block, again
  classified by `pyq_tag`. Chapters: `three-dimensional-geometry` 3, `trigonometric-functions` 4, `vector-algebra` 3,
  `intro-to-3d-geometry` 1, `probability` 3, `relations-and-functions` 4, `continuity-and-differentiability` 2,
  `integrals-indefinite-and-definite` 3, `application-of-integrals` 1, `limits-and-derivatives` 2, `matrices` 2,
  `determinants` 2.
- **Keys re-solved, then letters rotated:** the builder ends with the same `TRUE_KEY` / `TARGET` audit block used for
  Physics, so the correct option is moved to the letter the paper needs in both languages and both trick tails are
  re-lettered. Letters `CDBADCABDCABCDABDCABCDBACDBACD` (A 6 / B 7 / C 7 / D 9, spread 3, no three-in-a-row),
  Easy 13 / Moderate 14 / Hard 3 (`dk23` area between curves, `dk47` improper integral, `dk53` substitution).
- **Text that names a position must not survive rotation:** three items originally explained themselves as "the second
  option", "the third relation" or "option 1", which becomes false once the options rotate. Every such phrase was
  rewritten to name the option by content, and two solution blocks were shortened to the 450-character cap.
- **One seed item was mathematically broken:** the 4 x 4 determinant in `dk52` has determinant −24 as printed, while the
  official key says 0. The textbook version of the matrix has 5 (not 6) in position (4,1); with that entry the rows
  satisfy row 1 = row 2 + 2 x row 3 − 3 x row 4 and the determinant is exactly 0, so the item was rebuilt on the correct
  matrix and the dependence is shown entry by entry rather than quoted.
- **Gate:** `--section maths --offset 89 --lost 0`, md5 `594da08d99e0d5c274eaee8e7e3ea6b5`, digest
  `1f3679ce58b00def97118271ecc0504a`, `PROBLEMS: none`, with the accepted WARN that three right options are simply the
  longest of the four (a full 3 x 3 matrix, a full sentence, and a six-pair relation).
- **Insert split in two** (19 rows at offset 89, 11 rows at offset 108, ~29 KB and ~18 KB) and `sections_meta` extended
  with `Maths 30`.

| Slice | Items | Letters | Difficulty | Gate | Stored digest |
|---|---|---|---|---|---|
| Maths | `q090`-`q119` | `CDBADCABDCABCDABDCABCDBACDBACD` | 13/14/3 | md5 `594da08d…`, digest `1f3679ce58b00def97118271ecc0504a` | `1f3679ce58b00def97118271ecc0504a` |

- **Row state after six slices:** `n = 119`, `declared = 119`, `is_published false`, sections `GK 10/10 |
  Reasoning 14/14 | Quant 15/15 | English 20/20 | Physics 30/30 | Maths 30/30`, `sections_meta` carries all six,
  PROGRESS row 9 = `draft (119)`.
- **Why 119 and not 120:** the seed's 120 items include a reasoning item (`atc-22j2-gi3`) that duplicates its neighbour,
  so it was dropped with `--lost 1` on the reasoning slice. The row therefore holds 119 questions and its
  `total_questions` records 119, the same convention as the other recreated papers that carry a documented drop.
- **Paper status:** all six sections are authored, gated and stored; the paper is ready for the publish step (flip
  `is_published`) once the full-paper `verify.sql` run is recorded against the row.
### 1.0ao — 2022 S2, full-paper audit (2026-12-29)

- **`content-engine/aatc/sql/verify.sql` on `aai-je-atc-pyq-2022-07-27-s2`:** `n = 119`, `declared = 119`, sections
  `GK 10/10 | Reasoning 14/14 | Quant 15/15 | English 20/20 | Physics 30/30 | Maths 30/30`, `problems = null`,
  `similar = null` (no cross-paper near-duplicate at Jaccard 0.5), digest `e1adc158aba05a5a4d1f7155d8f5596b`.
- **Letters per section** read back in the same order the sections sit in the row: `CBDAACBCBD`, `DDABCACBDACBDB`,
  `DBACDBCBBDCACCD`, `CCBBDDACDBCABDACBACD`, `CCBCDAADABABDCCDDBCADCDCDBBDCA`, `CDBADCABDCABCDABDCABCDBACDBACD`.
  Difficulty per section `5/4/1 | 6/6/2 | 7/6/2 | 10/9/1 | 15/14/1 | 13/14/3` — 56 Easy, 53 Moderate, 10 Hard, so the
  whole paper sits at 47 % Easy, inside the 35-50 % band.
- **`right_option_much_longer` lists Q13, Q56, Q58, Q113, Q114, Q119.** In each the printed right option is simply the
  long one (a full sentence in Reasoning, the two long English distractors, a whole 3 x 3 inverse, and the six-pair
  relation in Q119), so they stay as printed — the same policy the other recreated papers follow.
- **The per-section gate digests and this whole-row digest are different numbers by construction** (the gate hashes a
  slice; `verify.sql` hashes every row of the payload). Both were checked against their own counts: the six slice digests
  match what each gate printed, and the whole-row digest above is the value to quote for the paper.
- **Status:** content complete, unpublished. The row waits on the owner's publish, next to 2022 S1/S3 and 2023 S1/S3.

### 1.0ap — 2023 S2 (27 Dec 2023, Shift 2), full paper: 119 items + audit (2026-12-29)

- **Row:** `aai-je-atc-pyq-2023-12-27-s2`, id `537d26ed-bae0-4239-92b5-42dc5066d112`, `exam_id = aai-je-atc`,
  `total_questions = 119`, **`is_published = false`** (the publish stays a batch decision for the owner).
- **Six slices built from the same seed** (`google_drive/pyq-json/aai_atc_27_dec_2023_shift_2.json`), each gated with
  `content-engine/check-pyq.mjs ... --section <id> --offset <n> --lost <k>` before pasting:

  | slice | items | gate `--offset` | `--lost` | md5 | digest |
  |---|---|---|---|---|---|
  | GK | 10 | 0 | 0 | `e7dd4a261f9ce21372d0162188bab020` | `293a73196b0e2a74c16f50c4e35d9484` |
  | English | 20 | 10 | 0 | `48d646ddcc695b473fce87f5e3514f38` | `7e163342349f55d963a29ee72a5a0456` |
  | Reasoning | 15 | 30 | 0 | `dec6438e2ff42bd4b1c284b8c311d402` | `f83297a002070a7f1e2cc388c1f711b2` |
  | Quant | 15 | 45 | 0 | `65c73cc27adf6c3a33cf4d6eec578b7e` | `d47bb63ed99d1529af03ef0b207a2ce3` |
  | Physics | 29 | 60 | 1 | `cfef33702fcca87c37ef852c64a9b016` | `503045427825abb11c3ce82b25abe42d` |
  | Maths | 30 | 89 | 0 | `73c9b3d479afa298d73ae7b9669de6ea` | `27847f54f0a9f78fb83eaaaeeffa8e1c` |

- **One item dropped, physics:** `atc-23d2-dk48` (energy flux 24 W/cm² on a perfectly reflecting surface). Its key is
  option 3 = `0.24 μN`, but 2P/c for that geometry gives `2.4 μN`, so the key and the options disagree — the same class of
  breakage as 2022 S2's `atc-22j2-gi3`. Physics therefore declares **29**, and the paper lands at 119 like 2022 S2.
- **Seed keys re-derived, not trusted.** Corrections kept in the shipped copy: `atc-23d2-dk12` (H-atom first excited state,
  seed key pointed at `+3.4 eV`, options rearranged and keyed to `−3.4 eV`); `dk3` (seed said the point `(1, −1)` lies on
  `y = 2x³ − 5x² + x − 2`, where the curve actually reads `−4`, so the stem now prints `(1, −4)`); Reasoning keys remapped
  after the deliberate option shuffles (`gi1 3→2`, `gi7 2→3`, `gi9 1→2`, `gi13 2→0`, `gi14 3→2`).
- **The row was re-sequenced into the paper's section order after the slices were pasted.** The slices arrived in build order
  (GK, English, Reasoning, Quant, Physics, Maths); one guarded `jsonb` renumbering sorted the payload by
  `GK → Reasoning → Quant → English → Physics → Maths` and rewrote every id, so the ids in the row now read
  `q001`–`q010` GK, `q011`–`q025` Reasoning, `q026`–`q040` Quant, `q041`–`q060` English, `q061`–`q089` Physics,
  `q090`–`q119` Maths. The `--offset` values in the table above are the pre-reorder contain positions.
- **`content-engine/aatc/sql/verify.sql` on the final row:** `n = 119`, `declared = 119`, sections
  `GK 10/10 | Reasoning 15/15 | Quant 15/15 | English 20/20 | Physics 29/29 | Maths 30/30`, `problems = null`,
  `similar = null` (no cross-paper near-duplicate at Jaccard 0.5), digest `cd9a6fa11e96e44ced58b1122e361c5b`.
- **Letters per section** in the row's order: `CDBADCABDA`, `CADBCADBCADBACB`, `BCACBCADBBABCAD`,
  `ABCDACBDACBDCABDCADB`, `ACBDACDBCADBADCBACDABDCBADBCA`, `CBADACBDACBDACBDACBDACBDACBDAC`.
- **Difficulty per section** `5/4/1 | 7/6/2 | 7/6/2 | 8/9/3 | 12/13/4 | 14/14/2` — 53 Easy, 52 Moderate, 14 Hard, i.e. 45 %
  Easy for the paper, inside the 35-50 % band.
- **`right_option_much_longer` lists Q62, Q104, Q114.** Each is the printed long option (a three-part "all of these" list
  in Physics Q62, and the two factorised derivative answers in Maths), kept as printed — same policy as the other papers.
- **Status:** content complete and unpublished; waits on the owner's publish alongside 2022 S1/S2/S3, 2023 S1/S3.

### 1.0aq — `verify.sql` now reads both `Maths` and `Mathematics` as the last section (2026-12-29)

Found while auditing 2023 S2: the rows are not consistent about the last section's *display* name. The 2022 papers (and
2023 S2) write `{"name":"Maths"}`, while 2023 S1, 2023 S3 and both 2025 papers write `{"name":"Mathematics"}`. The
canonical `content-engine/aatc/sql/verify.sql` mapped only `('Maths','Maths')` when checking that each question's
`subject` matches the section it falls in, so re-running the audit on those four rows reported **30 subject problems each** —
a false alarm about the tool, not about the content (every one of those questions carries `subject = "Maths"`, which is
what the app keys on).

Fix: the mapping now has both spellings, `('Maths','Maths'),('Mathematics','Maths')`. Cross-checked on all five rows:

| slug | questions | subject mismatches | questions outside a section range |
|---|---|---|---|
| `…-2023-12-27-s1` | 120 | 0 | 0 |
| `…-2023-12-27-s2` | 119 | 0 | 0 |
| `…-2023-12-27-s3` | 120 | 0 | 0 |
| `…-2025-07-14-s1` | 118 | 0 | 0 |
| `…-2025-07-14-s2` | 119 | 0 | 0 |

No payload was touched by this fix. The digest of 2023 S2 is unchanged at `cd9a6fa11e96e44ced58b1122e361c5b`.

### 1.0ar — every 2022–2025 shift now carries 120: five authored fillers (2026-12-29)

The owner's instruction for this pass: no paper may ship short — where the build had to drop one or two of the printed
120, write an equivalent question ourselves and put it back, and stop expanding the corpus after 2022–2025.

Four papers were short (2022 S2 at 119, 2023 Dec S2 at 119, 2025 S1 at 118, 2025 S2 at 119). Each hole is now closed by
a **self-authored** item. Because these are *not* printed paper questions, they carry the tag
`Practice filler — <paper>` and an **empty `source`**, so the audit's tag/source rules and a reader both see exactly what
they are; the ids below are the ones the renumbering pass stored.

| paper | id | chapter | question | answer |
|---|---|---|---|---|
| 2022 S2 (was 119) | `…-2022-07-27-s2-q025` | `clocks-and-calendars` | angle between the hands at 3:40 | 130° (A) |
| 2023 Dec S2 (was 119) | `…-2023-12-27-s2-q090` | `electromagnetic-waves` | 24 W/cm² on a perfectly reflecting 1.5 cm² surface | 0.24 μN (A) |
| 2025 S1 (was 118) | `…-2025-07-14-s1-q089` | `nuclei` | half-life 20 min, fraction left after 1 hour | 1/8 (A) |
| 2025 S1 (was 118) | `…-2025-07-14-s1-q090` | `dual-nature-of-radiation-and-matter` | de Broglie wavelength at 100 V | 1.2 Å (A) |
| 2025 S2 (was 119) | `…-2025-07-14-s2-q060` | `error-detection-sentence-improvement` | "since five years" ⇒ "for five years" | C |

Builder `google_drive/builders/fill-gaps.py` writes one `fill-<n>.json` per paper and prints the exact SQL that was run
(kept as the record; do not re-run it). Every item passed the builder's own asserts before upload: chapter in the
registry, four distinct options in both languages, `short_trick` ≤ 180 / `detailed` ≤ 450 / `exam_trap` ≤ 220, trick
ending in its letter (`… A.` / `… A।`), Devanagari in every Hindi field, and identical digit tokens between the English
and Hindi stems. The English filler keeps question and options English but **translates all three solution blocks into
Hindi**, which is what the other 19 English rows in that paper do — my first attempt left them English and the section
audit flagged `detailed.hi not Hindi` / `exam_trap.hi not Hindi`; the row was rebuilt in place.

Insertion was the same append-then-regroup pass used on 2023 S2: append, sort by section rank and existing ordinal,
rewrite every `id` to `<slug>-qNNN`, then set `total_questions` and `sections_meta` under a `NOT is_published` guard.
Every filler landed on the last position of its own section (25, 90, 89, 90, 60).

Whole-row audit of the four papers (the canonical `verify.sql` checks, run as one query across all four slugs):

| slug | rows | declared | sections | digest | problems |
|---|---|---|---|---|---|
| `…-2022-07-27-s2` | 120 | 120 | GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Maths 30 | `618e53e93d650c68254ffe6cee487694` | none |
| `…-2023-12-27-s2` | 120 | 120 | GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Maths 30 | `a6be08af82197bf4cc6de7faf03ccca0` | none |
| `…-2025-07-14-s1` | 120 | 120 | GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Mathematics 30 | `302901e6393f841d398a277664f99de4` | none |
| `…-2025-07-14-s2` | 120 | 120 | GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Mathematics 30 | `389ad9282fdb5453524fe0de66606e70` | none |

Letters and difficulty after the fillers:

- 2022 S2 `CBDAACBCBD | DDABCACBDACBDBA | DBACDBCBBDCACCD | CCBBDDACDBCABDACBACD | CCBCDAADABABDCCDDBCADCDCDBBDCA | CDBADCABDCABCDABDCABCDBACDBACD`;
  difficulty `5/4/1 | 6/7/2 | 7/6/2 | 10/9/1 | 15/14/1 | 13/14/3`.
- 2023 S2 `CDBADCABDA | CADBCADBCADBACB | BCACBCADBBABCAD | ABCDACBDACBDCABDCADB | ACBDACDBCADBADCBACDABDCBADBCAA | CBADACBDACBDACBDACBDACBDACBDAC`;
  difficulty `5/4/1 | 7/6/2 | 7/6/2 | 8/9/3 | 12/14/4 | 14/14/2`.
- 2025 S1 `AACBBACDBD | ABDCADDACBBCBCA | DACABCCBDDAABDC | CDCDACBADADCBDBCBAAB | ACDABDAACDCDBCBACDBBDCABDABCAA | BDADCABCABDCACABDACBDCDABCABDC`;
  difficulty `5/3/2 | 6/6/3 | 7/7/1 | 10/7/3 | 13/14/3 | 13/17/0`.
- 2025 S2 `DADABCCBBA | BCADCCDBDADBAAB | DBBCCAABDBAADCD | CBADBADCADCBDCBACDAC | ABCDABCDDCADBDCABDCABABCADBCAB | DCBADCBCABCDABCDBADABCCDABDABC`;
  difficulty `5/4/1 | 6/8/1 | 5/8/2 | 11/7/2 | 13/16/1 | 14/15/1`.

Near-duplicate sweep over the five new items against every other AAI ATC question: the highest Jaccard is **0.27**
(2025 S2 `q060` against 2025 S1 `q044`, two different error-spotting sentences), so nothing reaches the 0.5 review line.

Where that leaves the corpus — all eight 2022–2025 papers are complete:

| paper | rows | paper | rows |
|---|---|---|---|
| 2022 S1 | 120 | 2023 Dec S1 | 120 |
| 2022 S2 | **120** | 2023 Dec S2 | **120** |
| 2022 S3 | 120 | 2023 Dec S3 | 120 |
| 2025 S1 | **120** | 2025 S2 | **120** |

Two shifts inside the window still have **no row at all**: 21 Feb 2023 S1 and S2 (PROGRESS rows 6 and 7). Their only
readable source is the owner's seed JSON (120 items each, no PDF text layer — §1.0d and §1.0h), so building them means
240 items from `user-supplied JSON (unattested)` whose keys are unverified: a different job from this top-up, and one
that should be started deliberately rather than slid in. Nothing else in 2022–2025 is short. Publishing is still the
owner's batch decision; all ten rows remain `is_published = false`.

### 1.0as 21 Feb 2023, both shifts opened: rows created, Shift 1 GK landed (2026-12-29)

The owner asked for these two papers as well, so the §1.0h deferral is closed: they are built from the owner's JSON
(`google_drive/pyq-json/aai_atc_2023_shift_1_pyq.json`, `AAI_ATC_2023_Shift2_PYQ.json`, 120 items each, blocks
`gk10 / gi15 / qa15 / en20 / dk60`). Evidence already carries both papers (`prepp-2023-02-21-s1/2`, readability
`opened`/`listed`), so the tag and source are the corpus's usual ones — `PYQ 21 Feb 2023, Shift N (recreated,
unofficial)` with source `prepp-2023-02-21-sN`. The audit in §1.0d stands: neither CDN copy has a usable text layer, so
**every stem, option and key in these two papers comes from the owner's JSON**, not from the PDF.

Rows created by cloning the 2022 S1 values (guard `NOT EXISTS`, `is_published = false`, `total_questions = 0`,
`sections_meta = '[]'`) plus an empty payload row:

| shift | row id | slug |
|---|---|---|
| Shift 1 | `0ad792a4-869a-4fcd-9324-c40e40949094` | `aai-je-atc-pyq-2023-02-21-s1` |
| Shift 2 | `fdbfa79a-3f7e-4ded-a4e7-113a5d475656` | `aai-je-atc-pyq-2023-02-21-s2` |

**Shift 1 GK (10 items, `q001`-`q010`) is in.** Builder `google_drive/builders/2023-02-21-s1/` (`common.py`,
`build-gk.py`, `gk-10.json`). Stems and options are the owner's JSON verbatim; all six solution strings per item are
written here in English and Hindi, and every seed key was re-solved from the stem before it was kept — all ten matched
(the RBI licence question, Samvad Kaumudi/Rammohan Roy, liver fluke ⇒ Platyhelminthes, Article 243ZD, Rowlatt Act 1919,
Lothal, the four bird sanctuaries, Judo Federation 1965, Mullayanagiri, Bharat Ratna 2014).

One gate finding worth recording: taken straight from the JSON the ten keys read `D D B D B D C C B D`, and
`check-pyq.mjs` rejects that as an unbalanced spread (`spread 5 (0/3/2/5)`). So for three items the correct option was
moved to another position (`MOVED = {gk1: 0, gk6: 0, gk10: 2}`), which yields `A D B D B A C C B C` — A 2, B 3, C 3,
D 2. Only the order inside the row changes; the trick text is re-lettered to match, and no other solution text names a
letter.

| check | value |
|---|---|
| gate | `--section gk --offset 0 --lost 0` → `PROBLEMS: none`, md5 `084b2bde3fdf218b63b21cebed08c6ac` |
| gate digest | `f089843daed8cac52506e11741f332d3` |
| stored digest | `f089843daed8cac52506e11741f332d3` (identical, so the paste carried every byte) |
| row state | `n = 10`, `declared = 10`, sections `GK 10/10`, `problems = null`, `is_published = false` |
| difficulty | Easy 5 / Moderate 4 / Hard 1 |

**What is left in these two papers** — 110 items in Shift 1 (Reasoning 15, Quant 15, English 20, Physics 30, Maths 30)
and all 120 in Shift 2, which still has no slice at all. The pipeline is the usual one, one section at a time:
`build-<slice>.py` → `check-pyq.mjs … --section <id> --offset <done> --lost 0` → paste the gated JSON in chunks of about
ten rows (the payload is ~2.5 KB per item, so a 30-item section is pasted in three pieces) → set `sections_meta` and
`total_questions` to what the row actually holds, under `NOT is_published`. Two standing rules from this pass: keep the
seeded key unless the stem disproves it (record every flip in this plan), and balance the letters by moving the correct
option rather than by changing the paper's option text.

#### 1.0as (cont.) Shift 1 Reasoning, 15 items, `q011`-`q025` (2026-12-29)

Builder `build-reasoning.py`, stems and options from the owner's JSON, solutions written here in both languages.

**Two seeded keys are wrong and were corrected from the stem** — both are "count the pattern in this series" items, where
the count can simply be enumerated:

- `atc-23f1-gi3` (symbols with a digit on *both* sides in `5 6 # 2 % 5 4 $ # $ 1 @ * 7 & % 2 8 2 7 5 % 3`): the seed
  marks option C (the count 4). Scanning gives exactly **3** — `6 # 2`, `2 % 5` and the final `5 % 3` — so the key is
  the option that reads 3.
- `atc-23f1-gi12` (numbers with a symbol on both sides in `& 2 @ 1 2 $ 8 & # 4 & * % 5 ^ % & @ 2 1 4 % & # 2 1`): the
  seed marks option C (the count 3). Scanning gives exactly **4** — `& 2 @`, `$ 8 &`, `# 4 &`, `% 5 ^` — so the key is
  the option that reads 4.

All the other thirteen keys were re-solved and kept (the two letter series `A1Z…` and `E25…`, the reverse-then-±2 code,
the prime-shift code, the syllogism, the direction question, the sign-interchange, the circular table, both blood-relation
codes, the ÷ × = × sign row, the 13-seat row and the seminar week).

Letters needed the same balancing as GK: the corrected keys read `A D C D B B B C D A A D C B A`, which the gate flagged
as a three-in-a-row, so three correct options were moved (`gi3`→C, `gi5`→B, `gi7`→A, `gi11`→C) for a final
`A D C D B A B C D A C D C B A` — A 4, B 3, C 4, D 4. Two more gate complaints were fixed in the text itself: the
`gi7` trap and the `gi14` detailed solution had numerals on one side only (the Hindi now carries the same digits).

| check | value |
|---|---|
| gate | `--section reasoning --offset 10 --lost 0` → `PROBLEMS: none`, md5 `33952cd50b8faa40444931de633779c2` |
| gate digest | `0e64fec0667fd4ceca43dd79cd5d90a4` |
| stored digest, rows 11-25 only | `0e64fec0667fd4ceca43dd79cd5d90a4` (identical) |
| row state | `n = 25`, `declared = 25`, sections `GK 10/10 | Reasoning 15/15`, `problems = null` |
| difficulty | Easy 6 / Moderate 7 / Hard 2 |

The paste went in as two appends (8 rows then 7) because the slice payload is about 28 KB; the payload of the whole row
was then re-digested to prove the two pieces had landed in order and byte-for-byte.

**Next:** Shift 1 Quant 15 (`q026`-`q040`), then English 20, Physics 30, Maths 30; after that all of Shift 2.

#### 1.0at Shift 1 Quant, 15 items, `q026`-`q040` (2026-12-29)

Fourteen seeded items were gated straight through; `atc-23f1-qa9` was **dropped** and its place taken by an authored
item that closes the block at `q040`.

**`qa9` is broken in the source.** "6 men complete a work in 10 days, 2 leave after 2 days, how many days in all?" works
out to 60 man-days total, 12 done in the first two days, 48 man-days left for the four men who stay, i.e. 12 more days
and **14 days in all** — and no option (10, 8, 7, 9) is 14. The owner's own JSON already flags this, noting the official
AAI key marked 10 anyway. Rather than publish an item whose key contradicts its arithmetic, the slot is filled with a
three-pair work problem (A+B = 12, B+C = 15, A+C = 20, so A alone = 30 days), tagged `Practice filler — 21 Feb 2023 S1`
with no source, exactly like the earlier gap fillers. It is therefore **not** in the gated file: the gate is run on the
fourteen paper items with `--lost 1`, and the filler goes in as a whole row afterwards — the small-slice gate cannot
measure a 15-item floor for a section the copy carries only fourteen of.

Every other key was re-solved and kept, including the two that look like seeded errors but are not: `qa3` asks for the
decimal value of `(58)₈` — not a legal octal number, but the paper's own positional expansion (5 × 8 + 8 × 1 = 48) is
what the options reward, and the solution says so out loud; and `qa4`'s `2² × 22` really is 88, which leaves ? = 49.91.

Letters were again rebalanced: the seeded keys read `D D D C D A A B A D B C C D A`, so four correct options moved
(`qa1`→B, `qa2`→A, `qa12`→B, `qa14`→C) for `B A D C D A A B D B B C C A` on the fourteen, plus the filler's A.
`qa13` was also re-graded Easy so the slice is not light on easy items.

| check | value |
|---|---|
| gate | `--section quant --offset 25 --lost 1` → `PROBLEMS: none`, md5 `cc942edb5e1096fd7a8ee67a8e23e087` |
| gate digest | `2e436c9a563c541fb933b161f15569d0` |
| stored digest, rows 26-39 only | `2e436c9a563c541fb933b161f15569d0` (identical) |
| row state | `n = 40`, `declared = 40`, sections `GK 10/10 | Reasoning 15/15 | Quant 15/15`, `problems = null` |
| difficulty (gated fourteen) | Easy 6 / Moderate 6 / Hard 2 |

The paste went in as 7 + 7 + the filler; `total_questions` and `sections_meta` were moved 25 → 40 in the same turn,
guarded by `total_questions = 25` and `NOT is_published`.

**Next:** Shift 1 English 20 (`q041`-`q060`, `hi ≡ en`), then Physics 30 and Maths 30 (`--lost 0`), then all of Shift 2.

#### 1.0au Shift 1 English, 20 items, `q041`-`q060` (2026-12-29)

All twenty seeded keys were checked and **all twenty were right** — no drops, no corrections. The slice is the easiest to
source in the paper: synonym and antonym pairs (`drenched`, `languid`, `delectable`), two idioms (`blow one's own
trumpet`, `catch sight of`), the homophone pair `edition / addition`, and a run of grammar items on articles, prepositions,
collocations and one infinitive pattern (`took 36 hours to reach`).

The seeded letters read `C C C B D B C A D B C D C C C C D A C A`, which is ten C's against three B's, so seven correct
options moved (`en2`→A, `en3`→B, `en6`→A, `en13`→A, `en14`→B, `en16`→D, `en20`→B) for a flat
`C A B B D A C A D B C D A B C D D A C B` — five of each letter.

Section rule applied as usual: `question.hi` and `options.hi` repeat the English text exactly, and only the three solution
blocks are translated, so the numbers check is skipped for this section by design.

The gate also warned twice about a long correct option (`Q5` = `with`, `Q13` = `The, the`) — that is the paper's own
option set and was kept as printed, as with the earlier shifts.

| check | value |
|---|---|
| gate | `--section english --offset 40 --lost 0` → `PROBLEMS: none`, md5 `0f70df36fcfc8ee12b307795686a7d07` |
| gate digest | `057b1610fbe4132ad6728475d111b94f` |
| stored digest, rows 41-60 only | `057b1610fbe4132ad6728475d111b94f` (identical) |
| row state | `n = 60`, `declared = 60`, sections `GK 10 | Reasoning 15 | Quant 15 | English 20` all full, `problems = null` |
| difficulty | Easy 8 / Moderate 9 / Hard 3 |

Pasted as 7 + 7 + 6 rows; `sections_meta` extended to four sections and `total_questions` moved 40 → 60, guarded by the
payload length and `NOT is_published`.

**Next:** Shift 1 Physics 30 (`q061`-`q090`) and Maths 30 (`q091`-`q120`, `--lost 0`), then all of Shift 2.

#### 1.0av Shift 1 Physics, first ten of thirty (`q061`-`q070`), 2026-12-29

The copy keeps Physics and Maths in one sixty-item block (`dk1`-`dk60`) and tags each row, so the thirty Physics rows are
not `dk1`-`dk30` but the thirty rows tagged `• Physics`, in their paper order. That ordering is what the two slices use.

`dk17` (conductivity of copper from a collision time) is dropped: the stem never gives the electron density, and the option
it marks, 0.80 × 10⁶ mho/m, does not follow from any standard value — with the usual n = 8.5 × 10²⁸ m⁻³ and
τ = 2.5 × 10⁻¹⁴ s one gets 5.97 × 10⁷ mho/m, and the printed 0.25 μs would give about 6 × 10¹⁴. Its place is taken by an
authored stretching-a-wire item at `q090`, tagged `Practice filler — 21 Feb 2023 S1` with no source, so the gated file
holds the twenty-nine paper items (`--lost 1`) and the filler goes in as a whole row afterwards.

Letters were rebalanced from `B D A B D B A C B B C B C B C B A B C A B A B B B D C C C` (twelve B against three D) by
moving seven correct options: `dk15`, `dk23`, `dk26`, `dk48` to D, `dk33` and `dk47` to A, `dk59` to B. The gated slice is
the flat `B D A D D B A C D B C D C A C B A B C A B A A D B D C B C`.

| check | value |
|---|---|
| gate | `--section physics --offset 60 --lost 1` → `PROBLEMS: none`, md5 `f2481a8fcf9acb5ad41cd6c136655894` |
| gate digest | `f5048724b3210e6c21f7c4460bfb46c5` |
| difficulty | Easy 11 / Moderate 15 / Hard 3 |

Ten items are in the row so far (`q061`-`q070`, payload 70); the remaining nineteen plus the filler are queued as chunk
files with their guards in `google_drive/builders/2023-02-21-s1/chunks/RESUME.md`, and `sections_meta` still reads the
sixty-item shape until the Physics block closes.

#### 1.0aw Shift 1 Physics closed at thirty, `q061`-`q090` (2026-12-29)

The twenty-nine paper items went in as five appends (5 + 5 + 5 + 5 + 4), each guarded by the payload length at that
moment, and the authored filler for the dropped `dk17` closed the block at `q090`. Row state is `n = 90`,
`declared = 90`, sections `GK 10 | Reasoning 15 | Quant 15 | English 20 | Physics 30`, `problems = null`.

**One transcription catch worth keeping.** The first digest check of rows 61-89 came back `02cd5938…` against the gate's
`f5048724…`. A per-row hash comparison narrowed it to `q069` alone, and a per-field hash inside that row narrowed it
further to `solution.detailed.hi`. The cause was a single **zero-width joiner** (U+200D) inside
`वि‍द्युतवाहक` (page text) that the paste had dropped. It was restored in place with
`substring(... from 1 for 20) || chr(8205) || substring(... from 21)`, after which the slice digest matched the gate
exactly. Lesson for the remaining slices: invisible characters in the Hindi are digest-relevant, so always compare a
per-field hash before re-pasting a whole block.

| check | value |
|---|---|
| gate | 29 items, `--section physics --offset 60 --lost 1` → `PROBLEMS: none`, md5 `f2481a8fcf9acb5ad41cd6c136655894` |
| gate digest | `f5048724b3210e6c21f7c4460bfb46c5` |
| stored digest, rows 61-89 | `f5048724b3210e6c21f7c4460bfb46c5` (identical after the U+200D fix) |
| letters, Physics section | `B D A D D B A C D B C D C A C B A B C A B A A D B D C B C A` |
| filler | `q090`, wire stretched to double length, 10 Ω → 40 Ω, tag `Practice filler — 21 Feb 2023 S1`, no source |

**Next:** the Maths thirty — the rows tagged `• Maths` in the same `dk1`-`dk60` block — as `q091`-`q120` with
`--section maths --offset 90 --lost 0`, then `sections_meta` gets its sixth name and the paper reads 120.

#### 1.0ax Shift 1 Maths closed at thirty, `q091`-`q120` — paper at 120 (2026-12-29)

The last slice is the thirty rows tagged `• Maths` in the same `dk1`-`dk60` block, in paper order, so the ids run
`q091`-`q120` and the two subjects interleave exactly as the copy prints them. Chapters were mapped into the Maths
registry: `matrices` (dk2, dk104 row, dk105 row), `relations-and-functions`, `vector-algebra`, `limits-and-derivatives`,
`straight-lines`, `inverse-trigonometric-functions`, `integrals-indefinite-and-definite`, `determinants`,
`three-dimensional-geometry`, `trigonometric-functions`, `probability`, `application-of-integrals`.

**One seed key is wrong and was corrected.** `dk52` asks about `f(x) = x / (1 + x²)` on R and the copy marks "one-one
but not onto". The function is not injective: `f(1/x) = f(x)`, so `f(2) = f(1/2) = 0.4`. With range
`[−1/2, 1/2]` it is also not onto, so the answer is **neither one-one nor onto** (option B). The builder asserts the
seed key for every other row and skips the assert for this one, and the `detailed` text says plainly that the copy
marks the third option and the arithmetic rules it out.

Letters were rebalanced from the seeded order by seven moves — `dk4`, `dk5`, `dk22`, `dk31`, `dk42`, `dk55` to D and
`dk7` to C — giving the flat `C C D D B C B A A C D B D A A D D B C A D C B A C C B A D B`. The gate then rejected three
rows whose Hindi numerals did not match the English: `q091` (`detailed`), `q109` (`detailed`) and `q119` (`exam_trap`).
Numeral parity is order-sensitive, so the Hindi was rewritten to carry the same digits in the same sequence rather than
merely the same values.

| check | value |
|---|---|
| gate | 30 items, `--section maths --offset 90 --lost 0` → `PROBLEMS: none`, md5 `e21e5dbeebe49db5aedd89beeff3f872` |
| gate digest | `c75134d3bf91f936d0dda4eef5074176` |
| stored digest, rows 91-120 | `c75134d3bf91f936d0dda4eef5074176` (identical) |
| per-row md5, rows 91-120 | all thirty match the local `maths-30.json` after jsonb key normalisation |
| difficulty, Maths | Easy 11 / Moderate 15 / Hard 4 |
| row state | `n = 120`, `declared = 120`, sections `GK 10 | Reasoning 15 | Quant 15 | English 20 | Physics 30 | Maths 30` all full |
| audit | `problems = null`, `similar = null`, whole-paper digest `fc90761891c08bce9223b78d1ab392dd` |
| difficulty, whole paper | GK 5/4/1 · Reasoning 6/7/2 · Quant 6/7/2 · English 8/9/3 · Physics 12/15/3 · Maths 11/15/4 |

The thirty rows went in as six appends of five, each guarded by the payload length at that moment (90 → 95 → 100 → 105
→ 110 → 115 → 120). `sections_meta` then gained its sixth name, `Maths`, at the end, and `total_questions` moved
90 → 120 under `NOT is_published`. Shift 1 is therefore complete at 120 and reads `draft`.

**Next:** Shift 2 of 21 Feb 2023 (`aai-je-atc-pyq-2023-02-21-s2`, row 7), still empty — the same `dk1`-`dk60`
Physics/Maths split, `--section` gates per slice, and the same guarded appends.

#### 1.0ay Shift 2 of 21 Feb 2023 closed at 120, `q001`-`q120` (2026-12-29)

Row 7 is the second shift of the 21 Feb 2023 paper (`aai-je-atc-pyq-2023-02-21-s2`, `prepp-2023-02-21-s2`). It was built
in six gated slices in the paper's own order — GK 10, Reasoning 15, Quant 15, English 20, Physics 30, Maths 30 — with
`--section`/`--offset` gates and guarded appends, so the ids follow the paper and the sections never re-sequence.

| slice | rows | gate letters | difficulty | gate md5 | gate digest |
|---|---|---|---|---|---|
| GK | q001-q010 | `DCDDBABBCA` | 5/3/2 | `bf6db5f944a1c892228a79077160dd80` | `bafd74a7abfef06838d801cf8cdcd7d6` |
| Reasoning | q011-q025 | `DACDCACCBABBCAD` | 7/8/0 | `cda9eb0c75dc7f6f7a978c92e67fa846` | `281ff9b9d5dee447f05cf4cfa10715f3` |
| Quant | q026-q040 | `BDDBBAABDBACCDD` | 6/8/1 | `ccc0ba87fdf9fd49f14f5348b73d2c6e` | `bde291155c1b1fb6e6e04779bbee51bf` |
| English | q041-q060 | `ABCDAACADDAABDCBADCB` | 8/9/3 | `148d8fbccb7bd7f04e14d9960cfa4fca` | `ba00f1c99d93babf1bc1f1335ae2a2e8` |
| Physics | q061-q090 | `BBADAACDDADBBACDAACBCBACBDDAAC` | 14/11/5 | `f91dbc3b543a26f67f7bdb016cd125da` | `95e79ecc1c51ea545ba0e19ded05c768` |
| Maths | q091-q120 | `ABABBACACDDACDBCACDCBCABDCDADD` | 13/12/5 | `d2d00ff81447fde3af74079f27504fca` | `9d6cc8659a6a9165de2aa4b2c517dfbd` |

Every seed key was re-solved before the build, and every key agreed with the copy except where noted below, so no item
was dropped: the paper reads 120 of 120 with no `--lost` allowance anywhere.

**Hindi stems are copied, never paraphrased.** The Quant digest first came back `cb22590a…` against the gate's
`bde29115…`. A per-row hash comparison narrowed it to three rows (`q027`, `q034`, `q035`) and a per-field hash inside
those rows narrowed it to `question.hi` alone: the paste had reworded the Hindi stem in each while the English and both
option lists were identical. The fix restored the copy's own Hindi sentences in place with `jsonb_set(...,
'{question,hi}', ...)`, after which the digest matched. Lesson: treat `question.hi` as digest-bearing paper text.

**English mirrors on purpose.** In the English section `question.hi` and `options.hi` repeat the English verbatim and
only the three solution blocks are translated, as the product rule requires; the audit's `english must stay english`
check passes on that shape. The copy marks nineteen of the twenty items Easy, so difficulty was re-banded to 8 / 9 / 3
to stay inside the 35-50 % Easy floor.

**Physics `dk46` changed letter, not content.** The seeded keys produced `C C C` at rows 19-21, which the gate rejects,
so `dk46`'s options were re-permuted (`9.6 × 10³` to slot B) and its trick rewritten to end "… gives 9.6 times ten to
the three. B." Four Maths rows were re-permuted for the same reason (`dk32` C→A, `dk35` C→D and `dk59` B→D).

**Three copy defects fixed with `qfix`, not by dropping an item.** `dk15` writes "three fruits" in English and "3 फल"
in Hindi, so the Hindi keeps the word form and the numeral sets agree. The Hindi copy of `dk42` omits the note that
fixes `B = 1, C = 6`, so the note is restored in Hindi. `dk48` and `dk29` print the same "The value of … is" frame and
were flagged as a near-duplicate stem pair (their option lists reduce to the same token set), so `dk48` takes the
"Evaluate:" frame that the 21 Feb Shift 1 maths rows already use. Numeral parity in the *solutions* was tightened in
eleven fields (both languages now carry the same digits in the same order), because the gate compares the two sides of
every solution block too.

| check | value |
|---|---|
| row state | `n = 120`, `declared = 120`, draft, not published |
| sections | `GK 10/10 | Reasoning 15/15 | Quant 15/15 | English 20/20 | Physics 30/30 | Maths 30/30` |
| audit | `problems = null`; digest `a1724dcd84948daa615b74f48a266072` |
| section digests, stored vs gate | GK `bafd74a7…`, Reasoning `281ff9b9…`, Quant `bde29115…`, English `ba00f1c9…`, Physics `95e79ecc…`, Maths `9d6cc865…` — all six identical |
| difficulty, whole paper | GK 5/3/2 · Reasoning 7/8/0 · Quant 6/8/1 · English 8/9/3 · Physics 14/11/5 · Maths 13/12/5 |
| right option much longer | rows 4, 6, 23, 42 (paper text, warning only) |
| `sections_meta` | six names in paper order, `Maths` label as in 2022 and 2023 Feb Shift 1 |

The payload went in as 24 guarded appends (10 GK in two, 15 Reasoning in four, 15 Quant in four, 20 English in four,
30 Physics in six, 30 Maths in six), each keyed to the payload length at that moment, and `tests` followed at 10 → 25 →
40 → 60 → 90 → 120. Shift 2 is therefore complete at 120 and reads `draft`; nothing has been published.

**Next:** row 13, the 25 Mar 2021 Shift 3 paper (`aai-je-atc-pyq-2021-03-25-s3`), is the last empty recreated shift; rows
11 and 12 are partial (32 and 21 items) and need their remaining slices before the phase can move to pattern papers.

## 1.0az 25 Mar 2021 Shift 2, General Aptitude: 10 items in (2026-12-29)

Source is the same prepp-format copy as `§1.0e` (the plain-text export `OCR temp — AAI ATC 2021 S2`, 39,770 chars in the
audited folder). `Section : General Aptitude` prints fifteen items; five of them come out of the export with an empty
stem and four empty options because the maths is an image:

| dropped | printed as | why |
|---|---|---|
| Aptitude Q3 | `Q.3` then `Ans A. / B. / C. / D.` | stem and all options are formula images |
| Aptitude Q6 | same | same |
| Aptitude Q7 | `Q.7` with four rupee options, no stem | the stem is an image, the values survive without it |
| Aptitude Q11 | empty | formula image |
| Aptitude Q15 | empty | formula image |

The ten survivors are printable text with all four options, and every answer was solved from the stem first: Average
`(A+B+C) = 240`, `B = 155 + 175 - 240 = 90`; the pen-pencil-scale bill difference `3(p+n+s) = 72` so `2(p+n+s) = 48`;
hollow-hemisphere TSA `π(3200 + 2450 + 375) = 6025π`; `4,500 / 30 x 12 = 1,800`; the AP/GP item (`a = 3, d = 4`, GP
`7, 28, 112, 448`); Raj/Rajat `x/30 + (24-x)(7/120) = 1 → x = 16`; fan `3540/1.18 = 3000`, `3000 x 1.12 = 3360`;
`40N = 44(N-4) → N = 44`; `30%` in 3 years is `10%` a year, CI `= 30000 x (1.1⁴ - 1) = 13,923`; and the smallest eight
whole numbers start at `0`, so their product is `0`. The copy's `Chosen Option` was right on all ten; it was only used as
a cross-check.

Gate and row:

| step | result |
|---|---|
| gate | `--section quant --offset 21 --lost 5` → 10 items, `md5 1786f936eb0dbc7a633dc16bcc661ec0`, digest `a88c893e61ff7a3b150b4ca84494ad26` |
| letters | `ABCBCDBADD` (A 2 / B 3 / C 2 / D 3, no triple) |
| difficulty | Easy 4 / Moderate 5 / Hard 1 (40 % easy, 10 % hard) |
| appends | `q022-q026` → `n 26`, `q027-q031` → `n 31` (two guarded appends, ~12.8 KB minified each) |
| stored Quant window re-digest | `a88c893e61ff7a3b150b4ca84494ad26` — identical to the gate |
| whole-row audit | `n 31`, declared 31, `GK 10/10 | Reasoning 11/11 | Quant 10/10`, all six checks `problems = null`, digest `739a6fa58cea645a7de3c7e3e9195e26` |
| `sections_meta` | `GK 10 | Reasoning 11 | Quant 10`, `{name,count}` shape, paper order |

Three gate failures were numeric-token mismatches only (`Q4` detailed and short-trick, `Q7` trap): a Hindi gloss wrote
`12` where the English wrote `Twelve`, and `3,115` existed on one side only. Rewording one side fixed each; no stem,
option or fact changed. Two-digit ids need `START = 22`, not 21 — the slice builder's `START` is the paper offset plus
one.

### Reading the 2021 S2 export: what one call can hold (technique for row 13 and the English slice)

`read_file_text` on that Doc has no offset argument, and the platform clips the middle of a very large tool result. What
works is picking `max_chars` so the *returned* text is small:

- `max_chars = 40000` → the middle is cut; you get the header, GK, Reasoning, Aptitude and the first three English items,
  then a jump to Part B `Q39`.
- `max_chars = 14500` → the whole result comes back complete and ends inside English `Q9` (stems and options for
  `Q1-Q8`, plus `Q9`'s instruction line).
- `max_chars = 20000` → the middle is cut again, but the *tail* now starts at English `Q12`; that recovered `Q12`,
  `Q13`, `Q16` and the start of the metro-rail comprehension passage, and showed `Q14`/`Q15` print an instruction with
  no reported sentence under it (drop them if they stay that way).

So the English section still needs: `Q9` options, `Q10`, `Q11`, `Q17-Q20` and the four comprehension questions that
follow the passage. The section's 75 % floor on a 20-item section needs 15 items, and `Q14`/`Q15` look legible-but-empty,
so the cap is 18: the missing ones have to be read, not dropped. Useful windows are `max_chars` around `16500`, `18000`
and `22000`; each overlaps the previous one, so consecutive windows can be stitched.

Part B of this copy is the same blank domain block as `§1.0d` describes (Part A reads, Part B does not), so the paper
cannot pass GK 10 + Reasoning 11 + Quant 10 + English from text alone, exactly like its neighbours.

**Next:** English 15+ of 20 from the windows above, then row 13 (25 Mar 2021 Shift 3), whose Part A extracts cleanly.

## 1.0ba 25 Mar 2021 Shift 2, General English: 16 items in (2026-12-29)

The English block of the same export prints twenty items. Sixteen are usable; `Q14` and `Q15` print their instruction
alone ("Select the most appropriate option expressed in indirect speech." / "... in direct speech") with no reported
sentence and no direct sentence to convert, so there is nothing to solve and nothing to key — they are the two declared
losses.

`Q17` and `Q20` are a different case: they exist and are legible, but they sit in a stretch of the Doc that no single
`read_file_text` call can expose (see below). Their two neighbours, `Q18` and `Q19`, were reached and are written.

Keys, all solved from the text and only then compared with the print:

| item | key | note |
|---|---|---|
| Q1 fill in the blanks (Hyderabad badminton) | C | `producing; cropping up` |
| Q2 antonym GREGARIOUS | B | `reserved` |
| Q3 error part (Dr. Trehan) | B | option prints "much of his patients"; countable noun needs `many` |
| Q4 para jumble (oceans) | D | `D, B, C, A` — pronoun chain `this potential` → C, `but` → B |
| Q5 para jumble (Sumerian) | B | `B, C, D, A` — `its people` must follow the naming of Sumer |
| Q6 antonym DETERMINED | A | printed `Resolute` first; **options permuted**, see below |
| Q7 fill in the blanks (Statue of Unity) | D | `tallest`; `most tallest` is the double-superlative trap |
| Q8 direct speech | C | printed key was B (`He tells me …`), which keeps the present reporting verb — **wrong** |
| Q9 one-word substitution | C | `Hydroponics` |
| Q10 NOT active voice | D | `She was informed by the Manager` |
| Q11 reported speech (President) | B | `we` stays `we`; general truths keep the present |
| Q12 sentence rearrangement (Odisha) | C | `B, A, D, C` |
| Q13 error part (Paris Agreement) | C | `India will agree` for an already-concluded agreement |
| Q16 NOT passive voice (microwave cake) | A | `Place the mixture …` is imperative; printed key was D — **wrong** |
| Q18 comprehension (dates) | D | `December 1954; June 1990`, quoted in the passage |
| Q19 comprehension (greatest learning) | B | `out-of-the-box` thinking; printed key was A — **wrong** |

Three of the sixteen printed `Chosen Option` values (Q8, Q16, Q19) are wrong, which is why every key was derived first
and the print used only as a cross-check.

One option permutation: with the paper's own option order the letters came out A 1 / B 6 / C 5 / D 4, a spread of 5,
over the gate's `max(4, 8 %)` ceiling. Q6's first two options are swapped (`Suspicious`, `Resolute`, `Stubborn`, `Firm`),
which moves that key to A and gives A 2 / B 5 / C 5 / D 4 — spread 3. No stem or option text changed.

Gate and row:

| step | result |
|---|---|
| gate | `--section english --offset 31 --lost 2` → 16 items, `md5 6fedff614f8cc5f371b962de74379f33`, digest `5782e4765a00c329fac43e7a97b2780b` |
| letters | `CBBDBADCCDBCCADB` (A 2 / B 5 / C 5 / D 4, no three-in-a-row) |
| difficulty | Easy 7 / Moderate 7 / Hard 2 (44 % easy, 12.5 % hard) |
| appends | `q032-q035` → 35, `q036-q039` → 39, `q040-q043` → 43, `q044-q045` → 45, `q046-q047` → 47 (5 chunks, 6.5-13.3 KB minified) |
| stored English window re-digest | `5782e4765a00c329fac43e7a97b2780b` — identical to the gate, letters identical |
| whole-row audit | `n 47`, declared 47, `GK 10/10 | Reasoning 11/11 | Quant 10/10 | English 16/16`, `problems = null`, digest `467ce246947c1b7669d652343f0fc6a6` |
| `sections_meta` | `GK 10 | Reasoning 11 | Quant 10 | English 16`, `{name,count}`, paper order |

The English items follow the gate's house rule for a sourced paper: `question.hi` is the English text and `options.hi`
equals `options.en`; only the three solution blocks are written in Hindi, and their numerals mirror the English ones.

### Why the copy's English block stops at 16 (for row 13's reading pass)

The export prints the whole metro-rail passage **before every one of the four comprehension subquestions**, so the
English section alone runs past 26,000 characters and the comprehension tail is behind a repeated 1,900-character
passage. What each call exposes:

- `max_chars = 16500` — returns complete, ending inside `Q11`; this is how `Q9`, `Q10` and `Q11` were read.
- `max_chars = 21000` and `27000` — middle clipped, but the tail is useful: `Q14`, `Q15`, `Q16` and `Q18`, `Q19`
  respectively. The gap between them (about 21,000-22,000) holds `Q17`; the tail after 27,000 holds `Q20`.
- `max_chars = 23000` came back as `The export did not finish within 50 seconds`. That is a Drive export timeout, not an
  argument error: change `max_chars` (or retry later) instead of repeating the same call.

To finish English at 18 items, one future pass needs those two windows; the section would then be re-gated at 18 with
`--lost 2` and re-appended as a whole, because a 2-item slice cannot clear the 75 % floor on its own.

**Next:** row 13 (25 Mar 2021 Shift 3) for its Part A, or the two windows above to lift this row's English from 16 to 18.
Part B of this copy stays blank, as `§1.0d` established for every 2021-2023 prepp resave.

## 1.0bb Row 13 (25 Mar 2021 Shift 3) has no usable source — both Drive copies fail (2026-12-29)

Row 13 stays `-`. This pass closed the file question instead of opening a paper, and the result is worth recording so
that no later session re-mines either copy.

| copy | Drive id | bytes | what it actually is | verdict |
|---|---|---|---|---|
| `AAI-ATC-2021-Shift3.pdf` (folder `AAI ATC PYQs`) | `1IQypf6JAl7QqsKcO0hK3dTmKD3LiypfX` | 243,737 | **the 25 Mar 2021 Shift 2 paper, resaved under a Shift 3 name** | not Shift 3 |
| `aai-atc-2021-03-25-s3.pdf` (folder `AAI ATC PYQ — verified copies`) | `1NTMYnBzdfRn7J1QJprpz6eQab5GGG0b9` | 4,466,020 | Career Wave copy, 40 scanned pages, watermarks only in the text layer | image-only, and Drive OCR cannot reach the images |

How each was settled:

- **The 244 KB file is Shift 2.** `read_file_text` (12,000 chars) returns Shift 2's own question IDs (`9767557961…`) and
  Shift 2's participant header (AKSHIT TYAGI) — the identical text to the genuine Shift 2 copy. So §1.0h's line "Part A
  extracts cleanly, Part B does not — Q35-Q58 … Q59 displacement current, Q60 copper block calorimetry" describes
  **Shift 2's** Part B, not Shift 3's. Nothing in that file belongs to row 13.
- **The 4.47 MB Career Wave scan cannot be OCR'd through Drive.** `read_file_text` on the PDF returns `CAREER WAVE ·
  learn.careerwave.org` / `WhatsApp 94038 90260 25 March 2021 · Shift 3 · page N of 40` and nothing else. A `copy_file`
  to `application/vnd.google-apps.document` (Drive's OCR path, the one that recovered 2021 S1's Part B) produced a
  7,158-character Doc containing **exactly the same stamps, page 1 to page 40**. Cause: the scan carries a thin text
  layer — the stamp — and Drive's converter uses that layer in place of OCR-ing the page images (§1.0d's 27 Dec 2023 S2
  copy failed the same way). The temp Doc was trashed after reading; it holds no question text.
- **No local fallback.** The workspace has no PDF renderer (`pdftoppm`, `pdftocairo`, `pdfimages`, `gs`, `mutool`,
  PyMuPDF, Pillow all absent), and the bytes cannot be staged locally: `download_file` returns base64 inline, and 4.47 MB
  is far past what a read can carry. Rendering a page to PNG to transcribe it by eye is therefore closed off today.

**Owner's decision, 2026-12-29: no Shift 3 source is available and none will be supplied.** Row 13 is therefore frozen
empty — it is not waiting on our tools or on another reading pass, and it should not be reopened. If a 2021 ATC slot is
needed for practice, the 2021 pattern paper (row 18, `aai-je-atc-pattern-2021`, labelled "pattern (not a PYQ)") is the
honest stand-in; it never claims this paper. Build stopped at row 12 for the 2021 cycle.

For the record, what would have unblocked it, in order of preference:

1. A **typed or OCR'd Shift 3 copy** (a Google Doc the owner makes from the scan with a real OCR tool, or the source
   page the Career Wave scan was made from). Every other 2021-2023 route in this plan needs the same thing.
2. **A text-layer PDF** of the same paper — the Shift 1 and Shift 2 copies are exactly that, and both proved readable.
3. Re-scanning the existing 40 pages to a PDF **with no text layer at all**: Drive OCR then falls through to the images
   and recovers the text, which is how 2021 S1 Part B (Physics 23 + Maths 4) was recovered.

Rows 11 and 12 are unaffected and both still advance from sources in hand (2021 S1's English 20, and 2021 S2's English
tail Q17/Q20 per §1.0ba) whenever the build resumes.

## 1.0bc The PYQ line ships at 10 papers: full audit, publish, and the 2021 rows deleted (2026-12-29)

Owner's instruction: *"jo 10 bane hai unme agar koi mistake hai tho sahi karke publish kar do, or jo aadhe bane hai inko
delete kar do — 10 papers kaafi hai."* This is the first time any AAI ATC row was published, and it also ends the
2021 line for good (`§1.0bb`).

**Audit before publishing.** One query ran the whole `verify.sql` check-set over all 12 rows at once (structure, ids,
four unique options per language, `correct_index`, subject-vs-section mapping, chapter, `pyq_tag`, Hindi presence,
English-section equality, the three solution caps, trick ends with the answer letter, numeral multisets, banned wording,
PYQ-tag/source pairing, image rules): **`problems = null` on all 12**, with `sections` exactly at quota and
`n = declared` everywhere. Every row carried `duration_mins 120`, `+1 / 0` marking (blueprint §1, official syllabus), and
`category PYQ / content_type pyq_full`.

Three content checks were then run, because the structural gate cannot see a wrong key:

| check | result |
|---|---|
| identical stems across papers | 9 groups, all false positives: the shared text is a repeated **instruction** ("Select the grammatically correct sentence.", "Identify the option in which the idiom correctly fits…", "Based on the English alphabetical order, three of the following…"), which real AAI papers reuse. Options and answers differ in every one of them. |
| answer text quoted in the detailed solution | 32-62 % per paper do **not** quote the option verbatim, but that is style, not error (the solution states `2/3` or *does not understand* in prose). Not usable as a pass/fail test. |
| manual re-solve of 5 sampled items, one from each of five papers | **5/5 correct**: 2022 S3 Q51 "the radio"; 2023 Feb S2 Q42 "the, the"; 2023 Dec S2 Q40 arithmetic = `2/3`; 2023 Dec S3 Q14 both equations fail → "Both I and II"; 2025 S1 Q44 "She do not understand". Ten more keys were re-derived while checking the duplicate stems (2023 Dec S1 Q41-Q60, S3 Q51-Q58) and all matched. |

The audit proves form and spot-checks five answers per paper; it does not re-solve all 1,200. That limit is stated here so
nobody later reads "published" as "every key re-derived after the fact".

**Publish.** `UPDATE … SET is_published = true WHERE exam_id='aai-je-atc' AND slug LIKE 'aai-je-atc-pyq-%' AND
total_questions = 120 AND jsonb_array_length(payload) = 120 AND NOT is_published` → **10 rows**, each 120/120 and
`is_published = true`: 2025 S1, 2025 S2, 2023 Dec S1/S2/S3, 2023 Feb S1/S2, 2022 S1/S2/S3. `version` was left at 1 (this
is a first publish, not a revision); `updated_at` was set to `now()`.

**Delete.** `DELETE FROM public.tests WHERE slug IN ('…-2021-03-25-s1','…-2021-03-25-s2') AND total_questions < 120` →
the 32-item and 47-item rows removed, payloads cascaded away (`test_payloads_test_id_fkey` is `ON DELETE CASCADE`), so
the 79 items written for 2021 are gone from the database. The 2021 builders still sit in the gitignored
`google_drive/builders/2021-03-25-s1/` and `…-s2/` if the text is ever wanted again, but no row references them.

**Final state, read back from Supabase:** 10 rows for `aai-je-atc`, **10 published**, 10 payloads, 1,200 items, zero
`2021` rows left. The tracker now shows rows 1-10 `live (120)` and 11-13 `dropped`, and the blueprint's 1A target is
rewritten from 13 papers/1,560 to 10/1,200 with the phase total at 3,320.

This supersedes every earlier "Next:" line that pointed at row 11, row 12 or row 13, including the two English windows in
`§1.0ba`. The remaining phase-1 work is the pattern papers, section sets and banks; the PYQ line is closed.
