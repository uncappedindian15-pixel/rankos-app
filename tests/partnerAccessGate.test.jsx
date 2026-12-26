import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { resolvePartnerAccess } from '../src/core/growth.js';
import { ProfileScreen } from '../src/features/profile/ProfileScreen.jsx';
import { PartnerStudioScreen } from '../src/features/growth/PartnerStudioScreen.jsx';

vi.mock('../src/data/growthService.js', async () => {
  const actual = await vi.importActual('../src/data/growthService.js');
  return {
    ...actual,
    fetchPartnerDashboard: vi.fn(),
    updatePartnerUpi: vi.fn(),
    fetchMyPartnerStatus: vi.fn(),
  };
});

import { fetchPartnerDashboard } from '../src/data/growthService.js';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function wrap(ui) {
  return <LazyMotion features={domMax}>{ui}</LazyMotion>;
}

const PROFILE_PROPS = {
  appState: {
    user: { uid: 'u-aspirant', displayName: 'Vikram Rathore', email: 'aspirant@example.com' },
    xp: 840,
    streakDays: 6,
    focusSessions: 3,
    avatarId: 'sky_fox',
    attempts: [],
    mistakes: [],
    bookmarkedNotes: [],
  },
  targetExam: { id: 'afcat', name: 'AFCAT', fullName: 'Air Force Common Admission Test' },
  isDark: false,
  uiLang: 'en',
  onToggleTheme: vi.fn(),
  onToggleUiLang: vi.fn(),
  onToggleLiteMode: vi.fn(),
  onOpenTargetPicker: vi.fn(),
  onOpenAvatarPicker: vi.fn(),
  onOpenPass: vi.fn(),
  onOpenLeaderboard: vi.fn(),
  onOpenLegal: vi.fn(),
  onExportMyData: vi.fn(),
  onDeleteAccount: vi.fn(),
  onSignOut: vi.fn(),
  onResetProgress: vi.fn(),
};

describe('resolvePartnerAccess — invite-only gate', () => {
  it('opens only for a server-confirmed, active partner row', () => {
    expect(resolvePartnerAccess({ is_partner: true, reason: 'ok' }, 'student')).toEqual({
      isPartner: true,
      reason: 'ok',
      paused: false,
    });
  });

  it('keeps a plain student out even if the owner never touched their account', () => {
    expect(resolvePartnerAccess({ is_partner: false, reason: 'not_partner' }, 'student').isPartner).toBe(false);
    expect(resolvePartnerAccess(null, 'student').isPartner).toBe(false);
    expect(resolvePartnerAccess(undefined, undefined).isPartner).toBe(false);
  });

  it('server truth overrides a stale cached partner role (demoted / wrong email / paused)', () => {
    expect(resolvePartnerAccess({ is_partner: false, reason: 'not_partner' }, 'partner').isPartner).toBe(false);
    const mismatch = resolvePartnerAccess({ is_partner: false, reason: 'email_mismatch' }, 'partner');
    expect(mismatch.isPartner).toBe(false);
    expect(mismatch.reason).toBe('email_mismatch');
    const paused = resolvePartnerAccess({ is_partner: false, reason: 'paused', is_active: false }, 'partner');
    expect(paused.isPartner).toBe(false);
    expect(paused.paused).toBe(true);
  });

  it('falls back to the cached role only while the probe has not answered', () => {
    expect(resolvePartnerAccess(null, 'partner')).toEqual({ isPartner: true, reason: 'cached_role', paused: false });
  });
});

describe('ProfileScreen — the studio card is not public', () => {
  it('hides the Partner Studio card completely for a normal student', () => {
    render(wrap(<ProfileScreen {...PROFILE_PROPS} isPartner={false} partnerAccess={null} onOpenPartner={vi.fn()} />));

    expect(screen.queryByText('Partner Studio')).toBeNull();
    expect(screen.queryByText(/Check my partner access/i)).toBeNull();
    expect(screen.queryByText(/Invite only/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Open Partner Studio/i })).toBeNull();
  });

  it('shows live partner stats and the studio door for an approved partner', () => {
    const onOpenPartner = vi.fn();
    render(
      wrap(
        <ProfileScreen
          {...PROFILE_PROPS}
          isPartner
          partnerAccess={{
            is_partner: true,
            reason: 'ok',
            partner_code: 'SHAI20',
            stats: { clicks: 420, signups: 68, sales: 30, pending_payout: 275 },
          }}
          onOpenPartner={onOpenPartner}
        />,
      ),
    );

    expect(screen.getByText('Partner Studio')).toBeTruthy();
    expect(screen.getByText('Access active')).toBeTruthy();
    expect(screen.getByText(/SHAI20/)).toBeTruthy();
    expect(screen.getByText('₹275')).toBeTruthy();
    screen.getByRole('button', { name: /Open Partner Studio/i }).click();
    expect(onOpenPartner).toHaveBeenCalledTimes(1);
  });
});

describe('PartnerStudioScreen — locked fallback has no self-serve access', () => {
  it('explains the lock without offering a "check access" door', async () => {
    fetchPartnerDashboard.mockResolvedValue({ ok: false, error: 'not_partner', data: null });
    const onBack = vi.fn();

    render(
      wrap(
        <PartnerStudioScreen
          onBack={onBack}
          showToast={vi.fn()}
          partnerAccess={{ is_partner: false, reason: 'not_partner' }}
        />,
      ),
    );

    expect(await screen.findByText('Partner Studio locked')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Check access again/i })).toBeNull();
    screen.getByRole('button', { name: /Return to Dashboard/i }).click();
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('gives the exact reason for a paused partner', async () => {
    fetchPartnerDashboard.mockResolvedValue({ ok: false, error: 'not_partner', data: null });

    render(
      wrap(
        <PartnerStudioScreen
          onBack={vi.fn()}
          showToast={vi.fn()}
          partnerAccess={{ is_partner: false, reason: 'paused', is_active: false }}
        />,
      ),
    );

    expect(await screen.findByText(/partner access pause kiya hua hai/i)).toBeTruthy();
  });
});
