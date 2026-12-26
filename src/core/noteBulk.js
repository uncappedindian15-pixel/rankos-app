import { isContentFree } from './pass.js';

/** Stable identity for an explicit admin access override, never a list index. */
export function noteAccessOverrideKey(note) {
  const key = String(note?.id || note?.slug || note?.chapter_slug || '').trim();
  if (key) return key;
  // A composite fallback is useful for local/imported rows, but it is still
  // stable metadata—not an array position. Callers must suppress duplicate keys.
  const identity = [note?.exam_id, note?.subject, note?.chapter_number, note?.chapter];
  if (identity.every((value) => value === undefined || value === null || value === '')) return null;
  return `note:${JSON.stringify(identity)}`;
}

export function applyNoteAccessOverrides(notes, overrides = {}) {
  const keyCounts = new Map();
  (Array.isArray(notes) ? notes : []).forEach((note) => {
    const key = noteAccessOverrideKey(note);
    if (key) keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
  });
  return (Array.isArray(notes) ? notes : []).map((note) => {
    const key = noteAccessOverrideKey(note);
    const inferred = isContentFree(note, { contentType: 'note' });
    // Duplicate identities cannot safely represent two independent overrides.
    // Leave their normal/free-default decision untouched instead of applying
    // one checkbox to multiple rows after a reorder or import merge.
    const isOverride = Boolean(key && keyCounts.get(key) === 1 && Object.prototype.hasOwnProperty.call(overrides, key));
    const override = isOverride ? overrides[key] : undefined;
    // Only an actual boolean is a valid admin override. In particular, a
    // string such as "true" cannot promote a note to free content.
    const isFree = isOverride ? override === true : inferred;
    const normalizedNote = { ...note };
    delete normalizedNote.isFree;
    return {
      ...normalizedNote,
      content_type: 'note',
      is_free: isFree,
      is_free_override: isOverride && typeof override === 'boolean',
    };
  });
}
