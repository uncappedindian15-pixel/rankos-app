# SUBJECT PROMPT: English Language (Part A) — AAI JE (ATC)

20 of 120 questions in every one of the 13 shifts, and the only section that is English-only.
Our storage rule: `question.hi` = `question.en`, `options.hi` = `options.en`. Solutions stay bilingual.

What 260 questions in 2021-2025 show:

- Sentence correction / fill-in-the-blank 51, synonyms-antonyms 35, idioms 30, reading comprehension 28,
  sentence rearrangement 23, articles 22, error detection 15, one-word substitution 15, tenses 11, narration 8,
  spelling 8, voice 7, odd word 5.
- About **45% of the section is grammar + vocabulary of the SSC/PSU kind**, not literature.
- One short passage with 2 questions is normal; cloze appears in some shifts. RC questions are factual/inference, not tone-heavy.
- A candidate must clear a Part A floor as well as Part B: English is 20 of the 60 Part A marks and is the largest single block.

How to write:

1. Stems short and complete: the sentence with a blank, or the sentence split into four labelled segments.
2. Four options must be grammatically parallel and similar in length. One idiom/one-word per option-set is enough.
3. Each wrong option is a real error type from the card (wrong preposition, wrong tense, wrong article, near-synonym).
4. RC: one passage of 90-130 words, 2 questions, one factual and one inference/vocabulary. Never two passages in one product
   unless the slot map says two RC slots, and then keep the passages short.
5. Spelling items: the wrong spellings must be the ones students actually write (accommodation, occurrence, embarrass).
6. No archaic words. The corpus is B2-level: implacable, meticulous, alleviate, candid, prudent.

## Mock chapter sets (Phase 2)

Each chapter here gets **80 questions = 4 sets x 20**, new items only (no PYQ repeat), pattern-based at
10+2 NCERT Class XI-XII level (no B.Sc. depth). Two sets (40 Q) are written per batch.
Mock items carry the label `Mock — <chapter> set N`, never a PYQ tag, never a source. Coverage rule:
every concept of the chapter must appear across the 80 questions of its four sets.

Answer letters are printed by `node content-engine/aatc-mock.mjs <slug>` and must be copied exactly.
The full mock prompt, concept checklists and this subject's must-know sheet live in
`content-engine/aatc/mock-subjects/english.md`; type rules in `content-engine/aatc/types/mock.md`.

| Chapter | mock sets | tier |
|---|---|---|
| vocabulary synonyms antonyms idioms | 4 | A |
| vocabulary synonyms antonyms idioms | 4 | A |
| vocabulary synonyms antonyms idioms | 4 | A |
| vocabulary synonyms antonyms idioms | 4 | A |
| grammar tenses articles and prepositions | 4 | A |
| grammar tenses articles and prepositions | 4 | A |
| grammar tenses articles and prepositions | 4 | A |
| grammar tenses articles and prepositions | 4 | A |
| error detection sentence improvement | 4 | A |
| error detection sentence improvement | 4 | A |
| error detection sentence improvement | 4 | A |
| error detection sentence improvement | 4 | A |
| reading comprehension cloze test | 4 | A |
| reading comprehension cloze test | 4 | A |
| reading comprehension cloze test | 4 | A |
| reading comprehension cloze test | 4 | A |
| one word substitution and spellings | 4 | B |
| one word substitution and spellings | 4 | B |
| one word substitution and spellings | 4 | B |
| one word substitution and spellings | 4 | B |
| para jumbles sentence rearrangement | 4 | B |
| para jumbles sentence rearrangement | 4 | B |
| para jumbles sentence rearrangement | 4 | B |
| para jumbles sentence rearrangement | 4 | B |
| active passive direct indirect | 4 | B |
| active passive direct indirect | 4 | B |
| active passive direct indirect | 4 | B |
| active passive direct indirect | 4 | B |
| fill in the blanks | 4 | S |
| fill in the blanks | 4 | S |
| fill in the blanks | 4 | S |
| fill in the blanks | 4 | S |

## Chapter cards

| slug | tier | what AAI asks | usual trap |
|---|---|---|---|
| error-detection-sentence-improvement | A | spot the wrong segment, improve a phrase, choose the right preposition or verb form | subject-verb agreement with "one of the + plural"; tense after "since"; wrong preposition with a fixed verb |
| vocabulary-synonyms-antonyms-idioms | A | synonym/antonym of a B2 word, idiom meaning inside a short sentence, odd word out | near-synonyms with different register; literal reading of an idiom ("bite off more than you can chew") |
| grammar-tenses-articles-and-prepositions | A | article before a vowel-sound noun, present perfect vs past simple, preposition of time/place | "an hour" vs "a university"; using "since" with a point of time and "for" with a duration wrongly |
| reading-comprehension-cloze-test | A | 2 questions on a short factual passage: stated detail and inference/vocabulary; or a 2-blank cloze | answer from general knowledge instead of the passage; a cloze blank answered by word association |
| one-word-substitution-and-spellings | B | one word for a phrase (philanthropist, optimist, incorrigible), correctly spelt word | choosing a near-word with the opposite meaning; double-letter spellings (accommodate, committee) |
| para-jumbles-sentence-rearrangement | B | four sentences arranged into a coherent paragraph, or the opening sentence | starting with a pronoun sentence; ignoring the time/contrast connector |
| active-passive-direct-indirect | B | convert voice in a given tense, reported speech with tense back-shift | past perfect left unshifted in indirect speech; "by" agent added to an intransitive verb |
| fill-in-the-blanks | S | contextual word or phrasal verb in a single blank | the source groups blanks with sentence correction, so this chapter appears inside tier A items; keep the bank small and real |

Tiers from `evidence.json` (`node content-engine/aatc-trends.mjs english`). In a 20-question section set the split comes out
vocabulary 5, sentence correction 5, grammar 3, RC 2, one-word 2, para-jumble 2, narration/voice 1 — the same shape the
13 shifts show.

