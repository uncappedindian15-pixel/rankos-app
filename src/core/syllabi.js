import { extractSetNumber } from './examHelpers.js';
/**
 * RankVolt — chapter syllabi (Phase 1 extraction from App.jsx).
 * AAI JE (ATC) carries the full 94-chapter registry (10+2 NCERT).
 * AFCAT / ICG / CDS / NDA chapter registries land in Phase 2 (see SYLLABUS_SUMMARY in exams.js).
 */

export const CHAPTER_SET_LADDER = [
  { num: 1, level: 'Foundation', desc: 'Core NCERT concepts & direct formula numericals', pill: 'pill-mint' },
  { num: 2, level: 'Exam Level', desc: '2021–2025 PYQ pattern numeric & conceptual variants', pill: 'pill-ice' },
  { num: 3, level: 'Speed & Application', desc: 'Ratio/proportionality, graphs & 2-step numericals', pill: 'pill-violet' },
  { num: 4, level: 'Trap & Concept Check', desc: 'Statement-based, units/sign traps & tricky options', pill: 'pill-butter' },
  { num: 5, level: 'Rank-Decider', desc: 'High-accuracy mixed chapter sprint for 110+ score', pill: 'pill-coral' }
];

export const EXAM_CHAPTER_REGISTRY = {
  'aai-je-atc': {
    patternTag: '120 Qs • 120 Min • No Negative • 10+2 NCERT',
    subjects: [
      {
        name: 'Physics',
        part: 'Part B • Technical',
        marks: '~30 Marks',
        level: '10+2 NCERT (No B.Sc.)',
        chapters: [
          { slug: 'electromagnetic-waves', name: 'Electromagnetic Waves', cls: 'XII', priority: 'High', focus: 'EM spectrum, wavelength/frequency order, properties, E/B ratio' },
          { slug: 'ray-optics-optical-instruments', name: 'Ray Optics & Optical Instruments', cls: 'XII', priority: 'High', focus: 'Mirror/lens formula, TIR, prism, microscope & telescope' },
          { slug: 'current-electricity', name: 'Current Electricity', cls: 'XII', priority: 'High', focus: "Ohm's law, resistance combinations, Kirchhoff's laws, cells, bridges" },
          { slug: 'laws-of-motion', name: 'Laws of Motion', cls: 'XI', priority: 'High', focus: "Newton's laws, friction, circular motion, impulse & momentum" },
          { slug: 'electric-charges-and-fields', name: 'Electric Charges & Fields', cls: 'XII', priority: 'High', focus: "Coulomb's law, electric field, dipole, Gauss's law applications" },
          { slug: 'atoms', name: 'Atoms', cls: 'XII', priority: 'High', focus: 'Bohr model, hydrogen spectral series, radius & energy formulas' },
          { slug: 'semiconductor-electronics', name: 'Semiconductor Electronics', cls: 'XII', priority: 'High', focus: 'p-n junction, diodes, rectifiers, logic gates, intrinsic/extrinsic' },
          { slug: 'moving-charges-and-magnetism', name: 'Moving Charges & Magnetism', cls: 'XII', priority: 'High', focus: "Biot-Savart, Ampere's law, Lorentz force, solenoid, galvanometer" },
          { slug: 'alternating-current', name: 'Alternating Current', cls: 'XII', priority: 'Medium', focus: 'RMS values, LCR circuit, impedance, resonance, power factor, transformer' },
          { slug: 'motion-in-a-plane', name: 'Motion in a Plane', cls: 'XI', priority: 'Medium', focus: 'Vectors, projectile motion, uniform circular motion, relative velocity' },
          { slug: 'nuclei', name: 'Nuclei', cls: 'XII', priority: 'Medium', focus: 'Mass defect, binding energy, radioactive decay, fission & fusion' },
          { slug: 'motion-in-a-straight-line', name: 'Motion in a Straight Line', cls: 'XI', priority: 'Medium', focus: 'Equations of motion, v-t & x-t graphs, free fall' },
          { slug: 'mechanical-properties-of-fluids', name: 'Mechanical Properties of Fluids', cls: 'XI', priority: 'Medium', focus: "Pascal's law, Bernoulli's theorem, viscosity, surface tension" },
          { slug: 'electric-potential-and-capacitance', name: 'Electric Potential & Capacitance', cls: 'XII', priority: 'Medium', focus: 'Equipotential surfaces, parallel plate capacitor, dielectrics, energy' },
          { slug: 'units-and-measurements', name: 'Units & Measurements', cls: 'XI', priority: 'Medium', focus: 'Dimensional analysis, SI units, significant figures, error analysis' },
          { slug: 'electromagnetic-induction', name: 'Electromagnetic Induction', cls: 'XII', priority: 'Medium', focus: "Faraday's & Lenz's laws, motional EMF, self & mutual inductance" },
          { slug: 'work-energy-and-power', name: 'Work, Energy & Power', cls: 'XI', priority: 'Medium', focus: 'Work-energy theorem, conservation of energy, collisions, power' },
          { slug: 'thermal-properties-of-matter', name: 'Thermal Properties of Matter', cls: 'XI', priority: 'Low', focus: 'Thermal expansion, calorimetry, heat transfer (conduction/radiation)' },
          { slug: 'wave-optics', name: 'Wave Optics', cls: 'XII', priority: 'Low', focus: "YDSE interference, diffraction, polarization, Brewster's law" },
          { slug: 'oscillations', name: 'Oscillations', cls: 'XI', priority: 'Low', focus: 'SHM equations, time period of spring & simple pendulum' },
          { slug: 'kinetic-theory-of-gases', name: 'Kinetic Theory of Gases', cls: 'XI', priority: 'Low', focus: 'Ideal gas law, RMS/average speed, degrees of freedom' },
          { slug: 'thermodynamics', name: 'Thermodynamics', cls: 'XI', priority: 'Low', focus: 'Laws of thermodynamics, isothermal/adiabatic processes, Carnot engine' },
          { slug: 'dual-nature-of-radiation-and-matter', name: 'Dual Nature of Radiation & Matter', cls: 'XII', priority: 'Low', focus: "Photoelectric effect, Einstein's equation, de Broglie wavelength" },
          { slug: 'mechanical-properties-of-solids', name: 'Mechanical Properties of Solids', cls: 'XI', priority: 'Low', focus: "Stress-strain, Young's/Bulk/Shear modulus, Poisson's ratio" },
          { slug: 'gravitation', name: 'Gravitation', cls: 'XI', priority: 'Low', focus: "Variation of g, escape & orbital velocity, Kepler's laws" },
          { slug: 'waves', name: 'Waves', cls: 'XI', priority: 'Medium', focus: 'Progressive and standing waves, beats, organ pipes, Doppler effect' },
          { slug: 'system-of-particles-and-rotational-motion', name: 'System of Particles & Rotational Motion', cls: 'XI', priority: 'Medium', focus: 'Centre of mass, torque, angular momentum, moment of inertia' },
          { slug: 'magnetism-and-matter', name: 'Magnetism & Matter', cls: 'XII', priority: 'Medium', focus: 'Bar magnet, Earth magnetism, dia/para/ferromagnetic materials' },
        ]
      },
      {
        name: 'Maths',
        part: 'Part B • Technical',
        marks: '~30 Marks',
        level: '10+2 NCERT (No B.Sc.)',
        chapters: [
          { slug: 'trigonometric-functions', name: 'Trigonometric Functions', cls: 'XI', priority: 'High', focus: 'Identities, compound/multiple angles, general solutions, values' },
          { slug: 'three-dimensional-geometry', name: 'Three-Dimensional Geometry', cls: 'XII', priority: 'High', focus: 'Direction cosines/ratios, line & plane equations, shortest distance' },
          { slug: 'probability', name: 'Probability', cls: 'XI/XII', priority: 'High', focus: "Conditional probability, Bayes' theorem, independent events, distributions" },
          { slug: 'relations-and-functions', name: 'Relations & Functions', cls: 'XI/XII', priority: 'High', focus: 'Domain/range, types of relations & functions (one-one, onto), inverse' },
          { slug: 'vector-algebra', name: 'Vector Algebra', cls: 'XII', priority: 'High', focus: 'Dot & cross product, projection, angle between vectors, scalar triple' },
          { slug: 'permutations-and-combinations', name: 'Permutations & Combinations', cls: 'XI', priority: 'High', focus: 'Fundamental principle of counting, arrangements, selections, word problems' },
          { slug: 'limits-and-derivatives', name: 'Limits & Derivatives', cls: 'XI', priority: 'High', focus: "Standard limits, L'Hôpital's rule, basic differentiation rules" },
          { slug: 'determinants', name: 'Determinants', cls: 'XII', priority: 'High', focus: 'Properties, area of triangle, adjoint, inverse, system of equations' },
          { slug: 'integrals-indefinite-and-definite', name: 'Integrals (Indefinite & Definite)', cls: 'XII', priority: 'Medium', focus: 'Substitution, by parts, partial fractions, definite integral properties' },
          { slug: 'sequence-and-series', name: 'Sequence & Series', cls: 'XI', priority: 'Medium', focus: 'AP, GP, AM-GM relation, sum of special series' },
          { slug: 'matrices', name: 'Matrices', cls: 'XII', priority: 'Medium', focus: 'Matrix operations, transpose, symmetric/skew-symmetric, inverse' },
          { slug: 'complex-numbers-and-quadratics', name: 'Complex Numbers & Quadratics', cls: 'XI', priority: 'Medium', focus: 'Modulus, argument, conjugate, roots of quadratic equations' },
          { slug: 'sets', name: 'Sets', cls: 'XI', priority: 'Medium', focus: "Venn diagrams, union/intersection, De Morgan's laws, cardinality" },
          { slug: 'straight-lines', name: 'Straight Lines', cls: 'XI', priority: 'Medium', focus: 'Slope, forms of line equation, angle between lines, distance formula' },
          { slug: 'application-of-integrals', name: 'Application of Integrals', cls: 'XII', priority: 'Low', focus: 'Area under simple curves (lines, parabolas, circles)' },
          { slug: 'intro-to-3d-geometry', name: 'Intro to 3D Geometry', cls: 'XI', priority: 'Low', focus: 'Distance & section formula in 3D space, octants' },
          { slug: 'application-of-derivatives', name: 'Application of Derivatives', cls: 'XII', priority: 'Low', focus: 'Rate of change, increasing/decreasing, maxima & minima' },
          { slug: 'continuity-and-differentiability', name: 'Continuity & Differentiability', cls: 'XII', priority: 'Low', focus: 'Continuity at a point, chain rule, implicit & logarithmic differentiation' },
          { slug: 'linear-inequalities', name: 'Linear Inequalities', cls: 'XI', priority: 'Low', focus: 'Algebraic solutions in one/two variables' },
          { slug: 'linear-programming', name: 'Linear Programming', cls: 'XII', priority: 'Low', focus: 'Feasible region, corner point method for max/min' },
          { slug: 'differential-equations', name: 'Differential Equations', cls: 'XII', priority: 'Low', focus: 'Order & degree, variable separable, linear DE (integrating factor)' },
          { slug: 'inverse-trigonometric-functions', name: 'Inverse Trigonometric Functions', cls: 'XII', priority: 'Low', focus: 'Principal value branches, elementary properties' },
          { slug: 'conic-sections', name: 'Conic Sections', cls: 'XI', priority: 'Low', focus: 'Standard equations & focus/eccentricity of circle, parabola, ellipse, hyperbola' },
          { slug: 'binomial-theorem', name: 'Binomial Theorem', cls: 'XI', priority: 'Medium', focus: 'General term, middle term, coefficients' },
          { slug: 'statistics-and-mathematical-reasoning', name: 'Statistics & Mathematical Reasoning', cls: 'XI', priority: 'Medium', focus: 'Mean, variance, standard deviation, statements and negation' },
        ]
      },
      {
        name: 'English',
        part: 'Part A • Non-Tech',
        marks: '20 Marks',
        level: 'Grammar, Vocab & RC',
        chapters: [
          { slug: 'reading-comprehension-cloze-test', name: 'Reading Comprehension / Cloze Test', cls: null, priority: 'High', focus: 'Short factual passage or 5-blank contextual cloze passage' },
          { slug: 'error-detection-sentence-improvement', name: 'Error Detection & Sentence Improvement', cls: null, priority: 'High', focus: 'Subject-verb agreement, tenses, prepositions, articles, modifiers' },
          { slug: 'vocabulary-synonyms-antonyms-idioms', name: 'Vocabulary (Synonyms, Antonyms, Idioms)', cls: null, priority: 'High', focus: 'High-frequency words, one-word substitutions, spelling errors' },
          { slug: 'active-passive-direct-indirect', name: 'Active-Passive Voice & Direct-Indirect', cls: null, priority: 'Medium', focus: 'Direct conversion rules across tenses and imperative sentences' },
          { slug: 'fill-in-the-blanks', name: 'Fill in the Blanks', cls: null, priority: 'Medium', focus: 'Phrasal verbs, appropriate prepositions, contextual vocabulary' },
          { slug: 'para-jumbles-sentence-rearrangement', name: 'Para Jumbles / Sentence Rearrangement', cls: null, priority: 'Low', focus: 'PQRS / 4-sentence logical ordering' },
          { slug: 'grammar-tenses-articles-and-prepositions', name: 'Grammar: Tenses, Articles & Prepositions', cls: null, priority: 'Medium', focus: 'Tenses, articles, prepositions, subject-verb agreement' },
          { slug: 'one-word-substitution-and-spellings', name: 'One-Word Substitution & Spellings', cls: null, priority: 'Medium', focus: 'One-word substitution, correctly spelt words' },
        ]
      },
      {
        name: 'Reasoning',
        part: 'Part A • Non-Tech',
        marks: '15 Marks',
        level: 'Easy–Mod Speed Booster',
        chapters: [
          { slug: 'alphanumeric-and-number-series', name: 'Alphanumeric & Number Series', cls: null, priority: 'High', focus: 'Missing/wrong number, letter series, mixed alphanumeric patterns' },
          { slug: 'seating-arrangement-and-puzzles', name: 'Seating Arrangement & Puzzles', cls: null, priority: 'High', focus: 'Linear, circular, floor/box-based short puzzles' },
          { slug: 'analogy-and-classification', name: 'Analogy & Classification (Odd One Out)', cls: null, priority: 'High', focus: 'Word, number, and letter-cluster relationships' },
          { slug: 'coding-decoding', name: 'Coding-Decoding', cls: null, priority: 'High', focus: 'Letter shifting, number coding, Chinese/substitution coding' },
          { slug: 'mathematical-operations', name: 'Mathematical Operations', cls: null, priority: 'Medium', focus: 'Sign interchange, BODMAS equation balancing' },
          { slug: 'blood-relations', name: 'Blood Relations', cls: null, priority: 'Medium', focus: 'Coded relations, pointing-to-a-person, family tree' },
          { slug: 'syllogism', name: 'Syllogism', cls: null, priority: 'Medium', focus: '2-3 statements with Venn diagram conclusions, either-or cases' },
          { slug: 'distance-and-directions', name: 'Distance & Directions', cls: null, priority: 'Low', focus: 'Shortest distance (Pythagoras), shadow, final direction' },
          { slug: 'order-and-ranking', name: 'Order & Ranking', cls: null, priority: 'Low', focus: 'Position from left/right, total persons, interchanging positions' },
          { slug: 'statement-conclusions-non-verbal', name: 'Statement & Conclusions / Non-Verbal', cls: null, priority: 'Low', focus: 'Logical deductions, mirror/water image, paper folding, Venn diagrams' },
          { slug: 'clocks-and-calendars', name: 'Clocks & Calendars', cls: null, priority: 'Medium', focus: 'Clock angles, odd days, day of the week' },
          { slug: 'venn-diagrams', name: 'Venn Diagrams', cls: null, priority: 'Medium', focus: 'Set relationships and counting from diagrams' },
        ]
      },
      {
        name: 'Quant',
        part: 'Part A • Non-Tech',
        marks: '15 Marks',
        level: '10th Level Arithmetic',
        chapters: [
          { slug: 'number-system-and-simplification', name: 'Number System & Simplification', cls: null, priority: 'High', focus: 'Divisibility, LCM/HCF, unit digit, surds/indices, BODMAS' },
          { slug: 'profit-loss-and-discount', name: 'Profit, Loss & Discount', cls: null, priority: 'High', focus: 'CP/SP/MP relations, successive discount, dishonest shopkeeper' },
          { slug: 'ratio-proportion-and-partnership', name: 'Ratio, Proportion & Partnership', cls: null, priority: 'High', focus: 'Combined ratios, coins, ages, mixture & alligation' },
          { slug: 'area-and-volume-mensuration', name: 'Area & Volume (Mensuration 2D/3D)', cls: null, priority: 'High', focus: 'Rectangle, circle, cylinder, cone, sphere, cube/cuboid formulas' },
          { slug: 'simple-and-compound-interest', name: 'Simple & Compound Interest', cls: null, priority: 'High', focus: 'SI-CI difference (2 & 3 years), half-yearly compounding, installments' },
          { slug: 'time-speed-and-distance', name: 'Time, Speed & Distance', cls: null, priority: 'Medium', focus: 'Average speed, trains, boats & streams, relative speed' },
          { slug: 'time-and-work-pipes-cisterns', name: 'Time & Work / Pipes & Cisterns', cls: null, priority: 'Medium', focus: 'Efficiency, alternate days, MDH formula, inlet/outlet pipes' },
          { slug: 'average', name: 'Average', cls: null, priority: 'Medium', focus: 'Replacement, inclusion/exclusion, consecutive numbers' },
          { slug: 'percentage', name: 'Percentage', cls: null, priority: 'Medium', focus: 'Successive change, population, election, pass/fail problems' },
          { slug: 'data-interpretation', name: 'Data Interpretation (DI)', cls: null, priority: 'Low', focus: 'Table, bar graph, or pie chart (ratio/percentage based)' },
          { slug: 'mixture-and-alligation', name: 'Mixture & Alligation', cls: null, priority: 'Medium', focus: 'Alligation rule, replacement of mixtures' },
          { slug: 'problems-on-ages', name: 'Problems on Ages', cls: null, priority: 'Medium', focus: 'Age ratios and linear equations' },
        ]
      },
      {
        name: 'GK',
        part: 'Part A • Non-Tech',
        marks: '10 Marks',
        level: 'Static GK + Last 6–8m CA',
        chapters: [
          { slug: 'static-gk', name: 'Static GK', cls: null, priority: 'High', focus: 'National parks, classical dances, airports/aviation basics, HQ, awards, books' },
          { slug: 'indian-history', name: 'Indian History', cls: null, priority: 'High', focus: 'Modern History (1857-1947), Freedom Struggle, Indus/Vedic/Mughal basics' },
          { slug: 'geography', name: 'Geography', cls: null, priority: 'Medium', focus: 'Indian rivers, mountains, passes, soils, climate, solar system' },
          { slug: 'indian-polity', name: 'Indian Polity', cls: null, priority: 'Medium', focus: 'Fundamental Rights/Duties, DPSP, President, Parliament, Amendments' },
          { slug: 'economy', name: 'Economy', cls: null, priority: 'Medium', focus: 'Five-Year Plans, RBI, inflation, GDP/GNP, Union Budget highlights' },
          { slug: 'general-science', name: 'General Science (Biology/Chem)', cls: null, priority: 'Low', focus: 'Vitamins, diseases, human body systems, common chemical names' },
          { slug: 'current-affairs', name: 'Current Affairs', cls: null, priority: 'Low', focus: 'Last 6-8 months: Sports, Govt. Schemes, Summits, Appointments, Aviation news' },
          { slug: 'science-and-technology', name: 'Science & Technology', cls: null, priority: 'Medium', focus: 'ISRO, defence technology, aviation and communication technology' },
          { slug: 'environment-and-ecology', name: 'Environment & Ecology', cls: null, priority: 'Medium', focus: 'Biodiversity, climate agreements, pollution' },
        ]
      }
    ]
  }
};

export function normalizeChapterKey(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function matchItemToChapter(item, chapterObj, subjectName) {
  if (!item || !chapterObj) return false;
  if (subjectName && item.subject && normalizeChapterKey(item.subject) !== normalizeChapterKey(subjectName)) {
    return false;
  }
  if (item.chapter_slug && String(item.chapter_slug).trim().toLowerCase() === chapterObj.slug) {
    return true;
  }
  const chKey = normalizeChapterKey(chapterObj.name);
  const slugKey = normalizeChapterKey(chapterObj.slug);
  const candidates = [item.chapter, item.topic, item.title].filter(Boolean).map(normalizeChapterKey);
  return candidates.some((c) => c === chKey || c === slugKey || c.startsWith(chKey) || chKey.startsWith(c) && c.length >= 4);
}

export function extractChapterSetNumber(test) {
  if (typeof test?.set_number === 'number' && test.set_number >= 1 && test.set_number <= 20) return test.set_number;
  return extractSetNumber(test);
}


// ---------------------------------------------------------------------------
// DRAFT chapter registries for AFCAT / ICG / CDS / NDA (Phase 2).
// Subject structure follows the standard official syllabus; chapter counts
// (40 / 52 / 36 / 31) were owner-confirmed in Phase 1. Names to be
// fine-tuned against the latest notifications before content production.
// ---------------------------------------------------------------------------
export const DRAFT_CHAPTER_REGISTRY = {  'afcat': {    patternTag: '', totalChapters: 58,    subjects: [      { name: 'General Awareness', chapters: [        { slug: 'indian-polity-constitution', name: 'Indian Polity & Constitution' },        { slug: 'indian-geography', name: 'Indian Geography' },        { slug: 'indian-history', name: 'Indian History' },        { slug: 'indian-economy', name: 'Indian Economy' },        { slug: 'physics-in-everyday-life', name: 'Physics in Everyday Life' },        { slug: 'chemistry-in-daily-life', name: 'Chemistry in Daily Life' },        { slug: 'biology-environment', name: 'Biology & Environment' },        { slug: 'current-affairs', name: 'Current Affairs' },        { slug: 'defence-knowledge', name: 'Defence Knowledge' },        { slug: 'sports-awards-books', name: 'Sports, Awards & Books' },        { slug: 'static-gk', name: 'Static GK' },        { slug: 'science-technology', name: 'Science & Technology' },        { slug: 'art-and-culture', name: 'Art & Culture' },        { slug: 'national-and-international-organisations', name: 'National & International Organisations' },            ] },      { name: 'Verbal Ability in English', chapters: [        { slug: 'grammar-sentence-correction', name: 'Grammar & Sentence Correction' },        { slug: 'vocabulary-synonyms-antonyms', name: 'Vocabulary: Synonyms & Antonyms' },        { slug: 'idioms-phrases', name: 'Idioms & Phrases' },        { slug: 'para-jumbles', name: 'Para Jumbles' },        { slug: 'reading-comprehension', name: 'Reading Comprehension' },        { slug: 'cloze-test', name: 'Cloze Test' },        { slug: 'one-word-substitution', name: 'One-Word Substitution' },        { slug: 'spelling-common-errors', name: 'Spelling & Common Errors' },        { slug: 'narration-voice', name: 'Narration & Voice' },        { slug: 'sentence-completion', name: 'Sentence Completion' },        { slug: 'verbal-analogy', name: 'Verbal Analogy' },        { slug: 'sentence-improvement-and-transformation', name: 'Sentence Improvement & Transformation' },        { slug: 'homonyms-and-confused-words', name: 'Homonyms & Confused Words' },            ] },      { name: 'Numerical Ability & Reasoning', chapters: [        { slug: 'number-system-simplification', name: 'Number System & Simplification' },        { slug: 'percentage-profit-loss', name: 'Percentage, Profit & Loss' },        { slug: 'ratio-age-averages', name: 'Ratio, Age & Averages' },        { slug: 'time-speed-distance-work', name: 'Time, Speed, Distance & Work' },        { slug: 'algebra-equations', name: 'Algebra & Equations' },        { slug: 'simple-compound-interest', name: 'Simple & Compound Interest' },        { slug: 'mensuration', name: 'Mensuration' },        { slug: 'data-interpretation', name: 'Data Interpretation' },        { slug: 'analogy-classification', name: 'Analogy & Classification' },        { slug: 'coding-decoding-blood-relations', name: 'Coding-Decoding & Blood Relations' },        { slug: 'number-letter-series', name: 'Number & Letter Series' },        { slug: 'puzzles-seating-arrangement', name: 'Puzzles & Seating Arrangement' },        { slug: 'hcf-lcm-decimals-and-roots', name: 'HCF, LCM, Decimals & Roots' },        { slug: 'mixture-and-alligation', name: 'Mixture & Alligation' },        { slug: 'probability-and-statistics', name: 'Probability & Statistics' },        { slug: 'heights-and-distances', name: 'Heights & Distances' },        { slug: 'direction-sense-and-order-ranking', name: 'Direction Sense & Order-Ranking' },        { slug: 'syllogism-and-venn-diagrams', name: 'Syllogism & Venn Diagrams' },        { slug: 'clocks-and-calendars', name: 'Clocks & Calendars' },            ] },      { name: 'Military Aptitude Test', chapters: [        { slug: 'odd-one-out', name: 'Odd One Out' },        { slug: 'analogy-discrimination', name: 'Analogy & Discrimination' },        { slug: 'spatial-ability', name: 'Spatial Ability' },        { slug: 'visual-reasoning', name: 'Visual Reasoning' },        { slug: 'statement-assumption', name: 'Statement & Assumption' },      { slug: 'embedded-and-hidden-figures', name: 'Embedded & Hidden Figures' },        { slug: 'figure-series-and-pattern-completion', name: 'Figure Series & Pattern Completion' },        { slug: 'mirror-and-water-images', name: 'Mirror & Water Images' },        { slug: 'paper-folding-and-cutting', name: 'Paper Folding & Cutting' },        { slug: 'rotated-figures-cubes-and-dice', name: 'Rotated Figures, Cubes & Dice' },        { slug: 'dot-situation', name: 'Dot Situation' },        { slug: 'figure-counting', name: 'Figure Counting' },            ] },    ],  },  'icg-cgcat': {    patternTag: '', totalChapters: 77,    subjects: [      { name: 'Mathematics', chapters: [        { slug: 'sets-relations-functions', name: 'Sets, Relations & Functions' },        { slug: 'algebra-quadratic-equations', name: 'Algebra & Quadratic Equations' },        { slug: 'sequences-series', name: 'Sequences & Series' },        { slug: 'permutation-combination-probability', name: 'Permutation, Combination & Probability' },        { slug: 'matrices-determinants', name: 'Matrices & Determinants' },        { slug: 'binomial-theorem-complex-numbers', name: 'Binomial Theorem & Complex Numbers' },        { slug: 'trigonometry', name: 'Trigonometry' },        { slug: 'straight-lines-circles', name: 'Straight Lines & Circles' },        { slug: 'limits-continuity-derivatives', name: 'Limits, Continuity & Derivatives' },        { slug: 'applications-of-derivatives', name: 'Applications of Derivatives' },        { slug: 'indefinite-definite-integrals', name: 'Indefinite & Definite Integrals' },        { slug: 'differential-equations', name: 'Differential Equations' },        { slug: 'vectors-3d-geometry', name: 'Vectors & 3D Geometry' },        { slug: 'statistics', name: 'Statistics' },        { slug: 'geometry', name: 'Geometry' },            ] },      { name: 'Physics', chapters: [        { slug: 'units-dimensions-vectors', name: 'Units, Dimensions & Vectors' },        { slug: 'kinematics', name: 'Kinematics' },        { slug: 'laws-of-motion-friction', name: 'Laws of Motion & Friction' },        { slug: 'work-energy-power', name: 'Work, Energy & Power' },        { slug: 'rotational-motion', name: 'Rotational Motion' },        { slug: 'gravitation', name: 'Gravitation' },        { slug: 'shm-waves-sound', name: 'SHM, Waves & Sound' },        { slug: 'thermodynamics-ktg', name: 'Thermodynamics & KTG' },        { slug: 'electrostatics-current-electricity', name: 'Electrostatics & Current Electricity' },        { slug: 'magnetism-emi', name: 'Magnetism & EMI' },        { slug: 'optics', name: 'Optics' },        { slug: 'modern-physics-semiconductors', name: 'Modern Physics & Semiconductors' },      ] },      { name: 'General Science', chapters: [        { slug: 'matter-measurements-and-atomic-structure', name: 'Matter, Measurements & Atomic Structure' },        { slug: 'periodic-table-and-chemical-reactions', name: 'Periodic Table & Chemical Reactions' },        { slug: 'metals-and-non-metals', name: 'Metals & Non-Metals' },        { slug: 'acids-bases-and-salts', name: 'Acids, Bases & Salts' },        { slug: 'carbon-compounds', name: 'Carbon Compounds' },        { slug: 'cells-and-human-physiology', name: 'Cells & Human Physiology' },        { slug: 'food-nutrition-and-health', name: 'Food, Nutrition & Health' },        { slug: 'diseases-and-prevention', name: 'Diseases & Prevention' },        { slug: 'the-universe-and-solar-system', name: 'The Universe & Solar System' },        { slug: 'basic-computer-science', name: 'Basic Computer Science' },      ] },      { name: 'English', chapters: [        { slug: 'grammar-error-spotting', name: 'Grammar & Error Spotting' },        { slug: 'vocabulary', name: 'Vocabulary' },        { slug: 'reading-comprehension', name: 'Reading Comprehension' },        { slug: 'cloze-test', name: 'Cloze Test' },        { slug: 'para-jumbles', name: 'Para Jumbles' },        { slug: 'narration-voice', name: 'Narration & Voice' },        { slug: 'one-word-substitution', name: 'One-Word Substitution' },        { slug: 'idioms-phrases', name: 'Idioms & Phrases' },        { slug: 'sentence-completion-and-correction', name: 'Sentence Completion & Correction' },        { slug: 'parts-of-speech-and-punctuation', name: 'Parts of Speech & Punctuation' },        { slug: 'synonyms-and-antonyms', name: 'Synonyms & Antonyms' },            ] },      { name: 'Reasoning', chapters: [        { slug: 'number-letter-series', name: 'Number & Letter Series' },        { slug: 'coding-decoding', name: 'Coding-Decoding' },        { slug: 'blood-relations-direction-sense', name: 'Blood Relations & Direction Sense' },        { slug: 'seating-puzzles', name: 'Seating Puzzles' },        { slug: 'syllogisms-statements', name: 'Syllogisms & Statements' },        { slug: 'analogy-classification', name: 'Analogy & Classification' },        { slug: 'data-sufficiency', name: 'Data Sufficiency' },        { slug: 'non-verbal-reasoning', name: 'Non-Verbal Reasoning' },        { slug: 'spatial-and-associative-ability', name: 'Spatial & Associative Ability' },        { slug: 'spellings-and-word-unscrambling', name: 'Spellings & Word Unscrambling' },            ] },      { name: 'Numerical Ability', chapters: [        { slug: 'number-system-decimals-and-fractions', name: 'Number System, Decimals & Fractions' },        { slug: 'hcf-and-lcm', name: 'HCF & LCM' },        { slug: 'ratio-proportion-and-average', name: 'Ratio, Proportion & Average' },        { slug: 'percentage-profit-and-loss', name: 'Percentage, Profit & Loss' },        { slug: 'simple-and-compound-interest', name: 'Simple & Compound Interest' },        { slug: 'time-work-speed-and-distance', name: 'Time, Work, Speed & Distance' },        { slug: 'mensuration-and-volume', name: 'Mensuration & Volume' },      ] },      { name: 'General Knowledge', chapters: [        { slug: 'indian-polity', name: 'Indian Polity' },        { slug: 'geography-of-india-world', name: 'Geography of India & World' },        { slug: 'history-freedom-movement', name: 'History & Freedom Movement' },        { slug: 'indian-economy', name: 'Indian Economy' },        { slug: 'basic-science', name: 'Basic Science' },        { slug: 'environment-ecology', name: 'Environment & Ecology' },        { slug: 'current-affairs', name: 'Current Affairs' },        { slug: 'defence-indian-coast-guard', name: 'Defence & Indian Coast Guard' },        { slug: 'sports-awards-books', name: 'Sports, Awards & Books' },        { slug: 'static-gk', name: 'Static GK' },        { slug: 'art-culture-and-heritage', name: 'Art, Culture & Heritage' },        { slug: 'personalities-national-symbols-and-discoveries', name: 'Personalities, National Symbols & Discoveries' },            ] },    ],  },  'upsc-cds': {    patternTag: '', totalChapters: 51,    subjects: [      { name: 'English', chapters: [        { slug: 'grammar-rules-usage', name: 'Grammar Rules & Usage' },        { slug: 'sentence-correction', name: 'Sentence Correction' },        { slug: 'vocabulary-building', name: 'Vocabulary Building' },        { slug: 'synonyms-antonyms', name: 'Synonyms & Antonyms' },        { slug: 'idioms-phrases', name: 'Idioms & Phrases' },        { slug: 'para-jumbles', name: 'Para Jumbles' },        { slug: 'reading-comprehension', name: 'Reading Comprehension' },        { slug: 'cloze-test', name: 'Cloze Test' },        { slug: 'one-word-substitution-spelling', name: 'One-Word Substitution & Spelling' },        { slug: 'narration-voice-error-spotting', name: 'Narration, Voice & Error Spotting' },        { slug: 'ordering-of-words-in-a-sentence', name: 'Ordering of Words in a Sentence' },        { slug: 'prepositions-and-determiners', name: 'Prepositions & Determiners' },        { slug: 'parts-of-speech', name: 'Parts of Speech' },        { slug: 'phrasal-verbs', name: 'Phrasal Verbs' },        { slug: 'confusing-words-and-homophones', name: 'Confusing Words & Homophones' },        { slug: 'fill-in-the-blanks', name: 'Fill in the Blanks' },        { slug: 'discourse-markers-and-sentence-combination', name: 'Discourse Markers & Sentence Combination' },            ] },      { name: 'General Knowledge', chapters: [        { slug: 'indian-polity-constitution', name: 'Indian Polity & Constitution' },        { slug: 'physical-geography', name: 'Physical Geography' },        { slug: 'indian-geography', name: 'Indian Geography' },        { slug: 'ancient-medieval-history', name: 'Ancient & Medieval History' },        { slug: 'modern-history-freedom-movement', name: 'Modern History & Freedom Movement' },        { slug: 'indian-economy', name: 'Indian Economy' },        { slug: 'physics', name: 'Physics' },        { slug: 'chemistry', name: 'Chemistry' },        { slug: 'biology-environment', name: 'Biology & Environment' },        { slug: 'current-affairs', name: 'Current Affairs' },        { slug: 'defence-services-ranks-commands', name: 'Defence Services, Ranks & Commands' },        { slug: 'un-international-organisations', name: 'UN & International Organisations' },        { slug: 'awards-honours', name: 'Awards & Honours' },        { slug: 'books-authors-static-gk', name: 'Books, Authors & Static GK' },        { slug: 'world-history', name: 'World History' },        { slug: 'world-geography', name: 'World Geography' },        { slug: 'art-and-culture', name: 'Art & Culture' },        { slug: 'science-and-technology', name: 'Science & Technology' },            ] },      { name: 'Elementary Mathematics', chapters: [        { slug: 'number-system-hcf-lcm', name: 'Number System & HCF-LCM' },        { slug: 'algebra-equations', name: 'Algebra & Equations' },        { slug: 'quadratic-equations', name: 'Quadratic Equations' },        { slug: 'percentage-profit-loss-di', name: 'Percentage, Profit-Loss & DI' },        { slug: 'ratio-proportion-time-work', name: 'Ratio, Proportion, Time & Work' },        { slug: 'simple-compound-interest', name: 'Simple & Compound Interest' },        { slug: 'mensuration', name: 'Mensuration' },        { slug: 'trigonometry', name: 'Trigonometry' },        { slug: 'geometry-theorems', name: 'Geometry & Theorems' },        { slug: 'coordinate-geometry', name: 'Coordinate Geometry' },        { slug: 'statistics', name: 'Statistics' },        { slug: 'sets-relations-probability', name: 'Sets, Relations & Probability' },        { slug: 'logarithms-and-indices', name: 'Logarithms & Indices' },        { slug: 'polynomials-and-remainder-theorem', name: 'Polynomials & Remainder Theorem' },        { slug: 'time-speed-and-distance', name: 'Time, Speed & Distance' },        { slug: 'heights-and-distances', name: 'Heights & Distances' },            ] },    ],  },  'upsc-nda': {    patternTag: '', totalChapters: 42,    subjects: [      { name: 'Mathematics', chapters: [        { slug: 'sets-relations-functions', name: 'Sets, Relations & Functions' },        { slug: 'complex-numbers-quadratic-equations', name: 'Complex Numbers & Quadratic Equations' },        { slug: 'matrices-determinants', name: 'Matrices & Determinants' },        { slug: 'permutation-combination-probability', name: 'Permutation, Combination & Probability' },        { slug: 'binomial-theorem-sequences', name: 'Binomial Theorem & Sequences' },        { slug: '2d-analytical-geometry', name: '2D Analytical Geometry' },        { slug: '3d-geometry', name: '3D Geometry' },        { slug: 'trigonometry-inverse-trig', name: 'Trigonometry & Inverse Trig' },        { slug: 'limits-continuity', name: 'Limits & Continuity' },        { slug: 'differentiation-applications', name: 'Differentiation & Applications' },        { slug: 'integrals-applications', name: 'Integrals & Applications' },        { slug: 'differential-equations', name: 'Differential Equations' },        { slug: 'statistics-probability-distributions', name: 'Statistics & Probability Distributions' },        { slug: 'vector-algebra', name: 'Vector Algebra' },        { slug: 'binary-number-system', name: 'Binary Number System' },        { slug: 'logarithms', name: 'Logarithms' },        { slug: 'linear-inequalities', name: 'Linear Inequalities' },        { slug: 'properties-of-triangles-heights-and-distances', name: 'Properties of Triangles, Heights & Distances' },            ] },      { name: 'General Ability Test', chapters: [        { slug: 'english-grammar-vocabulary', name: 'English Grammar & Vocabulary' },        { slug: 'english-comprehension-para-jumbles', name: 'English Comprehension & Para Jumbles' },        { slug: 'physics-mechanics-properties-of-matter', name: 'Physics: Mechanics & Properties of Matter' },        { slug: 'physics-electricity-magnetism-optics', name: 'Physics: Electricity, Magnetism & Optics' },        { slug: 'chemistry-basics-reactions', name: 'Chemistry: Basics & Reactions' },        { slug: 'biology-human-body-organisms', name: 'Biology: Human Body & Organisms' },        { slug: 'history-freedom-movement', name: 'History: Freedom Movement' },        { slug: 'indian-polity-constitution', name: 'Indian Polity & Constitution' },        { slug: 'geography-physical-india-world', name: 'Geography: Physical, India & World' },        { slug: 'indian-economy', name: 'Indian Economy' },        { slug: 'current-affairs', name: 'Current Affairs' },        { slug: 'defence-armed-forces-knowledge', name: 'Defence & Armed Forces Knowledge' },        { slug: 'environment-sustainable-development', name: 'Environment & Sustainable Development' },        { slug: 'everyday-science', name: 'Everyday Science' },        { slug: 'sports-awards-honours', name: 'Sports, Awards & Honours' },        { slug: 'books-reports-indices', name: 'Books, Reports & Indices' },        { slug: 'government-schemes', name: 'Government Schemes' },        { slug: 'miscellaneous-static-gk', name: 'Miscellaneous Static GK' },        { slug: 'physics-heat-and-sound', name: 'Physics: Heat & Sound' },        { slug: 'chemistry-air-water-gases-and-materials', name: 'Chemistry: Air, Water, Gases & Materials' },        { slug: 'history-ancient-medieval-and-culture', name: 'History: Ancient, Medieval & Culture' },        { slug: 'history-modern-world-and-revolutions', name: 'History: Modern World & Revolutions' },        { slug: 'un-and-international-relations', name: 'UN & International Relations' },        { slug: 'solar-system-and-eminent-scientists', name: 'Solar System & Eminent Scientists' },            ] },    ],  },};

export function getChapterRegistryForExam(examId) {
  if (EXAM_CHAPTER_REGISTRY[examId]) return EXAM_CHAPTER_REGISTRY[examId];
  return DRAFT_CHAPTER_REGISTRY[examId] || null;
}

export function getRegistryChaptersTotal(registry) {
  if (!registry) return 0;
  if (typeof registry.totalChapters === 'number') return registry.totalChapters;
  return (registry.subjects || []).reduce((acc, s) => acc + (s.chapters?.length || 0), 0);
}
