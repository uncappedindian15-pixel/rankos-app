import { isContentFree } from './pass.js';

export function applyNoteAccessOverrides(notes, overrides = {}) {
  return notes.map((note, index) => {
    const key = `${note.id || index}:${index}`;
    const isOverride = Object.prototype.hasOwnProperty.call(overrides, key);
    // Without an explicit owner override, missing access metadata stays paid;
    // chapter position and legacy aliases cannot create a free note.
    const isFree = isOverride ? Boolean(overrides[key]) : isContentFree(note);
    return { ...note, content_type: 'note', is_free: isFree, is_free_override: isOverride };
  });
}
