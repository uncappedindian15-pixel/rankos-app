# ICG flashcards: tracker

60 decks × 25 cards, one deck per chapter. Status: `-` not started · `draft` uploaded hidden · `live` published.
Pipeline and gates: `ICG-FLASHCARDS-PLAN.md`. Prompt: `content-engine/types/flashcards.md`. Gate: `content-engine/check-cards.mjs`.
The database is the source of truth (`flashcard_decks.slug` = `icg-<chapter-slug>-cards`).

- **Category** is decided once, here: `formula` maths/numerical/physics, `vocab` English, `gk` the rest. Do not change it at task time.
- **Codes** = sub-types of the chapter covered / total (from the machine gate). `Cards` = 25.
- **Open book** = how many of the chapter's own bank questions the deck alone answers / how many that chapter really has
  (as of 2026-12-24 the chapters carry 29-56 questions, not a fixed 40). Two standards: **formula/gk** — a card's rule plus
  the arithmetic the student does counts, a hint does not; **vocab** — the tested word, idiom or blank choice must itself be
  on a card, because word recall is item-specific. The gap is the work: a vocab deck must card the bank's items first.
- **Checked** = date the deck's facts were verified. Re-check these before the exam.
- Order of work: most-asked chapter first (`node content-engine/next.mjs cards` = 12). 12 decks per batch, still one at a time.

| # | Chapter | slug | Status | Category | Cards | Codes | Open book | Checked |
|---|---|---|---|---|---|---|---|---|
| 1 | Reading Comprehension | reading-comprehension | live | vocab | 25 | 4/4 | 0/27 | 2026-12-24 |
| 2 | Cloze Test | cloze-test | live | vocab | 25 | 7/7 | 12/46 | 2026-12-24 |
| 3 | Vocabulary & Usage of Words | vocabulary-and-usage-of-words | live | vocab | 25 | 5/5 | 48/48 | 2026-12-25 |
| 4 | Synonyms & Antonyms | synonyms-and-antonyms | live | vocab | 25 | 2/2 | 4/56 | 2026-12-24 |
| 5 | Idioms & Phrases | idioms-and-phrases | live | vocab | 25 | 4/4 | 1/39 | 2026-12-24 |
| 6 | One-Word Substitution | one-word-substitution | live | vocab | 25 | 7/7 | 25/49 | 2026-12-25 |
| 7 | Grammar & Parts of Speech | grammar-and-parts-of-speech | live | vocab | 25 | 7/7 | 47/48 | 2026-12-25 |
| 8 | Sentence Completion & Correction | sentence-completion-and-correction | live | vocab | 25 | 4/4 | 42/48 | 2026-12-25 |
| 9 | Punctuation | punctuation | live | vocab | 25 | 7/7 | 48/48 | 2026-12-25 |
| 10 | Direct & Indirect Speech | direct-and-indirect-speech | live | vocab | 25 | 7/7 | 48/48 | 2026-12-25 |
| 11 | Active & Passive Voice | active-and-passive-voice | live | vocab | 25 | 7/7 | 48/48 | 2026-12-25 |
| 12 | Number & Letter Series | number-and-letter-series | live | formula | 25 | 7/7 | 48/48 | 2026-12-25 |
| 13 | Coding-Decoding | coding-decoding | live | gk | 25 | 6/6 | 48/48 | 2026-12-25 |
| 14 | Analogy, Classification & Associative Ability | analogy-classification-and-associative-ability | live | gk | 25 | 6/6 | 45/48 | 2026-12-25 |
| 15 | Spatial & Non-Verbal Ability | spatial-and-non-verbal-ability | live | gk | 25 | 7/7 | 43/48 | 2026-12-25 |
| 16 | Spelling & Unscrambling | spelling-and-unscrambling | live | vocab | 25 | 4/4 | 47/48 | 2026-12-25 |
| 17 | Logical Reasoning | logical-reasoning | live | gk | 25 | 8/8 | 53/56 | 2026-12-25 |
| 18 | Number System, Decimals, LCM & HCF | number-system-decimals-lcm-and-hcf | live | formula | 25 | 7/7 | 37/40 | 2026-12-25 |
| 19 | Ratio, Proportion & Average | ratio-proportion-and-average | live | formula | 25 | 9/9 | 24/29 | 2026-12-24 |
| 20 | Percentage, Profit-Loss & Expenditure | percentage-profit-loss-and-expenditure | live | formula | 25 | 8/8 | 36/39 | 2026-12-24 |
| 21 | Simple & Compound Interest | simple-and-compound-interest | live | formula | 25 | 8/8 | 16/40 | 2026-12-24 |
| 22 | Time & Work | time-and-work | live | formula | 25 | 8/8 | 17/19 | 2026-12-24 |
| 23 | Speed, Time & Distance | speed-time-and-distance | live | formula | 25 | 8/8 | 25/29 | 2026-12-24 |
| 24 | Mensuration & Volume | mensuration-and-volume | live | formula | 25 | 7/7 | 57/57 | 2026-12-25 |
| 25 | Matter & Measurements | matter-and-measurements | live | formula | 25 | 7/7 | 48/48 | 2026-12-25 |
| 26 | Force, Gravitation & Newton's Laws | force-gravitation-and-newtons-laws | live | formula | 25 | 8/8 | 28/40 | 2026-12-24 |
| 27 | Work, Energy & Power | work-energy-and-power | live | formula | 25 | 7/7 | 47/48 | 2026-12-25 |
| 28 | Heat & Temperature | heat-and-temperature | live | formula | 25 | 6/6 | 48/48 | 2026-12-25 |
| 29 | Light | light | live | formula | 25 | 8/8 | 28/40 | 2026-12-24 |
| 30 | Sound & Waves | sound-and-waves | live | formula | 25 | 7/7 | 48/48 | 2026-12-25 |
| 31 | Electricity & Current | electricity-and-current | live | formula | 25 | 8/8 | 32/40 | 2026-12-25 |
| 32 | Magnetism | magnetism | live | formula | 25 | 6/6 | 34/50 | 2026-12-25 |
| 33 | Universe | universe | live | gk | 25 | 7/7 | 48/48 | 2026-12-25 |
| 34 | Atomic Structure & Periodic Table | atomic-structure-and-periodic-table | live | formula | 25 | 6/6 | 48/48 | 2026-12-25 |
| 35 | Acids, Bases & Salts | acids-bases-and-salts | live | gk | 25 | 6/6 | 36/49 | 2026-12-25 |
| 36 | Metals & Non-Metals | metals-and-non-metals | live | gk | 25 | 6/6 | 45/48 | 2026-12-25 |
| 37 | Carbon Compounds | carbon-compounds | live | gk | 25 | 7/7 | 45/48 | 2026-12-25 |
| 38 | Food, Nutrition & Health | food-nutrition-and-health | live | gk | 25 | 6/6 | 46/48 | 2026-12-25 |
| 39 | Human Physiology | human-physiology | live | gk | 25 | 7/7 | 10/11 | 2026-12-24 |
| 40 | Diseases | diseases | live | gk | 25 | 6/6 | 48/48 | 2026-12-25 |
| 41 | Basic Computer Science | basic-computer-science | live | gk | 25 | 7/7 | 50/50 | 2026-12-25 |
| 42 | Algebra | algebra | live | formula | 25 | 6/6 | 50/56 | 2026-12-25 |
| 43 | Basic Trigonometry | basic-trigonometry | live | formula | 25 | 6/6 | 57/57 | 2026-12-25 |
| 44 | Geometry | geometry | live | formula | 25 | 6/6 | 31/40 | 2026-12-25 |
| 45 | Statistics | statistics | live | formula | 25 | 7/7 | 49/50 | 2026-12-25 |
| 46 | Probability & Set Theory | probability-and-set-theory | live | formula | 25 | 8/8 | 46/49 | 2026-12-25 |
| 47 | Ancient & Medieval History | ancient-and-medieval-history | live | gk | 25 | 10/10 | 25/27 | 2026-12-24 |
| 48 | Modern History & Freedom Movement | modern-history-and-freedom-movement | live | gk | 25 | 8/8 | 29/58 | 2026-12-25 |
| 49 | Indian Geography | indian-geography | live | gk | 25 | 8/8 | 29/57 | 2026-12-25 |
| 50 | Neighbours, Countries, Capitals & Currencies | neighbours-countries-capitals-and-currencies | live | gk | 25 | 6/6 | 28/49 | 2026-12-25 |
| 51 | Climate & Environment | climate-and-environment | live | gk | 25 | 6/6 | 27/50 | 2026-12-25 |
| 52 | Constitution & Polity | constitution-and-polity | live | gk | 25 | 9/9 | 29/57 | 2026-12-25 |
| 53 | Economy | economy | live | gk | 25 | 9/9 | 33/49 | 2026-12-25 |
| 54 | Art, Culture, Dance, Religion & Heritage | art-culture-dance-religion-and-heritage | live | gk | 25 | 7/7 | 49/51 | 2026-12-25 |
| 55 | Sports | sports | live | gk | 25 | 7/7 | 17/20 | 2026-12-24 |
| 56 | Awards, Books, Authors & Entertainment | awards-books-authors-and-entertainment | live | gk | 25 | 6/6 | 20/20 | 2026-12-24 |
| 57 | Defence, Wars & Coast Guard | defence-wars-and-coast-guard | live | gk | 25 | 7/7 | 22/27 | 2026-12-24 |
| 58 | National Symbols, Facts & Personalities | national-symbols-facts-and-personalities | live | gk | 25 | 6/6 | 32/40 | 2026-12-25 |
| 59 | Discoveries & Science-Tech | discoveries-and-science-tech | live | gk | 25 | 5/5 | 34/40 | 2026-12-24 |
| 60 | Current Affairs | current-affairs | live | gk | 25 | 8/8 | 8/25 | 2026-12-24 |
