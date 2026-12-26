# AFCAT blueprint

What to write, in which order, and why. Checked on 2026-12-23 for AFCAT 01/2027 (31 Jan 2027).

## 1. Official pattern

Source: Notification AFCAT 01/2027, paras 8.1-8.3.

| Item | Value |
|---|---|
| Paper | one online paper, 100 MCQ, 300 marks, 2 hours |
| Marking | +3 right, −1 wrong, 0 unattempted |
| Language | English only |
| Level | Numerical: Matriculation. Other sections: graduation |
| Section split | **not given officially** |
| EKT | **not in this notification**. In older cycles it was a separate paper (50 Q, 150 marks, 45 min). Kept out of AFCAT completely |

Official URLs: `https://afcat.edcil.co.in/assets/images/news/Notification%20for%20AFCAT%2001%20of%202027%20Final.pdf`
and `https://afcat.edcil.co.in/modelQuestionPaper.html`. The official site did not open from our tools, so the files were
read from public copies (section 3). The search index of the official notification URL shows the same text for the
pattern, marks and para 8.1.3: "objective type questions and will be in English only".

## 2. Official syllabus and the app's chapters

| Section | Official topics | App subject |
|---|---|---|
| General Awareness | history, geography, polity, economy, environment, basic science, science and technology, defence, sports, art and culture, organisations, personalities, current affairs | General Awareness (14 chapters) |
| Verbal Ability in English | comprehension, error detection, sentence completion and transformation, synonym/antonym, cloze, idioms, analogy, rearranging, one-word, homonyms | Verbal Ability in English (13) |
| Numerical Ability | decimals, roots, exponents, HCF-LCM, number system, ratio, average, percentage, P&L, mixture, interest, work, speed, races, area, mensuration, heights and distances, probability, statistics | Numerical Ability & Reasoning (19) |
| Reasoning and Military Aptitude | "verbal and non-verbal reasoning", no topic list | Numerical Ability & Reasoning, Military Aptitude Test (12) |

The 58 chapters in `src/core/syllabi.js` cover the syllabus, so **no registry change is needed**. Types without their own
chapter: symbol operation, coded inequality and letter cluster → Coding-Decoding; partnership → Ratio; phrasal verbs →
Sentence Completion; numbers or letters in a figure → Visual Reasoning; personalities → History, Sports or Current Affairs.
Data Interpretation is in the registry but not in the syllabus, so it comes last.

## 3. Papers read

Only the notification and the two model papers are official. The IAF shows real papers to candidates in their own login,
so every public "previous paper" is a recreated copy. Question numbers per chapter: `content-engine/afcat/evidence.json`.
Links open with `https://drive.google.com/uc?export=download&id=<id>`.

| Paper | Source type | Drive id | Weight | Dated GK of 25 |
|---|---|---|---|---|
| Notification 01/2027 | official (copy) | 17hHHfPzbHOhK48Ra2TuzblDE3qKu8MVW | - | - |
| AFCAT 01/2026 (31 Jan 2026) | uncertain: public copy of a response sheet | 1MxIcEnlOMq5gRQjGPoF3Y32O-aHTFrXm | 3 | 14 |
| AFCAT 02/2026 Shift 1 (8 Aug 2026) | uncertain: public copy of a response sheet | 1nVUGyzUKpHmRcXfwvsA4ItdFthpCACHM | 3 | 10 |
| AFCAT 02/2026 Shift 2 (8 Aug 2026) | uncertain: public copy of a response sheet | 1pcWja5lvpubMwYJvstwbPXB0hY2cT8Ub | 3 | 11 |
| Official Model Paper I | official (copy) | see below | 2 | 4 |
| Official Model Paper II | official (copy) | 1EPsWdI9a5DP4T96k59WnyhpBw21Pesuq | 2 | 5 |
| AFCAT 02/2024 | memory-based | 1tuKeIsI6jRCaYk894oCQtvx9dmJLl64u | 1 | 5 |
| AFCAT 01/2024 | memory-based | 15kRtJp8pmZuDiX4i8PSFTAmhjqSGow6d | 1 | 6 |
| AFCAT 02/2023 | memory-based | 1OX8dvjD8_Gt5XeDxAr0MvrfJS36WwEo9 | 1 | 6 |
| AFCAT 01/2023 | memory-based | 1KMPHpyIGIm7hhe2H4Sb6sJx2uGRmeq6v | 1 | 9 |
| AFCAT 2022 (session not stated) | memory-based | 1kjb-ZBkx0u2Et_3-10MbghsosoWIWsUu | 1 | 2 |

Listed at `https://www.previouspapers.in/2026/12/afcat-question-papers-pdf-official-iaf.html`; Model Paper I at the URL in
`evidence.json`; key of both model papers: Drive id 1IH_kFaAbt-ttWXBX9nqRZ4_lF12QZBNN.

**How far each source can be trusted**

- 2026 papers: said to be copied from candidates' response sheets, with keys. We solved Numerical Q56-75 again with code:
  58 of 59 keys agree. Open: Shift 1 Q58 (we get 9, key says 5; the text may be damaged). Shift 2 Q74 was not checked.
  English, General Awareness and Reasoning keys were not checked.
- 02/2026 Shift 2: one listing shows two shifts, another site says there was one. Same layout as the others, but its origin is uncertain.
- Official model papers: undated, facts of 2020-21. By our working two keys are wrong: Paper I Q62 (C, not B) and
  Paper II Q68 (B, not C).
- 2022-2024 memory-based: weak. No keys, some broken items, some questions repeated word for word between papers.
- Not read: 2021 and older. Figures did not come through in any paper, so for figure questions only the type is known.
- Chapter tags, difficulty and "dated" marks are our own reading, not official.

## 4. What the papers show

Layout in the model papers and 2026: English 30, General Awareness 25, Numerical 20, Reasoning 25.
The 01/2024 memory-based copy differs (25 each).

| Section | Repeating question types | Level (our view) | Usual traps | Stable or dated |
|---|---|---|---|---|
| English | 1 passage with 3 Q, 1 cloze with 3 blanks, 4-5 blanks, 3-4 one-word, 3 idioms, 3 PQRS, 2-3 error, 2 transformation, 2 antonym, 1 synonym, 1 homonym, 1-2 analogy | easy to moderate | "as well as" agreement, possessive before gerund, "No error" right in 3 of 8, close one-word terms | stable |
| General Awareness | 5 defence; 2 each history, geography; 3-4 sports, awards, books; nuclear energy each time; 7-12 statement, match or assertion items | moderate to hard | half-true statements, right event with wrong place or year | 10-14 of 25 dated |
| Numerical | 2 each P&L, HCF-LCM, mensuration; roots and exponents, work, speed, average, probability, interest, heights | easy to moderate | wrong base, middle step as an option, units | stable |
| Reasoning | same 25-item layout in all three 2026 papers: 2 each dice, blood relation, direction, Venn, coding, letter cluster, symbol operation; 1 each clock, calendar, ranking, word analogy, odd word, number in figure, letters in figure, figure series, figure completion, odd figure, dot | easy to moderate | opposite direction, BODMAS after sign change, adjacent dice face taken as opposite | stable |

Older memory-based papers also have syllogism, seating, mirror images, paper cutting and triangle counting, and more
synonyms and antonyms. None of these figure or puzzle types is in the 2026 papers.

## 5. Tiers

Score = average questions per paper, with weight 3 for the 2026 papers, 2 for official model papers, 1 for memory-based.
The weights are our choice: newest first, official second.

- **A**: score 2.5 or more. Current Affairs is raised to A because dated facts sit in many chapters (10-14 of 25).
- **B**: score 1.0 or more, or seen in all three 2026 papers.
- **C**: score 0.3 or more.
- **S** (syllabus only): below 0.3, not seen or almost not seen.

In the 2026 papers, tier A holds 61-64 of the 100 questions and A + B holds 97-99. This describes past papers; it is not a
prediction.

## 6. Targets

Current generation phase (owner decision, 2026-12-25): every chapter gets 2 sets of 20 for future content:
Set 1 Foundation and Set 2 Exam Level. Sets 3 Speed & Application and Set 4 Trap & Concept Check are temporarily
deferred. The earlier 4-set plan is superseded for future generation only; existing Set 3-4 content in Supabase and
the tracker is preserved. Current phase target: **116 sets, 2,320 questions**.

| Pass | Content | Sets | Questions |
|---|---|---|---|
| 1st | Tier A, Set 1-2 (19 chapters) | 38 | 760 |
| 2nd | Tier B, Set 1-2 (22 chapters) | 44 | 880 |
| 3rd | Tier C, Set 1-2 (8 chapters) | 16 | 320 |
| 4th | Tier S, Set 1-2 (9 chapters) | 18 | 360 |

This order covers Set 1-2 for every chapter before any deferred Set 3-4 work is reconsidered. Deferred Sets 3-4
would add 116 sets / 2,320 questions only if the owner re-enables them.

| Other content | Target | When |
|---|---|---|
| Full mocks | 5 × 100 Q | offered to the owner after the current Set 1-2 phase or on request |
| Notes | tier A and B chapters (41) | on `afcat notes`, tier A first |
| Flashcards | vocabulary, one-word, idioms, General Awareness of tier A and B, formula chapters | on `afcat cards` |
| PYQ | 0 copied papers. Mocks follow the 2026 pattern; a sourced paper only if the owner supplies one we may reuse | - |

- Set 1 and Set 2 are written together. Sets 3-4 remain deferred; if they are re-enabled later, read the stored Set 1-2 first so nothing repeats.
- General Awareness: check dated facts on the day of writing and once more in the week before 31 Jan.
- Chapters marked "figures" need self-drawn pictures (`types.md`, section 1).

## 7. Chapter order

`afcat next` follows the row order inside each pass of section 6. 2026 = 01/2026, 02/2026 Shift 1, Shift 2. Model = Paper I, II.
Memory = 02/2024, 01/2024, 02/2023, 01/2023, 2022.

| Order | Chapter | slug | Tier | Score | 2026 | Model | Memory | Pattern |
|---|---|---|---|---|---|---|---|---|
| 1 | Coding-Decoding & Blood Relations | coding-decoding-blood-relations | A | 5.9 | 7/7/7 | 6/6 | 4/4/6/4/2 | Two each: blood relation, coding, letter-cluster triad, symbol operation; same in all three 2026 papers |
| 2 | Defence Knowledge | defence-knowledge | A | 4.8 | 5/5/5 | 5/5 | 4/5/6/4/3 | Exercises, missiles, aircraft, ranks, operations; many dated |
| 3 | Sentence Completion | sentence-completion | A | 3.9 | 4/4/5 | 4/3 | 2/3/4/4/5 | Concord, phrasal verb, one double blank |
| 4 | Vocabulary: Synonyms & Antonyms | vocabulary-synonyms-antonyms | A | 3.9 | 3/3/3 | 4/4 | 5/4/4/10/4 | 2026: 2 antonyms, 1 synonym; older papers ask more |
| 5 | Time, Speed, Distance & Work | time-speed-distance-work | A | 3.8 | 3/2/3 | 5/6 | 5/4/3/6/4 | Work, races, trains, boats |
| 6 | Sports, Awards & Books | sports-awards-books | A | 3.6 | 3/3/4 | 5/3 | 3/2/6/5/3 | Champions, trophies, awards; mostly dated |
| 7 | One-Word Substitution | one-word-substitution | A | 3.4 | 4/4/3 | 3/3 | 2/4/4/3/3 | Close look-alike terms as distractors |
| 8 | Percentage, Profit & Loss | percentage-profit-loss | A | 3.4 | 3/3/2 | 3/4 | 4/6/4/4/5 | P&L twice in most papers, percentage change once |
| 9 | Analogy & Classification | analogy-classification | A | 3.4 | 3/3/3 | 5/4 | 3/6/4/3/0 | Word analogy, jumbled-word odd one, letter groups |
| 10 | Grammar & Sentence Correction | grammar-sentence-correction | A | 3.3 | 3/3/2 | 4/5 | 2/3/3/4/5 | "As well as" concord, possessive with gerund; "No error" can be right |
| 11 | Reading Comprehension | reading-comprehension | A | 3.2 | 3/3/3 | 3/3 | 5/2/4/3/5 | One passage, 3 questions: detail and inference |
| 12 | Cloze Test | cloze-test | A | 3.2 | 3/3/3 | 3/3 | 8/3/3/0/5 | One passage, 3 blanks: word choice |
| 13 | Direction Sense & Order-Ranking | direction-sense-and-order-ranking | A | 2.9 | 3/3/3 | 4/4 | 3/0/3/1/2 | 2 direction, 1 ranking |
| 14 | Syllogism & Venn Diagrams | syllogism-and-venn-diagrams | A | 2.9 | 2/2/2 | 4/4 | 3/1/2/4/8 | 2026: Venn only; syllogism only in memory-based papers · figures |
| 15 | Idioms & Phrases | idioms-phrases | A | 2.8 | 3/3/3 | 3/3 | 1/2/2/3/3 | Meaning of the idiom; literal reading is the trap |
| 16 | Para Jumbles | para-jumbles | A | 2.8 | 3/3/3 | 3/3 | 3/2/3/3/0 | PQRS with a fixed first or last sentence |
| 17 | HCF, LCM, Decimals & Roots | hcf-lcm-decimals-and-roots | A | 2.7 | 4/4/4 | 2/2 | 1/2/2/0/0 | HCF-LCM twice, roots and exponents |
| 18 | Ratio, Age & Averages | ratio-age-averages | A | 2.5 | 1/3/1 | 4/2 | 5/5/2/4/2 | Average, partnership, ratio |
| 19 | Current Affairs | current-affairs | A | 2.1 | 4/2/2 | 1/1 | 3/3/2/2/0 | Summits, days, appointments; raised to A, reason below |
| 20 | Indian History | indian-history | B | 2.1 | 2/2/2 | 2/2 | 1/4/2/2/3 | Freedom movement most; match and statement items |
| 21 | Figure Series & Pattern Completion | figure-series-and-pattern-completion | B | 2.1 | 2/2/2 | 2/2 | 3/3/2/4/0 | 1 series, 1 completion · figures |
| 22 | National & International Organisations | national-and-international-organisations | B | 2.1 | 3/2/1 | 4/2 | 1/2/2/1/1 | Headquarters, members, new heads |
| 23 | Indian Geography | indian-geography | B | 2.0 | 2/2/2 | 3/3 | 1/2/1/1/1 | Rivers, passes, minerals, parks |
| 24 | Mensuration | mensuration | B | 1.7 | 2/2/2 | 0/0 | 2/5/2/1/2 | Area and volume; twice in each 2026 paper |
| 25 | Mixture & Alligation | mixture-and-alligation | B | 1.6 | 2/0/3 | 2/3 | 1/1/1/0/1 | Alligation, replacement |
| 26 | Verbal Analogy | verbal-analogy | B | 1.5 | 1/1/2 | 3/3 | 0/0/3/0/0 | 1-2 in 2026, 3 in the model papers |
| 27 | Simple & Compound Interest | simple-compound-interest | B | 1.5 | 1/1/1 | 3/3 | 1/1/1/3/0 | One in 2026, three in the model papers |
| 28 | Visual Reasoning | visual-reasoning | B | 1.5 | 2/2/2 | 1/2 | 1/0/2/0/0 | Number in a figure, letters in a figure · figures |
| 29 | Science & Technology | science-technology | B | 1.4 | 1/2/2 | 0/2 | 2/2/1/0/2 | Nuclear energy in all 2026 papers; space |
| 30 | Biology & Environment | biology-environment | B | 1.4 | 2/2/1 | 1/1 | 2/0/0/2/2 | Environment more than body and disease |
| 31 | Clocks & Calendars | clocks-and-calendars | B | 1.4 | 2/2/2 | 1/0 | 1/0/2/1/1 | 1 clock and 1 calendar in each 2026 paper |
| 32 | Probability & Statistics | probability-and-statistics | B | 1.3 | 2/2/2 | 0/0 | 1/1/1/2/1 | One probability, one mean/median |
| 33 | Art & Culture | art-and-culture | B | 1.3 | 1/1/1 | 2/2 | 3/0/1/0/2 | Dances, music, festivals |
| 34 | Odd One Out | odd-one-out | B | 1.3 | 1/1/1 | 1/2 | 2/2/2/2/0 | One odd figure · figures |
| 35 | Indian Polity & Constitution | indian-polity-constitution | B | 1.2 | 1/1/1 | 1/1 | 1/1/2/3/2 | Articles, Parliament, bodies |
| 36 | Indian Economy | indian-economy | B | 1.1 | 1/2/2 | 0/1 | 1/0/0/1/1 | RBI tools, terms, schemes |
| 37 | Rotated Figures, Cubes & Dice | rotated-figures-cubes-and-dice | B | 1.1 | 2/2/2 | 0/0 | 0/0/0/0/1 | 2 dice in each 2026 paper; none in the model papers · figures |
| 38 | Sentence Improvement & Transformation | sentence-improvement-and-transformation | B | 1.0 | 2/2/2 | 0/0 | 0/0/0/0/0 | 2 transformation items in each 2026 paper; none earlier |
| 39 | Dot Situation | dot-situation | B | 0.7 | 1/1/1 | 1/1 | 0/0/0/0/0 | One in each 2026 and model paper · figures |
| 40 | Homonyms & Confused Words | homonyms-and-confused-words | B | 0.5 | 1/1/1 | 0/0 | 0/0/0/0/0 | One in each 2026 paper |
| 41 | Heights & Distances | heights-and-distances | B | 0.5 | 1/1/1 | 0/0 | 0/0/0/0/0 | One in each 2026 paper |
| 42 | Physics in Everyday Life | physics-in-everyday-life | C | 0.9 | 0/1/0 | 1/1 | 1/3/1/2/2 | Units, light, pressure; more in older papers |
| 43 | Number System & Simplification | number-system-simplification | C | 0.8 | 0/2/1 | 0/0 | 1/1/1/0/2 | Divisibility, simplification |
| 44 | Static GK | static-gk | C | 0.6 | 0/0/1 | 0/0 | 1/1/1/1/3 | Firsts, symbols, capitals |
| 45 | Puzzles & Seating Arrangement | puzzles-seating-arrangement | C | 0.5 | 0/0/0 | 0/0 | 1/1/0/1/6 | Memory-based papers only |
| 46 | Algebra & Equations | algebra-equations | C | 0.4 | 1/0/0 | 0/0 | 0/0/3/0/2 | Mostly 2022-23 papers |
| 47 | Chemistry in Daily Life | chemistry-in-daily-life | C | 0.4 | 0/0/1 | 0/1 | 1/0/0/1/0 | Common compounds, gases |
| 48 | Number & Letter Series | number-letter-series | C | 0.4 | 0/0/0 | 1/0 | 0/1/0/0/4 | Mostly 2022 |
| 49 | Embedded & Hidden Figures | embedded-and-hidden-figures | C | 0.3 | 0/0/0 | 0/0 | 1/1/2/2/0 | Memory-based papers only · figures |
| 50 | Analogy & Discrimination | analogy-discrimination | S | 0.3 | 0/0/0 | 0/0 | 1/2/0/2/0 | Figure pairs; memory-based papers only · figures |
| 51 | Paper Folding & Cutting | paper-folding-and-cutting | S | 0.2 | 0/0/0 | 0/0 | 0/1/0/0/2 | Memory-based papers only · figures |
| 52 | Spelling & Common Errors | spelling-common-errors | S | 0.1 | 0/0/0 | 0/0 | 0/2/0/0/0 | One memory-based paper |
| 53 | Narration & Voice | narration-voice | S | 0.1 | 0/0/0 | 0/0 | 2/0/0/0/0 | One memory-based paper |
| 54 | Mirror & Water Images | mirror-and-water-images | S | 0.1 | 0/0/0 | 0/0 | 0/1/0/1/0 | Memory-based papers only · figures |
| 55 | Figure Counting | figure-counting | S | 0.1 | 0/0/0 | 0/0 | 1/1/0/0/0 | Memory-based papers only · figures |
| 56 | Data Interpretation | data-interpretation | S | 0.0 | 0/0/0 | 0/0 | 0/0/0/0/0 | Not seen and not in the official syllabus; write last |
| 57 | Spatial Ability | spatial-ability | S | 0.0 | 0/0/0 | 0/0 | 0/0/0/0/0 | Not seen; part of non-verbal reasoning · figures |
| 58 | Statement & Assumption | statement-assumption | S | 0.0 | 0/0/0 | 0/0 | 0/0/0/0/0 | Not seen; part of verbal reasoning |
