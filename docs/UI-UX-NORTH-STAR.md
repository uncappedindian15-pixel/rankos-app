# RankVolt — UI/UX North Star & Reference Library

**What this file is:** the list of open-source repos, design references and craft
rules we are allowed to copy ideas from — plus the audit numbers and the order in
which we fix things. `DESIGN.md` stays the source of truth for tokens. This file
answers one question: *"how do we make this feel world-class?"*

**Short Hinglish:** app me feature sab hai — jo missing hai wo hai *craft*:
ek screen par ek hi bada number, sab text 12px se bada, har chart ke saath
likha hua matlab, aur har tap 44px. Neeche wahi rules + best free repos/websites
ki list hai jahan se hum pattern le sakte hain (copy-paste nahi, idea).

---

## 1. What "world-class" means here

Six rules, in priority order. A screen is done only when all six are true.

1. **One decision per screen.** One hero number, one primary action. Everything
   else is support. (Linear, Raycast, Things.)
2. **Sentence-free chart chrome.** Every chart has a one-line human reading:
   "Trend up 18 points in 3 mocks" beats a bare line graph.
3. **Honest emptiness.** No invented stats, no fake toppers. Empty state = what
   is missing + the one real next step. (`DESIGN.md` §0.)
4. **Fast feels better than fancy.** Skeleton → content, no layout shift, 150ms
   taps, motion only transform/opacity, reduced-motion always honoured.
5. **Readable at 360px in Hindi and English.** 12px floor, 44px targets, tabular
   numerals for marks/time/money, no clipped Devanagari.
6. **One accent.** Gold is a spotlight, not a paint bucket. A screen spends it
   once.

---

## 2. Reference library

Stars and licences were checked on **2026-12-26** via the GitHub API. Nothing
here is a dependency: we read the source and rebuild the pattern with our own
tokens. `DESIGN.md` §5 still forbids installing a third-party UI framework.

### 2.1 Component / pattern repos to read

| Repo | ⭐ | Licence | What to take (and what to skip) |
|---|---:|---|---|
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | 131.6k | MIT | The baseline for control sizing, focus states and disabled states. Skip the theme; we already have tokens. |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) | 19.9k | MIT | Read how Dialog/Popover/Tabs handle focus trap, Escape, scroll lock and `aria-*`. We hand-roll these; copy the behaviour contract. |
| [ibelick/motion-primitives](https://github.com/ibelick/motion-primitives) | 7.3k | MIT | Micro-interaction grammar: 120–220ms, transform/opacity only, spring on entry not exit. Best "motion restraint" reference in the ecosystem. |
| [magicuidesign/magicui](https://github.com/magicuidesign/magicui) | 24.6k | MIT | Number tickers, marquee and bento *composition* rules. Use sparingly: our aesthetic is quieter than Magic UI's defaults. |
| [tremorlabs/tremor](https://github.com/tremorlabs/tremor) | 3.8k | Apache-2.0 | Dashboard math: KPI tile hierarchy, chart axis/label density, colour-by-meaning. Copy the logic, not the palette. |
| [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) | 55.1k | MIT + Commons Clause | Text reveal and card hover ideas for the Pass/paywall surface. Licence: no reselling components. |
| [kokonut-labs/kokonutui](https://github.com/kokonut-labs/kokonutui) | 2.5k | MIT | Clean, modern card/loader variants for empty states. |
| [emilkowalski/vaul](https://github.com/emilkowalski/vaul) | 8.9k | MIT | The best mobile bottom-sheet gesture model (drag resistance, snap points, backdrop). Our sheets should behave like this. |
| [emilkowalski/sonner](https://github.com/emilkowalski/sonner) | 13.8k | MIT | Toast stacking, pause-on-hover, swipe-to-dismiss, a11y live regions. |
| [recharts/recharts](https://github.com/recharts/recharts) | 28.0k | MIT | Axis tick rules and tooltip behaviour for the Stats trend chart. |

### 2.2 Edtech codebases worth studying

| Repo | ⭐ | Licence | Why |
|---|---:|---|---|
| [learnhouse/learnhouse](https://github.com/learnhouse/learnhouse) | 2.6k | AGPL-3.0 | Closest modern OSS analogue: course player, lesson progress line, quizzes, XP/streaks, 22 languages incl. RTL, dark mode. Read `apps/web` for lesson-player layout and progress chrome. |
| [oppia/oppia](https://github.com/oppia/oppia) | 7.1k | Apache-2.0 | Mastery/learner-answer modelling and "explain the misconception" feedback copy — directly reusable thinking for our solution blocks. |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms) | 7.0k | AGPL-3.0 | Exam-grade accessibility patterns (focus order, screen-reader labels for timers and question grids). |
| [freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp) | 460.6k | BSD-3-Clause | The gold standard for a "your progress is real, here is the next step" learning dashboard. |

### 2.3 Design reading & inspiration (not code)

| Source | Use it for |
|---|---|
| [Refactoring UI](https://www.refactoringui.com/) | Hierarchy, spacing, colour restraint. The single highest-leverage read for this app. |
| [Laws of UX](https://lawsofux.com/) | Hick's law (fewer choices), Von Restorff (one accent), Peak-End (scorecard moment). |
| [The UI Playbook](https://uiplaybook.dev/) | Modern, concrete component patterns with real accessibility notes. |
| [Component Gallery](https://component.gallery/) | Compare how 60+ real design systems solve the same control. |
| [Mobbin](https://mobbin.com/) · [Refero](https://refero.design/) · [Land-book](https://land-book.com/) · [SaaSFrame](https://www.saasframe.io/) | Real screen flows from Duolingo, Brilliant, Khan, Linear, Raycast. Search the *flow* ("onboarding + paywall"), not the pixel. |
| [Growth.Design case studies](https://growth.design/case-studies) | Why a flow converts or loses people, frame by frame (Duolingo, Headspace). |
| [Bolder Apps — edtech retention](https://www.bolderapps.com/blog-posts/edtech-app-development-retention) · [Wednesday — what to build in edtech](https://mobile.wednesday.is/writing/what-to-build-edtech-app-when-test-scores-not-enough-2026) · [Merge Rocks — edtech design](https://merge.rocks/blog/the-secrets-behind-every-successful-edtech-platform-design) | Evidence on streaks, next-step clarity, personal (not global) benchmarks, and why leaderboards hurt the bottom half. |

**Benchmark apps to open weekly** (patterns only, never copy content):
Duolingo (streak + session shape), Brilliant (concept → check → recap),
Khan Academy (mastery map), Physics Wallah / Testbook (Indian exam density,
Hindi typography, offline behaviour), Linear & Raycast (surface craft).

---

## 3. What world-class edtech actually does (checked, not vibes)

- A streak is the highest-ROI habit mechanic, but it **needs a freeze/repair**
  or it punishes illness and irregular schedules. Show the streak; never shame
  the break. ([Merge Rocks](https://merge.rocks/blog/the-secrets-behind-every-successful-edtech-platform-design), [Bolder Apps](https://www.bolderapps.com/blog-posts/edtech-app-development-retention))
- **Personal benchmarks beat global leaderboards** for most learners. "You are
  +18 vs your average" motivates; "847 / 1200" churns the bottom half. Our
  leaderboard must stay opt-in and first-attempt only. ([Wednesday](https://mobile.wednesday.is/writing/what-to-build-edtech-app-when-test-scores-not-enough-2026))
- Sessions should be **5–15 minutes and resumable**. Every screen should answer
  "what do I do in the next 10 minutes?" in one glance.
- Gamification is **seasoning**: reward practice and improvement, never screen
  time. If a badge would feel hollow without the learning, drop it.

---

## 4. Audit — 2026-12-26 (re-run these before every craft pass)

```bash
# token drift: hex colours hardcoded in components (DESIGN.md §1 forbids this)
grep -rcoE '#[0-9A-Fa-f]{6}' src --include=*.jsx | sort -t: -k2 -rn | head
# type floor violations (12px is the hard floor, DESIGN.md §2)
grep -rcoE 'text-\[(9|10|11)px\]' src --include=*.jsx | sort -t: -k2 -rn | head
# touch targets below 44px
grep -rnoE '(min-h|h)-\[(2[0-9]|3[0-9]|4[0-3])px\]' src --include=*.jsx | wc -l
```

Snapshot: **630** hardcoded hex occurrences across **28** files, **223**
sub-12px type declarations, **3** sub-44px interactive heights.
Craft Pass 1 removed **117** of the type-floor violations (shell, cockpit,
profile, pass, command palette, motion primitives) and rebuilt the Stats screen.

---

## 5. Roadmap (impact × effort)

### P0 — felt on every session

1. **Stats hub rebuild** — done in Craft Pass 1
   (`src/features/progress/ProgressHub.jsx`, tests `tests/statsHubCraft.test.jsx`).
   *Accept:* hero first, one mastery card, every label ≥12px, every chart has a
   text summary, every button ≥44px, fully bilingual.
2. **Token sweep across dense screens** — `ExamWorkspace` (32), `TestEngine`
   (19), `CustomTestBuilder` (13), `ArcadeAndFocus` (10). Convert hardcoded hex
   to `--rk-*` and 9–11px labels to 12px without breaking the palette grid.
3. **Streak freeze** — the owner-approved retention mechanic missing today.
   One protected day per 30, shown as a hollow flame, never a paywall.
4. **"Next 10 minutes" bar on Home** — one line: what to do, how long, one tap.
   Home currently offers the action but not the time estimate.

### P1 — the things students screenshot

5. **Scorecard as a shareable artifact.** One hero number, the subject split,
   and one honest "what to fix" line. (Benchmark Mobbin → Duolingo/Brilliant
   result screens.)
6. **Notes reader craft.** Measure 62–70ch, real table of contents, font-size
   control, remember scroll position, "highlight → saved to Revise".
7. **Bottom-sheet physics.** Adopt Vaul's drag/snap behaviour for every sheet
   (exam picker, avatar, paywall, resume). One gesture model app-wide.
8. **Skeletons that match final layout** on Home, Exam Workspace, Stats (no
   spinner → content jump).

### P2 — polish and reach

9. **Chart storytelling.** Annotate the best mock on the trend line; show
   "after <chapter>" markers when a spike follows a chapter set.
10. **Per-question time heat strip** on the scorecard (fast-correct vs
    slow-wrong), the single most useful CBT insight.
11. **Hindi-first typography pass**: Devanagari optical sizing, ₹/%/marks
    alignment, and a Hindi reading test at 360px.
12. **Reduced-motion tour**: a "calm mode" that also disables count-ups,
    parallax and confetti — not only CSS transitions.

---

## 6. Craft contract for any new screen (copy-paste checklist)

- [ ] One hero number; one primary button; everything else secondary/ghost.
- [ ] Zero hardcoded colours — `--rk-*` only. Gold used once.
- [ ] Smallest text 12px; body 15–16px; numeric data uses `.font-mono-num`.
- [ ] Every tap target ≥44×44, including icon-only buttons and inline links.
- [ ] Every chart/ring/meter has an `aria-label` or `role="meter"` with values,
      plus a plain-language one-liner underneath.
- [ ] Empty state = why it is empty + the one real next step (never fake data).
- [ ] Hindi and English both fit at 360px; Devanagari line-height ≥1.6.
- [ ] `prefers-reduced-motion` respected by JS *and* CSS; no infinite glow.
- [ ] Loading uses a skeleton shaped like the final layout.
- [ ] Keyboard: tab order sane, Enter/Space work, Escape closes, focus returns.
- [ ] Verified with `npm run lint`, `npm test`, `npm run build` and a 360px +
      1440px look in both themes.
