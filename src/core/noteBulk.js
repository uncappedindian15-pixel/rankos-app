import { isContentFree } from './pass.js';

export function applyNoteAccessOverrides(notes, overrides = {}) {
  return notes.map((note, index) => {
    const key = `${note.id || index}:${index}`;
    const inferred = isContentFree(note, { contentType: 'note' });
    const isOverride = Object.prototype.hasOwnProperty.call(overrides, key);
    const isFree = isOverride ? Boolean(overrides[key]) : (typeof note.is_free === 'boolean' ? note.is_free : inferred);
    return { ...note, content_type: 'note', is_free: isFree, is_free_override: isOverride };
  });
}
