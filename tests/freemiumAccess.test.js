import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canStartTest,
  getFreeMockSummary,
  hasActiveTestPass,
  isFreeTest,
} from '../src/core/testAccess.js';

const NOW = Date.parse('2026-12-26T12:00:00Z');
const mock1 = { id: 'mock-1', exam_id: 'afcat', paper: 'afcat', category: 'Mock', content_type: 'mock_full', title: 'Full Mock 1', is_free: true, is_published: true };
const mock2 = { id: 'mock-2', exam_id: 'afcat', paper: 'afcat', category: 'Mock', content_type: 'mock_full', title: 'Full Mock 2', is_free: false, is_published: true };
const pyq = { id: 'pyq-1', exam_id: 'afcat', paper: 'afcat', category: 'PYQ', content_type: 'pyq_full', title: 'Paper 1', is_free: true, is_published: true };
const drill = { id: 'drill-1', exam_id: 'afcat', paper: 'afcat', category: 'Mock', content_type: 'block', title: 'Chapter 1 Set 1', is_free: false, is_published: true };

test('explicit is_free flags control free and locked tests', () => {
  assert.equal(isFreeTest(mock1), true);
  assert.equal(isFreeTest(mock2), false);
  assert.equal(canStartTest(mock2), false);
  assert.equal(canStartTest(mock2, { hasPass: true }), true);
  assert.equal(canStartTest(drill), false);
  assert.equal(isFreeTest({ ...mock2, is_free: false, isFree: true }), false);
});

test('missing or derived flags never invent free access', () => {
  const first = { ...mock1, id: 'legacy-a', title: 'Full Mock A', is_free: undefined };
  const second = { ...mock1, id: 'legacy-b', title: 'Full Mock B', is_free: undefined };
  assert.equal(isFreeTest(first, [second, first]), false);
  assert.equal(isFreeTest(second, [second, first]), false);
  assert.equal(isFreeTest(first), false);
  assert.equal(isFreeTest({ ...first, accessFree: true }), false);
  assert.equal(isFreeTest({ ...drill, is_free: null }), false);
  assert.equal(isFreeTest({ ...mock2, is_free: null, isFree: true }), false);
  assert.equal(isFreeTest({ ...mock2, is_free: undefined, isFree: true }), true);
});

test('current catalog rows gate papers while synthetic free drills stay resumable', () => {
  const staleFreeRow = { ...mock1, is_free: true };
  assert.equal(canStartTest(staleFreeRow, { publishedTests: [] }), false);
  assert.equal(canStartTest(staleFreeRow, {
    publishedTests: [{ ...mock1, is_free: false }],
  }), false);
  assert.equal(canStartTest(staleFreeRow, {
    publishedTests: [{ ...mock1, is_free: true }],
  }), true);
  assert.equal(canStartTest({ ...mock2, is_free: false }, {
    hasPass: true,
    publishedTests: [mock2],
  }), true);

  const freeCustom = { id: 'custom-afcat-1', isCustomTest: true, is_free: true, is_published: true };
  const paidCustom = { id: 'custom-afcat-2', isCustomTest: true, is_free: false, is_published: true };
  assert.equal(canStartTest(freeCustom, { publishedTests: [] }), true);
  assert.equal(canStartTest(paidCustom, { publishedTests: [] }), false);
  assert.equal(canStartTest(paidCustom, { publishedTests: [], hasPass: true }), true);
});

test('synthetic drills revalidate their contributing source rows', () => {
  const source = { id: 'source-1', is_free: true, is_published: true };
  const drill = {
    id: 'weak-drill-1',
    is_published: true,
    is_free: true,
    source_tests: [{ id: source.id, is_free: true, is_published: true }],
  };
  assert.equal(canStartTest(drill, { publishedTests: [source] }), true);
  assert.equal(canStartTest(drill, { publishedTests: [{ ...source, is_free: false }] }), false);
  assert.equal(canStartTest(drill, { publishedTests: [] }), false);
  assert.equal(canStartTest(drill, { publishedTests: [{ ...source, is_free: false }], hasPass: true }), true);

  const paidDrill = {
    ...drill,
    is_free: false,
    source_tests: [{ ...source, is_free: false }],
  };
  assert.equal(canStartTest(paidDrill, { publishedTests: [source] }), true);
  assert.equal(canStartTest(paidDrill, { publishedTests: [{ ...source, is_free: false }] }), false);
});

test('Pass requires a real unexpired active subscription', () => {
  assert.equal(hasActiveTestPass({ status: 'active', ends_at: '2027-01-01T00:00:00Z' }, NOW), true);
  assert.equal(hasActiveTestPass({ status: 'active', ends_at: '2026-01-01T00:00:00Z' }, NOW), false);
  assert.equal(hasActiveTestPass({ status: 'revoked', ends_at: '2027-01-01T00:00:00Z' }, NOW), false);
  assert.equal(hasActiveTestPass({ status: 'pending', ends_at: '2027-01-01T00:00:00Z' }, NOW), false);
  assert.equal(hasActiveTestPass({ status: 'active', ends_at: '2027-01-01T00:00:00Z' }, NOW), true);
});

test('summary reports actual free/remaining counts and missing free PYQs', () => {
  const summary = getFreeMockSummary([mock1, mock2, pyq, drill], 'afcat');
  assert.deepEqual(summary, {
    freeMocks: 1,
    remainingMocks: 1,
    freePyqs: 1,
    remainingPyqs: 0,
    freeDrills: 0,
    lockedDrills: 1,
    hasFullPyq: true,
    missingFreePyq: false,
  });
  assert.equal(getFreeMockSummary([mock1, mock2], 'afcat').missingFreePyq, true);
  assert.equal(getFreeMockSummary([mock1, { ...pyq, is_free: false }], 'afcat').missingFreePyq, true);
  assert.deepEqual(getFreeMockSummary([mock1], 'upsc-nda'), {
    freeMocks: 0,
    remainingMocks: 0,
    freePyqs: 0,
    remainingPyqs: 0,
    freeDrills: 0,
    lockedDrills: 0,
    hasFullPyq: false,
    missingFreePyq: true,
  });
});

test('owner-approved ICG exception keeps the drill free without creating a PYQ', () => {
  const freeMock = { ...mock1, id: 'icg-mock-1', exam_id: 'icg-cgcat', title: 'ICG CGCAT Full Mock 1' };
  const paidModelPaper = { ...mock2, id: 'icg-model', exam_id: 'icg-cgcat', title: 'ICG CGCAT Official Model Paper', is_free: false };
  const freeDrill = { ...drill, id: 'icg-drill', exam_id: 'icg-cgcat', is_free: true };
  const summary = getFreeMockSummary([freeMock, paidModelPaper, freeDrill], 'icg-cgcat');
  assert.equal(summary.freeMocks, 1);
  assert.equal(summary.remainingMocks, 1);
  assert.equal(summary.freePyqs, 0);
  assert.equal(summary.freeDrills, 1);
  assert.equal(summary.missingFreePyq, true);
  assert.equal(summary.hasFullPyq, false);
  assert.equal(paidModelPaper.category, 'Mock');
});
