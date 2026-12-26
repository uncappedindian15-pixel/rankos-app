# Handoff: read this first in a new chat

The owner writes in Hinglish (reply in Hinglish, simple words). They say **"next"** to get the next batch.
This repo is public: never commit secrets, user data, or unpublished question content/answers.

## On every new chat / "next"

Follow `content-engine/README.md`. It holds the loop, prompts and SQL. Do not ask the owner to re-explain.
Read `content-engine/AGENT-TIPS.md` before the first database call: it saves hours of repeated mistakes.

## Current verified status (2026-12-26)

- Supabase has **120 chapter sets, 8 full mocks, 60 short notes, and 60 flashcard decks**, all published.
- `docs/ICG-NOTES.md` status is synchronized with the database. Open-book `-` values were not recalculated.
- The dated 2026-12-24 sections below are historical snapshots; their draft and next-batch counts are not current.

## Creator Partner Studio (2026-12-26)

- Admin Studio → Partners saves the partner row **and** `profiles.role='partner'`. Even if a cached
  client still says `student`, `get_my_partner_status()` (server truth) unlocks Partner Studio and
  self-heals the role — the partner only has to open the app (drawer → Partner Studio, `/partner`, or
  Profile → Partner Studio card).
- Partner tracking: `track_partner_click` now writes deduped daily rows to `partner_link_opens`
  (md5(ip|user-agent), no PII), ignores the partner's own clicks, and keeps the old BOOLEAN contract.
- `get_partner_dashboard()` returns opens (total/today/7d/30d), unique visitors, attributed signups,
  Pass sales split 3M/1Y, buyers, pending/paid/lifetime commission, gross revenue, a 14-day daily
  series and masked recent signups. `admin_list_partners_summary()` also returns `access_role`,
  `unique_visitors`, `gross_revenue` and `total_earned` for the owner table.
- Migration: `supabase/migrations/20261226_030_partner_studio_analytics.sql` (applied on the live
  project on 2026-12-26). Tests: `tests/partnerStudio.test.js`, `tests/partnerDashboardUi.test.jsx`.

## Partner Studio is invite-only (2026-12-26)

- Entry points (drawer row, side-rail quick tool, Profile card, `/partner`) exist **only** for an
  owner-approved partner. No promo card, no "check access" button, no self-serve request flow is
  shown to anyone else.
- `get_my_partner_status()` v4 (`supabase/migrations/20261226_050_partner_access_lock.sql`) decides:
  no `partners` row -> `not_partner`; login email != partner profile email -> `email_mismatch`;
  `partners.is_active = false` -> `paused`; otherwise `is_partner: true`. Role self-heal only runs for
  an active, email-matching partner and never rewrites the owner's admin role.
- Client gate `resolvePartnerAccess(status, cachedRole)` in `src/core/growth.js`: the server probe wins
  the moment it answers, so a demoted/paused partner loses the door and a stale cached `role: 'partner'`
  can never open it. The cached role is only a first-paint fallback while the probe is unknown.
- `/partner` for a non-partner probes once, then shows a toast and stays on the app. If the studio is
  somehow reached, `PartnerStudioScreen` shows a locked screen (no refresh/self-serve button).
- Admin Studio copy now states the rule: save = access for **that email only**; Active toggle off =
  studio band (payouts still settle). Tests: `tests/partnerAccessGate.test.jsx`.

## Owner partner detail + payout workspace (2026-12-26)

- Admin Studio → Partners row **Details** button (and Weekly Payouts → **Full detail & pay**) opens
  `src/features/admin/PartnerDetailDrawer.jsx`: contact + WhatsApp + channel + joined date, payout method
  (copy UPI + `upi://pay` deep link with the exact pending amount pre-filled), rate card, pending /
  lifetime / paid / gross revenue, pending count and month-to-date, opens / signups / passes sold,
  the whole Pass-sales ledger with All/Pending/Paid filters, payout history with UTR copy, latest masked
  signups, and CSV statements (`buildPartnerStatementCsv`).
- Settlement reuses the existing atomic `admin_settle_partner_payout(p_partner_id, p_utr_number, p_admin_note)`
  RPC — it settles every pending conversion at once and writes the payout row. UTR is required; a missing
  UPI ID or zero pending commission disables the button with the reason shown on screen.
- New owner-only RPC `admin_get_partner_detail(p_partner_id UUID)` (STABLE, SECURITY DEFINER, gated by
  `is_admin()`, EXECUTE revoked from anon, buyer emails masked with `mask_email`).
  Migration: `supabase/migrations/20261226_040_admin_partner_detail.sql` (applied on the live project on
  2026-12-26). Tests: `tests/partnerAdminDetailUi.test.jsx` (13 cases).
- Payout readiness floor is still ₹200 (`summarizePartnerPayout`); the drawer only *warns* below it, the
  owner can still settle manually.

## Historical snapshot (2026-12-24)

- Nothing is half done. Everything made so far is in the database and merged to `main`.
- **Incident 24 Dec 2026 — live decks looked dead.** 18 decks were published and anon RLS showed the 4 free ones, but
  the app showed "Decks coming soon": `src/data/decks.js` cached the deck list in IndexedDB with a fixed version and
  served a cached **empty** list forever. Fixed (cache v2, empty list never stored or served, 15-minute TTL) and merged
  to main in PR #168, together with a repair of `syncDeckProgress` (caller passes one object). Until that bundle is
  deployed, a browser keeps the old poisoned cache: Settings → Clear Offline Cache, or open in a private window, shows
  the decks immediately because the rows are live.
- **Deploy blocker (owner action, not code):** the Vercel check on main fails with *build rate limit — upgrade to Pro*,
  so the merged fix is not on the site yet. Builds resume when the daily limit resets, or on a Pro plan.
- **All 60 short notes are made** (20 live, 40 hidden). Next item: **60 flashcard decks (18 made, 42 to go; batch 2 running)** — **all 18 made ones are live** (4 free, 14 paid);
  run `node content-engine/next.mjs cards` (12 per batch, still one deck at a time) to get the exact tasks.
- Batch 1 of 12 is open: `synonyms-and-antonyms`, `idioms-and-phrases`, `percentage-profit-loss-and-expenditure`,
  `speed-time-and-distance` are in (hidden v1, md5 checked, verify null). Next four: cloze, ratio, time-and-work, sports.
- **The flashcard pipeline is built and proved on one deck** (`docs/ICG-FLASHCARDS-PLAN.md`): 8 stages, a machine gate
  (`content-engine/check-cards.mjs`, checked against 12 known failure types), the SQL pair `insert-cards.sql` /
  `verify-cards.sql`, the tracker `docs/ICG-FLASHCARDS.md` and the command `next.mjs cards`. Pilot deck:
  `icg-synonyms-and-antonyms-cards`, 25 cards, hidden, version 2, md5 `7fed7aee…`, verify `problems` null, open book 24/40.
- **Forty notes are hidden now** (`draft`, waiting for the owner to publish): `geometry` 58/58,
  `number-system-decimals-lcm-and-hcf` 57/57, `one-word-substitution` 48/49, `mensuration-and-volume` 57/57,
  `modern-history-and-freedom-movement` 56/58, `indian-geography` 54/57,
  `neighbours-countries-capitals-and-currencies` 43/49, `climate-and-environment` 49/50,
  `art-culture-dance-religion-and-heritage` 40/40, `matter-and-measurements` 9/9, `work-energy-and-power` 8/8,
  `heat-and-temperature` 8/8, `sound-and-waves` 46/48, `metals-and-non-metals` 48/48,
  `carbon-compounds` 47/48, `algebra` 57/59, `punctuation` 38/40,
  `direct-and-indirect-speech` 40/40, `active-and-passive-voice` 40/40, `number-and-letter-series` 40/40,
  `spelling-and-unscrambling` 40/40, `universe` 40/40, `atomic-structure-and-periodic-table` 40/40,
  `basic-computer-science` 40/40,
  plus sixteen uploaded on 2026-12-24 whose covered/total count is still `-` in the tracker: `economy`,
  `basic-trigonometry`, `constitution-and-polity`, `magnetism`, `acids-bases-and-salts`, `coding-decoding`,
  `logical-reasoning`, `sentence-completion-and-correction`, `spatial-and-non-verbal-ability`,
  `analogy-classification-and-associative-ability`, `grammar-and-parts-of-speech`, `statistics`,
  `probability-and-set-theory`, `food-nutrition-and-health`, `diseases`, `vocabulary-and-usage-of-words`.
  The 20 older notes are `live`.
- Dated facts to re-check before the exam: the `indian-geography` coastline figure (11,098.81 km, 2025 revision),
  the `climate-and-environment` line on COP31 at Antalya (November 2026, no Antalya Pact), the `economy` lines on
  GST 2.0 (5% and 18%, plus 40% for luxury, since 22 Sep 2025) and on MGNREGA being replaced by the VB-G RAM G Act
  on 1 July 2026 (125 days).
- The owner may say **"current affairs refresh"** 2-3 days before the exam: re-check the dated facts in the Current Affairs,
  Sports, Awards and Discoveries notes (web search), correct them in the database and raise `version`.

## Owner's rules

- ICG Assistant Commandant (`icg-cgcat`) only, one exam at a time.
- Order: chapter sets (2 × 20 Q per chapter) → full mocks → PYQs → short notes → flashcards.
- Quantity matters a lot. "Quality" means a high chance of the question type appearing in the exam, not hardness,
  plus good solutions. Level must match the real paper (direct, easy to moderate, speed oriented).
- Quality must stay the same from the first chapter to the last.
- Notes: not long, excellent, pattern and trend based, research based, with short tricks; English and Hindi versions.
- The owner cannot check questions. Verification is the agent's job: no wrong question or answer.
- Solutions have 3 coloured blocks and stay short: (1) `short_trick`: trick or memory trick, else a one-line direct way;
  (2) `detailed`: explanation and concept; (3) `exam_trap`: where students go wrong.
- English mode: English with a little Hinglish is fine. Hindi mode: Hindi only, hardly any English terms.
- PYQs: verify answers independently, reword, own solutions, label honestly ("Official Model Paper", "memory-based"); never label invented questions as PYQ; no paywall bypass.
- Master prompts live in `content-engine/` (created 2026-12-22 at the owner's request).
- Publish drafts only after the owner confirms (Admin Studio → Manage → Publish).

## Historical state (2026-12-24)

- Exam: CGCAT Stage-I tentatively 16 Jan 2027. 100 MCQ, 120 min, +4/−1, 25 each in 4 sections.
- App registry is updated to the official 4 sections / 60 chapters.
- All 120 chapter sets are live (2,400 questions).
- Full mocks (8 × 100 Q): Mock 1 is live (free). Mocks 2 to 8 are live (paid);
  the owner publishes mocks himself in Admin Studio, so the agent only uploads and reports.
  All 8 mocks are made. PYQ tab: `icg-cgcat-official-model-paper` (100 Q, free) is live; see `docs/ICG-PYQ-PLAN.md`.
  Next in the plan: short notes, then flashcards. Mock prompt `content-engine/types/full-mock.md`,
  tracker `docs/ICG-MOCKS.md`. `docs/PROGRESS.md` has the chapter sets; the database is the truth.
- The first 100 sets were re-checked on 2026-12-23 and corrected in the database (Hindi solutions only compared with the
  English by numbers and option letters, not read line by line).
- Plan targets: chapter sets by about 5 Jan, then mocks, PYQs, notes and flashcards by about 15 Jan (targets, not guarantees).
- Short notes (now): one bilingual note per chapter, `docs/ICG-NOTES.md` is the tracker, `content-engine/types/short-notes.md` the prompt.
  Start with `node content-engine/next.mjs notes 4`. The reader (`src/features/study/NoteBody.jsx`) has an EN / Hindi switch.
  The owner accepted the format and length of the pilot. 20 notes are live, 40 are hidden and none are left: all 60 are done.
  Notes are uploaded hidden; the owner publishes them. Raise `version` on every edit, because phones cache notes by version.
  Dated facts (posts, winners, hosts, space missions) in the Current Affairs, Sports, Awards and Discoveries notes were checked on 24 Dec 2026: check them again just before the exam.

- System audit on 2026-12-24: app code, database rules and the Vercel deployment were checked, the bugs found were fixed,
  and a dummy 100-question mock was run from start to scorecard in a browser. Only the ICG path was run this way.

## Open items

- Asked the owner: one free note per subject? Now only notes of Chapters 1-5 (all English) are free. Advised yes; not answered: keep the rule.
- Asked the owner: CDS/NDA PYQ practice sets (labelled as such), and only Mock 1 free? Not answered; change nothing.
- Not run in the app by the agent: Official Model Paper and Mocks 2-8 (their text was checked in the database).
- Known small gaps: Hindi solutions of Mocks 1-3 and Mock 1 solutions 51-100 were not read line by line; the live defence note
  has a few lines without a recorded source (Coast Guard officer rank order, exercise partners, ICBM limit, war list);
  in the Discoveries note the Aryabhata 1975 and Jacquard lines have none. `src/core/contentSchemas.js` (the admin's
  note prompt and validator) does not know the new note fields yet.
- The owner approved full mocks on 2026-12-24 and lets the agent improve the pipeline itself.
- The scorecard shows a rank only from real first attempts of other students (score-only "Top X%" text removed at the owner's request).
- AFCAT (other tab): `afcat-figure-series-and-pattern-completion-set-1` says 5 questions in `total_questions` but has 10,
  and no AFCAT set is free.
- Asked the owner: 4 sets instead of 2 for the 9 tier-A chapters? Not answered yet; keep 2 until they say yes.
- Asked the owner: make Set 1 of the other four of Chapters 1-5 free? The app promises it; only Percentage is free now.
- The payment UPI ID is empty. The owner said (2026-12-24) he will enter it himself (Admin → Pass Manager) and is
  thinking about Razorpay. Do not start Razorpay work until he asks. State of the code: `openRazorpayCheckout` in
  `src/data/passService.js` only opens the checkout; the repo does not load the Razorpay script and has no server-side
  order or payment check, so a paid Pass would not switch on by itself.
