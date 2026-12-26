import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { parseRankvoltRoute } from '../src/services/router.js';
import { LEGAL_CONFIG, LEGAL_DOCS } from '../src/core/legal.js';
import { LegalPage } from '../src/features/legal/LegalPage.jsx';
import { PricingPage, AboutPage, ContactPage } from '../src/features/legal/PublicPages.jsx';
import { LoginScreen } from '../src/features/auth/LoginScreen.jsx';
import { ExamPicker } from '../src/features/auth/ExamPicker.jsx';
import { PassScreen } from '../src/features/pass/PassScreen.jsx';

afterEach(() => cleanup());

describe('public legal pages (launch compliance)', () => {
  it('routes /privacy-policy, /terms-of-service, /refund-policy (+aliases) to legal docs without login', () => {
    expect(parseRankvoltRoute('/privacy-policy')).toEqual({ name: 'legal', doc: 'privacy' });
    expect(parseRankvoltRoute('/terms-of-service')).toEqual({ name: 'legal', doc: 'terms' });
    expect(parseRankvoltRoute('/refund-policy')).toEqual({ name: 'legal', doc: 'refund' });
    expect(parseRankvoltRoute('/privacy')).toEqual({ name: 'legal', doc: 'privacy' });
    expect(parseRankvoltRoute('/terms')).toEqual({ name: 'legal', doc: 'terms' });
    expect(parseRankvoltRoute('/refund')).toEqual({ name: 'legal', doc: 'refund' });
  });

  it('all three docs exist with a plain-words summary, grievance contact and a 7-day refund promise', () => {
    for (const id of ['privacy', 'terms', 'refund']) {
      const doc = LEGAL_DOCS[id];
      expect(doc.title).toBeTruthy();
      expect(doc.summary.length).toBeGreaterThanOrEqual(2);
      expect(doc.sections.length).toBeGreaterThanOrEqual(5);
    }
    expect(LEGAL_CONFIG.refundWindowDays).toBe(7);
    expect(JSON.stringify(LEGAL_DOCS.refund)).toMatch(/7-day|7 din/);
    expect(JSON.stringify(LEGAL_DOCS.refund)).toMatch(/5–7 business days/);
    expect(JSON.stringify(LEGAL_DOCS.privacy)).toMatch(/DPDP/);
    expect(JSON.stringify(LEGAL_DOCS.privacy)).toContain(LEGAL_CONFIG.supportEmail);
  });

  it('refund page renders money-back rules and tabs switch to Privacy (DPDP) content', () => {
    render(<LegalPage initialDoc="refund" isDark={false} onBackHome={() => {}} />);
    expect(screen.getByRole('heading', { name: /Cancellation & Refund Policy/i })).toBeTruthy();
    expect(screen.getAllByText(/7-day money-back|7 din/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Privacy Policy' }));
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy();
    expect(screen.getByText(/In simple words/i)).toBeTruthy();
  });
});

describe('login-first install entry', () => {
  it('shows install and legal actions before login and fires their existing handlers', () => {
    const onInstallApp = vi.fn();
    const onOpenLegal = vi.fn();
    render(
      <LoginScreen
        isDark={false}
        googleClientId=""
        onGoogleSignIn={() => {}}
        signingIn={false}
        authError=""
        onOpenLegal={onOpenLegal}
        canInstall
        isInstalledPwa={false}
        onInstallApp={onInstallApp}
      />
    );
    expect(screen.getByText('Continue with Google')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Install RankVolt App on your phone home screen/i }));
    expect(onInstallApp).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: /Refund Policy/i }).getAttribute('href')).toBe('/refund');
    fireEvent.click(screen.getByRole('button', { name: /Refund Policy/i }));
    expect(onOpenLegal).toHaveBeenCalledWith('refund');
  });

  it('hides the install button when already installed as a PWA', () => {
    render(
      <LoginScreen
        isDark={false}
        googleClientId=""
        onGoogleSignIn={() => {}}
        signingIn={false}
        authError=""
        onOpenLegal={() => {}}
        isInstalledPwa
        onInstallApp={() => {}}
      />
    );
    expect(screen.queryByRole('button', { name: /Install RankVolt App on your phone home screen/i })).toBeNull();
  });
});

describe('first-login exam selection', () => {
  it('blocks Continue until an exam is explicitly tapped, then confirms that exam', () => {
    const onConfirmExam = vi.fn();
    render(
      <ExamPicker
        user={{ firstName: 'Aarav' }}
        isDark={false}
        onConfirmExam={onConfirmExam}
        onSignOut={() => {}}
      />
    );
    const cta = screen.getByRole('button', { name: /first select an exam/i });
    expect(cta.disabled).toBe(true);
    fireEvent.click(screen.getByText('AFCAT'));
    const ready = screen.getByRole('button', { name: /Enter Officer Cockpit — start learning with AFCAT/i });
    expect(ready.disabled).toBe(false);
    fireEvent.click(ready);
    expect(onConfirmExam).toHaveBeenCalledWith('afcat');
  });
});

describe('Pass poster trust copy', () => {
  it('shows the 7-day money-back promise, AutoPay FAQ and a Refund Policy link', () => {
    const onOpenLegal = vi.fn();
    render(<PassScreen settings={{ price3m: 99, price1y: 249 }} onCheckout={() => {}} onBack={() => {}} onOpenLegal={onOpenLegal} />);
    expect(screen.getAllByText(/7-Day Money-Back/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Will money be deducted every month \(AutoPay\)\?/i)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Refund Policy/i })[0]);
    expect(onOpenLegal).toHaveBeenCalledWith('refund');
    // Student-facing name is Chapter-Wise Mocks, never the confusing "Chapter Blocks".
    expect(document.body.textContent).not.toMatch(/Chapter Blocks/);
  });
});

import { UltraLeaderboardScreen } from '../src/ultra/ArcadeAndFocus.jsx';
import { EXAMS } from '../src/core/exams.js';

describe('leaderboard empty state (audit fix)', () => {
  it('shows an honest "Not ranked yet" instead of a fake #1 crown when the board is empty', () => {
    render(
      <UltraLeaderboardScreen
        appState={{
          user: { uid: 'me-1', firstName: 'Aarav', displayName: 'Aarav' },
          attempts: [], xp: 0, weeklyXp: 0, weekKey: '2026-W52', avatarId: 'sky_fox',
        }}
        cloudLeaderboard={[]}
        rankTier={{ level: 1, name: 'Officer Cadet', progress: 0 }}
        targetExam={EXAMS[0]}
        isDark={false}
        onBack={() => {}}
        onLaunchBlitz={() => {}}
        helpers={{ getISOWeekKey: () => '2026-W52', getWeeklyResetCountdown: () => 'in 2d 3h' }}
      />
    );
    expect(screen.getByText(/Not ranked yet/i)).toBeTruthy();
    expect(screen.getByText(/first on this board/i)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/defend the crown/i);
  });
});

describe('brand first screen (link-open landing)', () => {
  it('opens with the calm RankVolt hero, wrapped exam coverage and no sample CBT widget', () => {
    const { container } = render(
      <LoginScreen
        isDark={false}
        googleClientId=""
        onGoogleSignIn={() => {}}
        signingIn={false}
        authError=""
        onOpenLegal={() => {}}
        canInstall
        isInstalledPwa={false}
        onInstallApp={() => {}}
      />
    );
    expect(screen.getByRole('heading', { name: /Prepare with focus/i })).toBeTruthy();
    expect(screen.getByText(/Sign in to RankVolt/i)).toBeTruthy();
    for (const exam of ['AAI JE (ATC)', 'AFCAT', 'ICG AC', 'CDS', 'NDA']) {
      expect(screen.getByText(exam)).toBeTruthy();
    }
    expect(screen.getByText(/Bilingual CBT Interface/i)).toBeTruthy();
    expect(screen.getByText(/Real PYQs & Full-Length Mocks/i)).toBeTruthy();
    expect(screen.getByText(/Automatic Mistake Vault/i)).toBeTruthy();
    expect(screen.getByAltText('A focused path to your next RankVolt goal').getAttribute('src')).toBe('/art/platinum-summit-diorama.webp');
    // The old interactive preview and exam-switcher strip must stay removed.
    expect(screen.queryByText(/SAMPLE Q1/i)).toBeNull();
    expect(screen.queryByRole('tablist', { name: /Supported exams/i })).toBeNull();
    expect(document.body.textContent).not.toMatch(/Tap an option to try the marking scheme/i);
    // Old messy first screen markers must be gone.
    expect(document.body.textContent).not.toMatch(/Officer Exam OS/i);
    expect(document.body.textContent).not.toMatch(/live rank telemetry/i);
    expect(container.querySelector('img[src*="nova-warrior"]')).toBeNull();
  });
});

describe('headline visibility regression (owner phone screenshots)', () => {
  it('renders the headline as solid token-driven text — never clipped-gradient transparent text', () => {
    render(
      <LoginScreen
        isDark
        googleClientId=""
        onGoogleSignIn={() => {}}
        signingIn={false}
        authError=""
        onOpenLegal={() => {}}
      />
    );
    const accent = screen.getByText(/Practice with purpose/i);
    // The headline uses the shared ink token, with no inline gradient or invisible glyphs.
    expect(accent.closest('h1').className).toContain('text-[var(--rk-ink)]');
    expect(accent.style.color).not.toBe('transparent');
    expect(accent.style.webkitTextFillColor || accent.style.getPropertyValue('-webkit-text-fill-color')).not.toBe('transparent');
    expect(accent.style.backgroundClip || accent.style.webkitBackgroundClip).not.toBe('text');
    expect(screen.getByAltText('A focused path to your next RankVolt goal').getAttribute('src')).toBe('/art/nova-hero-eclipse.webp');
    // The noisy dot-grid backdrop from the messy screenshots must stay gone.
    expect(document.body.innerHTML).not.toContain('22px 22px');
  });
});

describe('public pricing/about/contact pages (Razorpay compliance)', () => {
  it('routes /pricing, /about (+alias), /contact (+alias) without login', () => {
    expect(parseRankvoltRoute('/pricing')).toEqual({ name: 'public', page: 'pricing' });
    expect(parseRankvoltRoute('/about')).toEqual({ name: 'public', page: 'about' });
    expect(parseRankvoltRoute('/about-us')).toEqual({ name: 'public', page: 'about' });
    expect(parseRankvoltRoute('/contact')).toEqual({ name: 'public', page: 'contact' });
    expect(parseRankvoltRoute('/contact-us')).toEqual({ name: 'public', page: 'contact' });
  });

  it('pricing page shows honest ₹0 / ₹99 / ₹249 with zero fake discounts', () => {
    const { container } = render(<PricingPage isDark={false} onBackHome={() => {}} />);
    expect(container.textContent).toContain('₹0');
    expect(container.textContent).toContain('₹99');
    expect(container.textContent).toContain('₹249');
    expect(container.textContent).not.toMatch(/₹499(?!\d)/);
    expect(container.textContent).not.toMatch(/₹999(?!\d)/);
    expect(container.querySelector('s')).toBeNull();
    const refundLinks = screen.getAllByRole('link', { name: /Refund Policy/i });
    expect(refundLinks.length).toBeGreaterThan(0);
    refundLinks.forEach((link) => expect(link.getAttribute('href')).toBe('/refund'));
  });

  it('contact page shows brand, Sikar address, support email and response time', () => {
    render(<ContactPage isDark={false} onBackHome={() => {}} />);
    expect(screen.getByText(/Brand Name/)).toBeTruthy();
    expect(screen.getByText(/Sikar, Rajasthan/)).toBeTruthy();
    expect(screen.getByText(/332715/)).toBeTruthy();
    expect(screen.getByText(/supportrankvolt@gmail\.com/)).toBeTruthy();
    expect(screen.getAllByText(/24–48 business hours/).length).toBeGreaterThanOrEqual(1);
  });

  it('about page describes the bilingual platform for the five exams', () => {
    render(<AboutPage isDark={false} onBackHome={() => {}} />);
    expect(screen.getByText(/bilingual \(English/i)).toBeTruthy();
    expect(screen.getByText(/AAI JE ATC, AFCAT, ICG AC/)).toBeTruthy();
  });

  it('legal config uses the supportrankvolt email and rankvolt.in website', () => {
    expect(LEGAL_CONFIG.supportEmail).toBe('supportrankvolt@gmail.com');
    expect(LEGAL_CONFIG.grievanceEmail).toBe('supportrankvolt@gmail.com');
    expect(LEGAL_CONFIG.website).toContain('rankvolt.in');
  });

  it('logged-out landing footer links all six public pages', () => {
    render(
      <LoginScreen
        isDark={false}
        googleClientId=""
        onGoogleSignIn={() => {}}
        signingIn={false}
        authError=""
        onOpenLegal={() => {}}
        canInstall={false}
        isInstalledPwa
        onInstallApp={() => {}}
      />
    );
    const expected = [
      ['Pricing', '/pricing'],
      ['About', '/about'],
      ['Contact', '/contact'],
      ['Terms', '/terms'],
      ['Privacy Policy', '/privacy'],
      ['Refund Policy', '/refund'],
    ];
    for (const [name, href] of expected) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
    }
  });

  it('PassScreen shows no fake ₹499/₹999 strikethrough without a real promo', () => {
    const { container } = render(<PassScreen settings={{ price3m: 99, price1y: 249 }} onCheckout={() => {}} onBack={() => {}} onOpenLegal={() => {}} />);
    expect(container.textContent).not.toContain('₹499');
    expect(container.textContent).not.toContain('₹999');
    expect(container.textContent).toContain('₹99');
    expect(container.textContent).toContain('₹249');
  });
});
