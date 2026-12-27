import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { readFile } from 'node:fs/promises';
import { PaywallModal } from '../src/features/pass/PaywallModal.jsx';
import { PassActivatedModal } from '../src/features/pass/PassActivatedModal.jsx';
import { InstallSheet, ResumeSheet } from '../src/app/Shell.jsx';
import { UltraConfirmModal, UltraTargetExamModal } from '../src/ultra/CollectorOverlays.jsx';
import { UltraCommandPalette } from '../src/ultra/CommandPalette.jsx';

afterEach(() => cleanup());

describe('scrollable Pass and foil surfaces', () => {
  it('does not let the foil-slab clipping rule override explicit vertical scrolling', async () => {
    const css = await readFile(`${process.cwd()}/index.css`, 'utf8');
    const baseRule = css.indexOf('.rk-foil-slab {');
    const scrollRule = css.indexOf('.rk-foil-slab.overflow-y-auto');

    expect(baseRule).toBeGreaterThanOrEqual(0);
    expect(scrollRule).toBeGreaterThan(baseRule);
    const rule = css.slice(scrollRule, css.indexOf('}', scrollRule));
    expect(rule).toMatch(/overflow-x:\s*hidden/);
    expect(rule).toMatch(/overflow-y:\s*auto/);
    expect(rule).toMatch(/-webkit-overflow-scrolling:\s*touch/);
  });

  it('keeps the paywall sheet viewport-bounded and vertically scrollable', () => {
    render(<LazyMotion features={domMax}><PaywallModal
      testTitle="Paid paper"
      settings={{ mode: 'manual_upi', price3m: 99, price1y: 249 }}
      onViewPass={() => {}}
      onClose={() => {}}
    /></LazyMotion>);

    const sheet = screen.getByRole('dialog', { name: 'RankVolt Pass required' })
      .querySelector('.rv-paywall-sheet');
    expect(sheet).toBeTruthy();
    expect(sheet.className).toContain('max-h-[92dvh]');
    expect(sheet.className).toContain('overflow-y-auto');
    expect(sheet.className).toContain('overscroll-contain');
    expect(sheet.tabIndex).toBe(0);
  });

  it('keeps the post-payment activation sheet scrollable on short screens', () => {
    render(<LazyMotion features={domMax}><PassActivatedModal
      activation={{ planId: 'pass_3m', endsAt: '2027-03-25T00:00:00.000Z' }}
      onStartStudying={() => {}}
      onClose={() => {}}
    /></LazyMotion>);

    const sheet = screen.getByRole('dialog', { name: 'RankVolt Pass Activated' })
      .querySelector('.rk-foil-slab');
    expect(sheet).toBeTruthy();
    expect(sheet.className).toContain('max-h-[92dvh]');
    expect(sheet.className).toContain('overflow-y-auto');
    expect(sheet.className).toContain('overscroll-contain');
    expect(sheet.className).not.toContain('overflow-hidden');
    expect(sheet.tabIndex).toBe(0);
  });

  it('gives overlay content a bounded region instead of clipping bottom actions', () => {
    render(<LazyMotion features={domMax}>
      <ResumeSheet open isDark={false} onClose={() => {}} />
      <InstallSheet open hasPrompt />
      <UltraConfirmModal
        dialog={{ title: 'Confirm action', message: 'Confirmation', onConfirm: () => {} }}
        isDark={false}
        onCancel={() => {}}
      />
      <UltraTargetExamModal open exams={[]} isDark={false} onSelect={() => {}} onClose={() => {}} />
      <UltraCommandPalette open onClose={() => {}} targetExam={null} isDark={false} />
    </LazyMotion>);

    for (const name of ['Quick launch actions', 'Install RankVolt App', 'Choose target exam']) {
      const dialog = screen.getByRole('dialog', { name });
      expect(dialog.querySelector('[class*="max-h-"]') || dialog).toBeTruthy();
      expect((dialog.querySelector('[class*="max-h-"]') || dialog).className).toMatch(/max-h-\[/);
    }
    expect(screen.getByRole('dialog', { name: 'Install RankVolt App' }).querySelector('[class*="overflow-y-auto"]').className).toMatch(/overflow-y-auto/);
    expect(screen.getByText('Confirm action').closest('[class*="max-h-"]').className).toContain('overflow-y-auto');
    const quickPanel = screen.getByText('Quick Launch').closest('[class*="max-h-"]');
    expect(quickPanel.querySelector('[class*="overflow-y-auto"]').className).toContain('flex-1');
    expect(quickPanel.style.touchAction).not.toBe('pan-x');
    const targetPanel = screen.getByRole('dialog', { name: 'Choose target exam' }).querySelector('[class*="max-h-"]');
    expect(targetPanel.querySelector('[class*="overflow-y-auto"]').className).toContain('min-h-0');
    expect(targetPanel.style.touchAction).not.toBe('pan-x');
    expect(screen.getByPlaceholderText(/Jump to exams/).closest('[class*="max-h-"]').querySelector('[class*="overflow-y-auto"]').className).toContain('min-h-0');
  });
});
