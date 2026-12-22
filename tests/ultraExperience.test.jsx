import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { EXAMS } from '../src/core/exams.js';
import { CHARACTER_AVATARS, CharacterAvatar } from '../src/design-system/avatarBadges.jsx';
import { UltraCommandPalette } from '../src/ultra/CommandPalette.jsx';
import {
  UltraSpeedBlitzScreen,
  UltraFocusTimerScreen,
  UltraLeaderboardScreen
} from '../src/ultra/ArcadeAndFocus.jsx';
import { ProfileScreen } from '../src/features/profile/ProfileScreen.jsx';
import { ExamPicker } from '../src/features/auth/ExamPicker.jsx';
import { RichMathText, getBilingualText } from '../src/shared/content.jsx';

afterEach(cleanup);

function wrap(ui) {
  return <LazyMotion features={domMax}>{ui}</LazyMotion>;
}

describe('Pass 10 Ultra Pro Max Design & Arcade Suite on RankVolt', () => {
  it('restores all 10 3D collector character avatars with valid /avatars/*.jpg assets', () => {
    expect(CHARACTER_AVATARS).toHaveLength(10);
    for (const av of CHARACTER_AVATARS) {
      expect(av.img).toMatch(/^\/avatars\/[a-z_]+\.jpg$/);
    }
    const { container } = render(wrap(<CharacterAvatar avatarId="sky_fox" size={56} />));
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe('/avatars/sky_fox.jpg');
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

  it('UltraCommandPalette searches across all 5 exams and launches Speed Blitz', () => {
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

    fireEvent.change(input, { target: { value: 'Blitz' } });
    fireEvent.click(screen.getByText(/Speed Blitz/i));
    expect(onJumpTool).toHaveBeenCalledWith('blitz');
    expect(onClose).toHaveBeenCalled();
  });

  it('UltraSpeedBlitzScreen starts a 60s Defence & Aviation drill even on an empty DB', () => {
    const onAwardXp = vi.fn();
    render(
      wrap(
        <UltraSpeedBlitzScreen
          tests={[]}
          targetExam={EXAMS[0]}
          isDark
          onBack={vi.fn()}
          onAwardXp={onAwardXp}
          RichMathTextComponent={RichMathText}
          getBilingualText={getBilingualText}
        />
      )
    );
    const startBtn = screen.getByRole('button', { name: /Start|Begin|Launch|Ignite/i });
    fireEvent.click(startBtn);
    expect(screen.getByText(/60s|59s/i)).toBeTruthy();
  });

  it('UltraFocusTimerScreen renders Pomodoro presets and controls cleanly', () => {
    render(wrap(<UltraFocusTimerScreen sessionsCompleted={2} isDark onBack={vi.fn()} onSessionComplete={vi.fn()} />));
    expect(screen.getByText('25:00')).toBeTruthy();
    const startBtn = screen.getByRole('button', { name: /Start Focus|Start/i });
    expect(startBtn).toBeTruthy();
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

  it('ProfileScreen renders Collector Foil Slab, 3-skin studio, roadmap, heatmap, and switches accent skin', () => {
    const onChangeAccentSkin = vi.fn();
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
          accentSkin="sapphire"
          onChangeAccentSkin={onChangeAccentSkin}
          onToggleTheme={vi.fn()}
          onToggleUiLang={vi.fn()}
          onToggleLiteMode={vi.fn()}
          onOpenTargetPicker={vi.fn()}
          onOpenAvatarPicker={vi.fn()}
          onOpenPass={vi.fn()}
          onOpenLeaderboard={vi.fn()}
          onOpenLegal={vi.fn()}
          onExportMyData={vi.fn()}
          onDeleteAccount={vi.fn()}
          onSignOut={vi.fn()}
          onResetProgress={vi.fn()}
        />
      )
    );
    expect(screen.getByText('Vikram Rathore')).toBeTruthy();
    expect(screen.getByText('Sapphire & Gold')).toBeTruthy();
    expect(screen.getAllByText(/Officer Rank Ascension/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Consistency|Activity/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Trophy|Achievement/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Emerald/i }));
    expect(onChangeAccentSkin).toHaveBeenCalledWith('emerald');
  });
});
