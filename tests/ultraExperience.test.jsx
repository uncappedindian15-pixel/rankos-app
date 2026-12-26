import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { EXAMS } from '../src/core/exams.js';
import { CHARACTER_AVATARS, CharacterAvatar, resolveCharacterAvatarId } from '../src/design-system/avatarBadges.jsx';
import { UltraCommandPalette } from '../src/ultra/CommandPalette.jsx';
import {
  UltraLeaderboardScreen
} from '../src/ultra/ArcadeAndFocus.jsx';
import { CustomTestBuilder } from '../src/features/custom-test/CustomTestBuilder.jsx';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { ProfileScreen } from '../src/features/profile/ProfileScreen.jsx';
import { ExamPicker } from '../src/features/auth/ExamPicker.jsx';
import { TopBar, MobileDock, InstallSheet } from '../src/app/Shell.jsx';
import { ExamWorkspace } from '../src/features/study/ExamWorkspace.jsx';
import { StudyConsistencyHeatmap } from '../src/ultra/StudyHeatmap.jsx';
import { localizeSubject, localizeChapter } from '../src/core/chapterHindi.js';

afterEach(cleanup);

function wrap(ui) {
  return <LazyMotion features={domMax}>{ui}</LazyMotion>;
}

describe('Pass 10 Ultra Pro Max Design & Arcade Suite on RankVolt', () => {
  it('restores all 10 3D collector character avatars with valid /avatars/*.webp assets', () => {
    expect(CHARACTER_AVATARS).toHaveLength(10);
    for (const av of CHARACTER_AVATARS) {
      expect(av.img).toMatch(/^\/avatars\/[a-z_]+\.webp$/);
    }
    const { container } = render(wrap(<CharacterAvatar avatarId="sky_fox" size={56} />));
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('/avatars/sky_fox.webp');
  });

  it('ExamPicker lists all 5 Defence & Aviation officer exams and commits selection', () => {
    const onConfirm = vi.fn();
    render(wrap(<ExamPicker user={{ firstName: 'Vikram' }} exams={EXAMS} isDark={false} onConfirm={onConfirm} />));
    for (const exam of EXAMS) {
      expect(screen.getByText(exam.name)).toBeTruthy();
    }
    fireEvent.click(screen.getByText('AFCAT'));
    fireEvent.click(screen.getByRole('button', { name: /Enter Officer Cockpit/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith('afcat');
  });

  it('UltraCommandPalette searches across all 5 exams and launches Custom Test Studio', () => {
    const onJumpExam = vi.fn();
    const onJumpTool = vi.fn();
    const onClose = vi.fn();
    render(
      wrap(
        <UltraCommandPalette
          open
          onClose={onClose}
          isDark
          exams={EXAMS}
          tests={[]}
          notes={[]}
          targetExam={EXAMS[0]}
          examChapterRegistry={{}}
          getTestQuestionCount={(t) => (t?.questions || []).length}
          onJumpExam={onJumpExam}
          onJumpChapter={vi.fn()}
          onStartTest={vi.fn()}
          onJumpTool={onJumpTool}
        />
      )
    );
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'AFCAT' } });
    expect(screen.getByText(/AFCAT/)).toBeTruthy();

    fireEvent.change(input, { target: { value: 'Custom' } });
    fireEvent.click(screen.getByText(/Custom Test Studio/i));
    expect(onJumpTool).toHaveBeenCalledWith('custom-test');
    expect(onClose).toHaveBeenCalled();
  });

  it('CustomTestBuilder pulls questions automatically from published chapter-wise mocks JSON with custom subject counts and timer', async () => {
    const onLaunch = vi.fn();
    const chapterBlocks = [
      {
        id: 'blk-phy-1',
        exam_id: 'aai-je-atc',
        subject: 'Physics',
        chapter: 'Ray Optics & Optical Instruments',
        category: 'Mock',
        block_number: 1,
        is_free: true,
        total_questions: 3,
        questions: [
          { id: 'p1', question: { en: 'Optics Q1' }, options: { en: ['A', 'B', 'C', 'D'] }, correct_index: 0 },
          { id: 'p2', question: { en: 'Optics Q2' }, options: { en: ['A', 'B', 'C', 'D'] }, correct_index: 1 },
          { id: 'p3', question: { en: 'Optics Q3' }, options: { en: ['A', 'B', 'C', 'D'] }, correct_index: 2 },
        ],
      },
      {
        id: 'blk-mat-1',
        exam_id: 'aai-je-atc',
        subject: 'Maths',
        chapter: 'Matrices',
        category: 'Mock',
        block_number: 1,
        is_free: true,
        total_questions: 2,
        questions: [
          { id: 'm1', question: { en: 'Matrix Q1' }, options: { en: ['A', 'B', 'C', 'D'] }, correct_index: 0 },
          { id: 'm2', question: { en: 'Matrix Q2' }, options: { en: ['A', 'B', 'C', 'D'] }, correct_index: 3 },
        ],
      },
    ];
    render(
      wrap(
        <CustomTestBuilder
          tests={chapterBlocks}
          exams={EXAMS}
          targetExam={EXAMS[0]}
          isDark
          hasPass
          onBack={vi.fn()}
          onLaunchCustomTest={onLaunch}
        />
      )
    );

    const phyInput = screen.getByLabelText('Physics question count');
    const matInput = screen.getByLabelText('Maths question count');
    fireEvent.change(phyInput, { target: { value: '2' } });
    fireEvent.change(matInput, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: '15m' }));

    const launchBtn = screen.getByRole('button', { name: /Start Custom Test · 4 Qs · 15 min/i });
    fireEvent.click(launchBtn);
    await vi.waitFor(() => expect(onLaunch).toHaveBeenCalledTimes(1));

    const [builtTest, builtMode] = onLaunch.mock.calls[0];
    expect(builtMode).toBe('timed');
    expect(builtTest.isCustomTest).toBe(true);
    expect(builtTest.is_free).toBe(true);
    expect(builtTest.questions.every((q) => Boolean(q.sourceTestId))).toBe(true);
    expect(builtTest.duration_minutes).toBe(15);
    expect(builtTest.questions).toHaveLength(4);
    expect(builtTest.questions.filter((q) => q.subject === 'Physics')).toHaveLength(2);
    expect(builtTest.questions.filter((q) => q.subject === 'Maths')).toHaveLength(2);
  });

  it('CustomTestBuilder keeps a Pass-only source paper Pass-gated', async () => {
    const onLaunch = vi.fn();
    const paidBlock = {
      id: 'paid-physics-block',
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Ray Optics & Optical Instruments',
      category: 'Mock',
      mock_type: 'chapter',
      content_type: 'block',
      block_number: 1,
      is_free: false,
      total_questions: 1,
      questions: [
        { id: 'paid-q', question: { en: 'Paid source question' }, options: { en: ['A', 'B', 'C', 'D'] }, correct_index: 0 },
      ],
    };
    render(
      wrap(
        <CustomTestBuilder
          tests={[paidBlock]}
          exams={EXAMS}
          targetExam={EXAMS[0]}
          hasPass
          onLaunchCustomTest={onLaunch}
        />
      ),
    );
    fireEvent.change(screen.getByLabelText('Physics question count'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /Start Custom Test/i }));
    await vi.waitFor(() => expect(onLaunch).toHaveBeenCalledTimes(1));
    const [builtTest] = onLaunch.mock.calls[0];
    expect(builtTest.is_free).toBe(false);
    expect(builtTest.questions[0].sourceTestId).toBe('paid-physics-block');
  });

  it('MissionCockpit lets students manually add, tick off, and remove Today’s Targets and renders real Cardholder name', () => {
    let state = {
      tests: [],
      attempts: [],
      mistakes: [],
      dailyGoals: [],
      streakDays: 3,
      xp: 320,
      weeklyXp: 120,
      targetExamId: EXAMS[0].id,
      user: { displayName: 'Vikram Rathore', firstName: 'Vikram' },
    };
    const setState = (updater) => {
      state = typeof updater === 'function' ? updater(state) : updater;
      rerender(wrap(<MissionCockpit appState={state} setAppState={setState} targetExam={EXAMS[0]} hasPass onOpenExam={vi.fn()} onStartTest={vi.fn()} />));
    };
    const { rerender } = render(
      wrap(<MissionCockpit appState={state} setAppState={setState} targetExam={EXAMS[0]} hasPass onOpenExam={vi.fn()} onStartTest={vi.fn()} />)
    );

    expect(screen.getByText('VIKRAM RATHORE')).toBeTruthy();
    const input = screen.getByLabelText(/Add today's study target/i);
    fireEvent.change(input, { target: { value: 'Finish Ray Optics Set 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add target' }));

    const targetBtn = screen.getByRole('button', { name: 'Finish Ray Optics Set 1' });
    expect(targetBtn).toBeTruthy();
    fireEvent.click(targetBtn);
    expect(screen.getByText('1/1')).toBeTruthy();
    expect(screen.getByText(/All targets completed today/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove target Finish Ray Optics Set 1' }));
    expect(screen.queryByText('Finish Ray Optics Set 1')).toBeNull();
  });

  it('CustomTestBuilder allows trying built-in Starter Practice Bank when an exam has zero published chapter-wise mocks', async () => {
    const onLaunch = vi.fn();
    render(
      wrap(
        <CustomTestBuilder
          tests={[]}
          exams={EXAMS}
          targetExam={EXAMS[2]}
          isDark={false}
          hasPass={false}
          onBack={vi.fn()}
          onLaunchCustomTest={onLaunch}
        />
      )
    );
    expect(screen.getByText(/No chapter-wise mocks published/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Try Starter Bank/i }));
    const launchBtn = screen.getByRole('button', { name: /Start Custom Test/i });
    fireEvent.click(launchBtn);
    await vi.waitFor(() => expect(onLaunch).toHaveBeenCalledTimes(1));
    const [builtTest] = onLaunch.mock.calls[0];
    expect(builtTest.isCustomTest).toBe(true);
    expect(builtTest.questions.length).toBeGreaterThan(0);
  });

  it('normalizes legacy avatar IDs to a visible 3D character portrait', () => {
    expect(resolveCharacterAvatarId(null)).toBe('sky_fox');
    expect(resolveCharacterAvatarId('monogram')).toBe('sky_fox');
    expect(resolveCharacterAvatarId('pilot')).toBe('sky_fox');
    expect(resolveCharacterAvatarId('alpha_wolf')).toBe('alpha_wolf');
  });

  it('MobileDock shows Gold PASS Crown orb for non-pass students and reverts to Quick Launch orb once Pass is active', () => {
    const onOpenPass = vi.fn();
    const onToggleQuickMenu = vi.fn();
    const { rerender } = render(
      wrap(
        <MobileDock
          activeTab="home"
          hasPass={false}
          onOpenPass={onOpenPass}
          onToggleQuickMenu={onToggleQuickMenu}
          onSelectTab={vi.fn()}
        />
      )
    );
    const passBtn = screen.getByRole('button', { name: /Unlock RankVolt Pass/i });
    fireEvent.click(passBtn);
    expect(onOpenPass).toHaveBeenCalledTimes(1);

    rerender(
      wrap(
        <MobileDock
          activeTab="home"
          hasPass={true}
          onOpenPass={onOpenPass}
          onToggleQuickMenu={onToggleQuickMenu}
          onSelectTab={vi.fn()}
        />
      )
    );
    expect(screen.queryByRole('button', { name: /Unlock RankVolt Pass/i })).toBeNull();
    const quickBtn = screen.getByRole('button', { name: /Quick Launch actions/i });
    fireEvent.click(quickBtn);
    expect(onToggleQuickMenu).toHaveBeenCalledTimes(1);
  });

  it('InstallSheet renders floating first-login app install card with install & later actions', () => {
    const onInstall = vi.fn();
    const onDismiss = vi.fn();
    render(
      wrap(
        <InstallSheet open hasPrompt isDark={false} onInstall={onInstall} onDismiss={onDismiss} />
      )
    );
    expect(screen.getByText(/Install RankVolt on Home Screen/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Install App Now/i }));
    expect(onInstall).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Later/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('UltraLeaderboardScreen renders live Supabase rankings and caller podium safely', () => {
    const cloudLeaderboard = [
      { uid: 'u1', name: 'Aarav', xp: 1450, weeklyXp: 420, weekKey: '2026-W51', targetExam: 'AAI JE (ATC)', avatarId: 'blaze_falcon' },
      { uid: 'u2', name: 'Meera', xp: 1120, weeklyXp: 360, weekKey: '2026-W51', targetExam: 'AFCAT', avatarId: 'scholar_owl' },
    ];
    render(
      wrap(
        <UltraLeaderboardScreen
          isDark
          appState={{
            user: { uid: 'u3', firstName: 'Rohan', photoInitial: 'R' },
            xp: 920,
            weeklyXp: 280,
            weekKey: '2026-W51',
            avatarId: 'sky_fox',
            attempts: [],
          }}
          cloudLeaderboard={cloudLeaderboard}
          rankTier={{ title: 'Wing Officer', minXp: 500 }}
          targetExam={EXAMS[0]}
          onBack={vi.fn()}
          onLaunchBlitz={vi.fn()}
          helpers={{
            getISOWeekKey: () => '2026-W51',
            getWeeklyResetCountdown: () => '3d 12h',
          }}
          CharacterAvatarComponent={CharacterAvatar}
        />
      )
    );
    expect(screen.getAllByText('Aarav').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Meera').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Rohan \(You\)/).length).toBeGreaterThan(0);
  });

  it('ProfileScreen locks Sapphire & Gold (no Emerald/Amethyst) and shows Collector Foil Slab, Pass & Roadmap', () => {
    const onOpenPass = vi.fn();
    const onLaunchWeakDrill = vi.fn();
    render(
      wrap(
        <ProfileScreen
          appState={{
            user: {
              uid: 'u-aspirant',
              displayName: 'Vikram Rathore',
              email: 'aspirant@example.com',
            },
            xp: 840,
            streakDays: 6,
            focusSessions: 3,
            avatarId: 'sky_fox',
            attempts: [],
            mistakes: [],
            bookmarkedNotes: [],
          }}
          targetExam={EXAMS[0]}
          isDark
          uiLang="en"
          onToggleTheme={vi.fn()}
          onToggleUiLang={vi.fn()}
          onToggleLiteMode={vi.fn()}
          onOpenTargetPicker={vi.fn()}
          onOpenAvatarPicker={vi.fn()}
          onOpenPass={onOpenPass}
          onOpenLeaderboard={vi.fn()}
          onOpenLegal={vi.fn()}
          onExportMyData={vi.fn()}
          onDeleteAccount={vi.fn()}
          onSignOut={vi.fn()}
          onResetProgress={vi.fn()}
          onLaunchWeakDrill={onLaunchWeakDrill}
        />
      )
    );
    expect(screen.getByText('Vikram Rathore')).toBeTruthy();
    expect(screen.queryByText(/Rolex Emerald/i)).toBeNull();
    expect(screen.queryByText(/Amethyst Platinum/i)).toBeNull();
    expect(screen.getAllByText(/Officer Rank Ascension/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Consistency|Activity/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Trophy|Achievement/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Study Content Language')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /View Pass poster/i }));
    expect(onOpenPass).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getAllByRole('button', { name: 'Practice Now →' })[0]);
    expect(onLaunchWeakDrill).toHaveBeenCalledWith(expect.any(String));
  });

  it('TopBar shows the 3D CharacterAvatar in the upper-right header and opens full profile on click', () => {
    const onOpenProfile = vi.fn();
    const { container } = render(
      wrap(
        <TopBar
          appState={{
            user: { displayName: 'Aarav Singh', firstName: 'Aarav' },
            xp: 450,
            avatarId: 'alpha_wolf',
          }}
          targetExam={EXAMS[0]}
          activeTab="home"
          uiLang="en"
          onOpenProfile={onOpenProfile}
          onToggleUiLang={vi.fn()}
          onToggleTheme={vi.fn()}
        />
      )
    );
    const profileBtn = screen.getByRole('button', { name: /Open full profile/i });
    const img = profileBtn.querySelector('img');
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('/avatars/alpha_wolf.webp');
    expect(container.textContent).toContain('EN');
    fireEvent.click(profileBtn);
    expect(onOpenProfile).toHaveBeenCalledTimes(1);
  });

  it('TopBar delegates sound state to the shared app control', () => {
    const onToggleSound = vi.fn();
    render(wrap(
      <TopBar
        appState={{ user: { displayName: 'Aarav Singh' }, xp: 10 }}
        targetExam={EXAMS[0]}
        soundMuted
        onToggleSound={onToggleSound}
      />
    ));
    fireEvent.click(screen.getByRole('button', { name: 'Unmute tactile sound' }));
    expect(onToggleSound).toHaveBeenCalledTimes(1);
  });

  it('Study heatmap day controls expose touch sizing and selection state', () => {
    render(wrap(<StudyConsistencyHeatmap attempts={[]} streakDays={0} />));
    const day = screen.getAllByRole('button', { name: /mocks$/ })[0];
    expect(day.className).toContain('min-w-[44px]');
    expect(day.className).toContain('min-h-[44px]');
    expect(day.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(day);
    expect(day.getAttribute('aria-pressed')).toBe('true');
  });

  it('TopBar avatar is a single perfect circle — no double ring, no oval glow frame (deep-fix)', () => {
    render(
      wrap(
        <TopBar
          appState={{ user: { displayName: 'Aarav Singh' }, xp: 10, avatarId: 'sky_fox' }}
          targetExam={EXAMS[0]}
          activeTab="home"
          uiLang="en"
          onOpenProfile={vi.fn()}
          onToggleUiLang={vi.fn()}
          onToggleTheme={vi.fn()}
        />
      )
    );
    const btn = screen.getByRole('button', { name: /Open full profile/i });
    // Fixed 44px square box + clipped circle — touch-friendly and cannot render oval.
    expect(btn.className).toMatch(/w-11 h-11/);
    expect(btn.className).toMatch(/aspect-square/);
    expect(btn.className).toMatch(/overflow-hidden/);
    expect(btn.className).toMatch(/rounded-full/);
    // No second ring around it any more (no padding spacer, no border, no bg plate).
    expect(btn.className).not.toMatch(/p-\[2px\]/);
    expect(btn.className).not.toMatch(/border-\[/);
    expect(btn.style.boxShadow).not.toMatch(/rgba\(230,\s*190,\s*115/);
    // The avatar frame itself: hairline neutral edge, zero glow shadow.
    const frame = btn.querySelector('[data-rankvolt-avatar]');
    expect(frame).toBeTruthy();
    expect(frame.style.aspectRatio).toContain('1 / 1');
    expect(frame.style.boxShadow).toBe('none');
    expect(frame.style.borderTopWidth).toBe('1px');
    // sky_fox accent is #3B7BFF — it must not be used as a ring colour again.
    expect(frame.style.borderTopColor).not.toMatch(/59, 123, 255|#3b7bff/i);
  });

  it('Scoped Hindi content localizes subjects and chapters only when contentLang is hi', () => {
    expect(localizeSubject('Physics', 'en')).toBe('Physics');
    expect(localizeSubject('Physics', 'hi')).toBe('भौतिक विज्ञान');
    expect(localizeChapter('Electric Potential & Capacitance', 'en')).toBe('Electric Potential & Capacitance');
    expect(localizeChapter('Electric Potential & Capacitance', 'hi')).toBe('स्थिरवैद्युत विभव तथा धारिता');
    expect(localizeChapter('Electromagnetic Waves', 'hi')).toBe('विद्युत चुम्बकीय तरंगें');
  });

  it('ExamWorkspace renders Hindi chapter names and never invents free sets for empty rows', () => {
    render(
      wrap(
        <ExamWorkspace
          exam={EXAMS[0]}
          tests={[]}
          notes={[]}
          attempts={[]}
          hasPass={false}
          passSettings={{ mode: 'manual_upi', price3m: 99, price1y: 249 }}
          contentLang="hi"
          onOpenPass={vi.fn()}
          onStartTest={vi.fn()}
        />
      )
    );
    expect(screen.getByText('हिंदी Content Mode')).toBeTruthy();
    expect(screen.getByText('विद्युत चुम्बकीय तरंगें')).toBeTruthy();
    expect(screen.queryAllByText('Set 1 Free')).toHaveLength(0);
    expect(screen.getByText('Locked drills · Pass')).toBeTruthy();
    expect(screen.getAllByText('RankVolt Pass').length).toBeGreaterThan(0);
  });
});
