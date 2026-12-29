import { useEffect, useMemo, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Clock,
  Layers,
  Shuffle,
  Play,
  Sparkles,
  Lock,
  Check,
  Minus,
  Plus,
  BookOpen,
  ShieldCheck,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { logger } from '../../lib/logger.js';
import { EXAMS } from '../../core/exams.js';
import { getChapterRegistryForExam } from '../../core/syllabi.js';
import { canStartTest, isFreeTest } from '../../core/testAccess.js';
import { getMockType, isSubjectWisePyq } from '../../core/examHelpers.js';
import { getTestQuestionCount, getMarkingScheme } from '../../core/marking.js';
import { localizeSubject, localizeChapter } from '../../core/chapterHindi.js';
import { dbService } from '../../services/backend.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM } from '../../ultra/motion.jsx';
import { playTick, playChime, playSoftTap } from '../../shared/sound.js';

// Built-in bilingual starter bank used ONLY when an exam has zero published Chapter Blocks yet,
// so students can still test-drive Custom Test immediately; the moment Admin publishes Chapter
// Blocks JSON, Custom Test pulls 100% automatically from the live Chapter Blocks pool.
const STARTER_CUSTOM_BANK = {
  Physics: [
    {
      id: 'ct-phy-1',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'What is the SI unit of magnetic flux?', hi: 'चुंबकीय फ्लक्स (Magnetic Flux) का SI मात्रक क्या है?' },
      options: { en: ['Tesla', 'Weber', 'Henry', 'Gauss'], hi: ['टेस्ला', 'वेबर', 'हेनरी', 'गॉस'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Flux Φ = B·A → T·m² = Weber (Wb).', hi: 'फ्लक्स Φ = B·A → T·m² = वेबर (Wb)।' },
        detailed: { en: 'Magnetic flux is the product of magnetic field (Tesla) and area (m²), defined as 1 Weber.', hi: 'चुंबकीय फ्लक्स चुंबकीय क्षेत्र (टेस्ला) और क्षेत्रफल (m²) का गुणनफल है, जिसे वेबर कहा जाता है।' },
        exam_trap: { en: 'Tesla is magnetic field B, not flux Φ.', hi: 'टेस्ला चुंबकीय क्षेत्र B का मात्रक है, फ्लक्स Φ का नहीं।' },
      },
    },
    {
      id: 'ct-phy-2',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Which phenomenon explains how optical fibers guide light over long distances?', hi: 'कौन सी घटना बताती है कि ऑप्टिकल फाइबर लंबी दूरी तक प्रकाश कैसे भेजते हैं?' },
      options: { en: ['Diffraction', 'Total Internal Reflection', 'Polarization', 'Dispersion'], hi: ['विवर्तन', 'पूर्ण आंतरिक परावर्तन', 'ध्रुवण', 'वर्ण विक्षेपण'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Dense core + rarer cladding + i > ic → TIR.', hi: 'सघन कोर + विरल क्लैडिंग + i > ic → पूर्ण आंतरिक परावर्तन।' },
        detailed: { en: 'Optical fibers keep light trapped inside the high-refractive-index core via repeated Total Internal Reflection.', hi: 'ऑप्टिकल फाइबर में प्रकाश उच्च अपवर्तनांक वाले कोर में बार-बार पूर्ण आंतरिक परावर्तन से आगे बढ़ता है।' },
        exam_trap: { en: 'Refraction bends light out; TIR reflects 100% inside.', hi: 'अपवर्तन प्रकाश को बाहर मोड़ता है; TIR पूरी तरह अंदर परावर्तित करता है।' },
      },
    },
    {
      id: 'ct-phy-3',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'The escape velocity from the surface of Earth is approximately:', hi: 'पृथ्वी की सतह से पलायन वेग (Escape Velocity) लगभग कितना होता है?' },
      options: { en: ['7.9 km/s', '11.2 km/s', '9.8 km/s', '15.4 km/s'], hi: ['7.9 किमी/से', '11.2 किमी/से', '9.8 किमी/से', '15.4 किमी/से'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 've = √(2gR) = √2 × 7.9 ≈ 11.2 km/s.', hi: 've = √(2gR) = √2 × 7.9 ≈ 11.2 किमी/से।' },
        detailed: { en: 'Orbital velocity near Earth is 7.9 km/s and escape velocity is √2 times orbital velocity ≈ 11.2 km/s.', hi: 'पृथ्वी के निकट कक्षीय वेग 7.9 किमी/से है और पलायन वेग इसका √2 गुना ≈ 11.2 किमी/से होता है।' },
        exam_trap: { en: 'Do not confuse orbital speed (7.9) with escape speed (11.2).', hi: 'कक्षीय वेग (7.9) और पलायन वेग (11.2) में भ्रमित न हों।' },
      },
    },
    {
      id: 'ct-phy-4',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'In an electromagnetic wave in vacuum, the ratio of electric field amplitude E₀ to magnetic field amplitude B₀ equals:', hi: 'निर्वात में विद्युत चुम्बकीय तरंग में E₀ और B₀ का अनुपात किसके बराबर होता है?' },
      options: { en: ['1/c', 'c (speed of light)', 'c²', 'μ₀ε₀'], hi: ['1/c', 'c (प्रकाश की चाल)', 'c²', 'μ₀ε₀'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'E₀ / B₀ = c = 3 × 10⁸ m/s.', hi: 'E₀ / B₀ = c = 3 × 10⁸ m/s।' },
        detailed: { en: 'From Maxwell equations in vacuum, E₀ = c B₀, hence E₀/B₀ = c.', hi: 'निर्वात में मैक्सवेल समीकरणों से E₀ = c B₀, अतः E₀/B₀ = c।' },
        exam_trap: { en: 'Remember c = 1/√(μ₀ε₀), not μ₀ε₀.', hi: 'याद रखें c = 1/√(μ₀ε₀), न कि μ₀ε₀।' },
      },
    },
    {
      id: 'ct-phy-5',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'When two resistors of 6 Ω and 3 Ω are connected in parallel, their equivalent resistance is:', hi: 'जब 6 Ω और 3 Ω के दो प्रतिरोध समांतर क्रम में जोड़े जाते हैं, तो तुल्य प्रतिरोध होगा:' },
      options: { en: ['9 Ω', '2 Ω', '4.5 Ω', '1.5 Ω'], hi: ['9 Ω', '2 Ω', '4.5 Ω', '1.5 Ω'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'R = (6 × 3) / (6 + 3) = 18 / 9 = 2 Ω.', hi: 'R = (6 × 3) / (6 + 3) = 18 / 9 = 2 Ω।' },
        detailed: { en: 'For two resistors in parallel, Req = R₁R₂ / (R₁ + R₂) = 18/9 = 2 Ω.', hi: 'समांतर क्रम में Req = R₁R₂ / (R₁ + R₂) = 18/9 = 2 Ω।' },
        exam_trap: { en: 'Equivalent resistance in parallel is always smaller than the smallest resistor.', hi: 'समांतर क्रम में तुल्य प्रतिरोध हमेशा सबसे छोटे प्रतिरोध से कम होता है।' },
      },
    },
    {
      id: 'ct-phy-6',
      difficulty: 'Hard',
      pyq_tag: 'Starter Drill',
      question: { en: 'At resonance in a series LCR AC circuit, the phase difference between voltage and current is:', hi: 'श्रेणी LCR प्रत्यावर्ती धारा परिपथ में अनुनाद पर वोल्टेज और धारा के बीच कलांतर होता है:' },
      options: { en: ['90°', '0°', '45°', '180°'], hi: ['90°', '0°', '45°', '180°'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'At resonance XL = XC → purely resistive → φ = 0°.', hi: 'अनुनाद पर XL = XC → शुद्ध प्रतिरोधी → φ = 0°।' },
        detailed: { en: 'Since inductive and capacitive reactances cancel out at resonance, impedance Z = R and power factor cosφ = 1 (φ = 0°).', hi: 'अनुनाद पर XL और XC एक-दूसरे को निरस्त कर देते हैं, इसलिए Z = R और φ = 0° होता है।' },
        exam_trap: { en: 'Impedance is minimum (not zero) and equals R.', hi: 'प्रतिबाधा न्यूनतम (शून्य नहीं) होती है और R के बराबर होती है।' },
      },
    },
  ],
  Maths: [
    {
      id: 'ct-mat-1',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'If a matrix A is both symmetric and skew-symmetric, then A must be a:', hi: 'यदि कोई आव्यूह A सममित और विषम-सममित दोनों है, तो A होना चाहिए:' },
      options: { en: ['Diagonal matrix', 'Zero matrix', 'Identity matrix', 'Scalar matrix'], hi: ['विकर्ण आव्यूह', 'शून्य आव्यूह', 'इकाई आव्यूह', 'अदिश आव्यूह'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Aᵀ = A and Aᵀ = -A ⇒ 2A = 0 ⇒ A = 0.', hi: 'Aᵀ = A और Aᵀ = -A ⇒ 2A = 0 ⇒ A = 0।' },
        detailed: { en: 'Adding A = Aᵀ and A = -Aᵀ gives 2A = 0, so every entry of A must be zero.', hi: 'A = Aᵀ और A = -Aᵀ जोड़ने पर 2A = 0 मिलता है, अतः A शून्य आव्यूह है।' },
        exam_trap: { en: 'Identity matrix is symmetric but NOT skew-symmetric.', hi: 'इकाई आव्यूह सममित है पर विषम-सममित नहीं।' },
      },
    },
    {
      id: 'ct-mat-2',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'What is the derivative of sin(x²) with respect to x?', hi: 'x के सापेक्ष sin(x²) का अवकलज क्या है?' },
      options: { en: ['cos(x²)', '2x cos(x²)', '2 cos(x²)', 'x² cos(x)'], hi: ['cos(x²)', '2x cos(x²)', '2 cos(x²)', 'x² cos(x)'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Chain rule: cos(x²) · d/dx(x²) = 2x cos(x²).', hi: 'श्रृंखला नियम: cos(x²) · d/dx(x²) = 2x cos(x²)।' },
        detailed: { en: 'Differentiating outer sin gives cos(x²), multiplied by derivative of inner x² which is 2x.', hi: 'बाहरी sin का अवकलज cos(x²) और भीतरी x² का 2x गुणा करने पर 2x cos(x²) मिलता है।' },
        exam_trap: { en: 'Never forget the chain-rule factor 2x.', hi: 'श्रृंखला नियम का गुणक 2x कभी न भूलें।' },
      },
    },
    {
      id: 'ct-mat-3',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'If |a| = 3, |b| = 4 and a · b = 6, what is the angle between vectors a and b?', hi: 'यदि |a| = 3, |b| = 4 और a · b = 6, तो सदिश a और b के बीच का कोण क्या है?' },
      options: { en: ['30°', '60°', '45°', '90°'], hi: ['30°', '60°', '45°', '90°'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'cosθ = 6 / (3×4) = 1/2 ⇒ θ = 60°.', hi: 'cosθ = 6 / (3×4) = 1/2 ⇒ θ = 60°।' },
        detailed: { en: 'Using dot product cosθ = (a·b)/(|a||b|) = 6/12 = 0.5, which corresponds to 60°.', hi: 'डॉट गुणनफल से cosθ = 6/12 = 1/2, जो 60° के बराबर है।' },
        exam_trap: { en: 'cos 60° = 1/2 while sin 30° = 1/2 — check the trig function!', hi: 'cos 60° = 1/2 होता है जबकि sin 30° = 1/2 — फलन ध्यान से देखें।' },
      },
    },
    {
      id: 'ct-mat-4',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'If P(A) = 0.4, P(B) = 0.5 and A, B are independent events, find P(A ∩ B):', hi: 'यदि P(A) = 0.4, P(B) = 0.5 और A, B स्वतंत्र घटनाएं हैं, तो P(A ∩ B) ज्ञात करें:' },
      options: { en: ['0.9', '0.2', '0.1', '0.25'], hi: ['0.9', '0.2', '0.1', '0.25'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Independent ⇒ P(A∩B) = P(A)·P(B) = 0.4 × 0.5 = 0.2.', hi: 'स्वतंत्र ⇒ P(A∩B) = 0.4 × 0.5 = 0.2।' },
        detailed: { en: 'For independent events, joint probability equals the product of individual probabilities: 0.4 × 0.5 = 0.20.', hi: 'स्वतंत्र घटनाओं के लिए P(A∩B) = P(A)×P(B) = 0.20।' },
        exam_trap: { en: 'Independent ≠ mutually exclusive (mutually exclusive has P(A∩B) = 0).', hi: 'स्वतंत्र घटनाएं परस्पर अपवर्जी नहीं होतीं।' },
      },
    },
    {
      id: 'ct-mat-5',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'The number of ways to arrange the letters of the word "PILOT" is:', hi: '"PILOT" शब्द के अक्षरों को कितने तरीकों से व्यवस्थित किया जा सकता है?' },
      options: { en: ['60', '120', '24', '240'], hi: ['60', '120', '24', '240'] },
      correct_index: 1,
      solution: {
        short_trick: { en: '5 distinct letters ⇒ 5! = 120.', hi: '5 भिन्न अक्षर ⇒ 5! = 120।' },
        detailed: { en: 'All 5 letters P, I, L, O, T are unique, so total permutations = 5! = 5×4×3×2×1 = 120.', hi: 'सभी 5 अक्षर भिन्न हैं, अतः कुल क्रमचय = 5! = 120।' },
        exam_trap: { en: 'Check for repeating letters before applying n!.', hi: 'n! लगाने से पहले दोहराए जाने वाले अक्षरों की जांच करें।' },
      },
    },
    {
      id: 'ct-mat-6',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Evaluate lim (x → 0) [sin(5x) / x]:', hi: 'मान ज्ञात करें: lim (x → 0) [sin(5x) / x]:' },
      options: { en: ['1', '5', '1/5', '0'], hi: ['1', '5', '1/5', '0'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'lim (x→0) sin(kx)/x = k ⇒ answer is 5.', hi: 'lim (x→0) sin(kx)/x = k ⇒ उत्तर 5 है।' },
        detailed: { en: 'Multiply and divide by 5: 5 × [sin(5x)/(5x)] → 5 × 1 = 5.', hi: '5 से गुणा और भाग करने पर 5 × 1 = 5 प्राप्त होता है।' },
        exam_trap: { en: 'Direct substitution gives 0/0 indeterminate form, not 0.', hi: 'सीधे x=0 रखने पर 0/0 अनिर्धारित रूप मिलता है, 0 नहीं।' },
      },
    },
  ],
  English: [
    {
      id: 'ct-eng-1',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Choose the synonym closest in meaning to "METICULOUS":', hi: '"METICULOUS" का सबसे उपयुक्त पर्यायवाची चुनें:' },
      options: { en: ['Careless', 'Thorough', 'Hasty', 'Vague'], hi: ['लापरवाह (Careless)', 'सूक्ष्म/सावधान (Thorough)', 'जल्दबाज़ (Hasty)', 'अस्पष्ट (Vague)'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Meticulous = extreme attention to detail = Thorough.', hi: 'Meticulous का अर्थ बहुत बारीकी और सावधानी से काम करना (Thorough) है।' },
        detailed: { en: 'A meticulous person pays careful, precise attention to every detail, matching "thorough".', hi: 'Meticulous व्यक्ति हर बारीकी पर ध्यान देता है, जो Thorough का पर्याय है।' },
        exam_trap: { en: 'Careless and hasty are direct antonyms.', hi: 'Careless और Hasty इसके विलोम हैं।' },
      },
    },
    {
      id: 'ct-eng-2',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Identify the correct sentence:', hi: 'सही वाक्य चुनें:' },
      options: {
        en: ['Neither of the pilots were late.', 'Neither of the pilots was late.', 'Neither of the pilot were late.', 'Neither pilots was late.'],
        hi: ['Neither of the pilots were late.', 'Neither of the pilots was late.', 'Neither of the pilot were late.', 'Neither pilots was late.'],
      },
      correct_index: 1,
      solution: {
        short_trick: { en: '"Neither of + plural noun + singular verb (was)".', hi: '"Neither of + बहुवचन संज्ञा + एकवचन क्रिया (was)"।' },
        detailed: { en: 'Neither refers to "not one of the two" and takes a singular verb ("was") after a plural noun ("pilots").', hi: 'Neither हमेशा एकवचन क्रिया (was) लेता है।' },
        exam_trap: { en: 'Do not match the verb to "pilots" — match it to "Neither".', hi: 'क्रिया को "pilots" से नहीं, "Neither" से मिलाएं।' },
      },
    },
    {
      id: 'ct-eng-3',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'Select the meaning of the idiom "To burn the midnight oil":', hi: '"To burn the midnight oil" मुहावरे का अर्थ चुनें:' },
      options: { en: ['To waste fuel', 'To study or work late into the night', 'To start a quarrel', 'To retire early'], hi: ['ईंधन बर्बाद करना', 'देर रात तक मेहनत/पढ़ाई करना', 'झगड़ा शुरू करना', 'जल्दी सेवानिवृत्त होना'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Midnight oil = lamp burning late while studying hard.', hi: 'देर रात तक दीपक जलाकर पढ़ाई या मेहनत करना।' },
        detailed: { en: 'The idiom means working or studying late into the night with dedication.', hi: 'इस मुहावरे का अर्थ देर रात तक लगन से काम या पढ़ाई करना है।' },
        exam_trap: { en: 'Never pick the literal "fuel" distractor in idiom questions.', hi: 'मुहावरों में शाब्दिक (fuel) विकल्प से बचें।' },
      },
    },
    {
      id: 'ct-eng-4',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'Choose the antonym of "EPHEMERAL":', hi: '"EPHEMERAL" का विलोम (Antonym) चुनें:' },
      options: { en: ['Brief', 'Permanent', 'Fleeting', 'Fragile'], hi: ['संक्षिप्त (Brief)', 'स्थायी (Permanent)', 'क्षणभंगुर (Fleeting)', 'नाजुक (Fragile)'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Ephemeral = short-lived; opposite = Permanent.', hi: 'Ephemeral = क्षणिक; विलोम = Permanent (स्थायी)।' },
        detailed: { en: 'Ephemeral means lasting for a very short time, so its antonym is Permanent.', hi: 'Ephemeral का अर्थ बहुत कम समय तक टिकने वाला होता है, अतः विलोम Permanent है।' },
        exam_trap: { en: 'Brief & Fleeting are synonyms — read whether the question asks Synonym or Antonym!', hi: 'Brief और Fleeting पर्यायवाची हैं — प्रश्न ध्यान से पढ़ें।' },
      },
    },
  ],
  Reasoning: [
    {
      id: 'ct-rea-1',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Find the next number in the series: 3, 7, 15, 31, 63, ?', hi: 'श्रृंखला में अगली संख्या ज्ञात करें: 3, 7, 15, 31, 63, ?' },
      options: { en: ['125', '127', '126', '129'], hi: ['125', '127', '126', '129'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Pattern: ×2 + 1 → 63 × 2 + 1 = 127.', hi: 'पैटर्न: ×2 + 1 → 63 × 2 + 1 = 127।' },
        detailed: { en: 'Each term is double the previous plus 1 (also 2ⁿ - 1): 2⁷ - 1 = 127.', hi: 'प्रत्येक पद पिछले के दोगुने से 1 अधिक है: 63 × 2 + 1 = 127।' },
        exam_trap: { en: 'Don’t stop at 63×2 = 126; add the +1.', hi: '63×2 = 126 पर न रुकें, +1 जोड़ें।' },
      },
    },
    {
      id: 'ct-rea-2',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'An aircraft flies 12 km North and then turns East and flies 5 km. How far is it from the starting point?', hi: 'एक विमान 12 किमी उत्तर जाता है और फिर पूर्व मुड़कर 5 किमी जाता है। प्रारंभिक बिंदु से दूरी क्या है?' },
      options: { en: ['17 km', '13 km', '15 km', '10 km'], hi: ['17 किमी', '13 किमी', '15 किमी', '10 किमी'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Pythagorean triplet (5, 12, 13) ⇒ 13 km.', hi: 'पाइथागोरस त्रिक (5, 12, 13) ⇒ 13 किमी।' },
        detailed: { en: 'Shortest displacement = √(12² + 5²) = √(144 + 25) = √169 = 13 km.', hi: 'न्यूनतम दूरी = √(12² + 5²) = √169 = 13 किमी।' },
        exam_trap: { en: '17 km is total distance travelled, not straight-line distance from start.', hi: '17 किमी कुल तय दूरी है, सीधी दूरी नहीं।' },
      },
    },
    {
      id: 'ct-rea-3',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'If "RADAR" is coded as "SBEBS", how is "PILOT" coded?', hi: 'यदि "RADAR" को "SBEBS" लिखा जाता है, तो "PILOT" को कैसे लिखा जाएगा?' },
      options: { en: ['QJMOU', 'QJMPU', 'QJLPU', 'OHKNS'], hi: ['QJMOU', 'QJMPU', 'QJLPU', 'OHKNS'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Every letter shifts +1: P→Q, I→J, L→M, O→P, T→U → QJMPU.', hi: 'प्रत्येक अक्षर +1 बढ़ता है: P→Q, I→J, L→M, O→P, T→U → QJMPU।' },
        detailed: { en: 'R(+1)=S, A(+1)=B, D(+1)=E, A(+1)=B, R(+1)=S. Applying +1 to PILOT yields QJMPU.', hi: 'प्रत्येक अक्षर में +1 जोड़ने पर PILOT से QJMPU बनता है।' },
        exam_trap: { en: 'Watch the 4th letter carefully: O + 1 = P (not O).', hi: 'चौथा अक्षर ध्यान से देखें: O + 1 = P।' },
      },
    },
    {
      id: 'ct-rea-4',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'In a row of 40 cadets, Vikram is 14th from the left end. What is his position from the right end?', hi: '40 कैडेटों की पंक्ति में विक्रम बाएं से 14वें स्थान पर है। दाएं से उसका स्थान क्या है?' },
      options: { en: ['26th', '27th', '28th', '25th'], hi: ['26वां', '27वां', '28वां', '25वां'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Right = Total − Left + 1 = 40 − 14 + 1 = 27th.', hi: 'दायां = कुल − बायां + 1 = 40 − 14 + 1 = 27वां।' },
        detailed: { en: 'Position from right = (N - L) + 1 = (40 - 14) + 1 = 27th.', hi: 'दाएं से स्थान = (40 - 14) + 1 = 27वां।' },
        exam_trap: { en: 'Forgetting "+1" gives 26 — the #1 ranking trap.', hi: '"+1" भूलने पर 26 आता है — यह सबसे आम गलती है।' },
      },
    },
  ],
  GK: [
    {
      id: 'ct-gk-1',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Where is the Indian Air Force Academy (AFA) located?', hi: 'भारतीय वायु सेना अकादमी (AFA) कहाँ स्थित है?' },
      options: { en: ['Dehradun', 'Dundigal (Hyderabad)', 'Khadakwasla (Pune)', 'Ezhimala (Kerala)'], hi: ['देहरादून', 'डुंडीगल (हैदराबाद)', 'खड़कवासला (पुणे)', 'एझिमाला (केरल)'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'IMA = Dehradun · NDA = Pune · INA = Ezhimala · AFA = Dundigal.', hi: 'IMA = देहरादून · NDA = पुणे · INA = एझिमाला · AFA = डुंडीगल।' },
        detailed: { en: 'Air Force Academy is located at Dundigal near Hyderabad, Telangana.', hi: 'वायु सेना अकादमी तेलंगाना में हैदराबाद के पास डुंडीगल में स्थित है।' },
        exam_trap: { en: 'Do not confuse AFA (Dundigal) with NDA (Khadakwasla).', hi: 'AFA (डुंडीगल) को NDA (खड़कवासला) से न मिलाएं।' },
      },
    },
    {
      id: 'ct-gk-2',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Which Article of the Indian Constitution vests the Supreme Command of the Defence Forces in the President?', hi: 'भारतीय संविधान का कौन सा अनुच्छेद रक्षा बलों का सर्वोच्च कमांड राष्ट्रपति में निहित करता है?' },
      options: { en: ['Article 52', 'Article 53(2)', 'Article 74', 'Article 352'], hi: ['अनुच्छेद 52', 'अनुच्छेद 53(2)', 'अनुच्छेद 74', 'अनुच्छेद 352'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Art 52 = President exists · Art 53(2) = Supreme Commander.', hi: 'अनुच्छेद 52 = राष्ट्रपति पद · अनुच्छेद 53(2) = सर्वोच्च कमांडर।' },
        detailed: { en: 'Article 53(2) explicitly states that the supreme command of the Defence Forces of the Union shall be vested in the President.', hi: 'अनुच्छेद 53(2) के तहत संघ के रक्षा बलों का सर्वोच्च समादेश राष्ट्रपति में निहित होता है।' },
        exam_trap: { en: 'Article 52 only establishes the office of President.', hi: 'अनुच्छेद 52 केवल राष्ट्रपति पद का प्रावधान करता है।' },
      },
    },
    {
      id: 'ct-gk-3',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'The headquarters of the Indian Coast Guard (ICG) is located in:', hi: 'भारतीय तटरक्षक बल (ICG) का मुख्यालय कहाँ स्थित है?' },
      options: { en: ['Mumbai', 'New Delhi', 'Visakhapatnam', 'Kochi'], hi: ['मुंबई', 'नई दिल्ली', 'विशाखापत्तनम', 'कोच्चि'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'ICG HQ = New Delhi (under Ministry of Defence).', hi: 'ICG मुख्यालय = नई दिल्ली (रक्षा मंत्रालय के अधीन)।' },
        detailed: { en: 'Coast Guard Headquarters (CGHQ) is located at National Stadium Complex, New Delhi.', hi: 'तटरक्षक मुख्यालय (CGHQ) नई दिल्ली में स्थित है।' },
        exam_trap: { en: 'Mumbai/Kochi/Visakhapatnam are Naval/Regional commands, not national HQ.', hi: 'मुंबई/कोच्चि/विशाखापत्तनम क्षेत्रीय कमान हैं, राष्ट्रीय मुख्यालय नहीं।' },
      },
    },
    {
      id: 'ct-gk-4',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'In air traffic control, what does "QNH" altimeter setting measure?', hi: 'एयर ट्रैफिक कंट्रोल में "QNH" अल्टीमीटर सेटिंग क्या मापती है?' },
      options: { en: ['Height above runway threshold', 'Altitude above mean sea level (MSL)', 'True airspeed', 'Standard pressure 1013.25 hPa'], hi: ['रनवे से ऊंचाई', 'समुद्र तल (MSL) से ऊंचाई', 'वास्तविक वायु गति', 'मानक दाब 1013.25 hPa'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'QNH = Nautical Height (MSL) · QFE = Field Elevation · QNE = 1013.25 hPa.', hi: 'QNH = समुद्र तल (MSL) से ऊंचाई · QFE = फील्ड ऊंचाई · QNE = 1013.25 hPa।' },
        detailed: { en: 'Setting local sea-level pressure QNH makes the altimeter read altitude above Mean Sea Level (MSL).', hi: 'QNH सेट करने पर अल्टीमीटर औसत समुद्र तल (MSL) से ऊंचाई दिखाता है।' },
        exam_trap: { en: 'QFE reads zero on the runway; QNH reads airfield elevation.', hi: 'QFE रनवे पर शून्य दिखाता है जबकि QNH समुद्र तल से ऊंचाई दिखाता है।' },
      },
    },
    {
      id: 'ct-gk-5',
      difficulty: 'Easy',
      pyq_tag: 'Starter Drill',
      question: { en: 'Which atmospheric layer contains almost all weather phenomena and clouds?', hi: 'वायुमंडल की किस परत में लगभग सभी मौसमी घटनाएं और बादल होते हैं?' },
      options: { en: ['Stratosphere', 'Troposphere', 'Mesosphere', 'Thermosphere'], hi: ['समताप मंडल', 'क्षोभ मंडल', 'मध्य मंडल', 'ताप मंडल'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'Troposphere = lowest layer = weather; Stratosphere = ozone & calm jet cruise.', hi: 'क्षोभ मंडल = सबसे निचली परत = मौसम; समताप मंडल = ओज़ोन।' },
        detailed: { en: 'The Troposphere holds ~75% of atmospheric mass and nearly all water vapor, producing clouds and weather.', hi: 'क्षोभ मंडल में लगभग सारा जलवाष्प और मौसमी घटनाएं होती हैं।' },
        exam_trap: { en: 'Ozone layer lies in the Stratosphere, not Troposphere.', hi: 'ओज़ोन परत समताप मंडल में होती है, क्षोभ मंडल में नहीं।' },
      },
    },
    {
      id: 'ct-gk-6',
      difficulty: 'Medium',
      pyq_tag: 'Starter Drill',
      question: { en: 'Where is the National Defence Academy (NDA) situated?', hi: 'राष्ट्रीय रक्षा अकादमी (NDA) कहाँ स्थित है?' },
      options: { en: ['Wellington', 'Khadakwasla, Pune', 'Mhow', 'Gaya'], hi: ['वेलिंगटन', 'खड़कवासला, पुणे', 'महू', 'गया'] },
      correct_index: 1,
      solution: {
        short_trick: { en: 'NDA = Khadakwasla, Pune (Joint Services Academy).', hi: 'NDA = खड़कवासला, पुणे।' },
        detailed: { en: 'The National Defence Academy trains Army, Navy and Air Force cadets together at Khadakwasla, Pune.', hi: 'राष्ट्रीय रक्षा अकादमी खड़कवासला, पुणे में थल, जल व वायु सेना कैडेटों को प्रशिक्षित करती है।' },
        exam_trap: { en: 'Wellington hosts DSSC; Gaya hosts OTA.', hi: 'वेलिंगटन में DSSC और गया में OTA है।' },
      },
    },
  ],
};

function mapSubjectToStarterKey(subjectName) {
  const s = String(subjectName || '').toLowerCase();
  if (s.includes('phys') || s.includes('science') || s.includes('gat')) return 'Physics';
  if (s.includes('math') || s.includes('quant') || s.includes('numer') || s.includes('arith')) return 'Maths';
  if (s.includes('eng') || s.includes('verbal')) return 'English';
  if (s.includes('reason') || s.includes('aptitude') || s.includes('intel') || s.includes('military')) return 'Reasoning';
  return 'GK';
}

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeSubjectKey(name) {
  return String(name || 'General').trim().toLowerCase();
}

function isTestUnlockedForStudent(test, { hasPass }) {
  return canStartTest(test, { hasPass, publishedTests: [test] });
}

const TIME_PRESETS = [10, 15, 20, 30, 45, 60];
const COUNT_PRESETS = [0, 5, 10, 15, 20];

export function CustomTestBuilder({
  tests = [],
  exams = EXAMS,
  targetExam,
  isDark = false,
  contentLang = 'en',
  hasPass = false,
  passSettings,
  cacheScope = null,
  onBack,
  onOpenPass,
  onLaunchCustomTest,
  showToast,
}) {
  const liveExams = useMemo(
    () => (Array.isArray(exams) && exams.length > 0 ? exams : EXAMS).filter((e) => e.status === 'LIVE' || e.status === 'BETA'),
    [exams]
  );

  const [selectedExamId, setSelectedExamId] = useState(
    () => targetExam?.id || liveExams[0]?.id || 'aai-je-atc'
  );
  const [countsBySubject, setCountsBySubject] = useState({});
  const [selectedChaptersBySubject, setSelectedChaptersBySubject] = useState({});
  const [expandedSubject, setExpandedSubject] = useState(null);
  const [durationMins, setDurationMins] = useState(20);
  const [autoPace, setAutoPace] = useState(true);
  const [mode, setMode] = useState('timed'); // 'timed' | 'practice'
  const [shuffleAll, setShuffleAll] = useState(true);
  const [useOfficialNegative, setUseOfficialNegative] = useState(true);
  const [useStarterBank, setUseStarterBank] = useState(false);
  const [building, setBuilding] = useState(false);

  const activeExam = useMemo(
    () => liveExams.find((e) => e.id === selectedExamId) || targetExam || liveExams[0],
    [liveExams, selectedExamId, targetExam]
  );

  const registry = useMemo(() => getChapterRegistryForExam(selectedExamId), [selectedExamId]);

  // Full papers stay out of the pool, so a custom test never reveals mock or PYQ paper questions.
  const poolTests = useMemo(
    () => (tests || []).filter((t) => getMockType(t) !== 'full' && !(t.category === 'PYQ' && !isSubjectWisePyq(t))),
    [tests]
  );

  // Count published tests per exam so students can see live availability across all 5 exams
  const examLiveCounts = useMemo(() => {
    const map = {};
    liveExams.forEach((ex) => {
      const exTests = poolTests.filter((t) => String(t.exam_id || '').toLowerCase() === ex.id);
      map[ex.id] = exTests.reduce((sum, t) => sum + (getTestQuestionCount(t) || 20), 0);
    });
    return map;
  }, [liveExams, poolTests]);

  // All published tests for the selected exam — prioritizing Chapter Blocks while supporting all subject blocks
  const examTests = useMemo(
    () => poolTests.filter((t) => String(t.exam_id || '').toLowerCase() === selectedExamId),
    [poolTests, selectedExamId]
  );

  const hasLiveBlocks = examTests.length > 0;

  // Automatically disable starter fallback if live Chapter Blocks exist; allow instant demo if DB is empty
  const starterModeActive = !hasLiveBlocks && useStarterBank;

  // Build subject catalog with live Chapter Block counts + optional chapter breakdown
  const subjectCatalog = useMemo(() => {
    const regSubjects = Array.isArray(registry?.subjects) ? registry.subjects : [];
    const seen = new Map();

    const ensureEntry = (name, meta = {}) => {
      const key = normalizeSubjectKey(name);
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          name,
          part: meta.part || '',
          marks: meta.marks || '',
          unlockedTests: [],
          lockedTests: [],
          chaptersMap: new Map(),
          starterQuestions: [],
        });
      }
      return seen.get(key);
    };

    // Seed official exam subjects in syllabus order
    regSubjects.forEach((s) => {
      ensureEntry(s.name, { part: s.part, marks: s.marks });
    });

    if (hasLiveBlocks) {
      examTests.forEach((test) => {
        const rawSubj = test.subject || test.topic || 'General';
        const matchedReg = regSubjects.find((s) => normalizeSubjectKey(s.name) === normalizeSubjectKey(rawSubj));
        const subjectName = matchedReg ? matchedReg.name : rawSubj;
        const entry = ensureEntry(subjectName);
        const unlocked = isTestUnlockedForStudent(test, { hasPass });
        if (unlocked) {
          entry.unlockedTests.push(test);
          const chName = test.chapter || test.topic || 'General Blocks';
          const chKey = normalizeSubjectKey(chName);
          const prevCh = entry.chaptersMap.get(chKey) || { key: chKey, name: chName, tests: [], questionCount: 0 };
          prevCh.tests.push(test);
          prevCh.questionCount += getTestQuestionCount(test) || 20;
          entry.chaptersMap.set(chKey, prevCh);
        } else {
          entry.lockedTests.push(test);
        }
      });
    } else if (starterModeActive) {
      // Populate each exam subject cleanly from curated starter bank when user enables starter drill
      Array.from(seen.values()).forEach((entry) => {
        const bankKey = mapSubjectToStarterKey(entry.name);
        const qs = STARTER_CUSTOM_BANK[bankKey] || STARTER_CUSTOM_BANK.GK;
        entry.starterQuestions = qs.map((q) => ({ ...q, subject: entry.name, chapter: 'Starter Chapter-Wise Mock' }));
      });
      if (seen.size === 0) {
        Object.entries(STARTER_CUSTOM_BANK).forEach(([name, qs]) => {
          const entry = ensureEntry(name);
          entry.starterQuestions = qs.map((q) => ({ ...q, subject: name, chapter: 'Starter Chapter-Wise Mock' }));
        });
      }
    }

    return Array.from(seen.values()).map((entry) => {
      const chapters = Array.from(entry.chaptersMap.values());
      const activeChapters = selectedChaptersBySubject[entry.key];
      const filteredUnlockedTests = Array.isArray(activeChapters) && activeChapters.length > 0
        ? entry.unlockedTests.filter((t) => activeChapters.includes(normalizeSubjectKey(t.chapter || t.topic || 'General Blocks')))
        : entry.unlockedTests;

      const availableCount = starterModeActive
        ? entry.starterQuestions.length
        : filteredUnlockedTests.reduce((sum, t) => sum + (getTestQuestionCount(t) || 20), 0);
      const lockedCount = starterModeActive
        ? 0
        : entry.lockedTests.reduce((sum, t) => sum + (getTestQuestionCount(t) || 20), 0);

      return {
        ...entry,
        chapters,
        filteredUnlockedTests,
        availableCount,
        lockedCount,
      };
    });
  }, [registry, hasLiveBlocks, examTests, hasPass, starterModeActive, selectedChaptersBySubject]);

  // Reset selections cleanly when switching exam or toggling starter bank
  useEffect(() => {
    setExpandedSubject(null);
    setSelectedChaptersBySubject({});
    const defaults = {};
    subjectCatalog.forEach((subj) => {
      if (subj.availableCount > 0) {
        defaults[subj.key] = Math.min(subj.availableCount, starterModeActive ? Math.min(4, subj.availableCount) : 10);
      } else {
        defaults[subj.key] = 0;
      }
    });
    setCountsBySubject(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExamId, starterModeActive, hasLiveBlocks]);

  // Clamp counts if chapter filter reduces availableCount
  const clampedCounts = useMemo(() => {
    const out = {};
    subjectCatalog.forEach((subj) => {
      const raw = Number(countsBySubject[subj.key]) || 0;
      out[subj.key] = Math.max(0, Math.min(subj.availableCount, raw));
    });
    return out;
  }, [subjectCatalog, countsBySubject]);

  const totalSelectedQuestions = useMemo(
    () => Object.values(clampedCounts).reduce((sum, n) => sum + n, 0),
    [clampedCounts]
  );

  const activeSubjectCount = useMemo(
    () => Object.values(clampedCounts).filter((n) => n > 0).length,
    [clampedCounts]
  );

  const totalAvailableQuestions = useMemo(
    () => subjectCatalog.reduce((sum, s) => sum + s.availableCount, 0),
    [subjectCatalog]
  );

  // Auto-suggest time (~1 min per Q, minimum 5 min) while autoPace is enabled
  useEffect(() => {
    if (!autoPace) return;
    if (totalSelectedQuestions > 0) {
      setDurationMins(Math.max(5, Math.min(180, totalSelectedQuestions)));
    }
  }, [totalSelectedQuestions, autoPace]);

  const setSubjectCount = (subjKey, maxAvail, nextVal) => {
    playTick();
    const clamped = Math.max(0, Math.min(maxAvail, Math.round(Number(nextVal) || 0)));
    setCountsBySubject((prev) => ({ ...prev, [subjKey]: clamped }));
  };

  const toggleChapterFilter = (subjKey, chKey) => {
    playTick();
    setSelectedChaptersBySubject((prev) => {
      const current = Array.isArray(prev[subjKey]) ? prev[subjKey] : [];
      const next = current.includes(chKey)
        ? current.filter((k) => k !== chKey)
        : [...current, chKey];
      return { ...prev, [subjKey]: next };
    });
  };

  const handleResetAll = () => {
    playSoftTap();
    const cleared = {};
    subjectCatalog.forEach((s) => { cleared[s.key] = 0; });
    setCountsBySubject(cleared);
    setSelectedChaptersBySubject({});
  };

  const handleAutoBalance = () => {
    playChime();
    const next = {};
    subjectCatalog.forEach((s) => {
      next[s.key] = s.availableCount > 0 ? Math.min(s.availableCount, Math.max(5, Math.min(10, s.availableCount))) : 0;
    });
    setCountsBySubject(next);
  };

  const examMarking = useMemo(() => {
    // One paper's marking per test: follow the paper with the most selected questions.
    const main = subjectCatalog.reduce((best, x) => ((clampedCounts[x.key] || 0) > (clampedCounts[best?.key] || 0) ? x : best), null);
    const scheme = activeExam?.marking || getMarkingScheme(selectedExamId, null, main?.name);
    const positive = Number(scheme?.correct ?? scheme?.positive ?? 1) || 1;
    const negative = useOfficialNegative ? Number(scheme?.wrong ?? scheme?.negative ?? 0) || 0 : 0;
    return { positive, negative };
  }, [activeExam, selectedExamId, useOfficialNegative, subjectCatalog, clampedCounts]);

  const handleGenerateAndStart = async () => {
    if (building) return;
    if (totalSelectedQuestions <= 0) {
      showToast?.('Select at least 1 question from any subject first.', 'info');
      return;
    }

    setBuilding(true);
    playChime();
    try {
      const assembled = [];
      const pickedSubjectNames = [];
      const sourceByQuestionKey = new Map();
      const sourceTests = new Map();

      if (starterModeActive) {
        subjectCatalog.forEach((subj) => {
          const want = clampedCounts[subj.key] || 0;
          if (want <= 0) return;
          pickedSubjectNames.push(subj.name);
          const pool = shuffleArray(subj.starterQuestions);
          pool.slice(0, want).forEach((q, idx) => {
            assembled.push({
              ...q,
              id: `ct-${subj.key}-${q.id || idx}-${idx}`,
              subject: subj.name,
              chapter: q.chapter || 'Starter Block',
            });
          });
        });
      } else {
        // Pull questions automatically from published Chapter Blocks JSON (zero extra upload needed!)
        const activeSubjs = subjectCatalog.filter((s) => (clampedCounts[s.key] || 0) > 0);
        const testIdsToFetch = [];
        const testLookup = new Map();

        activeSubjs.forEach((subj) => {
          subj.filteredUnlockedTests.forEach((t) => {
            testLookup.set(t.id, t);
            if (!Array.isArray(t.questions) || t.questions.length === 0) {
              testIdsToFetch.push(t);
            }
          });
        });

        // Fetch required Chapter Block payloads concurrently (IndexedDB cached first, Supabase test_payloads fallback)
        const fetchedMap = new Map();
        if (testIdsToFetch.length > 0) {
          const results = await Promise.all(
            testIdsToFetch.map(async (t) => {
              // 12s cap per paper: one hung network call must not stall the build.
              const qs = await Promise.race([
                dbService.fetchTestQuestions(t.id, t.version ?? 'latest', null, cacheScope, t),
                new Promise((resolve) => { window.setTimeout(() => resolve(null), 12000); }),
              ]);
              return { id: t.id, qs: Array.isArray(qs) ? qs : [] };
            })
          );
          results.forEach(({ id, qs }) => fetchedMap.set(id, qs));
        }

        // Sample requested question counts cleanly per subject across selected Chapter Blocks
        activeSubjs.forEach((subj) => {
          const want = clampedCounts[subj.key] || 0;
          if (want <= 0) return;
          const seenPromptKeys = new Set();
          const subjectPool = [];

          subj.filteredUnlockedTests.forEach((t) => {
            const rawQs = Array.isArray(t.questions) && t.questions.length > 0
              ? t.questions
              : (fetchedMap.get(t.id) || []);
            rawQs.forEach((q, idx) => {
              const sourceTestId = String(t.id ?? '').trim();
              const sourceQuestionId = String(q?.id ?? '').trim();
              // Database-backed drills need the original row/question identity;
              // never invent an id that the verified completion RPC cannot find.
              if (!sourceTestId || !sourceQuestionId) return;
              const promptKey = typeof q?.question === 'string'
                ? q.question.trim().toLowerCase()
                : String(q?.question?.en || q?.text?.en || q?.id || `${t.id}-${idx}`).trim().toLowerCase();
              if (seenPromptKeys.has(promptKey)) return;
              seenPromptKeys.add(promptKey);
              const sourceKey = `${sourceTestId}__${sourceQuestionId}`;
              if (sourceByQuestionKey.has(sourceKey)) return;
              sourceByQuestionKey.set(sourceKey, t);
              subjectPool.push({
                ...q,
                id: sourceKey,
                sourceKey,
                sourceTestId,
                sourceQuestionId,
                subject: subj.name,
                chapter: t.chapter || t.topic || q.chapter || '',
              });
            });
          });

          const chosen = shuffleArray(subjectPool).slice(0, want);
          if (chosen.length > 0) {
            chosen.forEach((question) => {
              const source = sourceByQuestionKey.get(question.sourceKey);
              if (source) sourceTests.set(source.id, source);
            });
            pickedSubjectNames.push(subj.name);
            assembled.push(...chosen);
          }
        });
      }

      if (assembled.length === 0) {
        showToast?.('Could not load questions from Chapter-Wise Mocks. Check connection and retry.', 'error');
        return;
      }

      const finalQuestions = shuffleAll ? shuffleArray(assembled) : assembled;
      // The local starter bank is explicitly free. A database-backed custom
      // test is free only when every selected source row is explicitly free;
      // a Pass-only source must re-lock this synthetic session on expiry.
      const allSourcesFree = starterModeActive || (
        sourceTests.size > 0 && [...sourceTests.values()].every((source) => isFreeTest(source))
      );
      const examShort = activeExam?.shortName || activeExam?.name || 'Custom';
      const subjectTag = pickedSubjectNames.length <= 2
        ? pickedSubjectNames.join(' + ')
        : `${pickedSubjectNames.length} Subjects`;

      const syntheticTest = {
        id: `custom-${selectedExamId}-${Date.now()}`,
        isCustomTest: true,
        isSynthetic: true,
        // The bundled starter bank has no database source payload. Mark it
        // explicitly so only this local practice drill can bypass source
        // verification; database-backed drills always require the verified RPC.
        starterBank: starterModeActive === true,
        localOnly: starterModeActive === true,
        is_published: true,
        is_free: allSourcesFree,
        // Keep only metadata, never duplicate paid question bodies. Start/resume
        // revalidates these source rows so a later flag flip re-locks the drill.
        source_tests: starterModeActive ? [] : [...sourceTests.values()].map((source) => ({
          id: source.id,
          exam_id: source.exam_id,
          is_free: source.is_free,
          is_published: source.is_published === true,
          version: source.version ?? 1,
        })),
        exam_id: selectedExamId,
        category: 'Custom',
        title: `Custom Test · ${examShort} (${subjectTag})`,
        subject: pickedSubjectNames.length === 1 ? pickedSubjectNames[0] : 'Mixed',
        topic: subjectTag,
        duration_minutes: durationMins,
        duration_mins: durationMins,
        total_questions: finalQuestions.length,
        questionCount: finalQuestions.length,
        marks_positive: examMarking.positive,
        marks_negative: examMarking.negative,
        positive_marks: examMarking.positive,
        negative_marks: examMarking.negative,
        questions: finalQuestions,
      };

      onLaunchCustomTest?.(syntheticTest, mode);
    } catch (err) {
      logger.error('CustomTest build failed', err);
      showToast?.('Unable to assemble custom test right now. Please try again.', 'error');
    } finally {
      setBuilding(false);
    }
  };

  const otherExamsWithBlocks = useMemo(
    () => liveExams.filter((ex) => ex.id !== selectedExamId && (examLiveCounts[ex.id] || 0) > 0),
    [liveExams, selectedExamId, examLiveCounts]
  );

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="max-w-3xl mx-auto space-y-5 pb-10"
      aria-label="Custom Test Studio"
    >
      {/* Top Bar */}
      <m.div variants={BENTO_ITEM} className="flex items-center justify-between gap-2">
        <m.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => { playTick(); onBack?.(); }}
          className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <ChevronLeft size={15} />
          <span>Back</span>
        </m.button>

        <span className="rk-pill-gold px-3 py-1.5 rounded-full rk-micro font-mono-num uppercase inline-flex items-center gap-1.5">
          <SlidersHorizontal size={11} /> Self-Made Mock
        </span>
      </m.div>

      {/* Editorial Obsidian Studio Header */}
      <m.section
        variants={BENTO_ITEM}
        className="rounded-[26px] p-5 sm:p-6 border relative overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #090E1C 0%, #131E3A 58%, #070B14 100%)',
          borderColor: 'rgba(230, 190, 115, 0.38)',
          color: '#FAF8F4',
          boxShadow: '0 22px 48px -18px rgba(5, 8, 18, 0.65)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(230,190,115,0.20) 0%, transparent 72%)' }}
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rk-micro font-mono-num uppercase text-[#FAEAAC]">
              <Layers size={12} /> Auto-Synced From Chapter-Wise Mocks
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              Custom Test Studio
            </h1>
            <p className="text-xs sm:text-[13px] text-[#C4CFE4] max-w-lg leading-relaxed">
              Pick subjects, set exact question counts, choose your own timer — questions transfer automatically from published chapter-wise mocks.
            </p>
          </div>

          {/* Live Builder Tally Pill */}
          <div
            className="rounded-[18px] px-4 py-3 border shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              borderColor: 'rgba(230, 190, 115, 0.34)',
            }}
          >
            <div className="text-left sm:text-right">
              <p className="rk-micro font-mono-num uppercase text-[#9BA8C2]">
                Your Paper
              </p>
              <p className="font-mono-num text-xl sm:text-2xl font-black text-[#FAEAAC] leading-none mt-1">
                {totalSelectedQuestions} <span className="text-xs font-bold text-white/80">Qs</span>
              </p>
            </div>
            <p className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[#93C5FD]">
              {durationMins} min · {activeSubjectCount} subj
            </p>
          </div>
        </div>
      </m.section>

      {/* Step 1: Select Exam */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="rk-kicker">Step 1 · Exam Pool</p>
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">
              Choose Exam Bank
            </h2>
          </div>
          <span className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[var(--rk-muted)]">
            {hasLiveBlocks
              ? `${totalAvailableQuestions} live Qs ready`
              : starterModeActive
              ? `${totalAvailableQuestions} starter Qs active`
              : '0 blocks uploaded'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {liveExams.map((ex) => {
            const active = ex.id === selectedExamId;
            const liveCount = examLiveCounts[ex.id] || 0;
            return (
              <m.button
                key={ex.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => { playTick(); setSelectedExamId(ex.id); }}
                className="min-h-[44px] px-3.5 py-2 rounded-full text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all"
                style={
                  active
                    ? {
                        background: isDark
                          ? 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)'
                          : 'linear-gradient(135deg, #0D1424 0%, #1B2C52 100%)',
                        borderColor: isDark ? '#E6BE73' : '#0D1424',
                        color: isDark ? '#07090F' : '#FFFFFF',
                      }
                    : {
                        backgroundColor: 'var(--rk-surface-2)',
                        borderColor: 'var(--rk-border-strong)',
                        color: 'var(--rk-ink)',
                      }
                }
              >
                <span>{ex.shortName || ex.name}</span>
                {liveCount > 0 && (
                  <span className="text-[var(--rk-type-xs)] font-mono-num opacity-80">({liveCount})</span>
                )}
              </m.button>
            );
          })}
        </div>

        {/* Honest Empty Catalog Callout + Optional Starter Practice Bank Switch */}
        {!hasLiveBlocks && (
          <div
            className="rounded-[18px] p-3.5 sm:p-4 border space-y-2.5"
            style={{
              backgroundColor: isDark ? 'rgba(230,190,115,0.08)' : 'rgba(13,20,36,0.04)',
              borderColor: isDark ? 'rgba(230,190,115,0.28)' : 'rgba(13,20,36,0.12)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-extrabold text-[var(--rk-ink)] flex items-center gap-1.5">
                  <Sparkles size={13} className="text-[var(--rk-gold-ink)] shrink-0" />
                  <span>
                    {starterModeActive
                      ? `Starter Practice Bank active for ${activeExam?.name}`
                      : `No chapter-wise mocks published for ${activeExam?.name} yet`}
                  </span>
                </p>
                <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] leading-relaxed">
                  {starterModeActive
                    ? 'As soon as chapter-wise mocks are published in Admin Studio, Custom Test pulls straight from them automatically.'
                    : 'Questions transfer automatically once chapter-wise mocks are uploaded — or try our built-in Starter Practice Bank right now.'}
                </p>
              </div>
              <m.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => { playChime(); setUseStarterBank((v) => !v); }}
                className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-extrabold shrink-0 border transition-all ${
                  starterModeActive ? 'rk-pill-gold' : 'rk-btn-primary'
                }`}
              >
                {starterModeActive ? 'Starter Bank ON ✓' : 'Try Starter Bank'}
              </m.button>
            </div>

            {otherExamsWithBlocks.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--rk-border)]">
                <span className="text-[var(--rk-type-xs)] font-bold text-[var(--rk-muted)]">Published blocks available in:</span>
                {otherExamsWithBlocks.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => { playTick(); setSelectedExamId(ex.id); }}
                    className="rk-pill-accent min-h-[44px] px-3 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center"
                  >
                    {ex.name} ({examLiveCounts[ex.id]} Qs)
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </m.section>

      {/* Step 2: Subject-Wise Question Allocator */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="rk-kicker">Step 2 · Subject &amp; Questions</p>
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">
              Add Subject-Wise Question Counts
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {totalAvailableQuestions > 0 && (
              <button
                type="button"
                onClick={handleAutoBalance}
                className="rk-btn-secondary min-h-[44px] px-3 py-2 rounded-full text-xs font-extrabold"
              >
                Auto-fill
              </button>
            )}
            {totalSelectedQuestions > 0 && (
              <button
                type="button"
                onClick={handleResetAll}
                className="rk-btn-secondary min-h-[44px] px-3 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1"
              >
                <RotateCcw size={11} /> Clear
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {subjectCatalog.map((subj) => {
            const count = clampedCounts[subj.key] || 0;
            const avail = subj.availableCount;
            const isExpanded = expandedSubject === subj.key;
            const selectedChs = selectedChaptersBySubject[subj.key] || [];
            const subjectLabel = localizeSubject(subj.name, contentLang);

            return (
              <div
                key={subj.key}
                className="rounded-[18px] p-3.5 border transition-all"
                style={{
                  backgroundColor: count > 0
                    ? (isDark ? 'rgba(230,190,115,0.06)' : 'rgba(13,20,36,0.03)')
                    : 'var(--rk-surface-2)',
                  borderColor: count > 0
                    ? (isDark ? 'rgba(230,190,115,0.38)' : 'rgba(37,87,245,0.28)')
                    : 'var(--rk-border)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`font-display text-sm font-extrabold text-[var(--rk-ink)] truncate ${contentLang === 'hi' ? 'font-hi' : ''}`}>
                        {subjectLabel}
                      </p>
                      <span className="text-[var(--rk-type-xs)] font-mono-num font-bold px-2 py-0.5 rounded-full bg-[var(--rk-surface-1)] border border-[var(--rk-border)] text-[var(--rk-muted)]">
                        {avail} Qs ready
                      </span>
                      {subj.lockedCount > 0 && !hasPass && (
                        <button
                          type="button"
                          onClick={() => { playChime(); onOpenPass?.(); }}
                          className="rk-pill-gold min-h-[44px] min-w-[44px] text-[var(--rk-type-xs)] font-mono-num font-extrabold px-2 py-0.5 rounded-full inline-flex items-center justify-center gap-1"
                        >
                          <Lock size={9} /> +{subj.lockedCount} Pro
                        </button>
                      )}
                    </div>
                    {subj.chapters.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { playTick(); setExpandedSubject(isExpanded ? null : subj.key); }}
                        className="mt-1 min-h-[44px] text-xs font-bold text-[var(--rk-accent)] inline-flex items-center gap-1 hover:underline"
                      >
                        <BookOpen size={11} />
                        <span>
                          {selectedChs.length > 0
                            ? `${selectedChs.length} chapter${selectedChs.length > 1 ? 's' : ''} filtered`
                            : `All ${subj.chapters.length} chapter-wise mock${subj.chapters.length > 1 ? 's' : ''}`}
                        </span>
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    )}
                  </div>

                  {/* Stepper Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={avail === 0 || count <= 0}
                      aria-label={`Decrease ${subj.name} questions`}
                      onClick={() => setSubjectCount(subj.key, avail, count - (count > 5 ? 5 : 1))}
                      className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center disabled:opacity-35"
                    >
                      <Minus size={13} />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={avail}
                      aria-label={`${subj.name} question count`}
                      disabled={avail === 0}
                      value={count}
                      onChange={(e) => setSubjectCount(subj.key, avail, e.target.value)}
                      className="w-14 h-11 text-center rounded-[10px] font-mono-num text-sm font-black bg-[var(--rk-surface-1)] border border-[var(--rk-border-strong)] text-[var(--rk-ink)] outline-none focus:border-[var(--rk-accent)] disabled:opacity-45"
                    />
                    <button
                      type="button"
                      disabled={avail === 0 || count >= avail}
                      aria-label={`Increase ${subj.name} questions`}
                      onClick={() => setSubjectCount(subj.key, avail, count + (avail - count >= 5 ? 5 : 1))}
                      className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center disabled:opacity-35"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                {/* Quick Count Presets */}
                {avail > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-[var(--rk-border)]/70">
                    {COUNT_PRESETS.filter((p) => p <= avail).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSubjectCount(subj.key, avail, preset)}
                        className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold border transition-colors ${
                          count === preset
                            ? 'rk-pill-accent border-[var(--rk-accent)]'
                            : 'bg-[var(--rk-surface-1)] border-[var(--rk-border)] text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
                        }`}
                      >
                        {preset === 0 ? 'Skip' : `${preset} Qs`}
                      </button>
                    ))}
                    {!COUNT_PRESETS.includes(avail) && (
                      <button
                        type="button"
                        onClick={() => setSubjectCount(subj.key, avail, avail)}
                        className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold border transition-colors ${
                          count === avail
                            ? 'rk-pill-gold'
                            : 'bg-[var(--rk-surface-1)] border-[var(--rk-border)] text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
                        }`}
                      >
                        Max ({avail})
                      </button>
                    )}
                  </div>
                )}

                {/* Expandable Chapter Filter Chips */}
                <AnimatePresence>
                  {isExpanded && subj.chapters.length > 0 && (
                    <m.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-2.5 mt-2.5 border-t border-[var(--rk-border)] flex flex-wrap gap-1.5">
                        {subj.chapters.map((ch) => {
                          const picked = selectedChs.includes(ch.key);
                          return (
                            <button
                              key={ch.key}
                              type="button"
                              onClick={() => toggleChapterFilter(subj.key, ch.key)}
                              className={`min-h-[44px] min-w-[44px] px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-bold border inline-flex items-center justify-center gap-1 transition-colors ${
                                picked
                                  ? 'rk-pill-accent border-[var(--rk-accent)]'
                                  : 'bg-[var(--rk-surface-1)] border-[var(--rk-border)] text-[var(--rk-muted)]'
                              }`}
                            >
                              {picked && <Check size={10} />}
                              <span className={contentLang === 'hi' ? 'font-hi' : ''}>
                                {localizeChapter(ch.name, contentLang)}
                              </span>
                              <span className="font-mono-num opacity-70">({ch.questionCount})</span>
                            </button>
                          );
                        })}
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </m.section>

      {/* Step 3: Custom Timer & Rules */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="rk-kicker">Step 3 · Timer &amp; Exam Rules</p>
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">
              Set Your Time Limit
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock size={14} className="text-[var(--rk-gold-ink)]" />
            <span className="font-mono-num text-base font-black text-[var(--rk-ink)]">
              {durationMins} min
            </span>
          </div>
        </div>

        {/* Preset Duration Pills + Custom Stepper */}
        <div className="flex flex-wrap items-center gap-2">
          {TIME_PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => {
                playTick();
                setAutoPace(false);
                setDurationMins(mins);
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-mono-num font-extrabold border transition-colors ${
                durationMins === mins
                  ? 'rk-pill-accent border-[var(--rk-accent)]'
                  : 'bg-[var(--rk-surface-2)] border-[var(--rk-border)] text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
              }`}
            >
              {mins}m
            </button>
          ))}

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease duration by 5 minutes"
              onClick={() => {
                playTick();
                setAutoPace(false);
                setDurationMins((mVal) => Math.max(5, mVal - 5));
              }}
              className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"
            >
              <Minus size={13} />
            </button>
            <input
              type="number"
              min={1}
              max={180}
              aria-label="Custom duration in minutes"
              value={durationMins}
              onChange={(e) => {
                setAutoPace(false);
                setDurationMins(Math.max(1, Math.min(180, Number(e.target.value) || 1)));
              }}
              className="w-16 h-11 text-center rounded-[10px] font-mono-num text-sm font-black bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)] text-[var(--rk-ink)] outline-none focus:border-[var(--rk-accent)]"
            />
            <button
              type="button"
              aria-label="Increase duration by 5 minutes"
              onClick={() => {
                playTick();
                setAutoPace(false);
                setDurationMins((mVal) => Math.min(180, mVal + 5));
              }}
              className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        {/* Mode & Marking Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--rk-border)]">
          <button
            type="button"
            onClick={() => { playTick(); setMode((v) => (v === 'timed' ? 'practice' : 'timed')); }}
            className="min-h-[44px] p-3 rounded-[14px] rk-surface-sunken flex items-center justify-between gap-2 text-left"
          >
            <div>
              <p className="text-[var(--rk-type-xs)] font-extrabold text-[var(--rk-ink)]">
                {mode === 'timed' ? 'Timed CBT' : 'Practice Mode'}
              </p>
              <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)]">
                {mode === 'timed' ? 'Real exam clock' : 'Instant answers'}
              </p>
            </div>
            <span className="rk-pill-accent px-2 py-0.5 rounded-full rk-micro font-mono-num uppercase">
              {mode}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { playTick(); setShuffleAll((v) => !v); }}
            className="min-h-[44px] p-3 rounded-[14px] rk-surface-sunken flex items-center justify-between gap-2 text-left"
          >
            <div>
              <p className="text-[var(--rk-type-xs)] font-extrabold text-[var(--rk-ink)]">Shuffle Order</p>
              <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)]">Mix across chapters</p>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold ${shuffleAll ? 'pill-mint' : 'rk-pill-neutral'}`}>
              <Shuffle size={10} className="inline mr-0.5" />{shuffleAll ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { playTick(); setUseOfficialNegative((v) => !v); }}
            className="min-h-[44px] p-3 rounded-[14px] rk-surface-sunken flex items-center justify-between gap-2 text-left"
          >
            <div>
              <p className="text-[var(--rk-type-xs)] font-extrabold text-[var(--rk-ink)]">Marking</p>
              <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)]">
                +{examMarking.positive} / {examMarking.negative > 0 ? `−${examMarking.negative}` : 'No neg'}
              </p>
            </div>
            <span className="rk-pill-gold px-2 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold">
              <ShieldCheck size={10} className="inline mr-0.5" />{useOfficialNegative ? 'EXAM' : 'SAFE'}
            </span>
          </button>
        </div>
      </m.section>

      {/* Primary Launch Button */}
      <m.div variants={BENTO_ITEM} className="pt-1">
        <m.button
          type="button"
          disabled={building || totalSelectedQuestions <= 0}
          whileHover={{ scale: totalSelectedQuestions > 0 ? 1.01 : 1 }}
          whileTap={{ scale: totalSelectedQuestions > 0 ? 0.985 : 1 }}
          transition={ULTRA_SPRINGS.tap}
          onClick={handleGenerateAndStart}
          className="w-full min-h-[56px] px-6 rounded-[20px] font-display text-sm sm:text-[15px] font-extrabold flex items-center justify-center gap-2.5 border transition-all disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            background: totalSelectedQuestions > 0
              ? 'linear-gradient(135deg, #0D1424 0%, #19294E 55%, #0B1221 100%)'
              : 'var(--rk-surface-2)',
            borderColor: totalSelectedQuestions > 0 ? 'rgba(230, 190, 115, 0.55)' : 'var(--rk-border)',
            color: totalSelectedQuestions > 0 ? '#FAEAAC' : 'var(--rk-muted)',
            boxShadow: totalSelectedQuestions > 0 ? '0 18px 36px -14px rgba(7, 11, 22, 0.55)' : 'none',
          }}
        >
          {building ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              <span>Pulling questions from chapter-wise mocks…</span>
            </>
          ) : (
            <>
              <Play size={16} fill="currentColor" />
              <span>
                {totalSelectedQuestions > 0
                  ? `Start Custom Test · ${totalSelectedQuestions} Qs · ${durationMins} min`
                  : 'Select questions above to build your test'}
              </span>
            </>
          )}
        </m.button>
      </m.div>
    </m.div>
  );
}
