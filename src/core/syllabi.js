import { extractSetNumber } from './examHelpers.js';
/**
 * RankVolt — chapter syllabi (Phase 1 extraction from App.jsx).
 * AAI JE (ATC) carries the full 83-chapter registry (10+2 NCERT).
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
          { slug: 'electromagnetic-waves', name: 'Electromagnetic Waves', cls: 'XII', priority: 'High', pyqs: '38 PYQs', focus: 'EM spectrum, wavelength/frequency order, properties, E/B ratio' },
          { slug: 'ray-optics-optical-instruments', name: 'Ray Optics & Optical Instruments', cls: 'XII', priority: 'High', pyqs: '32 PYQs', focus: 'Mirror/lens formula, TIR, prism, microscope & telescope' },
          { slug: 'current-electricity', name: 'Current Electricity', cls: 'XII', priority: 'High', pyqs: '30 PYQs', focus: "Ohm's law, resistance combinations, Kirchhoff's laws, cells, bridges" },
          { slug: 'laws-of-motion', name: 'Laws of Motion', cls: 'XI', priority: 'High', pyqs: '28 PYQs', focus: "Newton's laws, friction, circular motion, impulse & momentum" },
          { slug: 'electric-charges-and-fields', name: 'Electric Charges & Fields', cls: 'XII', priority: 'High', pyqs: '26 PYQs', focus: "Coulomb's law, electric field, dipole, Gauss's law applications" },
          { slug: 'atoms', name: 'Atoms', cls: 'XII', priority: 'High', pyqs: '24 PYQs', focus: 'Bohr model, hydrogen spectral series, radius & energy formulas' },
          { slug: 'semiconductor-electronics', name: 'Semiconductor Electronics', cls: 'XII', priority: 'High', pyqs: '24 PYQs', focus: 'p-n junction, diodes, rectifiers, logic gates, intrinsic/extrinsic' },
          { slug: 'moving-charges-and-magnetism', name: 'Moving Charges & Magnetism', cls: 'XII', priority: 'High', pyqs: '22 PYQs', focus: "Biot-Savart, Ampere's law, Lorentz force, solenoid, galvanometer" },
          { slug: 'alternating-current', name: 'Alternating Current', cls: 'XII', priority: 'Medium', pyqs: '18 PYQs', focus: 'RMS values, LCR circuit, impedance, resonance, power factor, transformer' },
          { slug: 'motion-in-a-plane', name: 'Motion in a Plane', cls: 'XI', priority: 'Medium', pyqs: '16 PYQs', focus: 'Vectors, projectile motion, uniform circular motion, relative velocity' },
          { slug: 'nuclei', name: 'Nuclei', cls: 'XII', priority: 'Medium', pyqs: '16 PYQs', focus: 'Mass defect, binding energy, radioactive decay, fission & fusion' },
          { slug: 'motion-in-a-straight-line', name: 'Motion in a Straight Line', cls: 'XI', priority: 'Medium', pyqs: '15 PYQs', focus: 'Equations of motion, v-t & x-t graphs, free fall' },
          { slug: 'mechanical-properties-of-fluids', name: 'Mechanical Properties of Fluids', cls: 'XI', priority: 'Medium', pyqs: '14 PYQs', focus: "Pascal's law, Bernoulli's theorem, viscosity, surface tension" },
          { slug: 'electric-potential-and-capacitance', name: 'Electric Potential & Capacitance', cls: 'XII', priority: 'Medium', pyqs: '14 PYQs', focus: 'Equipotential surfaces, parallel plate capacitor, dielectrics, energy' },
          { slug: 'units-and-measurements', name: 'Units & Measurements', cls: 'XI', priority: 'Medium', pyqs: '14 PYQs', focus: 'Dimensional analysis, SI units, significant figures, error analysis' },
          { slug: 'electromagnetic-induction', name: 'Electromagnetic Induction', cls: 'XII', priority: 'Medium', pyqs: '11 PYQs', focus: "Faraday's & Lenz's laws, motional EMF, self & mutual inductance" },
          { slug: 'work-energy-and-power', name: 'Work, Energy & Power', cls: 'XI', priority: 'Medium', pyqs: '11 PYQs', focus: 'Work-energy theorem, conservation of energy, collisions, power' },
          { slug: 'thermal-properties-of-matter', name: 'Thermal Properties of Matter', cls: 'XI', priority: 'Low', pyqs: '9 PYQs', focus: 'Thermal expansion, calorimetry, heat transfer (conduction/radiation)' },
          { slug: 'wave-optics', name: 'Wave Optics', cls: 'XII', priority: 'Low', pyqs: '9 PYQs', focus: "YDSE interference, diffraction, polarization, Brewster's law" },
          { slug: 'oscillations', name: 'Oscillations', cls: 'XI', priority: 'Low', pyqs: '7 PYQs', focus: 'SHM equations, time period of spring & simple pendulum' },
          { slug: 'kinetic-theory-of-gases', name: 'Kinetic Theory of Gases', cls: 'XI', priority: 'Low', pyqs: '6 PYQs', focus: 'Ideal gas law, RMS/average speed, degrees of freedom' },
          { slug: 'thermodynamics', name: 'Thermodynamics', cls: 'XI', priority: 'Low', pyqs: '5 PYQs', focus: 'Laws of thermodynamics, isothermal/adiabatic processes, Carnot engine' },
          { slug: 'dual-nature-of-radiation-and-matter', name: 'Dual Nature of Radiation & Matter', cls: 'XII', priority: 'Low', pyqs: '3 PYQs', focus: "Photoelectric effect, Einstein's equation, de Broglie wavelength" },
          { slug: 'mechanical-properties-of-solids', name: 'Mechanical Properties of Solids', cls: 'XI', priority: 'Low', pyqs: '3 PYQs', focus: "Stress-strain, Young's/Bulk/Shear modulus, Poisson's ratio" },
          { slug: 'gravitation', name: 'Gravitation', cls: 'XI', priority: 'Low', pyqs: '2 PYQs', focus: "Variation of g, escape & orbital velocity, Kepler's laws" },
          { slug: 'waves-rotational-motion-and-magnetism', name: 'Waves, Rotational Motion & Magnetism', cls: 'XI/XII', priority: 'Low', pyqs: '1-3 PYQs', focus: 'Standing waves, Doppler effect, moment of inertia, magnetic materials' }
        ]
      },
      {
        name: 'Maths',
        part: 'Part B • Technical',
        marks: '~30 Marks',
        level: '10+2 NCERT (No B.Sc.)',
        chapters: [
          { slug: 'trigonometric-functions', name: 'Trigonometric Functions', cls: 'XI', priority: 'High', pyqs: '40 PYQs', focus: 'Identities, compound/multiple angles, general solutions, values' },
          { slug: 'three-dimensional-geometry', name: 'Three-Dimensional Geometry', cls: 'XII', priority: 'High', pyqs: '39 PYQs', focus: 'Direction cosines/ratios, line & plane equations, shortest distance' },
          { slug: 'probability', name: 'Probability', cls: 'XI/XII', priority: 'High', pyqs: '36 PYQs', focus: "Conditional probability, Bayes' theorem, independent events, distributions" },
          { slug: 'relations-and-functions', name: 'Relations & Functions', cls: 'XI/XII', priority: 'High', pyqs: '32 PYQs', focus: 'Domain/range, types of relations & functions (one-one, onto), inverse' },
          { slug: 'vector-algebra', name: 'Vector Algebra', cls: 'XII', priority: 'High', pyqs: '31 PYQs', focus: 'Dot & cross product, projection, angle between vectors, scalar triple' },
          { slug: 'permutations-and-combinations', name: 'Permutations & Combinations', cls: 'XI', priority: 'High', pyqs: '23 PYQs', focus: 'Fundamental principle of counting, arrangements, selections, word problems' },
          { slug: 'limits-and-derivatives', name: 'Limits & Derivatives', cls: 'XI', priority: 'High', pyqs: '23 PYQs', focus: "Standard limits, L'Hôpital's rule, basic differentiation rules" },
          { slug: 'determinants', name: 'Determinants', cls: 'XII', priority: 'High', pyqs: '20 PYQs', focus: 'Properties, area of triangle, adjoint, inverse, system of equations' },
          { slug: 'integrals-indefinite-and-definite', name: 'Integrals (Indefinite & Definite)', cls: 'XII', priority: 'Medium', pyqs: '19 PYQs', focus: 'Substitution, by parts, partial fractions, definite integral properties' },
          { slug: 'sequence-and-series', name: 'Sequence & Series', cls: 'XI', priority: 'Medium', pyqs: '16 PYQs', focus: 'AP, GP, AM-GM relation, sum of special series' },
          { slug: 'matrices', name: 'Matrices', cls: 'XII', priority: 'Medium', pyqs: '11 PYQs', focus: 'Matrix operations, transpose, symmetric/skew-symmetric, inverse' },
          { slug: 'complex-numbers-and-quadratics', name: 'Complex Numbers & Quadratics', cls: 'XI', priority: 'Medium', pyqs: '11 PYQs', focus: 'Modulus, argument, conjugate, roots of quadratic equations' },
          { slug: 'sets', name: 'Sets', cls: 'XI', priority: 'Medium', pyqs: '11 PYQs', focus: "Venn diagrams, union/intersection, De Morgan's laws, cardinality" },
          { slug: 'straight-lines', name: 'Straight Lines', cls: 'XI', priority: 'Medium', pyqs: '10 PYQs', focus: 'Slope, forms of line equation, angle between lines, distance formula' },
          { slug: 'application-of-integrals', name: 'Application of Integrals', cls: 'XII', priority: 'Low', pyqs: '8 PYQs', focus: 'Area under simple curves (lines, parabolas, circles)' },
          { slug: 'intro-to-3d-geometry', name: 'Intro to 3D Geometry', cls: 'XI', priority: 'Low', pyqs: '7 PYQs', focus: 'Distance & section formula in 3D space, octants' },
          { slug: 'application-of-derivatives', name: 'Application of Derivatives', cls: 'XII', priority: 'Low', pyqs: '7 PYQs', focus: 'Rate of change, increasing/decreasing, maxima & minima' },
          { slug: 'continuity-and-differentiability', name: 'Continuity & Differentiability', cls: 'XII', priority: 'Low', pyqs: '7 PYQs', focus: 'Continuity at a point, chain rule, implicit & logarithmic differentiation' },
          { slug: 'linear-inequalities', name: 'Linear Inequalities', cls: 'XI', priority: 'Low', pyqs: '7 PYQs', focus: 'Algebraic solutions in one/two variables' },
          { slug: 'linear-programming', name: 'Linear Programming', cls: 'XII', priority: 'Low', pyqs: '6 PYQs', focus: 'Feasible region, corner point method for max/min' },
          { slug: 'differential-equations', name: 'Differential Equations', cls: 'XII', priority: 'Low', pyqs: '5 PYQs', focus: 'Order & degree, variable separable, linear DE (integrating factor)' },
          { slug: 'inverse-trigonometric-functions', name: 'Inverse Trigonometric Functions', cls: 'XII', priority: 'Low', pyqs: '4 PYQs', focus: 'Principal value branches, elementary properties' },
          { slug: 'conic-sections', name: 'Conic Sections', cls: 'XI', priority: 'Low', pyqs: '3 PYQs', focus: 'Standard equations & focus/eccentricity of circle, parabola, ellipse, hyperbola' },
          { slug: 'statistics-math-reasoning-binomial', name: 'Statistics, Math Reasoning & Binomial', cls: 'XI', priority: 'Low', pyqs: '3-6 PYQs', focus: 'Mean/variance/SD, truth tables/negation, general & middle term' }
        ]
      },
      {
        name: 'English',
        part: 'Part A • Non-Tech',
        marks: '20 Marks',
        level: 'Grammar, Vocab & RC',
        chapters: [
          { slug: 'reading-comprehension-cloze-test', name: 'Reading Comprehension / Cloze Test', cls: null, priority: 'High', pyqs: '4-5 Qs/shift', focus: 'Short factual passage or 5-blank contextual cloze passage' },
          { slug: 'error-detection-sentence-improvement', name: 'Error Detection & Sentence Improvement', cls: null, priority: 'High', pyqs: '3-4 Qs/shift', focus: 'Subject-verb agreement, tenses, prepositions, articles, modifiers' },
          { slug: 'vocabulary-synonyms-antonyms-idioms', name: 'Vocabulary (Synonyms, Antonyms, Idioms)', cls: null, priority: 'High', pyqs: '3-4 Qs/shift', focus: 'High-frequency words, one-word substitutions, spelling errors' },
          { slug: 'active-passive-direct-indirect', name: 'Active-Passive Voice & Direct-Indirect', cls: null, priority: 'Medium', pyqs: '2-3 Qs/shift', focus: 'Direct conversion rules across tenses and imperative sentences' },
          { slug: 'fill-in-the-blanks', name: 'Fill in the Blanks', cls: null, priority: 'Medium', pyqs: '2-3 Qs/shift', focus: 'Phrasal verbs, appropriate prepositions, contextual vocabulary' },
          { slug: 'para-jumbles-sentence-rearrangement', name: 'Para Jumbles / Sentence Rearrangement', cls: null, priority: 'Low', pyqs: '1-2 Qs/shift', focus: 'PQRS / 4-sentence logical ordering' }
        ]
      },
      {
        name: 'Reasoning',
        part: 'Part A • Non-Tech',
        marks: '15 Marks',
        level: 'Easy–Mod Speed Booster',
        chapters: [
          { slug: 'alphanumeric-and-number-series', name: 'Alphanumeric & Number Series', cls: null, priority: 'High', pyqs: '40 PYQs', focus: 'Missing/wrong number, letter series, mixed alphanumeric patterns' },
          { slug: 'seating-arrangement-and-puzzles', name: 'Seating Arrangement & Puzzles', cls: null, priority: 'High', pyqs: '29 PYQs', focus: 'Linear, circular, floor/box-based short puzzles' },
          { slug: 'analogy-and-classification', name: 'Analogy & Classification (Odd One Out)', cls: null, priority: 'High', pyqs: '22 PYQs', focus: 'Word, number, and letter-cluster relationships' },
          { slug: 'coding-decoding', name: 'Coding-Decoding', cls: null, priority: 'High', pyqs: '20 PYQs', focus: 'Letter shifting, number coding, Chinese/substitution coding' },
          { slug: 'mathematical-operations', name: 'Mathematical Operations', cls: null, priority: 'Medium', pyqs: '15 PYQs', focus: 'Sign interchange, BODMAS equation balancing' },
          { slug: 'blood-relations', name: 'Blood Relations', cls: null, priority: 'Medium', pyqs: '13 PYQs', focus: 'Coded relations, pointing-to-a-person, family tree' },
          { slug: 'syllogism', name: 'Syllogism', cls: null, priority: 'Medium', pyqs: '11 PYQs', focus: '2-3 statements with Venn diagram conclusions, either-or cases' },
          { slug: 'distance-and-directions', name: 'Distance & Directions', cls: null, priority: 'Low', pyqs: '7 PYQs', focus: 'Shortest distance (Pythagoras), shadow, final direction' },
          { slug: 'order-and-ranking', name: 'Order & Ranking', cls: null, priority: 'Low', pyqs: '6 PYQs', focus: 'Position from left/right, total persons, interchanging positions' },
          { slug: 'statement-conclusions-non-verbal', name: 'Statement & Conclusions / Non-Verbal', cls: null, priority: 'Low', pyqs: '6-10 PYQs', focus: 'Logical deductions, mirror/water image, paper folding, Venn diagrams' }
        ]
      },
      {
        name: 'Quant',
        part: 'Part A • Non-Tech',
        marks: '15 Marks',
        level: '10th Level Arithmetic',
        chapters: [
          { slug: 'number-system-and-simplification', name: 'Number System & Simplification', cls: null, priority: 'High', pyqs: '36 PYQs', focus: 'Divisibility, LCM/HCF, unit digit, surds/indices, BODMAS' },
          { slug: 'profit-loss-and-discount', name: 'Profit, Loss & Discount', cls: null, priority: 'High', pyqs: '26 PYQs', focus: 'CP/SP/MP relations, successive discount, dishonest shopkeeper' },
          { slug: 'ratio-proportion-and-partnership', name: 'Ratio, Proportion & Partnership', cls: null, priority: 'High', pyqs: '21 PYQs', focus: 'Combined ratios, coins, ages, mixture & alligation' },
          { slug: 'area-and-volume-mensuration', name: 'Area & Volume (Mensuration 2D/3D)', cls: null, priority: 'High', pyqs: '19 PYQs', focus: 'Rectangle, circle, cylinder, cone, sphere, cube/cuboid formulas' },
          { slug: 'simple-and-compound-interest', name: 'Simple & Compound Interest', cls: null, priority: 'High', pyqs: '19 PYQs', focus: 'SI-CI difference (2 & 3 years), half-yearly compounding, installments' },
          { slug: 'time-speed-and-distance', name: 'Time, Speed & Distance', cls: null, priority: 'Medium', pyqs: '17 PYQs', focus: 'Average speed, trains, boats & streams, relative speed' },
          { slug: 'time-and-work-pipes-cisterns', name: 'Time & Work / Pipes & Cisterns', cls: null, priority: 'Medium', pyqs: '16 PYQs', focus: 'Efficiency, alternate days, MDH formula, inlet/outlet pipes' },
          { slug: 'average', name: 'Average', cls: null, priority: 'Medium', pyqs: '14 PYQs', focus: 'Replacement, inclusion/exclusion, consecutive numbers' },
          { slug: 'percentage', name: 'Percentage', cls: null, priority: 'Medium', pyqs: '13 PYQs', focus: 'Successive change, population, election, pass/fail problems' },
          { slug: 'data-interpretation', name: 'Data Interpretation (DI)', cls: null, priority: 'Low', pyqs: '8 PYQs', focus: 'Table, bar graph, or pie chart (ratio/percentage based)' }
        ]
      },
      {
        name: 'GK',
        part: 'Part A • Non-Tech',
        marks: '10 Marks',
        level: 'Static GK + Last 6–8m CA',
        chapters: [
          { slug: 'static-gk', name: 'Static GK', cls: null, priority: 'High', pyqs: '27 PYQs', focus: 'National parks, classical dances, airports/aviation basics, HQ, awards, books' },
          { slug: 'indian-history', name: 'Indian History', cls: null, priority: 'High', pyqs: '26 PYQs', focus: 'Modern History (1857-1947), Freedom Struggle, Indus/Vedic/Mughal basics' },
          { slug: 'geography', name: 'Geography', cls: null, priority: 'Medium', pyqs: '19 PYQs', focus: 'Indian rivers, mountains, passes, soils, climate, solar system' },
          { slug: 'indian-polity', name: 'Indian Polity', cls: null, priority: 'Medium', pyqs: '17 PYQs', focus: 'Fundamental Rights/Duties, DPSP, President, Parliament, Amendments' },
          { slug: 'economy', name: 'Economy', cls: null, priority: 'Medium', pyqs: '15 PYQs', focus: 'Five-Year Plans, RBI, inflation, GDP/GNP, Union Budget highlights' },
          { slug: 'general-science', name: 'General Science (Biology/Chem)', cls: null, priority: 'Low', pyqs: '14 PYQs', focus: 'Vitamins, diseases, human body systems, common chemical names' },
          { slug: 'current-affairs', name: 'Current Affairs', cls: null, priority: 'Low', pyqs: '12 PYQs', focus: 'Last 6-8 months: Sports, Govt. Schemes, Summits, Appointments, Aviation news' }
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

