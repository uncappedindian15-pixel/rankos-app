import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { parseRankvoltRoute } from '../src/services/router.js';
import { LEGAL_CONFIG, LEGAL_DOCS } from '../src/core/legal.js';
import { LegalPage } from '../src/features/legal/LegalPage.jsx';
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
  it('shows an Install App button before login and fires the native install handler on tap', () => {
    const onInstallApp = vi.fn();
    render(
      <LoginScreen
        isDark={false}
        googleClientId=""
        onGoogleSignIn={() => {}}
        signingIn={false}
        authError=""
        onOpenLegal={() => {}}
        canInstall
        isInstalledPwa={false}
        onInstallApp={onInstallApp}
      />
    );
    expect(screen.getByText('Continue with Google')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Install RankVolt App on your phone home screen/i }));
    expect(onInstallApp).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Refund Policy/i })).toBeTruthy();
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
  it('opens with the clean RankVolt brand hero and compact exam chips, no stock hero art or jargon rings', () => {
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
    expect(screen.getByText(/real exam screen\./i)).toBeTruthy();
    expect(screen.getByText(/Sign in to RankVolt/i)).toBeTruthy();
    expect(screen.getByText('AAI ATC')).toBeTruthy();
    expect(screen.getByText('AFCAT')).toBeTruthy();
    expect(screen.getByText('NDA')).toBeTruthy();
    // Old messy first screen markers must be gone.
    expect(document.body.textContent).not.toMatch(/Officer Exam OS/i);
    expect(document.body.textContent).not.toMatch(/live rank telemetry/i);
    expect(container.querySelector('img[src*="nova-warrior"]')).toBeNull();
  });
});

describe('headline visibility regression (owner phone screenshots)', () => {
  it('renders the gold accent line in a solid colour — never clipped-gradient transparent text', () => {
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
    const accent = screen.getByText(/real exam screen\./i);
    // Solid brand gold (#EBCB8B) — visible on every browser, no boxes, no invisible glyphs.
    expect(accent.style.color).toBe('rgb(235, 203, 139)');
    expect(accent.style.webkitTextFillColor || accent.style.getPropertyValue('-webkit-text-fill-color')).not.toBe('transparent');
    expect(accent.style.backgroundClip || accent.style.webkitBackgroundClip).not.toBe('text');
    // The noisy dot-grid backdrop from the messy screenshots must stay gone.
    expect(document.body.innerHTML).not.toContain('22px 22px');
  });
});
