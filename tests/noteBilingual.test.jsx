import { describe, expect, it } from 'vitest';
import { validateNoteJson } from '../src/core/contentSchemas.js';
import { getBilingualText } from '../src/shared/content.jsx';

const t = (en, hi) => ({ en, hi });
const section = { heading: t('H', 'शीर्षक'), core_concept: t('C', 'विचार'), formulas: [], short_trick: t('S', 'ट्रिक'), exam_trap: t('T', 'जाल') };
const note = (sec) => JSON.stringify({
  id: 'n1', exam_id: 'icg-cgcat', subject: 'English', chapter: 'Idioms & Phrases', estimated_read_mins: 4, sections: [sec],
});

describe('bilingual short notes', () => {
  it('accepts { en, hi } fields and returns the chosen language', () => {
    const result = validateNoteJson(note(section), ['icg-cgcat']);
    expect(result.valid).toBe(true);
    expect(getBilingualText(result.data.sections[0].exam_trap, 'hi')).toBe('जाल');
  });

  it('rejects a heading with the Hindi side missing', () => {
    expect(validateNoteJson(note({ ...section, heading: t('H', '') }), ['icg-cgcat']).valid).toBe(false);
  });
});
