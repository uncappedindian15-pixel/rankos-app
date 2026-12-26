import { getMockType, isSubjectWisePyq } from './examHelpers.js';
import { subscriptionState } from './pass.js';

/** Full regular mocks are identified by metadata, not by title or array position. */
export function isFullSyllabusMock(test) {
  if (!test || test.category !== 'Mock') return false;
  if (test.content_type === 'mock_full' || test.mock_type === 'full') return true;
  // A chapter block remains a drill even if a malformed row has an unusual
  // question count. Only legacy rows without content_type use getMockType.
  if (['block', 'pyq_full', 'pyq_subject'].includes(test.content_type)) return false;
  return getMockType(test) === 'full';
}

/** Full PYQs are a separate category; subject-wise PYQs are drills, not full papers. */
export function isFullPyq(test) {
  if (!test || test.category !== 'PYQ') return false;
  if (test.content_type === 'pyq_full') return true;
  if (['block', 'pyq_subject', 'mock_full'].includes(test.content_type)) return false;
  return !isSubjectWisePyq(test);
}

/** Chapter/sectional drills, including explicitly free exception rows. */
export function isChapterDrill(test) {
  if (!test || test.category !== 'Mock' || isFullSyllabusMock(test)) return false;
  if (test.content_type === 'block' || test.mock_type === 'chapter' || test.mock_type === 'sectional') return true;
  if (test.content_type) return false;
  const kind = getMockType(test);
  return kind === 'chapter' || kind === 'sectional';
}

/**
 * The database flag is authoritative. A missing flag is not evidence of free
 * access: live rows have a NOT NULL boolean flag, and inferring one from a
 * title, position, or a multi-row catalog could expose a paid paper.
 *
 * `isFree` is accepted only as an explicit frontend alias for callers that
 * already normalized a database row. Derived `accessFree` values are ignored.
 */
export function isFreeTest(test) {
  if (!test || test.is_published !== true) return false;
  if (typeof test.is_free === 'boolean') return test.is_free;
  if (test.is_free === undefined && typeof test.isFree === 'boolean') return test.isFree;
  return false;
}

export function hasActiveTestPass(subscription, nowMs = Date.now()) {
  return subscriptionState(subscription, nowMs).status === 'active';
}

export function isSyntheticTest(test) {
  if (!test || typeof test !== 'object') return false;
  return test.isCustomTest === true
    || test.isSynthetic === true
    || /^(custom-|weak-drill-|mistakes-practice)/.test(String(test.id || ''));
}

export function canStartTest(test, {
  hasPass = false,
  isOwner = false,
  publishedTests = null,
} = {}) {
  if (!test || test.is_published !== true) return false;
  const synthetic = isSyntheticTest(test);
  let syntheticSourcesFree = true;
  if (synthetic && Array.isArray(test.source_tests)) {
    // A synthetic drill inherits access from the actual source rows, not just
    // the free/paid value computed when it was built. Missing current metadata
    // fails closed; an active Pass/owner can still open a known paid source.
    if (!Array.isArray(publishedTests)) return false;
    for (const source of test.source_tests) {
      const currentSource = publishedTests.find((row) => row?.id === source?.id);
      if (!currentSource || currentSource.is_published !== true) return false;
      if (!hasPass && !isOwner && !isFreeTest(currentSource)) syntheticSourcesFree = false;
    }
  }
  let accessRow = test;
  if (!synthetic && Array.isArray(publishedTests)) {
    // A stale in-memory row is not enough to reopen a paper. Use the current
    // catalog row for both its publication and explicit free flag.
    const currentRow = publishedTests.find((row) => row?.id === test.id);
    if (!currentRow || currentRow.is_published !== true) return false;
    accessRow = currentRow;
  }
  if (accessRow.is_published !== true) return false;
  if (hasPass || isOwner) return true;
  if (synthetic && Array.isArray(test.source_tests) && test.source_tests.length > 0) {
    // The source rows are the current authority. A drill built while paid can
    // open if every source is now explicitly free; a stale free flag cannot
    // override a source that has since become paid.
    return syntheticSourcesFree;
  }
  return isFreeTest(accessRow);
}

/** Actual counts for the current exam. Missing/free PYQ states stay explicit. */
export function getFreeMockSummary(tests, examId = null, paperId = null) {
  const examTests = (Array.isArray(tests) ? tests : []).filter((test) => (
    test?.is_published === true
    && (!examId || test?.exam_id === examId)
    && (!paperId || test?.paper === paperId)
  ));
  const mocks = examTests.filter(isFullSyllabusMock);
  const pyqs = examTests.filter(isFullPyq);
  const drills = examTests.filter(isChapterDrill);
  const freeMocks = mocks.filter(isFreeTest);
  const freePyqs = pyqs.filter(isFreeTest);
  const freeDrills = drills.filter(isFreeTest);
  return {
    freeMocks: freeMocks.length,
    remainingMocks: mocks.length - freeMocks.length,
    freePyqs: freePyqs.length,
    remainingPyqs: pyqs.length - freePyqs.length,
    freeDrills: freeDrills.length,
    lockedDrills: drills.length - freeDrills.length,
    hasFullPyq: pyqs.length > 0,
    // True when there is no free full PYQ, including a paid-only or empty tab.
    missingFreePyq: freePyqs.length === 0,
  };
}
