# Payment & exam-context incident — 26 Dec 2026

Owner reported three things from phone screenshots:

1. Home header: exam name/date looked wrong, and the PRO badge appeared twice.
2. Scorecard: two identical share icons side by side.
3. Payment: a student got the Pass, but after refreshing the app the Pass was gone.

Everything below was checked against the live database (project `rankvolt`) and
the code, not guessed.

---

## 1. Exam name / badge on Home

- The date line was a **hardcoded fallback**: `getExamDateInfo()` returned
  `"Live 2026 Cycle"` whenever the exam registry had no `examDate`. No exam in
  `src/core/exams.js` has a real date, so every student — including an AFCAT
  paper scheduled for Feb 2027 — saw a made-up "Live 2026 Cycle".
- The exam-name fallback was `'AAI JE (ATC)'`, so a missing target exam would
  label an AFCAT/ICG dashboard with someone else's exam.
- `targetExamId` fallback was also `'aai-je-atc'`.
- Home rendered **two PRO pills**: one in the exam meta row and one gold pill
  below it with the same "Active till …" text.

Fix:
- Header meta now shows a real countdown only when the registry has a real
  date; otherwise the real paper pattern from the registry
  (`AFCAT · 100 Qs · 120 min · +3 / −1`) with `aria-label="Exam pattern"`.
- Exam name falls back to the real registry name / uppercased id — never another
  exam.
- One PRO status only (the compact chip in the meta row). The free-plan upsell
  pill stays for non-pass students.
- Test: `tests/reportedBugs.test.jsx` → "Home exam header".

## 2. Two share buttons on the scorecard

Both buttons used `Share2` with labels hidden below `sm`, so a phone showed two
identical gold/secondary icons.

Fix: distinct icons and always-visible short labels — `PNG` (secondary,
`Download` icon) and `9:16` (secondary, `Smartphone` icon), full labels from
`sm` upward. Distinct `aria-label`s. The right-hand `Retake` keeps the single
primary accent.

Also added exam context to the result card: `AFCAT · Test Result` plus
`20 questions · +3 / −1`. A student preparing for two exams could not tell which
paper (and which marking) a scorecard belonged to.

## 3. Pass disappears after refresh

### What the data showed

Student `thinkpositive9414@gmail.com` (AFCAT, uid `f150ecda…`):

| Table | Rows |
|---|---|
| `payments` | 2 × `paid` ₹99 (`pay_UGM6VGKbogLNcD`, `pay_UGMmyah1jomAUU`) + 16 abandoned `created` orders |
| `subscriptions` | 2 rows, **both `revoked`** (`ends_at` 2027-03-25 and 2027-06-23) |
| `profiles` | `pro_expires_at = NULL`, `active_plan_id = NULL` |

So ₹198 was collected and the account ended with **zero entitlement**. The app
was right to show "no Pass" after a refresh — the rows said so.

Two separate defects:

1. **No recovery path.** `admin_revoke_pass()` is one-way (revokes rows, nulls
   `pro_expires_at`). `admin_grant` would add *new* days the student never
   bought. Nothing could rebuild entitlement from the payment ledger.
2. **Client read only the newest subscription row**
   (`.order('created_at', desc).limit(1)`), so any newer revoked/expired row
   shadowed an older still-valid paid row — a straight regression for
   refresh-time resolution.

### Fixes shipped

- `src/core/pass.js` → `pickBestSubscription(rows)`: chooses the **longest
  still-valid active** row, falls back to the newest row so the UI can honestly
  say "expired". Unit-tested (newest revoked vs older active; stacked plans;
  malformed input).
- `src/data/passService.js` → `fetchMySubscription` reads the last 20 rows and
  uses that helper.
- `supabase/migrations/20261226_020_pass_entitlement_restore.sql` +
  `restorePassFromPayments()` → owner-only, idempotent
  `admin_restore_pass_from_payments(user_id)` RPC. It reactivates the
  subscription row that belongs to the latest **paid** payment (or inserts one
  if the row is gone) and rebuilds `profiles.pro_expires_at`. It never invents
  days and never runs automatically — a revoked Pass can be a refund or an
  abuse block, so a human decides.
- Admin → Pass Manager: non-active students now show
  **"Restore from payment"** next to Grant/Revoke.
- Applied to the live project (function only; no student data was modified).

### Checkout "gadbaadi" (8 orders in 400 ms)

The ledger had 8–10 `created` orders per purchase attempt. `offerAction` guarded
with React state, which is async, so a fast double-tap opened several orders.
Now a synchronous `useRef` in-flight lock releases in `finally`.

### Owner action needed

The affected student is **not** auto-repaired by design. After the deploy:
Admin Studio → Pass Manager → find the student → **Restore from payment**.
That restores the ₹99 + ₹99 they paid (expiry 23 Jun 2027). If the Pass was
revoked on purpose (refund/abuse), do nothing.

## Also fixed: cross-exam papers

The same account had an **ICG test in progress while its target exam is AFCAT**,
which is how an ICG paper (+4/−1, `/80`) produced a scorecard under an AFCAT
dashboard.

- `startTestSession` now refuses a paper whose `examId` differs from
  `targetExamId` and explains which exam it belongs to.
- The Home "Resume" pill hides drafts from another exam (the draft is kept, not
  deleted, and re-appears when the student switches back).

## Verification

- `npm test` → 191 passed (new `tests/reportedBugs.test.jsx`, 10 cases).
- `npm run lint` → 0 errors (2 pre-existing warnings).
- `npm run build` → success.
- Migration applied to the live project; nothing was restored or granted.
