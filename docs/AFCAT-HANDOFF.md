# AFCAT handoff

Read this first for any message that starts with `afcat`. ICG has its own `docs/HANDOFF.md`; its rules on order and
"one exam at a time" do not apply here, and nothing here changes ICG.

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

## Official model papers published + 2026 recreated Shift-1 draft (2026-12-26)

IAF publishes no real past AFCAT papers — only two official model papers (afcat.edcil.co.in PDFs; Drive copies `1YFMcUwEfl0Wz8KGE5rsYtunWDVBV0XZE` / `1EPsWdI9a5DP4T96k59WnyhpBw21Pesuq`, combined key `1IH_kFaAbt-ttWXBX9nqRZ4_lF12QZBNN`). Inserted (`category` PYQ, `content_type` `pyq_full`, `pyq_tag` "Official Model Paper (not a PYQ)", free), solutions written fresh EN+HI, and **published on the owner's approval on 2026-12-26** (`is_published = true`):

- `afcat-official-model-paper-1`: 87 Q (English 27, GA 25, Numerical 20, Reasoning 15). Dropped Q4/Q8/Q25 (unrecoverable text) and Q76–81 (figure items; no usable images).
- `afcat-official-model-paper-2`: 90 Q (English 30, GA 25, Numerical 20, Reasoning 15). Dropped Q76–82, Q86, Q87, Q94 (figure/shape items without images or layout).

Both fully verified in DB (counts, distinct ids, valid `correct_index`/options, `question.hi` = `question.en`, `options.hi` = `options.en`, solution lengths within 180/450/220 in both languages, no foreign-script chars in Hindi, zero cross-payload contamination). Known official-key disputes solved independently and kept (noted in the item solutions): MP1 Q62; MP2 Q68 (key gives total volume; question asks initial amount) and MP2 Q100 (printed letters cannot form the keyed word). A full 2026-12-26 re-check of every inserted MP1/MP2 answer against the official combined key found all others matching except MP2 Q22 and Q27, which were corrected to the key (answer + fresh EN+HI solutions) directly in Supabase.

Recreated 2026 papers (owner-approved 2026-12-26; unofficial response-sheet copies, labelled as such, kept as hidden drafts): AFCAT 02/2026 Shift-1 inserted as `afcat-recreated-02-2026-s1` (81 Q, `is_published = false`, total/sections updated; 19 figure/garbled items dropped, solution lengths and Hindi copies re-verified clean after trims).

**Update (same day): recreated Shift-2 and 01/2026 inserted as hidden drafts.** `afcat-recreated-02-2026-s2` complete (87 Q, `is_published = false`; English 30, GA 24, Numerical 20, Reasoning 13; GA Q43 omitted as unknown, figure items Q76/Q79/Q80/Q81/Q84/Q92/Q93/Q95/Q99/Q100 and ambiguous Q85/Q89 dropped (Q83 triads kept, reconstructed from the listed groups); 2026 CA items web-verified; reasoning patterns cracked in-session: Q83 triads +4,-6,+4,-6 then +8,+3,+8,+3; Q94 previous-letter/length+2; Q96 L=57/M=95/N=114 chained comparisons; Q98 +1,-1 alternating positions). `afcat-recreated-01-2026` inserted (87 Q, `is_published = false`; English 30, GA 25, Numerical 20, Reasoning 12; Drive `1MxIcEnlOMq5gRQjGPoF3Y32O-aHTFrXm`; dropped figure items Q76/Q78/Q79/Q80/Q84/Q87/Q91/Q92/Q93/Q96 and garbled Q77 (code rule unrecoverable), Q88 (options garbled), Q97 (independent solve 15√3 m matches no option; key says 15 m); reasoning patterns: Q90 reverse + (-2,+1 alternating), Q100 triads +2,+3,-4,-5 then -4,+3,-2,+1). Both verified fully in DB (87 distinct ids each, 0 bad structure, question/options `hi` = `en`, solution max lengths well within 180/450/220, zero Cyrillic/Bengali chars). Both stay hidden until the owner publishes. 2017–2024 memory-based recreated papers remain not added (no keys).

## AFCAT flashcards started (2026-12-26)

First batch inserted as hidden drafts in `public.flashcard_decks` (25 cards each, `exam_id` `afcat`, `is_published = false`, verified with the adapted `verify-cards.sql` gates — problems null on all): `afcat-vocabulary-synonyms-antonyms-cards` (vocab, codes 101 synonyms / 102 antonyms / 103 confusable pairs), `afcat-idioms-phrases-cards` (vocab, 101 idiom meaning / 102 phrasal verbs / 103 situation), `afcat-one-word-substitution-cards` (vocab, 101 people / 102 studies / 103 society terms; includes paper-tested terms such as martinet, panacea, psephology, sycophant), `afcat-defence-knowledge-cards` (gk, 101 IAF commands / 102 ranks & chiefs / 103 aircraft & missiles / 104 gallantry & operations). Next decks per blueprint order: formula chapters (mensuration, percentage-profit-loss, hcf-lcm-decimals-and-roots, simple-compound-interest), then GA tier A/B (sports-awards-books, current-affairs, indian-history, indian-geography). Publish all decks only after the owner's yes to the exact list.

Update (same day, formula batch): four more hidden draft decks inserted and verified clean (problems null): `afcat-mensuration-cards` (formula, 101 areas / 102 volumes / 103 conversions), `afcat-percentage-profit-loss-cards` (formula, 101 percentage / 102 profit-loss / 103 discount), `afcat-hcf-lcm-decimals-and-roots-cards` (formula, 101 HCF-LCM / 102 decimals / 103 roots-exponents; c24 number-parity fixed), `afcat-simple-compound-interest-cards` (formula, 101 SI / 102 CI / 103 CI-SI difference). Total AFCAT card decks now 8 (8 × 25 = 200 cards), all drafts. Next per blueprint: GA tier A/B decks (sports-awards-books, current-affairs, indian-history, indian-geography), then remaining formula chapters (ratio-age-averages, time-speed-distance-work, mixture-and-alligation, probability-and-statistics, heights-and-distances, number-system-simplification) and clocks-and-calendars.

Update (GA batch): four more hidden draft decks verified clean (problems null): `afcat-sports-awards-books-cards` (gk, 101 sports terms & trophies / 102 awards / 103 books), `afcat-current-affairs-cards` (gk, 101 India 2026 / 102 World 2026 / 103 days & appointments; time-sensitive backs carry "as of December 2026"), `afcat-indian-history-cards` (gk, 101 ancient-medieval / 102 freedom movement / 103 post-independence), `afcat-indian-geography-cards` (gk, 101 rivers / 102 physical features / 103 parks & resources). Total AFCAT card decks now 12 (300 cards), all drafts. Remaining per blueprint: ratio-age-averages, time-speed-distance-work, mixture-and-alligation, probability-and-statistics, heights-and-distances, number-system-simplification, clocks-and-calendars, algebra-equations, data-interpretation (formula), indian-polity-constitution, indian-economy, physics/chemistry/biology chapters, static-gk, science-technology, art-and-culture, national-and-international-organisations (gk), grammar-sentence-correction, sentence-completion, cloze-test, reading-comprehension, para-jumbles, verbal-analogy, homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category).

Update (formula batch 2): four more hidden draft decks inserted and verified clean (problems null): `afcat-ratio-age-averages-cards` (formula, 101 ratio-proportion / 102 ages / 103 averages; c12 hint number-parity fixed), `afcat-time-speed-distance-work-cards` (formula, 101 speed-distance-time / 102 trains-boats-streams / 103 work-time), `afcat-mixture-and-alligation-cards` (formula, 101 mixture basics / 102 alligation / 103 replacement), `afcat-probability-and-statistics-cards` (formula, 101 probability / 102 mean-median-mode / 103 mixed). Total AFCAT card decks now 16 (16 x 25 = 400 cards), all drafts. Remaining per blueprint: heights-and-distances, number-system-simplification, clocks-and-calendars, algebra-equations, data-interpretation (formula), indian-polity-constitution, indian-economy, physics/chemistry/biology chapters, static-gk, science-technology, art-and-culture, national-and-international-organisations (gk), grammar-sentence-correction, sentence-completion, cloze-test, reading-comprehension, para-jumbles, verbal-analogy, homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (formula batch 3): four more hidden draft decks inserted and verified clean (problems null): `afcat-heights-and-distances-cards` (formula, 101 trig ratios / 102 elevation-depression / 103 standard results), `afcat-number-system-simplification-cards` (formula, 101 divisibility-primes / 102 remainders-unit digit / 103 BODMAS-fractions), `afcat-clocks-and-calendars-cards` (formula, 101 clock angles / 102 odd days-leap / 103 weekday counting; c19 hint number-parity fixed), `afcat-algebra-equations-cards` (formula, 101 linear equations / 102 quadratic-roots / 103 identities-remainder theorem; c20 back/hint corrected). Total AFCAT card decks now 20 (20 x 25 = 500 cards), all drafts. Remaining per blueprint: data-interpretation (formula), indian-polity-constitution, indian-economy, physics/chemistry/biology chapters, static-gk, science-technology, art-and-culture, national-and-international-organisations (gk), grammar-sentence-correction, sentence-completion, cloze-test, reading-comprehension, para-jumbles, verbal-analogy, homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (DI + GA batch): four more hidden draft decks inserted and verified clean (problems null): `afcat-data-interpretation-cards` (formula, 101 tables-growth / 102 bar-line graphs / 103 pie charts; last formula chapter done), `afcat-indian-polity-constitution-cards` (gk, 101 making-preamble / 102 rights-duties / 103 institutions), `afcat-indian-economy-cards` (gk, 101 basics-RBI / 102 sectors-indicators / 103 banks-schemes), `afcat-physics-in-everyday-life-cards` (gk, 101 units-laws / 102 light-optics / 103 electricity-sound; c25 Hindi typo fixed). Total AFCAT card decks now 24 (24 x 25 = 600 cards), all drafts. Remaining per blueprint: chemistry-in-daily-life, biology-environment, static-gk, science-technology, art-and-culture, national-and-international-organisations (gk), grammar-sentence-correction, sentence-completion, cloze-test, reading-comprehension, para-jumbles, verbal-analogy, homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (GA science batch): four more hidden draft decks inserted and verified clean (problems null): `afcat-chemistry-in-daily-life-cards` (gk, 101 acids-bases-salts / 102 metals-materials / 103 gases-household; c12 hint number-parity fixed), `afcat-biology-environment-cards` (gk, 101 human body / 102 plants-ecosystem / 103 diseases-environment), `afcat-static-gk-cards` (gk, 101 world records / 102 capitals-currencies / 103 static dates-misc), `afcat-science-technology-cards` (gk, 101 space missions / 102 defence-tech-comm / 103 computers-scientists). Total AFCAT card decks now 28 (28 x 25 = 700 cards), all drafts. Remaining per blueprint: art-and-culture, national-and-international-organisations (gk), grammar-sentence-correction, sentence-completion, cloze-test, reading-comprehension, para-jumbles, verbal-analogy, homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (GA complete + English batch): four more hidden draft decks inserted and verified clean (problems null): `afcat-art-and-culture-cards` (gk, 101 classical dances-music / 102 monuments-festivals / 103 literature-painting-folk), `afcat-national-and-international-organisations-cards` (gk, 101 UN system / 102 world bodies / 103 regional-India bodies; GA section decks complete), `afcat-grammar-sentence-correction-cards` (vocab, 101 articles-prepositions / 102 agreement-tenses / 103 error correction), `afcat-sentence-completion-cards` (vocab, 101 connectives / 102 cause-contrast / 103 idiom-proverb completions). Total AFCAT card decks now 32 (32 x 25 = 800 cards), all drafts. Remaining per blueprint: cloze-test, reading-comprehension, para-jumbles, verbal-analogy, homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (English batch): four more hidden draft decks inserted and verified clean (problems null): `afcat-cloze-test-cards` (vocab, 101 articles-prepositions / 102 verbs-adjectives / 103 connectors), `afcat-reading-comprehension-cards` (vocab, 101 main idea-inference / 102 detail-support / 103 title-tone-traps), `afcat-para-jumbles-cards` (vocab, 101 first-middle-last / 102 pronoun-connector links / 103 full ordering), `afcat-verbal-analogy-cards` (vocab, 101 word relations / 102 antonym-function / 103 mixed relations). Total AFCAT card decks now 36 (36 x 25 = 900 cards), all drafts. English decks done 9 of 13. Remaining per blueprint: homonyms-and-confused-words, spelling-common-errors, narration-voice, sentence-improvement-and-transformation (vocab/gk by chapter), coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (English complete): four more hidden draft decks inserted and verified clean (problems null): `afcat-homonyms-and-confused-words-cards` (vocab, 101 homophones / 102 confused pairs / 103 usage rules), `afcat-spelling-common-errors-cards` (vocab, 101 double letters / 102 ie-ei and suffix rules / 103 silent letters and traps), `afcat-narration-voice-cards` (vocab, 101 direct-indirect / 102 active-passive / 103 traps; c05 back reworded to avoid the time-sensitive gate), `afcat-sentence-improvement-and-transformation-cards` (vocab, 101 improvement / 102 degree and structure transforms / 103 traps). Total AFCAT card decks now 40 (40 x 25 = 1000 cards), all drafts. English section complete 13 of 13; General Awareness complete 14 of 14. Remaining: six reasoning decks (coding-decoding-blood-relations, direction-sense-and-order-ranking, syllogism-and-venn-diagrams, number-letter-series, puzzles-seating-arrangement, analogy-classification — category gk by chapter type, fronts carry Hindi); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (Reasoning batch part 1): four hidden draft decks inserted and verified clean (problems null): `afcat-coding-decoding-blood-relations-cards` (gk, 101 shift-position code / 102 decode examples / 103 blood relations; c05 front ending fixed), `afcat-direction-sense-and-order-ranking-cards` (gk, 101 directions and turns / 102 distance problems / 103 rank formulas; c19 Hindi front digit fixed), `afcat-syllogism-and-venn-diagrams-cards` (gk, 101 valid conclusions-conversions / 102 either-or pairs / 103 Venn shapes and traps; c16 front ending fixed), `afcat-number-letter-series-cards` (gk, 101 number patterns / 102 letter patterns / 103 mixed series and traps; c04 hint numbers fixed). Total AFCAT card decks now 44 (44 x 25 = 1100 cards), all drafts. Remaining: puzzles-seating-arrangement, analogy-classification (reasoning, gk category); Military Aptitude figure chapters pending decision (figure-based cards do not fit text decks).

Update (Reasoning complete): two hidden draft decks inserted and verified clean (problems null): `afcat-puzzles-seating-arrangement-cards` (gk, 101 linear-circular basics / 102 rank-floor-day puzzles / 103 centre-facing and leap-year traps; c19/c20 front endings fixed), `afcat-analogy-classification-cards` (gk, 101 word relations / 102 number-letter analogy / 103 odd-one-out classification; seven analogy fronts reworded to end with ? instead of parenthetical tags). Total AFCAT card decks now 46 (46 x 25 = 1150 cards), all hidden drafts. Sections complete: General Awareness, Verbal Ability in English, Numerical Ability and Reasoning (all 19 chapters). Only Military Aptitude (12 chapters, mostly figure-based) remains undecided — figure cards do not fit text decks, so owner decision needed: skip, or text-only subset (e.g. verbal/simple MAT text concepts). Publishing any deck still needs owner's explicit yes to the exact list.

Update (Military Aptitude text subset, part 1): registry MAT chapters checked (12). Five are text-feasible; seven are figure-only (odd-one-out, analogy-discrimination, spatial-ability, visual-reasoning, embedded-and-hidden-figures, figure-series-and-pattern-completion, figure-counting) and stay undecided. Two hidden draft decks inserted and verified clean (problems null): `afcat-mirror-and-water-images-cards` (gk, 101 mirror rules and clock formula 11:60 / 102 water rules and 18:30 base / 103 traps and combined 180-degree rotation; first insert failed 22P02 from a stray newline in c19, resent fixed), `afcat-statement-assumption-cards` (gk, 101 assumption basics and negation test / 102 judgement examples / 103 traps; c06 back reworded to avoid the time-sensitive gate). Total AFCAT card decks now 48 (48 x 25 = 1200 cards), all hidden drafts. Remaining text-feasible MAT decks: paper-folding-and-cutting, dot-situation, rotated-figures-cubes-and-dice.

Update (Military Aptitude text subset, part 2): two hidden draft decks inserted and verified clean (problems null): `afcat-paper-folding-and-cutting-cards` (gk, 101 fold basics and layer doubling / 102 punch-hole patterns and unfold order / 103 crease-punch traps), `afcat-dot-situation-cards` (gk, 101 region vocabulary / 102 dot-condition logic / 103 traps; first full insert failed 22P02, completed by inserting c01-c13 then appending c14-c25 via array concat). Total AFCAT card decks now 50 (50 x 25 = 1250 cards), all hidden drafts. Remaining text-feasible MAT deck: rotated-figures-cubes-and-dice. Figure-only chapters (7) still need owner decision.

Update (Military Aptitude text subset complete): hidden draft deck `afcat-rotated-figures-cubes-and-dice-cards` (gk, 101 rotation angles / 102 dice opposite-face logic / 103 painted-cube counting and traps) inserted and verified clean (problems null) on first try. Total AFCAT card decks now 51 (51 x 25 = 1275 cards), all hidden drafts. ALL text-feasible AFCAT chapters now have decks: General Awareness (14), Verbal Ability in English (13), Numerical Ability and Reasoning (19), Military Aptitude text subset (5 of 12). The 7 figure-only MAT chapters (odd-one-out, analogy-discrimination, spatial-ability, visual-reasoning, embedded-and-hidden-figures, figure-series-and-pattern-completion, figure-counting) remain undecided — they need an image-based approach or skip decision. Publishing still requires owner's explicit yes to the exact deck list.

Update (figure-chapters text-rules, kept in existing text system after investigation: no image column, ICG cards have only id/code/tag/front/back/hint keys, flashcard viewers render text only; QuestionFigure exists for test questions). User chose text-rules approach over full image feature. Two hidden draft decks inserted and verified clean (problems null): `afcat-odd-one-out-cards` (gk, 101 rotation/mirror/count rules / 102 symbol-word odd-one-out / 103 method traps; inserted in two halves after a 22P02), `afcat-analogy-discrimination-cards` (gk, 101 rotation-size-shading relations / 102 element-change relations / 103 discrimination traps; seven fronts reworded to end with ? instead of parentheticals). Total AFCAT card decks now 53 (53 x 25 = 1325 cards), all hidden drafts. Remaining figure-text decks: spatial-ability, visual-reasoning, embedded-and-hidden-figures, figure-series-and-pattern-completion, figure-counting.

Update (figure-text decks, part 2): two hidden draft decks inserted and verified clean (problems null) on first try: `afcat-figure-series-and-pattern-completion-cards` (gk, 101 rotation/addition/removal series / 102 position-shading series / 103 ABAB and new-element traps), `afcat-figure-counting-cards` (gk, 101 size-wise counting methods / 102 concrete counts: 8 triangles in crossed square, 5 squares in 2x2, 14 in 3x3 / 103 missed-big-figure traps). Both inserted in two halves (c01-c13 + append c14-c25) to avoid the recurring 22P02 stray-newline failure. Total AFCAT card decks now 55 (55 x 25 = 1375 cards), all hidden drafts. Remaining figure-text decks: spatial-ability, visual-reasoning, embedded-and-hidden-figures.

Update (figure-text decks, part 3): two hidden draft decks inserted and verified clean (problems null) on first try: `afcat-spatial-ability-cards` (gk, 101 mental rotation and top-front-side views / 102 nets, views and layer-wise cube counting / 103 mirror-vs-rotation and hidden-cube traps), `afcat-visual-reasoning-cards` (gk, 101 perception basics and symmetry counts / 102 whole-part and scanning methods / 103 one-dot and closure traps). Both inserted in two halves. Total AFCAT card decks now 57 (57 x 25 = 1425 cards), all hidden drafts. Only one figure-text deck remains: embedded-and-hidden-figures — after it, all 58 registry chapters have decks.

Update (figure-text decks, part 4 — complete): final hidden draft deck inserted and verified clean (problems null, en_chars 4047): `afcat-embedded-and-hidden-figures-cards` (gk, 101 target-inside-complex-figure basics and equal-size rule / 102 line-tracing, anchor-corner and longest-line search, camouflage lines / 103 mirror, enlargement and partial-match traps, reverse tracing check). Inserted in two halves (c01-c13 + append c14-c25). DB check confirms: AFCAT flashcard_decks = 58 decks / 1450 cards, all `is_published=false`. All 58 registry chapters now have a 25-card text deck (GA 14, English 13, Numerical+Reasoning 19, MAT 12). Nothing published — awaiting owner approval of exact deck list before any publish.

Update (publish — owner approved all 58): owner chose option 1 (publish all). Single UPDATE set `is_published=true` for all 58 AFCAT flashcard decks (58 rows returned). Post-publish check: 58 published decks / 1450 cards, min=max=25 cards per deck, zero unpublished AFCAT decks remain. AFCAT flashcard coverage is now live: all 58 registry chapters (GA 14, English 13, Numerical+Reasoning 19, MAT 12) at 25 cards each.

Update (flashcard audit, post-publish): full audit of all 58 AFCAT decks / 1450 cards — structural gate (lengths, EN/HI numbers match, codes/tags, duplicates in/across decks, line counts, bold pairing, banned words) plus content review of every fact/formula deck (DATE 15, FORMULA 106, NAME/VALUE/UNIT in all GK decks, indian-economy + current-affairs + defence full decks, all 13 English decks front/back, 6 reasoning decks, 12 MAT decks) and arithmetic re-check of all computed VALUE cards in numerical decks. 12 cards in 8 decks fixed in place (published decks, slug+id guarded jsonb_set): indian-economy c22 back lacked the asked MGNREGA full form (now full Act name; note: official name contains "Guarantee" so banned-word gate flags it — proper-noun false positive, content kept correct), indian-economy c11 GDP base year updated 2011-12 -> 2022-23 (new series released 27 Feb 2026, MoSPI) with "as of December 2026", indian-economy c01 "goods and services" grammar, coding c13 front example corrected NZOHP -> NBOHP, spelling c23 front both-options-silent-b (debt/doubt) -> debt/desk, cloze c12 front trailing "tall" removed, cloze c17 front subject added, cloze c22 front duplicate "already" removed, sentence-completion c20 front duplicate "caught" removed, dot-situation c05 vague "About 7-8 regions" -> "7 inside regions", figure-series c18 front rewritten (contradictory "dots double" vs +2 rule -> explicit 2/4/6 series), narration c02 back dangling ellipsis completed. Re-audit after fixes: clean except the one proper-noun false positive above. Checked and left unchanged: 5 time-sensitive gate flags were Hindi "vrataman" false positives (grammar/vocab examples, content correct); narration-voice + sentence-improvement decks have no bold lead-ins — same accepted variant exists in ICG published decks (100/1500 backs), not treated as error. Decks remain published (58/1450).

Update (ICG flashcard audit + recreated papers published): full audit of all 60 ICG decks / 1500 cards (same structural gate + content review of every deck: DATE 22, all FORMULA cards, formula VALUE arithmetic 69 rows recomputed, physics DEF/RULE/TRAP 62, maths DEF/RULE/TRAP 91, GK fact subsets and DEF/RULE/TRAP sweeps, full economy/metals/analogy/spatial/number-series/ratio/speed/coding/logical/basic-computer decks, all 12 English decks 225 cards). 2026 current-affairs spot claims verified against sources (G20 2026 host USA Miami 14-15 Dec 2026; SCO chair Pakistan from 1 Sep 2026; Surha Tal = India's 100th Ramsar site 5 Jun 2026; Sarnath = India's 45th UNESCO site 25 Jul 2026; coastline 11,098.81 km per PIB/MoES 4 Dec 2025) — all correct. 14 cards in 6 decks fixed in place (decks stay published): statistics c16 garbled second clause -> clean range example; ratio c04 Hindi back gained "(outs counted)" qualifier; universe c02 back gained 1 ly = 9.46 trillion km; universe c21 back gained lithosphere line; punctuation c13 back gained their/there; vocab c11/c15/c23 backs gained missing pairs (bear/bare, accept, further); computer c16/c18/c19/c22/c23/c24 backs completed to answer every item in the front (protocols, router+hub, star+mesh, USB/BIOS/CPU/ALU, WWW/URL/HTTP/LAN, Ctrl+C/V/Z + ASCII/Unicode). Re-audit clean except expected flags: ICG codes 201-208 are ICG's own valid scheme (not AFCAT 101-104), 2 banned-word hits are false positives ("Masterda" nickname; "promises" verb in RC definition), 26 time-sensitive regex hits are stable facts (present-day geography, simple-present grammar, Deendayal Port 2017 rename). Suspects checked and left unchanged where hints already covered the missing item (carbon c02, universe c09, computer c08/c12, vocab c16/c22, atomic c05). After the audit: the 3 hidden recreated AFCAT papers published per owner approval — afcat-recreated-01-2026 (87Q), afcat-recreated-02-2026-s1 (81Q), afcat-recreated-02-2026-s2 (87Q) now is_published=true. Live AFCAT papers: 2 official model papers (published earlier) + these 3 recreated.

## Sets 3-4 publish state (2026-12-27)

Database state (read 2026-12-27 after the Polity insert, about 05:49 UTC): 70 AFCAT block 3/4 rows exist. 68 are `is_published = true` and 2 are hidden (`afcat-indian-polity-constitution-set-3` `dc340c59-a38e-481f-b129-ae7d04c8f493`, `afcat-indian-polity-constitution-set-4` `18003fad-31a2-4173-afb9-05d2eb40535f`).
- Earlier the DB showed 12 sets published with `updated_at` 04:56:22 to 04:56:42 UTC. That was not the full picture. The first DB read (before the Polity work) was 64 published, 4 hidden. Those 4 hidden rows were Art & Culture Set 3 and 4 (`bc2d4aed-3cf0-4086-a7ec-8e35996453b5`, `3d880c31-5a4e-4d05-a6e3-40c1422133fa`) and Odd One Out Set 3 and 4 (`aa07c831-e6a1-4c61-a10c-97fc47099ba0`, `fd81bea8-e762-47a9-9e50-1ff3ac039277`).
- Between 05:48:07 and 05:48:12 UTC, the 4 hidden rows above (Art 3-4, Odd One Out 3-4) and the two Polity rows just inserted by this session were set to `is_published = true`. This session's log has no publish action for them, and the actor is unknown. No trigger publishes rows: the only trigger on `tests` is `trg_tests_updated`, which sets `updated_at`.
- This session reverted only its own two Polity rows to `is_published = false` at 05:49:25 UTC, because they were required to be hidden drafts. The other 68 rows were NOT changed, pending the owner's answer.
- OWNER ANSWER (2026-12-27, after the 05:48 UTC change): KEEP ALL 68 PUBLISHED. The owner confirmed they published the rows at 05:48 UTC themselves. No DB change was made for this answer. The earlier 12-row list is superseded by this decision. The two Polity Set 3-4 rows stay hidden draft, as the task requires. Art & Culture 3-4 and Odd One Out 3-4 stay published.
- Tracker `afcat-next.mjs` shows Art & Culture 3-4 and Odd One Out 3-4 as `live` (set to match the owner's decision, 2026-12-27). The DB shows them published. Each set is 20 Q, 7/10/3, verify problems null.

Earlier per-set IDs (unchanged):
- SI/CI Set 3 `f1922b6a-a81d-495f-83e0-77147841fac6` and Set 4 `7bd71940-9c72-48af-a62f-accb75c60bf3`.
- VR Set 3 `c072301d-3e64-4574-921f-f4de40c4fe75` and Set 4 `91563d48-e06f-4034-81b7-52d8748e817f`.
- Science & Technology Set 3 `1008d443-7cfd-4ed3-b460-ef4b3609e4b8` (letters [answer string withheld], re-verified 2026-12-27) and Set 4 `c6036651-f020-4bb8-8908-b5e744538743`.
- Biology & Environment Set 3 `ff670005-9712-47fd-9d16-4ea05f628b87` and Set 4 `b71fa597-e850-44f6-9731-7e6746f71458`.
- Clocks & Calendars Set 3 `a021a8f5-97ee-4f13-b0ec-113478de889f` and Set 4 `726e4e06-5216-450a-b56e-5112e30e57cd`.
- Art & Culture Set 3 `bc2d4aed-3cf0-4086-a7ec-8e35996453b5` (letters [answer string withheld]) and Set 4 `3d880c31-5a4e-4d05-a6e3-40c1422133fa` (letters [answer string withheld]).
- Probability & Statistics Set 3 `a61fbd24-db5b-4bde-b08f-6573ea49528c` (Speed & Application; letters [answer string withheld] after shuffle) and Set 4 `0e8a8dd8-7fef-43b8-a6be-f762ff97b794` (Trap & Concept Check; letters [answer string withheld]).

Deferred Sets 3-4: 68 live, 4 draft, 44 remaining (tracker `--status`, 2026-12-27, after Indian Economy Sets 3-4 were drafted). DB: 72 block 3/4 rows, 68 published, 4 hidden (Indian Polity 3-4, Indian Economy 3-4). Tracker and DB agree: 68 of 70 block 3/4 rows are published, and the 2 hidden are Indian Polity Sets 3-4 (see the publish-state section above). Next in blueprint order: the Sets 3-4 rows of Indian Polity (order 35) are drafted and hidden, and the remaining deferred chapters start after them. Nothing new is published by this session. The tracker `afcat-next.mjs --status` is the source of truth for tracker counts; the DB is the source of truth for publish state.

### VR Set 4 Q5 fix and VR overlap decision (recorded here as well as in PROGRESS)
- VR Set 4 Q5 was fixed on 2026-12-27: ring labels 2 (top), 6 (bottom), 3 (upper-right), 12 (upper-left), 1 (lower-right), ? (lower-left); pairs 2x6 = 3x4 = 1x12 = 12. The answer and options are withheld from the repo. VR Set 4 letter string is `[answer string withheld]`. Verify passed after the fix.
- VR overlap decision (no reword): S1 Q6 and S4 Q5 use the opposite-product rule on a ring; S3 Q2 and S3 Q7 use the opposite-sum rule. Known overlap, recorded for the owner.

## Odd One Out Sets 3-4 (inserted, hidden draft; owner later approved publishing, see publish-state section)

Generator, checkers and SQL builder: `content-engine/afcat/figures/odd-one-out/`. Figures and answers were checked by code (see PROGRESS 2026-12-27).
- Set 3: `aa07c831-e6a1-4c61-a10c-97fc47099ba0`, inserted in two halves (q01-10, then q11-20 appended). Verify PASS: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Each item's image and EN/HI solution fields were checked by md5 against `set3.json` (20 of 20 match). `is_published` false at insert; now published per the owner's 2026-12-27 decision. Tracker: live.
- Set 4: `fd81bea8-e762-47a9-9e50-1ff3ac039277`, inserted in two halves (q01-10, then q11-20 appended). Verify PASS: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Each item's line md5 (answer, level, image, stem, EN/HI solutions) matches `set4.json` (20 of 20). `is_published` false at insert; now published per the owner's 2026-12-27 decision. Tracker: live.
- Both were inserted hidden. Publish state now matches the owner's decision (see publish-state section).

Owner decision (2026-12-27, superseded the earlier 12-row list): keep all published block 3/4 rows as they are. Art & Culture Sets 3-4 were documented as hidden draft, but the DB shows them published since 05:48 UTC. The owner confirmed on 2026-12-27 that they published them and chose to keep all 68 published rows (see the publish-state section above).

## Indian Polity & Constitution Sets 3-4 (inserted, hidden draft)

Chapter `indian-polity-constitution` (blueprint order 35, General Awareness, tier B). Sets 1-2 are published and were not touched.
- Set 3: `dc340c59-a38e-481f-b129-ae7d04c8f493`, slug `afcat-indian-polity-constitution-set-3`, block 3, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves (q01-10 with the test row, then q11-20 appended under a length=10 guard). Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi solution scan clean.
- Set 4: `18003fad-31a2-4173-afb9-05d2eb40535f`, slug `afcat-indian-polity-constitution-set-4`, block 4, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves the same way. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3. The verify flagged only "already published" because a batch set the row published; that was reverted to false, and the rest of the checks were clean. Hindi scan clean.
- Topics avoid Sets 1-2 (Art 32, 51A, 155, 123, 108, 109, 17, 21A, 280, 316, 324, 352, 355, 356, 358, 360, amendments 44th/61st/73rd/74th/91st/99th/101st/108th, Eighth/First Schedule, habeas corpus, quo warranto, 141, GoI Act 1935) and Set 3 (Art 19(1), 22, 44, 64, 42nd Amendment, Seventh Schedule, 76, 61, 58, 156, 93, 74, 18, 142, 143, 165, 226, certiorari, Constituent Assembly, Kesavananda). Set 4 covers Art 14, 15, 24, 25, 30, 40, 315, 148, 253, 266, 110, 124, 213, 169, 263, 343, 54, 56, 66, 137.
- Both are `is_published` false as of 05:49:25 UTC. Tracker: draft. Nothing is published by this session. Owner publishes only on an explicit yes.

## Polity Sets 3-4 publish re-check (2026-12-27, later)
- Found both Polity Set 3-4 rows published at 06:20-06:21 UTC, with no action from this session and no owner approval for them. Standing rule: no set is published. Both were set back to `is_published = false`. The other 68 rows were not changed. Owner to confirm whether Polity should be published, and who published it.

## Indian Economy Sets 3-4 (inserted, hidden draft)

Chapter `indian-economy` (blueprint order 36, General Awareness, tier B). Sets 1-2 are published and were not touched.
- Set 3: `2fb17258-2c42-44a3-b727-13569ac628b1`, slug `afcat-indian-economy-set-3`, block 3, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves (q01-10 with the test row, then q11-20 appended under a length=10 guard). The first insert sent 10 items although the row's `total_questions` read 20. The append step confirmed the payload length was 20. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean.
- Set 4: `b2ac60de-f42f-46be-83cd-9694b580b56b`, slug `afcat-indian-economy-set-4`, block 4, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves the same way. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean.
- Topics avoid Sets 1-2 (RBI Act, GDP, Jan Dhan, direct tax, NITI Aayog, CRR, SLR, repo, deficits, inflation, PM-JAY, PM-KISAN, MPC, UPI, SEBI, CAD, IIP, forex reserves, RTGS, BoP, and similar). Set 3 topics: GST, CPI/MoSPI, NABARD, IRDAI Act 1999, Garibi Hatao (Fifth Plan), MGNREGA, NPA, PFRDA/NPS, capital receipts, EXIM Bank. Set 4 topics: Union Budget ministry, stamp duty, currency notes, NDP, SBI, scheduled banks, RBI as banker, PM Ujjwala, MSME, IMF WEO, Bank Rate, priority sector, SGB, eight core industries, Economic Survey, DICGC, NBFC regulator, Kisan Credit Card, disinvestment, WMA/SLR.
- Both are `is_published` false. Nothing was published in this step.

## Polity owner answer (2026-12-27)
- Owner answered: keep Indian Polity Sets 3-4 (`dc340c59-…`, `18003fad-…`) hidden. Do not publish them. The owner publishes.

## Sentence Improvement & Transformation Sets 3-4 (inserted, hidden draft)
Chapter `sentence-improvement-and-transformation` (blueprint order 38, Verbal Ability in English, tier B). Owner chose this chapter over row 37 Rotated Figures. Sets 1-2 are published and were not touched.
- Set 3: `b928006c-…` (full id in DB), slug `afcat-sentence-improvement-and-transformation-set-3`, block 3, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves (q01-10 with the test row, then q11-20 appended under a length=10 guard). Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan found one arrow (`→→`) in q03 detailed hi; it was replaced and the scan is clean.
- Set 4: `3f4ce646-4124-4dab-aef5-488ccd187d59`, slug `afcat-sentence-improvement-and-transformation-set-4`, block 4, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves the same way. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean.
- Topics avoid Sets 1-2 and each other: for/since, as well as concord, look forward to, discuss, have gone/had gone, neither/either, Hardly … when, Not only … but also, mindful/unmindful, even though/in spite of, Having finished, How clever/What a view, Why don't you, I wish, reported question, Let us … tag, price … is, a university, fewer/less, had better, committee … has, married to, fond of, went, Complex sentence, have finished, easy to learn, were happy, suggested going, not to eat, either … or are, the more … the better, large number, reported command, both … and, look after, dangling participle, only after inversion, third conditional, no one but.
- Both are `is_published` false. Nothing was published in this step.

## Deferred Sets 3-4 count (2026-12-27, after SI&T Sets 3-4)
- `afcat-next.mjs --status`: deferred Sets 3-4 live 68, draft 6 (Indian Polity 3-4, Indian Economy 3-4, SI&T 3-4), remaining 42 of 116. Tracker and DB agree on the draft set.
- Next in blueprint order: row 37 Rotated Figures, Cubes & Dice (figure chapter, no generator yet) or the next row the owner selects.

## Homonyms & Confused Words Sets 3-4 (inserted, hidden draft)
Chapter `homonyms-and-confused-words` (blueprint order 40, Verbal Ability in English, tier B). Owner chose this chapter over row 37 Rotated Figures and row 39 Dot Situation (both need figure generators). Sets 1-2 are published and were not touched.
- Set 3: `490de2b6-b801-4926-9bd2-08438d85712a`, slug `afcat-homonyms-and-confused-words-set-3`, block 3, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves (q01-10 with the test row, then q11-20 appended under a length=10 guard). Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean. Mix: 8 news/office/defence single-blank pairs (impose, complete, diary, profit, assent, cite, devise, imminent); 6 noun-and-verb words (patrol, tender, file, charge, present, guard); 6 two-blank pairs (site/sight, whether/weather, quiet/quite, precede/proceed, discreet/discrete, elicit/illicit).
- Set 4: `f0535feb-9e2a-46f7-9325-a4fd03b6e3e5`, slug `afcat-homonyms-and-confused-words-set-4`, block 4, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves the same way. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean. Mix: 8 one-letter-difference pairs (adverse/averse, fare, lightning, morale, serial number, course, ensure, bridle); 6 same word in three senses, find the odd use (plane, fine, tear, pitch, note, left); 6 wrong confused word in a sentence (economic, between/among, respectful/respective, infer/imply, adapt/adopt, ordinance/ordnance).
- Topics avoid Sets 1-2 words (principal, pale, scent, bell, realm, peak, hear, board, affect, except, advise, stationery, loose, personnel, compliment, pick, bark, bank, light, crack, lie, seal, its, bat, altar, watch, council, emigrate, ring, whose, bear, desert, crane, spring, sensitive, sole, plant, scale, draft, fan) and the Sets 3-4 pairs listed above.
- Both are `is_published` false. Nothing was published in this step.

## Heights & Distances Sets 3-4 (inserted, hidden draft)
Chapter `heights-and-distances` (Numerical Ability, tier B, text only, no figure generator). Sets 1-2 are published and were not touched.
- Set 3: `1e54a4e1-dc16-4b52-a13a-3c9092243c96`, slug `afcat-heights-and-distances-set-3`, block 3, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves (q01-10 with the test row, then q11-20 appended under a length=10 guard). Verify PASS: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean. q16 was replaced after an overlap check (guarded jsonb update keyed by id). Post-fix check: same letters, levels, ids; still hidden.
- Set 4: `07375107-07e0-4f23-a410-b0c8bd5cb58f`, slug `afcat-heights-and-distances-set-4`, block 4, `is_free` false, 20 Q, 24 min, +3/-1. Inserted in two halves the same way. Seven items (q02, q05, q10, q15, q17, q18, q20) overlapped Set 2 or Set 3 scenarios or answers and were replaced by guarded jsonb updates keyed by id. Post-fix verify PASS: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Hindi scan clean.
- Topics avoid Sets 1-2 and Set 3 (Set 1: tower 30 m/45°, pole shadow, ladder 60°, lighthouse depression, tree 60°, cliff 30°, pole 18 m/30°, shadow difference 30 m, flagpole eye 1.5 m, cliff 60 m/30°, tower 50 m, tower depression 60°, shadow 40 m/30°, window 8 m ladder, shadow 10 m, 25 m tower 45°, ladder 13/5 m. Set 2: flagpole 24 m/45°, pole 27 m/60°, ladder 14 m/30°, cliff 35 m 45°, shadow 15 m/60°, pole 9 m/45°, bridge depression, lamp post 9 m/60°, tower 30√3/30°, ladder 18 m/60°, shadow difference 20 m, building shadow 48 m/45°, two points 45°/60°, ladder 26 m/10 m, lighthouse boats, man shadow 3 m, flagstaff on roof, A/B 30°/60°, tower 60 m depression, window 8√3 ladder. Set 3 has kite, lighthouse-boat, car, tower, cliff, broken tree and shadow items.)
- Set 4 avoid topics (for the owner): eye-height observers, depression-as-elevation, opposite observers, complementary angles, walks, the diagonal-corner tower, the aeroplane height, the 22 m tower angle.

## Publish state after Heights 3-4 (2026-12-27)
- DB: 78 block 3/4 rows: 68 published, 10 hidden. The hidden rows are exactly the 10 draft Sets 3-4 rows: Polity 3-4, Indian Economy 3-4, SI&T 3-4, Homonyms 3-4, Heights 3-4.
- The 68 published rows are the owner-approved set (keep all). Nothing was published by this session.
- Tracker `afcat-next.mjs --status`: deferred Sets 3-4 live 68, draft 10, remaining 38 of 116.
- Owner publishes the draft sets. The agent does not publish.

## Physics in Everyday Life Sets 3-4 (inserted, hidden draft)
Chapter `physics-in-everyday-life` (General Awareness, order 42, tier C). The owner chose it over row 37 Rotated Figures. Sets 1-2 are published and untouched.
- Set 3: `92e0bda2-16a2-4235-9ad0-2255133d8745`, block 3, hidden. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Payload md5 equals the checked file.
- Set 4: `c22a5223-29ef-44f3-a0df-090d87988075`, block 4, hidden. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, problems null. Six Hindi solution fields were fixed by guarded update; payload md5 now equals the checked file.
- Both are `is_published` false. Owner publishes.
- Block 3/4 now: 80 rows, 68 published, 12 hidden (Polity, Indian Economy, SI&T, Homonyms, Heights, Physics; Sets 3-4 each).
- Next in blueprint order: row 43 Number System & Simplification (tier C). Ask the owner if unclear.
- Correction (2026-12-26, after Number System 3-4): the "80 rows, 68 published, 12 hidden" line above is the count after Physics 3-4 only. The DB now reads 82 block 3/4 rows, 68 published, 14 hidden (see the Number System section below).

## Number System & Simplification Sets 3-4 (inserted, hidden draft)
Chapter `number-system-simplification` (Numerical Ability & Reasoning, blueprint row 43, tier C). Sets 1-2 are published and untouched. Metadata copied from Sets 1-2: 24 min, +3/-1, category Mock, `content_type` block, `is_free` false.
- Set 3: `682b2855-5b7d-4256-9370-a9201edfd6d7`, slug `afcat-number-system-simplification-set-3`, block 3, hidden. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, `problems` null, payload md5 `a4335fb6650d496392eb6135357a45ea` equals the local canonical.
- Set 4: `472b1576-7b68-480b-b7dc-e33f45659609`, slug `afcat-number-system-simplification-set-4`, block 4, hidden. Verify: n 20, letters `[answer string withheld]`, levels 7/10/3, `problems` null, payload md5 `62d8c460b26135b88e67b1caef1d0bad` equals the local canonical.
- Inserted in two halves (q01-10 with the test row, then q11-20 appended under a length=10 guard). Both are `is_published` false. Owner publishes.
- Every numeric answer and distractor was checked in code (BigInt and integer checks). Topics were screened against the Set 1-2 list. Set 3 covers cubes, squares, AP sums, prime products, BODMAS, LCM/HCF, and remainders. Set 4 covers zeros of factorials and products, co-prime pairs, primes, and factor counts.
- Known soft spot for the owner: Set 4 has four co-prime items (q04, q05, q09, q20). They ask different things, but the topic repeats within the set.
- Tracker: `afcat-next.mjs --mark number-system-simplification 3 draft` and `... 4 draft`, both exit 0. Deferred Sets 3-4: 68 live, 14 draft, 34 remaining of 116.
- DB block 3/4: 82 rows, 68 published, 14 hidden. The hidden rows are the 14 draft Sets 3-4 rows: Polity, Indian Economy, SI&T, Homonyms, Heights, Physics, Number System.
- Next in blueprint order: the next row after 43 (ask the owner, or continue on their `afcat next`).

## Number System rebuild check, Static GK Set 3 (2026-12-26)
- Number System Sets 3-4: rebuild from `set3.mjs`/`set4.mjs` matches the live hidden drafts (md5 `a4335fb6…` and `62d8c460…`). Still open: `check.mjs` update and re-run, stem overlap re-screen.
- Static GK (row 44) Set 3 inserted hidden as test `65f1a722-697c-4779-af95-497775043391`, verified (md5 `9970676c…`, 20 items, 7/10/3, hi clean). This was started before the owner chose the next row, which was a process error. Pending owner confirmation. Set 4 not inserted.
- Current block 3/4: 83 rows, 68 published, 15 hidden (current count; the 82/68/14 line above is from before Static GK Set 3).
- Next step: the owner decides whether to keep Static GK (row 44), or to remove the draft and pick a different row. Owner publishes; the agent does not.

## Static GK Sets 3-4 (row 44), owner confirmed (2026-12-26)
- Owner confirmed row 44: "Keep Static GK, do Set 4". Set 3 (`65f1a722-697c-4779-af95-497775043391`) and Set 4 (`d4290139-68cb-4aa2-aac5-ca3e493433ca`) are both hidden drafts, 20 items each, 7/10/3.
- Verify: Set 3 md5 `9970676c…`; Set 4 md5 `bfdc552a…`. Both match the local canonical, and Set 4 was confirmed per item.
- Set 4 needed a Hindi repair in place (7 items, solution fields only). Per-item md5 check now passes. Lesson for later sets: compare per-item md5s after each transcribed insert.
- Block 3/4 now: 84 rows, 68 published, 16 hidden. Owner publishes. Nothing was published by this session.
- Next: the owner chooses the next row. Open items: Number System `check.mjs` update and stem overlap re-screen.

## Number System checker and overlap re-screen (2026-12-27)
- `check.mjs` now covers the current Set 3-4 items (40 answers and all distractors). Passes.

## Number System Set 3 overlap rewrite (2026-12-27, owner approved)
- Owner chose "Rewrite the overlaps". Replaced Set 3 q10 (sum of cubes 1-5 -> 0.25 × 0.4 + 1.2 ÷ 0.6 = 2.1, Moderate, B), q14 (sum of odd numbers 1-21 -> greatest of 5/6, 7/9, 11/12, 3/4 = 11/12, Moderate, A), q19 (sum of squares 1-10 -> √(2.25 × 1.44 ÷ 0.36) = 3, Hard, B).
- Letters unchanged: [answer string withheld]. Levels 7/10/3.
- Q3 (sum of cubes) and q9 (sum of squares) are kept. They no longer overlap a second item.
- DB: test 682b2855-5b7d-4256-9370-a9201edfd6d7, hidden, total 20. Guarded UPDATE on the 3 indexes (old payload md5 a4335fb6…). New payload md5 d46c9ddb5e99971e6a1befb983876390 matches canon. hi_problems 0.
- check.mjs updated for the current items. Passes 40/40.

## Puzzles & Seating Arrangement (row 45) Sets 3-4: hidden drafts (2026-12-27)
- Set 3 `844cdfe6-7a55-4dbe-9151-5e1f9f1435f1` and Set 4 `fc2cc2d0-a035-48fc-9bbd-f1f772bd4808`: both hidden, 20 items each, 7/10/3, +3/-1, 24 min. Canon md5 Set 3 `fc364de9…`, Set 4 `fd94ae30…`, both match the DB payload per item.
- Letters: Set 3 `[answer string withheld]`, Set 4 `[answer string withheld]`. Every puzzle answer was brute-forced in `/tmp/afcat/puzzles/verify.mjs` (40/40). `accept.mjs` passes the acceptance checks.
- Overlap with Sets 1-2 (names and question openings): none.
- Tracker marked draft for both. Block 3/4: 86 total, 68 live, 18 hidden.
- Row 45 is done. The next row is NOT started: the owner picks it (blueprint order would give row 46 Algebra & Equations; rows 37 and 39 stay skipped). Owner publishes. Nothing was published by this session. Git: nothing committed.

## Row 46 Algebra & Equations: Sets 3-4 hidden drafts, main overlaps partly rewritten, NOT COMPLETE (2026-12-27)
- Owner chose "rewrite the main overlaps" (`rewrite_most`). Rewritten by guarded UPDATEs: Set 3 q01, q04, q11, q12, q13, q14, q15, q16, q18; Set 4 q04 (was an exact duplicate of Set 1 q02) and q12 (Set 1 q12 template).
- Set 3 `a9eae8eb-f1ee-43ee-a26f-465bce93601f`: HIDDEN, 20 items, payload md5 `934dd2fb…`, letters `[answer string withheld]`.
- Set 4 `7f0aec17-a519-467c-8875-94ac31f5d32f`: HIDDEN, 20 items, payload md5 `2b2182d6…`, letters `[answer string withheld]`.
- A patch mistake (a `||`/`->` precedence error) replaced Set 3 q01, q11, q13, q15 with bare patch objects. A readback caught it, and full items were restored under a guard. The final structural check passes on all 40 items.
- Answers: all 40 re-read. The 13 new items were checked by arithmetic and by reading. Canon per-item checks cannot be rerun.
- Residual overlaps NOT rewritten (owner decision): Set 3 q02, q03, q05 (x + 1/x identity family, Set 1 q09); Set 3 q06-q08 (two-unknown systems, Set 1 q18); Set 4 q01-q03, q05, q20 (identity family, Set 1 q12-q14); Set 4 q16-q18 (linear infinite/no solution, Set 1 q15); Set 4 q12 keeps the discriminant template of Set 1 q12.
- Tracker: `algebra-equations` 3 and 4 are `draft` in the table (the older "cleared to -" note is stale). Owner publishes. Nothing was published by this session.

### Row 46 update (2026-12-27, later)
- Owner answer `rewrite_most` applied to the overlaps. Rewritten: Set 3 ords 2, 3, 5, 6, 7, 8, 9, 10, 17, 20; Set 4 ords 1, 2, 3, 5, 9, 10, 12, 16, 17, 18, 20. Each rewritten item keeps its answer position, so letters are unchanged. Set 3 difficulty was moved from 6/11/3 to 7/10/3 (ord 7 Moderate to Easy).
- Current DB state, read before writing: Set 3 `a9eae8eb-…` md5 `3db09529…`, letters `[answer string withheld]`, 5/5/5/5. Set 4 `7f0aec17-…` md5 `e167b05a…`, letters `[answer string withheld]`, 5/5/5/5. Both hidden, n = 20, 7/10/3.
- The md5s and letters recorded earlier in this section (`099d5238…`, `c3c28023…`, `[answer string withheld]`) were stale when this turn started. The payloads had changed in the DB since the last confirmed read, and I did not make that change. The update used guards `934dd2fb…` (Set 3) and `2b2182d6…` (Set 4).
- Four published Algebra tests exist on the DB: "Algebra — Set 1" `e6cb07d9…` and "Algebra — Set 2" `2f5d67ca…` (created 2026-12-24), and "Algebra & Equations — Set 1" `ed2b1881…` and "Algebra & Equations — Set 2" `bb8ff7a4…` (created 2026-12-26). All four were used as the avoid list. Owner to confirm whether the older pair is meant to be live under this row.
- Typo fixed in Set 4 item 12 Hindi solution ("−4 0" → "−40").
- Borderline, kept after review: Set 3 ord 12 (linear word problem, similar shape to published ed2b item 3), Set 3 ord 19 (roots p − q), Set 4 ord 4 (87 × 13 − 87 × 3, factor trick like published 103² − 97²), Set 4 ords 6–7 (radicals), Set 4 ord 8 (rational equation), Set 4 ords 11, 13–15, 19.
- Still open: Row 46 is NOT COMPLETE. Hindi was typed, not hex-sent. Checks run were structural (n, letters, difficulty split, en/hi equality, distinct options, duplicate stems, index range) plus a correct-answer readback for every rewritten item. Solutions and exam traps were written and reviewed by hand, not machine-checked. The owner has not accepted the row.

## Row 47 Chemistry in Daily Life: Sets 3-4 hidden drafts, rewrite applied, canon check impossible (2026-12-27)
- Owner chose row 47 (`next_row` = 47). Owner answers: "Rewrite all flagged items" (Set 3 q11, q14, q15; Set 4 q01, q02, q09, q18) and "Use the DB as the source going forward" (canon lost).
- Set 3 `a2638dc6-5415-4f1a-af09-efa00b8ad993`: HIDDEN, 20 items, letters `[answer string withheld]`, payload md5 `44a668d3…` (was `6758dbde…`).
- Set 4 `32ba187a-2ff9-4119-bae4-c68b9c5b133f`: HIDDEN, 20 items, letters `[answer string withheld]`, payload md5 `aa0c30c6…` (was `f76bc0ba…`).
- CORRECTION: earlier "matches canon" and "all 200 fields" claims cannot be repeated. The canon files, the local validator, and `chem-rewrite.json` are gone, so the rewrite's field md5s cannot be recomputed. The 7 rewritten items were re-read this session and are consistent. The other 33 were checked in an earlier session.
- Overlap re-review on all 40 stems: no stem repeats a Chem Set 1-2 avoid-list topic. Distractor mentions remain and are NOT rewritten (owner decision): carbon dioxide (Set 3 q13, Set 4 q07, q08), oxygen (Set 3 q12, q13, Set 4 q10), mercury (Set 3 q07).
- Distractor rewrite (owner answer: rewrite the 6 distractors): Set 3 ords 7, 12, 13 and Set 4 ords 7, 8, 10, options and solution, letters unchanged. Set 3 md5 now `bca2eee7…`; Set 4 md5 now `505c058c…`. Oxygen still appears in Set 3 ords 3, 8, 9 and Set 4 ords 6, 11 (outside the six; owner to decide).
- Tracker: `chemistry-in-daily-life` 3 and 4 are `draft`. Owner publishes. Nothing was published by this session. Git: nothing committed.

### Row 47 update (2026-12-27, later)
- Oxygen residuals removed (owner answer: fix the remaining oxygen items). Set 3 ords 3, 8, 9 and Set 4 ords 6, 11. Set 3 ord 3 option "dissolved oxygen gas" → "dissolved hydrogen gas". Set 3 ord 8 exam trap "check the oxygen content" → "check which element is combined with it". Set 3 ord 9 "burn in oxygen" / "burns in oxygen" / "Burning in oxygen" → "… in air". Set 4 ord 6 short trick "hydrogen and oxygen" → "two elements". Set 4 ord 11 solution "oxygen and water vapour" → "air and water vapour". Hindi equivalents replaced too. Letters unchanged.
- Guarded by md5: Set 3 `bca2eee7…` → `f023f593…`; Set 4 `505c058c…` → `6ffc596b…`. Current md5s are Set 3 `f023f593…` and Set 4 `6ffc596b…`. Both n = 20, no "oxygen" or "ऑक्सीजन" in either payload.
- Set 4 per-item check still not run; the Row 47 canon check is still impossible.

## Row 46 and Row 48 state (2026-12-27, final pass)
- Row 46 Algebra & Equations: content-complete, hidden drafts, waiting for owner acceptance. S3 `a9eae8eb-…` letters `[answer string withheld]`; S4 `7f0aec17-…` letters `[answer string withheld]`. Validator clean. Nothing published.
- Row 48 Number & Letter Series: hidden drafts S3 `102812ae-…` and S4 `c0dcd703-…` exist, written before Row 46 was accepted (owner kept them). Not in the tracker. Do not mark or publish without the owner.
- Row 47 Chemistry: S4 per-item check and overlap re-review are still open.

## Row 22 Spelling & Common Errors, Set 3-4 (2026-12-27)

- Set 3 `afcat-spelling-common-errors-set-3` (id `478e2ad2-dab0-433f-a448-27558379eb39`): hidden draft, n=20, letters `[answer string withheld]`, 7/10/3, validator problems null, md5 `098e5acb…`, then `63c3ee9a…` after the q16 solution-wording fix, then `64578f07…` after the q14 short-trick fix (each a guarded update; the last one matched the DB readback).
- Set 4 `afcat-spelling-common-errors-set-4` (id `0ccfdf15-05ab-48dd-9a2f-09c743abe52c`): hidden draft, n=20, letters `[answer string withheld]`, 7/10/3, validator problems null, md5 `b1f2aea8…` before the q03 fix, `4d1bb10d…` after it (guarded update; readback matched).
- Overlap with Set 1-2 stems (read from DB): no repeated stem. Related words only (occurrence/occurred, independent/independence, conscious/conscience-type confused pairs), which are different words.
- Tracker: `--mark spelling-common-errors 3 draft` and `4 draft`.
- Set 3-4 are not published (`is_published = false`). Publishing is owner-only.
- Not committed. The payload is in `/tmp/afcat/`, outside the repo.
- Process note: the Set 3 insert ran before the Set 1-2 stem overlap read and before a full blind solve. Both checks were done after the insert, and the stems and answers were confirmed. Set 4 was checked before its insert.

## Checks round 2 (2026-12-27, read-only, nothing written to DB)

- Chem S4 `afcat-chemistry-in-daily-life-set-4`: ord 13-19 Hindi readback done. English keys match explanations for all 7 items. The Hindi reads consistently with the English. Ord 17 is correct (sulphuric acid, lead-acid battery). Chem S4 Hindi check is complete for the full set.
- Chem S3 `afcat-chemistry-in-daily-life-set-3`: English per-item check done for ord 1-20. Keys and explanations are correct. Chem S3 per-item Hindi is NOT done (only the aggregate passed earlier).
- Row 48 S3/S4 (`afcat-number-letter-series-set-3/-4`): slug family confirmed (set 1-2 published, 3-4 published per DB). Hindi aggregate passes (question.hi and options.hi equal English, solution Hindi present, no backslash, no replacement char). Per-item Hindi readback NOT done. Subtype mix: S4 matches numerical-reasoning.md line 40 exactly (5/5/5/5). S3 by my labelling is 6/5/4/5, one item labelled differently; no answer changed. Overlap: no exact repeated stem vs Row 48 S1-2 or within S3-4. Owner-accepted near-duplicates unchanged.
- Row 46 (`afcat-algebra-equations-set-3/-4`): all 40 stems re-read. Every answer key recomputed by hand, all correct. Overlap vs AFCAT Algebra S1-2 and ICG-CGCAT Algebra S1-2 (hand review, no exact repeated stem). Flagged, NOT rewritten, for owner decision: S3 ord 7 (pens and pencils, same structure as ICG S1 q8); S4 ord 2 (3 more than four times a number, same template as ICG S1 q6); S3 ord 10 (rice cost at same rate, same template as AFCAT S1 q9); S3 ord 19 (roots p-q, same concept as AFCAT S1 q17 larger root).
- DB md5 snapshot matches recorded state: Algebra S3 0fae82c8, S4 6fbcaf8f; Chem S3 f023f593, S4 6ffc596b; Row 48 S3 c0d24fb4, S4 374202d1; Spelling S3 64578f07, S4 4d1bb10d.
- Publish flags unchanged: Algebra S3-4, Chem S3-4, Row 48 S3-4 are is_published = true; Spelling S3-4 is false. Owner-only.

## Row 46 rewrites and decisions (2026-12-27)

- Algebra S3 md5 now 0fae82c8…, Algebra S4 md5 now 6fbcaf8f… (guarded updates; the earlier c3933010… and 115511c4… are superseded).
- Row 46 near-duplicates rewritten (S3 q07, q10, q19; S4 q02). Validator clean on both sets.
- Row 48 S3 subtype labelling: accepted as-is.
- Publish flags: left as they are (Algebra S3-4, Chem S3-4, Row 48 S3-4 are published in the DB; Spelling S3-4 are hidden drafts). Owner-only.

## Row 22 Sets 3-4 final state (2026-12-27)

- Set 3 md5 `64578f07…`, Set 4 md5 `4d1bb10d…` (both DB readbacks). Both hidden drafts; owner-only publish.
- Blind solve and Hindi check done for both sets (see PROGRESS entry). Validator clean on both.
- Tracker: Row 22 Set 3-4 remain `draft`.
