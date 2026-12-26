/**
 * Release stamp for the running bundle (set by `define` in vite.config.js).
 *
 * Shown in the "new version ready" pill so a student — or the owner debugging
 * "my redesign didn't show up" — can see exactly which build the phone is on.
 */
/* global __BUILD_STAMP__ */
export const BUILD_STAMP = typeof __BUILD_STAMP__ !== 'undefined' ? __BUILD_STAMP__ : 'dev build';
