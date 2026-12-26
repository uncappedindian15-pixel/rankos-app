# ICG AC short notes: tracker

60 chapters, one note each (English + Hindi). Status: `-` not started · `draft` complete, hidden · `live` published.
The database is the source of truth (`notes.slug` = `icg-cgcat-<slug>-notes`). Prompt: `content-engine/types/short-notes.md`.
Status synchronized with Supabase on 2026-12-26: all 60 rows are published. Open-book `-` means not recalculated, not zero.

- **Open book** = how many of our own questions of the chapter can be answered from the note alone (sets + mocks + official model paper).
- **AFCAT topic** = the matching topic(s) in `content-engine/afcat/evidence.json`; its question numbers in the three AFCAT 2026
  response sheets are the trend signal. AFCAT is another exam with an overlapping syllabus, so this is a hint, not proof for CGCAT.
  Several chapters can share one topic. No CGCAT paper is public (`ICG-PYQ-PLAN.md`).

| # | Chapter | slug | Status | Open book | AFCAT topic |
|---|---|---|---|---|---|
| 1 | Reading Comprehension | reading-comprehension | live | 60/67 | reading-comprehension |
| 2 | Cloze Test | cloze-test | live | 52/86 | cloze-test |
| 3 | Vocabulary & Usage of Words | vocabulary-and-usage-of-words | live | - | homonyms-and-confused-words |
| 4 | Synonyms & Antonyms | synonyms-and-antonyms | live | 75/96 | vocabulary-synonyms-antonyms |
| 5 | Idioms & Phrases | idioms-and-phrases | live | 59/79 | idioms-phrases |
| 6 | One-Word Substitution | one-word-substitution | live | 48/49 | one-word-substitution |
| 7 | Grammar & Parts of Speech | grammar-and-parts-of-speech | live | - | grammar-sentence-correction |
| 8 | Sentence Completion & Correction | sentence-completion-and-correction | live | - | sentence-completion + sentence-improvement-and-transformation |
| 9 | Punctuation | punctuation | live | 38/40 | - |
| 10 | Direct & Indirect Speech | direct-and-indirect-speech | live | 40/40 | narration-voice |
| 11 | Active & Passive Voice | active-and-passive-voice | live | 40/40 | narration-voice |
| 12 | Number & Letter Series | number-and-letter-series | live | 40/40 | number-letter-series |
| 13 | Coding-Decoding | coding-decoding | live | - | coding-decoding-blood-relations |
| 14 | Analogy, Classification & Associative Ability | analogy-classification-and-associative-ability | live | - | analogy-classification + odd-one-out + verbal-analogy |
| 15 | Spatial & Non-Verbal Ability | spatial-and-non-verbal-ability | live | - | rotated-figures-cubes-and-dice + visual-reasoning + figure-series-and-pattern-completion |
| 16 | Spelling & Unscrambling | spelling-and-unscrambling | live | 40/40 | spelling-common-errors |
| 17 | Logical Reasoning | logical-reasoning | live | - | syllogism-and-venn-diagrams + clocks-and-calendars + direction-sense-and-order-ranking |
| 18 | Number System, Decimals, LCM & HCF | number-system-decimals-lcm-and-hcf | live | 57/57 | hcf-lcm-decimals-and-roots + number-system-simplification |
| 19 | Ratio, Proportion & Average | ratio-proportion-and-average | live | 68/69 | ratio-age-averages + mixture-and-alligation |
| 20 | Percentage, Profit-Loss & Expenditure | percentage-profit-loss-and-expenditure | live | 75/79 | percentage-profit-loss |
| 21 | Simple & Compound Interest | simple-and-compound-interest | live | 48/50 | simple-compound-interest |
| 22 | Time & Work | time-and-work | live | 59/59 | time-speed-distance-work |
| 23 | Speed, Time & Distance | speed-time-and-distance | live | 67/69 | time-speed-distance-work |
| 24 | Mensuration & Volume | mensuration-and-volume | live | 57/57 | mensuration |
| 25 | Matter & Measurements | matter-and-measurements | live | 9/9 | physics-in-everyday-life |
| 26 | Force, Gravitation & Newton's Laws | force-gravitation-and-newtons-laws | live | 48/50 | physics-in-everyday-life |
| 27 | Work, Energy & Power | work-energy-and-power | live | 8/8 | physics-in-everyday-life |
| 28 | Heat & Temperature | heat-and-temperature | live | 8/8 | physics-in-everyday-life |
| 29 | Light | light | live | 48/51 | physics-in-everyday-life |
| 30 | Sound & Waves | sound-and-waves | live | 46/48 | physics-in-everyday-life |
| 31 | Electricity & Current | electricity-and-current | live | 47/50 | physics-in-everyday-life |
| 32 | Magnetism | magnetism | live | - | physics-in-everyday-life |
| 33 | Universe | universe | live | 40/40 | - |
| 34 | Atomic Structure & Periodic Table | atomic-structure-and-periodic-table | live | 40/40 | - |
| 35 | Acids, Bases & Salts | acids-bases-and-salts | live | - | chemistry-in-daily-life |
| 36 | Metals & Non-Metals | metals-and-non-metals | live | 48/48 | chemistry-in-daily-life |
| 37 | Carbon Compounds | carbon-compounds | live | 47/48 | chemistry-in-daily-life |
| 38 | Food, Nutrition & Health | food-nutrition-and-health | live | - | biology-environment |
| 39 | Human Physiology | human-physiology | live | 50/51 | biology-environment |
| 40 | Diseases | diseases | live | - | biology-environment |
| 41 | Basic Computer Science | basic-computer-science | live | 40/40 | - |
| 42 | Algebra | algebra | live | 57/59 | algebra-equations |
| 43 | Basic Trigonometry | basic-trigonometry | live | - | heights-and-distances |
| 44 | Geometry | geometry | live | 58/58 | - |
| 45 | Statistics | statistics | live | - | probability-and-statistics |
| 46 | Probability & Set Theory | probability-and-set-theory | live | - | probability-and-statistics |
| 47 | Ancient & Medieval History | ancient-and-medieval-history | live | 67/67 | indian-history |
| 48 | Modern History & Freedom Movement | modern-history-and-freedom-movement | live | 56/58 | indian-history |
| 49 | Indian Geography | indian-geography | live | 54/57 | indian-geography |
| 50 | Neighbours, Countries, Capitals & Currencies | neighbours-countries-capitals-and-currencies | live | 43/49 | national-and-international-organisations |
| 51 | Climate & Environment | climate-and-environment | live | 49/50 | biology-environment |
| 52 | Constitution & Polity | constitution-and-polity | live | - | indian-polity-constitution |
| 53 | Economy | economy | live | - | indian-economy |
| 54 | Art, Culture, Dance, Religion & Heritage | art-culture-dance-religion-and-heritage | live | 40/40 | art-and-culture |
| 55 | Sports | sports | live | 60/60 | sports-awards-books |
| 56 | Awards, Books, Authors & Entertainment | awards-books-authors-and-entertainment | live | 60/60 | sports-awards-books |
| 57 | Defence, Wars & Coast Guard | defence-wars-and-coast-guard | live | 62/67 | defence-knowledge |
| 58 | National Symbols, Facts & Personalities | national-symbols-facts-and-personalities | live | 45/50 | static-gk |
| 59 | Discoveries & Science-Tech | discoveries-and-science-tech | live | 47/48 | science-technology |
| 60 | Current Affairs | current-affairs | live | 64/65 | current-affairs |
