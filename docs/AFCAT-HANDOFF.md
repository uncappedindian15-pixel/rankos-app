# AFCAT handoff

Read this first for any message that starts with `afcat`. ICG has its own `docs/HANDOFF.md`; its rules on order and
"one exam at a time" do not apply here, and nothing here changes ICG.

## 2026-12-26 database check

Set 1–2: **116 published, 0 chapter drafts**, 116 × 20 = 2,320 stored questions, 2,320 distinct IDs. Existing Sets 3–4: 52 live.

Number & Letter Series Set 1 was empty at v4 with zero attempts. Only five stems were readable in the partial staging fragment. The reconstructed set, not an original backup, was saved at v5 as a draft and subsequently observed live. Its answer sequence and payload count were checked. Do not replay the incomplete staging batch. Publication still requires owner confirmation.

The two duplicate-stem warnings in HCF Set 4 were generic comparison prompts with different options and correct answers, not duplicate items. The 160 translation differences are in deferred Sets 3–4; preserve those translations. Run status.sql before resuming.

## Manual audit checkpoint (2026-12-26)

Number & Letter Series: independently solved both sets; 40/40 selected values matched after readback. Set 2 v4: revised 11 solution blocks across nine items in both languages. Set 1 v6: checked worked answers. Hindi presence and numeric consistency checks are not a full editorial review.

Number System & Simplification: independently solved both sets; 40/40 matched on readback. Reviewed English solutions and checked Hindi numeric consistency. Revised 18 bilingual blocks across 16 questions and clarified two stems. Set 1 v5, Set 2 v3.

HCF, LCM, Decimals & Roots: both sets v3. Independently solved 40 questions, all selected values matched after readback. Reviewed English solutions and compared Hindi numeric content. Revised 14 bilingual solution blocks and six stems across 16 items.

Percentage, Profit & Loss: both sets v3. Independently solved 40 questions; all 40 selected values matched on readback. Reviewed English solutions and checked Hindi numerical consistency. Revised 19 bilingual solution blocks and three stems across 17 items.

Ratio, Age & Averages: both sets v3. Independently solved 40 questions; all 40 selected values matched on readback. Reviewed English solutions and checked Hindi numeric consistency. Revised seven bilingual solution blocks and nine stems.

Simple & Compound Interest: both sets v4. Independently solved all 40; 40 selected values matched on readback. Reviewed English explanations and checked Hindi numerical consistency. Revised 22 bilingual blocks across 20 items and clarified compounding assumptions in 19 stems.

Mixture & Alligation: both sets v3. Independently solved 40 questions; all selected answers matched after readback. Reviewed English solutions and checked Hindi numerical consistency. Revised 20 bilingual blocks and two stems across 17 items.

Time, Speed, Distance & Work: both sets v3. Independently solved all 40; all selected values matched on readback. Reviewed English explanations and checked Hindi numerical consistency. Revised seven bilingual blocks and 11 stems across 15 items.

Mensuration: both sets v3. All 40 independently calculated values matched after readback. Reviewed English solutions and checked Hindi numerical consistency. Revised 14 bilingual blocks and eight stems across 20 items.

Heights & Distances: both sets v3. Checked 40 keys, options and English explanations; revised six stems and four bilingual traps across eight items. Readback passed parity and solution presence/length checks, not full Hindi editorial review. Coverage 400/2320.

Direction Sense & Order-Ranking: both sets v3. Reviewed 40 keys, options and English solutions. Clarified four shadow stems and revised four bilingual blocks across seven items. Readback passed key, parity and solution presence/length checks; Hindi editorial pass pending. Coverage 440/2320.

Syllogism & Venn Diagrams: both sets v3. Reviewed 40 keys, options, English solutions and 29 SVG layouts via coordinates. Revised three stems and six bilingual blocks across eight items. Key and bilingual structural readback passed; full Hindi review pending. Coverage 480/2320.

Clocks & Calendars: both sets v3. Reviewed 40 keys, options and English solutions, cross-checked dates with datetime. Revised ten bilingual blocks and two stems. Readback passed keys and bilingual structural checks; full Hindi review pending. Coverage 520/2320.

Odd One Out: S1 v4, S2 v3. Checked 40 SVG layouts and keyed figures. Updated 20 stems, 28 bilingual blocks and two duplicate distractor layouts. Readback passed. Coverage 560/2320; complete Hindi editorial review pending.

Analogy & Discrimination: both sets v3. Reviewed 40 SVG transformations, keys and English explanations. Fixed crossbar plurals in 40 details. Readback passed structural checks and Hindi answer labels. Coverage 600/2320; full Hindi editorial review pending.

Spatial Ability: reviewed 40 diagrams, keys and English solutions. S2 Q08–14 had stack prompts instead of painted cube conditions. Replaced seven stems and 14 bilingual blocks. Both sets v3; keys and structural checks passed. Coverage 640/2320; full Hindi review pending.

Visual Reasoning: both sets v3. Checked 40 SVG label sequences, options, keys and English solutions; corrected 12 bilingual blocks. Readback passed keys, parity and structural checks. Coverage 680/2320; full Hindi editorial review pending.

Statement & Assumption: both sets v3. Reviewed 40 keys and English solutions. Clarified four stems and four bilingual explanations across six items. Readback passed keys and structural checks. Coverage 720/2320; full Hindi review pending. Next: chapter 52 Sets 1–2. Keep the bank-wide automated scan separate from manual coverage.

## Current phase owner decision (2026-12-25)

For future chapter generation, make only Set 1-2 (2 sets per chapter). Sets 3-4 are temporarily deferred.
Existing Set 3-4 content, app settings and Supabase rows are preserved. The state numbers below are an earlier
snapshot; use Supabase/`afcat status` for current counts.

## Historical state (earlier 2026-12-25 snapshot)

82 AFCAT sets are in Supabase (project `rankvolt`): **80 published, 2 hidden drafts** (`afcat-number-system-simplification-set-1`, `afcat-number-system-simplification-set-2`),
0 full mocks, 0 notes, 0 decks. 41 chapters have Set 1 and Set 2 written (1,640 questions total). **150 of 232 chapter sets remain**:
- Tier A Set 1-2: 38/38 live
- Tier B Set 1-2: 40/44 live (`rotated-figures-cubes-and-dice` 1-2 and `dot-situation` 1-2 remaining — both figure chapters)
- Tier A Set 3-4: 0/38
- Tier B Set 3-4: 0/44
- Tier C Set 1-2: 2 live (`physics-in-everyday-life` 1-2), 2 draft (`number-system-simplification` 1-2), 12 remaining
- Tier S Set 1-2: 0/18
- Tier C Set 3-4: 0/16 · Tier S Set 3-4: 0/18

Two explanation math bugs caught during the 2026-12-25 audit were fixed directly in Supabase (v2 → v3):
- `afcat-simple-compound-interest-s1-q01`: `₹200` → `₹300` per year (EN & HI).
- `afcat-simple-compound-interest-s2-q18`: corrected false "+20% twice = ₹2,00,000" note (`1,28,000 × 1.2² = ₹1,84,320`; reverse of 0.8 is 1.25 / +25%, EN & HI).

AFCAT 01/2027 is on **31 Jan 2027**.
Next chapter batch: **`afcat blocks next`** (or `afcat next`) for the current Set 1-2 phase only. Do not generate Set 3-4 while they are deferred.
Full mocks (5 × 100 Q) use `content-engine/afcat/types.md` section 2 and `content-engine/afcat/sql/verify-mock.sql`.

New chat for chapter blocks: `docs/AFCAT-HANDOFF.md padho aur afcat blocks next karo` (Supabase connector on).
The line is needed because `AGENTS.md` points to ICG and must stay as it is.

## Read next

1. `content-engine/afcat/README.md`: commands and the step-by-step loop
2. `docs/AFCAT-BLUEPRINT.md`: official pattern, evidence, tiers, order, targets
3. `docs/AFCAT-PROGRESS.md`: tracker (Supabase is the truth)

## Fixed rules from the owner

- Never edit `AGENTS.md`, `docs/HANDOFF.md`, `docs/PROGRESS.md`, `content-engine/next.mjs` or any other ICG file. ICG runs
  in another Arena tab. No ICG row is ever updated, deleted, overwritten or published. AFCAT is never in the ICG tracker.
- Current generation phase: 2 verified sets per chapter (Set 1-2), 20 questions each. Sets 3-4 are deferred;
  do not generate them until the owner re-enables them. Existing Set 3-4 content is preserved.
- `exam_id` `afcat`; slugs `afcat-<chapter>-set-<n>`; question ids `afcat-<chapter>-s<n>-q01`.
- Every query on content tables is limited to `exam_id = 'afcat'`. No unfiltered UPDATE or DELETE. Check the slug before insert.
- All inserts are drafts. Publish only after `afcat publish` and the owner's yes to the exact list.
- Public repo: no questions, answer keys, payloads, secrets, user data, copyrighted PDFs or PYQ text in Git.
- No change to auth, keys, domains, project settings or Vercel. A schema or registry change is explained first.
- EKT stays out. Invented questions are never called PYQs. No "will definitely come".
- Order of quality: correct, AFCAT-relevant, real exam level, learnable. 4 options, one defensible answer.
- Question and options in English; three short solution blocks in English and natural Hindi.
- Work only on the current Arena branch; PR from that branch. Reply in simple Hinglish.

## App settings for AFCAT (`src/core/exams.js`, approved by the owner on 2026-12-23)

`setsPerChapter: 4`, the matching note, and the English-only notice. Other exams keep their own values.
This app setting is unchanged: the 2-set generation phase does not hide or alter existing Set 3-4 content.

Ten-chapter batch (32, 35, 36, 52–58), Sets 1–2: 400 unique IDs, structural readback passed. Manual English solution/key review complete for Algebra, Data Interpretation and Analogy & Classification only. Seven items revised across five sets (eight bilingual blocks and two stems, including one painted cube wording fix). Manual coverage 840/2320. Chapters 52–58 still need full diagram and solution review; four painted cube items spot-checked only. Hindi editorial review pending. Continue in ten-chapter batches.

Follow-up batch 25, 37, 39, 52–58: 400 structural passes (280 overlap previous batch). Figure Counting reviewed against paths, grid enumeration and English solutions; both v3. Six square diagrams corrected, six bilingual rectangle breakdowns and two stroke stems revised; readback verified. Embedded & Hidden Figures: compared all 160 options by SVG edge sets and reviewed individual match results plus English templates. All 40 unique matches agreed with keys and missing-edge explanations. Coverage 920/2320 including these 40 geometry-assisted reviews. Remaining in batch: 25, 37, 39, 53–57; Hindi editorial pass pending.

Batch 24–26, 37, 39, 53–57: 400 structural passes including eight previously screened chapters. Verbal Analogy both sets v3: 40 English reviews, seven items revised (four stems, 14 bilingual blocks); readback keys and structure passed. Coverage 960/2320. Pending detailed checks 24,26,37,39,53–57 and full Hindi pass.

Batch 24, 26, 27, 37, 39, 53–57: 400 structural passes (nine chapters rechecked); digit differences flagged in 44 items, not confirmed errors. Sentence Completion both v3: 40 English reviews, 10 bilingual blocks revised across eight items. Key readback passed. Coverage 1000/2320. Continue detailed review of remaining nine before rotating batch; full Hindi pass pending.

Reviewed prior 44 digit flags: order, number words, repeated or explicit labels, no conflicting numeric result found. Coding-Decoding & Blood Relations both v3: 40 English solutions and keys reviewed. Four stems, two bilingual details and one Hindi trick revised across six items. Readback passed. Coverage 1040/2320. Remaining current batch 26,27,39,53–57; full Hindi review pending.

Homonyms & Confused Words both v3: reviewed English solutions and options for 40 items. Updated six stems and 17 bilingual blocks across nine items. Readback keys and structure passed. Coverage 1080/2320. Remaining batch: 26,39,53–57; full Hindi review pending.

Sentence Improvement & Transformation both v3: reviewed 40 English items. Six stems and ten bilingual blocks across twelve items revised, including two broken replacement spans. Readback checked selected substitutions, keys and structure. Coverage 1120/2320. Remaining batch 39,53–57; Hindi editorial pass pending.

Batch: puzzles, figure series, mirror, paper folding, rotated figures, dot situation, probability, spelling, one-word substitution, idioms. 400 structural passes; 200 SVGs, four different painted-cube items reuse one illustration. Probability & Statistics both v3 reviewed 40 English items; six bilingual traps and one stem revised. Readback keys unchanged. Detailed coverage 1160/2320, nine batch chapters and Hindi editorial pass pending.

Batch swapped probability for vocabulary: 400 parity/options/index passes. Partial stem previews and keyed answers screened for 120 spelling, idioms and one-word items. Idioms S2 Q4 v3 corrected option grammar and two bilingual explanations; keyed text read back. No detailed coverage increment.

Spelling & Common Errors both v3: reviewed 40 English items, corrected seven bilingual exam traps, confirmed edits and keys. Both sets have repetitive key patterns; no live reordering. Current 10 chapters 400 structural passes. Detailed 1200/2320; nine batch chapters and Hindi editorial pass pending.

Batch replaced spelling with narration/voice: 400 structural passes. One Word Substitution reviewed 40 English items; S1 unchanged, S2 v3 six bilingual corrections Q3/11/14/18 verified, keys unchanged. Detailed 1240/2320; nine current batch chapters and Hindi editorial pass pending.

Batch swapped One Word for Para Jumbles, 400 structural passes. Idioms & Phrases English review completed; S1 v3 S2 v4 six bilingual blocks on four additional items verified; keys unchanged. Detailed 1280/2320; nine current chapters and Hindi editorial pass pending.

Batch swapped Idioms for Cloze Test: 400 structural passes, 200 SVG closing tags confirmed. Vocabulary Synonyms/Antonyms both v3: English review 40, eight bilingual edits across six questions verified, keys unchanged. Detailed 1320/2320; nine batch chapters and Hindi editorial pass pending.

Batch replaced Vocabulary with Grammar Sentence Correction: 400 structural passes. Cloze Test both v3: 10 passages, 40 English items reviewed, eight bilingual blocks across six items and spacing in three passages revised. Readback 40 valid keys unchanged. Detailed 1360/2320; nine batch chapters and Hindi editorial pass pending.

Batch replaced Cloze with Reading Comprehension: 400 structural passes. Grammar Sentence Correction both v3 English reviewed, nine bilingual blocks across six items verified, keys unchanged. Nine option segment flags were commas. Detailed 1400/2320; nine batch chapters and Hindi editorial pending.

Batch swapped Grammar for Indian History: 400 structural passes, distinct stem/image pairs per chapter. History both v3 English review, seven bilingual blocks across five items verified; keys unchanged. No independent source check. Detailed 1440/2320; nine batch chapters and Hindi editorial pending.

Batch replaced History with Geography: 400 distinct stem/image pairs, structural passes. Indian Geography both v3 English review; 17 items edited including 8 stems. S1 Q6 original key inconsistent and Q18 multiple valid pairs: revised prompts to preserve keys, no historical rescoring. Readback 40 valid. Detailed 1480/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Geography for Polity: 400 structural passes and distinct stem/image pairs. Puzzles & Seating reviewed 40 English items S1 v4 S2 v3; 13 stems clarified and four bilingual blocks corrected, keys and readback verified. Detailed 1520/2320; nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Puzzles for Economy: 400/400 structural passes and distinct stem/image pairs. Indian Polity & Constitution both v3: English review, 12 items revised (3 stems, 19 bilingual blocks); keys, lengths and parity checked. Detailed 1560/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Polity for Physics: 400 structural passes. Economy S1 v4 S2 v3 reviewed 40 English items; nine items revised including S2 Q08 incorrect scoring index corrected, no historical rescoring. Readback passed. Detailed 1600/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Economy for Chemistry: 400 distinct structural passes. Physics in Everyday Life both v3 reviewed 40 English items; 10 items revised (6 stems, 12 bilingual blocks), parity, limits and keys verified. Detailed 1640/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Physics for Biology: 400 structural passes. Chemistry both v3 English review, 9 stems and 13 bilingual blocks revised including removal of unsafe caesium wording. Readback keys and limits passed. Detailed 1680/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Chemistry for Science & Technology: 400 structural passes. Biology & Environment both v3 English review, nine items (two stems and 15 bilingual blocks) revised; keys and limits checked. Detailed 1720/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Biology for Art and Culture: 400 structural passes. Science & Technology both v3 English review; 11 items revised (12 bilingual blocks, one stem, two options), keys unchanged, parity and lengths verified. Detailed 1760/2320. Nine batch chapters, independent sourcing including PFBR date, and Hindi editorial pending.

Batch swapped Science for Static GK: 400 structural passes. Art & Culture both v3 reviewed 40 English items; 8 items revised (4 stems, 10 bilingual blocks), S2 Q18 state/art mismatch resolved, keys and limits verified. Detailed 1800/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Art for Defence: 400 structural passes. Static GK both v3 English review; seven bilingual explanations revised, readback and keys checked. Detailed 1840/2320. Nine batch chapters, independent sourcing and Hindi editorial pending.

Batch swapped Static GK for Sports: 400 structural passes. Defence both v3 English review, 9 items (4 stems and 13 bilingual blocks) revised to reduce dependence on unverified dates. Keys and limits checked. Detailed 1880/2320. Nine batch chapters, independent sourcing including 2026 awards and Hindi editorial pending.

Batch swapped Defence for Organisations: 400 structural passes. Sports Awards Books both v3 English review; six unverified event prompts replaced with same key positions and 18 bilingual blocks; Q4 and Q12 of S2 now general knowledge, revisit topic fit. 2026 mentions still need sources S1 1,19 S2 2,6,9,13,15–19. Detailed review 1920/2320, not independent verification. Hindi editorial pending.

Final ten chapters 400 structural passes including Current Affairs (40 items mention 2026). National & International Organisations both v3 reviewed 40 English items; 11 items revised (3 stems, 21 bilingual blocks); readback keys and limits passed. Detailed 1960/2320. Nine chapters, independent sources including COP31 and Hindi editorial pending.

Final batch: Para Jumbles both v3. Reviewed English stems/options/solutions, 8 bilingual blocks and 2 stems revised. Readback 40/40 trick sequences match keyed options; parity and lengths pass. Detailed 2000/2320 (50 chapters); 320 remaining plus earlier source and Hindi checks.

Final batch: Mirror & Water Images and Paper Folding & Cutting reviewed, no edits. Live SVG scales matched keys (26 vertical, 11 water, 3 combined); checked English explanations including clock angles. Unfolded coordinates uniquely matched keyed pattern on all 40, rotated coordinates matched detailed English solutions. Detailed 2080/2320; 240 left (RC, Narration, Figure Series, Rotated Figures, Dot Situation, Current Affairs). Earlier sourcing and Hindi checks pending.

Dot Situation: inspected sample diagrams and explanation format. Read-only geometry query returned provider unavailable, no results confirmed; no edits or credit. Resume with smaller batches after checking connectivity.

Dot Situation both v2: connection restored. 80 centre memberships checked against English explanations; 3-unit SVG sampling found exactly keyed choices on 40 items (not proof against sub-grid regions). 160 labels, 40 trap references checked. No edits. Detailed 2120/2320; 200 left. Earlier sourcing and Hindi checks pending.

Narration & Voice both v4: reviewed English stems/options/solutions. Clarified 17 prompts including two repeated examples with corresponding option revisions; 8 bilingual blocks corrected. Keys retained, 40 distinct stems and parity/length checks passed. Detailed 2160/2320; 160 left. Sourcing and Hindi review pending.

Reading Comprehension both v3: reviewed 10 passages, 40 questions, options and English solutions. Clarified shared passage across S1 Q9–12 and five bilingual solution blocks. Readback 40 valid, keys unchanged. Detailed 2200/2320; Figure Series, Rotated Figures and Current Affairs remain, plus source checks and Hindi editorial.

Figure Series partial S1 v4 S2 v3: read all EN detailed blocks; inspected SVGs S1 17 S2 3,4,9,10,19. Changed 9 bilingual blocks (also S2 14), one stem and two SVGs with vertex markers. Readback 16 marks and unchanged keys. Remaining 34 SVG checks and remaining tricks/traps pending. No coverage increment yet (2200).

Figure Series complete S1 v5 S2 v4: reviewed remaining 34 SVG geometries and English tricks/traps. Additional 15 bilingual blocks and one prompt revised. Readback 40/40 keys retained, parity and lengths passed. Detailed 2240/2320; Rotated Figures and Current Affairs remain plus sourcing and Hindi editorial.

Rotated Figures, Cubes & Dice S1 v4 S2 v5: reviewed dice labels, net coordinates, painted counts, SVG turns and English explanations. Nine bilingual blocks revised, removed inherited text stroke in 16 SVGs. Readback keys unchanged and 40 valid. Detailed 2280/2320. Current Affairs remains plus earlier independent sourcing and Hindi review.

Current Affairs both v3: 40 English stems/options/keyed choices and solution blocks read. S1 Q17 anchored to April proposal, Q20 shortcut; S2 Q12 and Q19 explanations clarified. Readback 40 valid. First editorial pass 2320/2320, NOT factual signoff. Source checks PIB S1 Q14, PRS Q17, UK announcement Q20 statement 3 only, UNDP S2 Q20. Continue remaining sources including both sports items before signoff. Prior sourcing and Hindi editorial pending.

Source pass: Current Affairs S1 Q3 (Nobel), S2 Q12 Glasgow results (DD India), Q19 winners (ATP). Sports Awards S2 Q2 Glasgow detail, Q15 economics names; Q4 and Q12 restored awards focus using Nobel 2026 list and physics release, v4 six bilingual blocks, 20 valid and revised keys confirmed. Not full factual signoff.

Current Affairs S1 v4: source checked core answers Q1 PIB, Q2 Business Standard, Q6 Elysee, Q7 Reuters, Q10 SCO, Q13 UN, Q20 PIB and SA Presidency. Q13 and Q20 bilingual details clarified; Q20 statement 1 now tests declaration. Readback 20 valid. Core answers checked S1 1,2,3,6,7,10,13,14,17,20 and S2 12,19,20. Not all supporting details verified.

Current Affairs S1 v5: checked Q4/5/9/12 PIB, Q8 Booker, Q11 NASA, Q19 ISRO (launch site not separately checked); S2 Q16 Booker. Three prompts, six bilingual blocks; 20 valid, reviewed keys unchanged. Core checks 21/40. Pending S1 15,16,18; S2 all except 12,16,19,20. Hindi and ancillary details pending.

Current Affairs S1 v6 Q15/16/18 PIB and PMO: two stems, three bilingual details, readback 20 valid and revised keys retained. S2 Q1 UNEP, 7 PIB, 11 UN, 17 PIB. Core 28/40; S2 pending 2–6,8–10,13–15,18. Ancillary facts and Hindi pending.

Current Affairs S2 v4: Q2 RSF, 3 IPL, 4 UNESCO, 5 and 6 PIB, 8 Wimbledon, 10 European Commission, 15 GHI. One stem and four bilingual blocks edited, 20 pass readback. Core 36/40. S2 Q9 (RSF/GHI ranks checked),13,14 (Mitra checked),18 still pending. Ancillary facts and Hindi pending.

Current Affairs S2 v5: Q9 Indian Express/WIPO plus prior GHI/RSF; Q13 Outlook/PTI; Q14 PIB; Q18 GOV.UK/NZ MFAT. Three bilingual blocks revised; readback 20 valid and four keys retained. Core source checks 40/40; supporting details, other GK sources and Hindi editorial pending.

Hindi automated pass: 116 sets, 2320 IDs, 6960 fields; script and length checks passed. Reviewed eight differences in 4+ digit tokens and one punctuation hit. Revised six Hindi fields across Spelling S1, Mensuration S2, Clocks S2, Biology both, Organisations S1 (v4), six readbacks. Polity extra amendment years retained. Not a full line edit. Remaining: sentence-level Hindi, supporting GK sources.

Hindi GK batch: 10 chapters, 1200 fields screened, only 10 shortest relative to English manually reviewed and revised (one per chapter: Art S1 18, Defence S1 12, Economy S1 5, Geography S2 4, History S1 15, Polity S1 19, Organisations S2 14, Science Tech S2 7, Sports S1 3, Static S1 3). Readback all 10, lengths passed. Irani Cup S1 Q15 roles corroborated (Cricket Country, Feb 2013), no change. Full manual coverage pending.

Quant Hindi batch (Number System, Percentage, Ratio, SI/CI, Mixture, TSD/Work, Mensuration, Heights, Algebra, Probability): 30/1200 fields flagged for EN numeric tokens absent in HI. Reviewed 13 Mensuration S2 flags; Q1 trap equivalent, revised tricks 1/5/11/12/13/15, details 12/17–20 and trap 3. v5 readback 20 questions, 60 fields passed. Other 17 flags and full line review pending.

Quant numeric flags: reviewed remaining 17 EN/HI pairs (Hindi transliterated); retained 9 equivalent expressions. Revised Heights S1 1/19 S2 7, Mixture S2 9, Number System S2 11, Percentage S1 4, Probability S1 11/20 (six sets v4). Readback 8 matches, 1200 fields passed script/length and keyed option presence. All 30 flags triaged, not a full Hindi line edit.

Reasoning numeric pass (Series, Direction, Syllogism, Clocks, Odd One Out, Statement Assumption, Analogy Classification, Coding, Seating, Figure Counting): reviewed 15 EN/HI integer flags using transliteration; five equivalent. Clarified Hindi Clocks S1 3/15/20 S2 4, Odd S2 4/5/11/14/20, Syllogism S2 8. Readback 10 matches, 1200 fields passed script/length and keyed option presence. Not full line review.

Visual/DI Hindi integer pass: Analogy Discrimination, Spatial, Visual, DI, Embedded, Mirror, Paper Folding, Dot, Figure Series, Rotated Figures. 40 flags: 30 Dot number-word templates validated against keys; 10 other pairs reviewed plus Visual S1 Q14 trick. Revised Visual S1 Q14/15/19/20 tricks and details (v4), Figure Series S2 Q16/18/20 details (v5). Readback 11 keyed matches; 1200 fields passed script/length and keyed option presence. Full line review pending.

English Hindi screening: Verbal Analogy, Sentence Completion, Homonyms, Sentence Improvement, Spelling, One Word, Idioms, Vocabulary, Cloze, Grammar. 1200 fields screened for selected repetitions and literal option coverage. Reviewed 20 Idioms S1 tricks (transliterated), revised 15 v4; readback 15 keyed matches, no script/length/key presence failures. 56 literal EN-only option mentions remain for triage, not necessarily errors. Full review pending.

Targeted screening 58/58: final eight (HCF, Physics, Chemistry, Biology, Current Affairs, Para Jumbles, Narration, Reading) plus Idioms and Homonyms recheck: no missing EN multi-digit runs in HI. Triaged 56 English literal-match flags via transliteration, retained 38 (translation, formatting or contextual phrasing); revised 18 Idioms S2 tricks except Q10/16, v5 readback 18 keyed matches. 116 sets/6960 fields structural pass. Not full manual Hindi or GK source verification.

GK targeted follow-up: Science S2 5/8 PIB 2249537 and Apr 7 PFBR brief; Organisations S2 18 unfccc.int/cop31/ifp. CA S2 v6: clarified 13 scope (PIB 1899042), 17 scattering (Nobel Raman facts), 20 category vs historical priority (previous UNDP check). Two stems and three bilingual solution blocks, readback 120 fields passed parity/length/key checks. Remaining sports and launch details not closed.

Sports S2 Q14/17 bilingual details refocused on award lists (PIB 2089557, 2089654, 2300762); v6 readback 4 edits, 40 details length/key presence passed. S1 Q10 five titles corroborated (Olympics.com 2025 final), shared title detail pending. ISRO Mission_GSLVF17 confirms planned pad only. Other sports supporting checks remain.

Source follow-up: CA S1 Q19 v7 actual launch pad confirmed by PTI/Hindustan Times 101788474551546. Sports S1 Q19 v5 PIB 2218640/2265094; S2 Q9 v7 ICC Oct 1 fixture release and Nov 2 ticket report. Six bilingual detail fields revised; readback 120 details length/key presence passed. Other sports items pending.

Sports S1 Q1 2026 result checked (Olympics.com Durand Cup results, Aug 23). S2 Q2 host ratification (Commonwealth Sport 4408937), Q6 drawn match vs title (ESPNcricinfo 1492524). S2 v8 six EN/HI fields revised, 120/120 length and keyed option presence checks passed. S2 13/16/18/19 supporting checks remain.

Sports S2 v9: Q13 Milano Cortina official medal table, Q16 Olympic Information Service Nov 12 boxing recap (removed unverified total/first claims), Q18 ICC scorecard 268129, Q19 Abel Prize 2026 laureate page and RMAF Nov 15 ceremony. Eight detail matches, 120 fields passed length and keyed option presence. Not full independent verification of all historical details.
