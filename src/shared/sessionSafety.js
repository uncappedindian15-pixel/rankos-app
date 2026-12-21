// Session-safety helpers — plain JS so node --test can exercise the exact
// operations the render path performs with partial/empty auth + profile state.
// Every value that reaches .toLowerCase()/.trim()/.split() during login or
// hydration funnels through these first (guards against
// "Cannot read properties of undefined (reading 'toLowerCase')").

export function safeStr(value) {
  return typeof value === 'string' ? value : String(value ?? '');
}

export function safeLower(value) {
  return safeStr(value).toLowerCase();
}

/** Per-user map key (userVotes). Never throws — undefined email → ''. */
export function userVoteKey(user) {
  return safeLower(user?.email);
}

/**
 * Simulates the login → first render with partial/empty user, profile and
 * catalog state — the same reads components perform while hydrating:
 * vote-key lookup, owner check, exam-picker decision, catalog iteration.
 * Returns the derived values; any unsafe access throws and fails the test.
 */
export function simulatePartialSessionRender({
  user = null,
  profile = null,
  tests = [],
  userVotes = {}
} = {}) {
  const voteKey = userVoteKey(user);
  const votes = (userVotes && typeof userVotes === 'object' ? userVotes[voteKey] : null) || [];
  const emailDisplay = safeStr(user?.email) || 'Guest Mode';
  const ownerCheck = safeLower(user?.email) === 'pushpendrasinghnitharwal@gmail.com';
  // selected_exam null (or a raw snake_case row) → exam picker must show.
  const selectedExam = profile?.selectedExam ?? profile?.selected_exam ?? null;
  const hasSelectedExam = Boolean(selectedExam);
  const catalog = Array.isArray(tests) ? tests : [];
  const titles = catalog.map((t) => safeLower(t?.title));
  const subjects = catalog.map((t) => safeLower(t?.subject)).filter(Boolean);
  const voteLists = Array.isArray(votes) ? votes : [];
  return {
    voteKey,
    voteCount: voteLists.length,
    emailDisplay,
    ownerCheck,
    selectedExam,
    hasSelectedExam,
    testCount: catalog.length,
    titles,
    subjects
  };
}
