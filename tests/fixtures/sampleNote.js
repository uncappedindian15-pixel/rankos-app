// One section with every field of content-engine/types/short-notes.md.
const t = (en, hi) => ({ en, hi });
export const sampleNote = {
  id: 'sample',
  exam_lens: t('Questions ask the **reason**.\nLearn reasons first.', 'प्रश्न **कारण** पूछते हैं।\nपहले कारण याद करें।'),
  summary: t('Myopia → **concave** lens.', 'निकट दृष्टि दोष → **अवतल** लेंस।'),
  sections: [{
    heading: t('Eye and its defects', 'आँख और उसके दोष'),
    evidence: 'official',
    core_concept: t('The **retina** is the screen of the eye.\nA normal eye sees clearly from 25 cm.', '**रेटिना** आँख का पर्दा है।\nसामान्य आँख 25 सेमी से साफ़ देखती है।'),
    table: {
      head: [t('Defect', 'दोष'), t('Problem', 'समस्या'), t('Remedy', 'उपाय')],
      rows: [
        [t('Myopia', 'मायोपिया'), t('far blurred; image **before** retina', 'दूर धुँधला; प्रतिबिंब रेटिना से **पहले**'), t('concave lens (−)', 'अवतल लेंस (−)')],
        [t('Hypermetropia', 'दूर दृष्टि दोष'), t('near blurred; image **behind** retina', 'पास धुँधला; प्रतिबिंब रेटिना के **पीछे**'), t('convex lens (+)', 'उत्तल लेंस (+)')],
        [t('Presbyopia', 'जरा दूरदृष्टिता'), t('old age; lens less flexible', 'बढ़ती उम्र; लेंस कम लचीला'), t('reading glasses or bifocal', 'पढ़ने का चश्मा या बाइफ़ोकल')],
      ],
    },
    formulas: ['P = 1/f', t('f must be in **metres**', 'f **मीटर** में हो')],
    example: { q: t('Far point is 50 cm. Which lens?', 'दूर बिंदु 50 सेमी है। कौन-सा लेंस?'), a: t('f = −0.5 m\nP = **−2 D**', 'f = −0.5 मी\nP = **−2 D**') },
    short_trick: t('**M**yopia → **M**inus lens.', '**M**yopia → **M**inus (ऋण) लेंस।'),
    exam_trap: t('Near-sighted: near is **clear**.', 'निकट दृष्टि दोष में पास **साफ़** दिखता है।'),
  }],
  quick_check: [{ q: t('Which lens for hypermetropia?', 'दूर दृष्टि दोष के लिए कौन-सा लेंस?'), a: t('Convex (+).', 'उत्तल (+)।') }],
};
