/**
 * RankVolt — Dynamic SPA Document Title & Robots Meta Controller.
 *
 * Updates `document.title` per route and enforces `noindex, nofollow` on
 * internal operational views (Owner Admin Studio & Partner Studio).
 */

export const DEFAULT_SEO_TITLE =
  'RankVolt — AAI JE ATC, AFCAT, ICG AC, CDS & NDA Mock Tests & PYQs';

const TAB_TITLES = {
  home: 'Home | RankVolt',
  practice: 'Practice | RankVolt',
  exams: 'All Defence & Aviation Exams | RankVolt',
  revise: 'Revise & Mistake Vault | RankVolt',
  insights: 'Stats & Analytics | RankVolt',
  profile: 'Profile | RankVolt',
};

const LEGAL_SEO_TITLES = {
  privacy: 'Privacy Policy | RankVolt',
  terms: 'Terms of Service | RankVolt',
  refund: 'Cancellation & Refund Policy | RankVolt',
};

const PUBLIC_SEO_TITLES = {
  pricing: 'Pricing | RankVolt',
  about: 'About RankVolt | RankVolt',
  contact: 'Contact Us | RankVolt',
};

/** Resolve title & robots indexability for the active RankVolt view state. */
export function resolveRouteSeo({
  loggedIn = false,
  isAdminMode = false,
  specialView = null,
  activeTab = 'home',
  selectedExamName = '',
  legalDoc = null,
  publicPage = null,
} = {}) {
  if (legalDoc && LEGAL_SEO_TITLES[legalDoc]) {
    return { title: LEGAL_SEO_TITLES[legalDoc], noindex: false };
  }
  if (publicPage && PUBLIC_SEO_TITLES[publicPage]) {
    return { title: PUBLIC_SEO_TITLES[publicPage], noindex: false };
  }
  if (!loggedIn) {
    return { title: DEFAULT_SEO_TITLE, noindex: false };
  }

  if (isAdminMode || specialView === 'admin') {
    return { title: 'Admin Studio | RankVolt', noindex: true };
  }

  if (specialView === 'partner') {
    return { title: 'Partner Studio | RankVolt', noindex: true };
  }

  if (specialView === 'refer') {
    return { title: 'Refer & Earn | RankVolt', noindex: false };
  }

  if (specialView === 'pass') {
    return { title: 'RankVolt Pass | RankVolt', noindex: false };
  }

  if (specialView === 'leaderboard') {
    return { title: 'Weekly Rankers | RankVolt', noindex: false };
  }

  if (specialView === 'custom-test' || specialView === 'blitz') {
    return { title: 'Custom Test Studio | RankVolt', noindex: false };
  }

  if (selectedExamName) {
    return {
      title: `${selectedExamName} Mocks, PYQs & Notes | RankVolt`,
      noindex: false,
    };
  }

  return {
    title: TAB_TITLES[activeTab] || DEFAULT_SEO_TITLE,
    noindex: false,
  };
}

/** Apply resolved document title and `<meta name="robots">` tag cleanly. */
export function applyDocumentSeo({ title, noindex = false }, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return;
  if (title) {
    doc.title = title;
  }

  const head = doc.head || doc.getElementsByTagName?.('head')?.[0];
  if (!head) return;

  let meta = doc.querySelector?.('meta[name="robots"]');
  if (!meta && typeof doc.createElement === 'function') {
    meta = doc.createElement('meta');
    meta.setAttribute('name', 'robots');
    head.appendChild(meta);
  }
  if (meta) {
    meta.setAttribute('content', noindex ? 'noindex, nofollow' : 'index, follow');
  }
}
