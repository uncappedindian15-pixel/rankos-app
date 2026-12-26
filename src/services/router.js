function safeDecodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function cleanPath(pathname = '/') {
  const value = String(pathname || '/').replace(/\/+/g, '/').replace(/\/+$/, '');
  return value || '/';
}

export function parseRankvoltRoute(pathname = '/', search = '') {
  const path = cleanPath(pathname);
  const params = new URLSearchParams(search || '');
  const segments = path.split('/').filter(Boolean).map(safeDecodeSegment);
  const mode = params.get('mode') === 'practice' ? 'practice' : 'timed';

  // Home views are intentionally shareable. The builder emits
  // `/home?view=custom-test`; accept both that URL and a clean `/custom-test`
  // URL so a reload never silently falls back to the dashboard.
  if (segments.length === 0 || (segments.length === 1 && segments[0] === 'home')) {
    const view = params.get('view');
    if (view === 'custom-test' || view === 'blitz') return { name: 'custom-test' };
    return { name: 'home' };
  }
  if (segments[0] === 'custom-test' && segments.length === 1) return { name: 'custom-test' };
  if (segments[0] === 'pass' && segments.length === 1) return { name: 'pass' };
  if (segments[0] === 'exams' && segments.length === 1) return { name: 'exams' };
  if (segments[0] === 'practice' && segments.length === 1) return { name: 'practice' };
  if (segments[0] === 'insights' && segments.length === 1) return { name: 'insights' };
  if (segments[0] === 'revise' && segments.length === 1) return { name: 'revise' };
  if (segments[0] === 'leaderboard' && segments.length === 1) return { name: 'leaderboard' };
  if (segments[0] === 'partner' && segments.length === 1) return { name: 'partner' };
  if (segments[0] === 'refer' && segments.length === 1) return { name: 'refer' };
  if (segments[0] === 'profile' && segments.length === 1) return { name: 'profile' };
  if (segments[0] === 'admin' && segments.length === 1) return { name: 'admin' };
  // Public legal pages (login-free; required by payment gateways & app stores).
  if (segments[0] === 'privacy-policy' || segments[0] === 'privacy') return { name: 'legal', doc: 'privacy' };
  if (segments[0] === 'terms-of-service' || segments[0] === 'terms') return { name: 'legal', doc: 'terms' };
  if (segments[0] === 'refund-policy' || segments[0] === 'refund' || segments[0] === 'refunds') return { name: 'legal', doc: 'refund' };
  // Public info pages (login-free; pricing/about/contact for payment gateways & students).
  if (segments[0] === 'pricing') return { name: 'public', page: 'pricing' };
  if (segments[0] === 'about' || segments[0] === 'about-us') return { name: 'public', page: 'about' };
  if (segments[0] === 'contact' || segments[0] === 'contact-us') return { name: 'public', page: 'contact' };
  if (segments[0] === 'live-mock' && segments[1]) return { name: 'live-mock', mockId: segments[1], mode };
  if (segments[0] === 'exam' && segments[1] && segments[2] === 'test' && segments[3]) {
    return { name: 'test', examId: segments[1], testId: segments[3], mode };
  }
  if (segments[0] === 'exam' && segments[1]) return { name: 'exam', examId: segments[1] };
  return { name: 'home' };
}

export function buildRankvoltRoute({
  activeTab = 'home',
  selectedExamId = null,
  activeSession = null,
  specialView = null,
  isAdminMode = false,
  isOwner = false
} = {}) {
  if (isOwner && isAdminMode) return '/admin';
  if (activeSession?.test?.id) {
    const examId = activeSession.test.exam_id || selectedExamId || 'exams';
    const mode = activeSession.mode === 'practice' ? 'practice' : 'timed';
    return `/exam/${encodeURIComponent(examId)}/test/${encodeURIComponent(activeSession.test.id)}?mode=${mode}`;
  }
  if (specialView === 'leaderboard') return '/leaderboard';
  if (specialView === 'partner') return '/partner';
  if (specialView === 'refer') return '/refer';
  if (specialView === 'pass') return '/pass';
  if (specialView === 'custom-test' || specialView === 'blitz') return '/home?view=custom-test';
  if (selectedExamId) return `/exam/${encodeURIComponent(selectedExamId)}`;
  if (activeTab === 'exams') return '/exams';
  if (activeTab === 'practice') return '/practice';
  if (activeTab === 'revise') return '/revise';
  if (activeTab === 'insights') return '/insights';
  return '/';
}

export function currentRankvoltUrl() {
  if (typeof window === 'undefined') return '/';
  return `${window.location.pathname}${window.location.search}`;
}
