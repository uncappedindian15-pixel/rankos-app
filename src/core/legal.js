/**
 * RankVolt — Legal documents (single source of truth).
 *
 * OWNER NOTE (launch, 25 Dec 2026):
 * - These texts are rendered BOTH in the in-app legal modal (Login / Profile)
 *   and on the public, login-free pages /privacy-policy, /terms-of-service
 *   and /refund-policy (required by payment gateways & app stores).
 * - To change the support/grievance email or the refund window, edit
 *   LEGAL_CONFIG below — every screen updates from here.
 * - This is a good-faith, India DPDP Act aligned draft prepared for launch.
 *   Before large-scale paid launch, get it reviewed by a qualified Indian
 *   lawyer once. Nothing here promises exam selection or government affiliation.
 */

export const LEGAL_CONFIG = {
  brand: 'RankVolt',
  website: 'https://rankvolt.in',
  supportEmail: 'supportrankvolt@gmail.com',
  grievanceEmail: 'supportrankvolt@gmail.com',
  effectiveDate: '25 December 2026',
  lastUpdated: '25 December 2026',
  jurisdiction: 'India',
  refundWindowDays: 7,
  refundSettlementDays: '5–7 business days',
};

export const LEGAL_DOC_IDS = ['privacy', 'terms', 'refund'];

export const LEGAL_PATHS = {
  privacy: '/privacy-policy',
  terms: '/terms-of-service',
  refund: '/refund-policy',
};

// ---------------------------------------------------------------------------
// Privacy Policy
// ---------------------------------------------------------------------------
const privacy = {
  id: 'privacy',
  title: 'Privacy Policy',
  subtitle: 'How RankVolt collects, uses and protects your personal data',
  summary: [
    'RankVolt uses Google Sign-In only — we never see or store your password.',
    'Your data (attempts, mistakes, XP) is used only to sync your progress. We never sell your data or track you for advertising.',
    'You can export all your data (JSON) or permanently delete your account anytime from Profile → Account & Privacy.',
  ],
  sections: [
    {
      heading: '1. Who we are',
      paragraphs: [
        `RankVolt ("RankVolt", "we", "us") is an independent online exam-preparation platform for AAI JE (ATC), AFCAT, ICG Assistant Commandant (CGCAT), UPSC CDS and UPSC NDA aspirants. This Privacy Policy explains what personal data we collect when you use the RankVolt website and app (the "Service"), why we collect it, and the choices you have. It is aligned with the Digital Personal Data Protection Act, 2023 (DPDP Act) of India.`,
        `RankVolt is not affiliated with AAI, the Indian Air Force, the Indian Coast Guard, UPSC, the Indian Army, Navy or any government body. Exam names are used only to describe the exams our practice content prepares you for.`,
      ],
    },
    {
      heading: '2. Data we collect',
      paragraphs: [
        'Account data (via Google Sign-In): your name, email address and profile-photo URL returned by Google. We never see or store your Google password — sign-in is handled securely by Google.',
        'Learning data you generate: your target exam, test attempts and answers, scores, accuracy, Mistake Vault entries, bookmarked/revised notes, XP, streak and level, avatar preference, and study targets.',
        'Referral data (only if applicable): a referral or partner code you entered or arrived with, so free-day benefits can be credited correctly.',
        'Payment data (only when you buy RankVolt Pass): if you pay by UPI manually, the UTR number / payment confirmation you share with us; if you pay through an online payment gateway, the payment is processed by that gateway/payment provider — we do not store your card number, UPI PIN or bank credentials.',
        'Technical data: basic device/browser information, app version and offline-cache data needed to keep the app working (for example, downloaded notes so they open offline).',
      ],
    },
    {
      heading: '3. Why we use your data',
      paragraphs: [
        'To create and sign you into your account, and to remember your target exam and progress across devices.',
        'To run tests, scorecards, the Mistake Vault, revision reminders and the Weekly Rankers leaderboard.',
        'To activate and verify paid Pass purchases, prevent abuse/fraud, and respond to support or refund requests.',
        'To keep the Service secure and fix bugs. We do not sell your personal data, and we do not use it for third-party advertising or cross-site ad tracking.',
      ],
    },
    {
      heading: '4. Local storage on your device',
      paragraphs: [
        'RankVolt uses browser local storage / IndexedDB to save your session, progress snapshot, downloaded papers/notes and any in-progress test, so the app opens fast and a test can be resumed after interruption. You can clear this anytime from your browser settings; cloud-synced progress is restored on next sign-in.',
      ],
    },
    {
      heading: '5. Who we share data with',
      paragraphs: [
        'Service providers that make RankVolt run: Google (sign-in), Supabase (database and authentication hosting, India region — ap-south-1 / Mumbai), our website hosting provider, and — when online checkout is used — the payment gateway/payment provider.',
        'Other students, only to the extent needed for the leaderboard: your display name, avatar and score/XP may be shown on the Weekly Rankers leaderboard.',
        'Authorities, only when legally required: if a court or government authority lawfully requires disclosure, or to protect the rights, safety and security of students and the Service.',
        'We never sell personal data to advertisers or data brokers.',
      ],
    },
    {
      heading: '6. Your rights (DPDP Act)',
      paragraphs: [
        'Access & export: download a complete copy of your data (JSON) from Profile → Account & Privacy → "Export My Data".',
        'Correction: update your name/avatar/exam anytime in the app, or email us to correct account data.',
        'Erasure: permanently delete your account and cloud profile from Profile → Account & Privacy → "Delete Account", or email us and we will erase it. Payment records are retained only as long as required by law.',
        'Grievance: raise any privacy concern with our grievance contact below. We acknowledge grievances promptly and aim to resolve them within 15 working days.',
        'Consent withdrawal: you may stop using the Service and delete your account at any time. Withdrawing consent does not affect processing already carried out lawfully.',
      ],
    },
    {
      heading: '7. Security',
      paragraphs: [
        'Data is transmitted over encrypted HTTPS connections. Access to the database is protected by row-level security so students can only access their own records. Google sign-in means we never hold your password. No system is 100% secure, but we follow reasonable safeguards and will notify affected users and authorities of a personal-data breach as required by law.',
      ],
    },
    {
      heading: '8. Children',
      paragraphs: [
        'RankVolt is intended for exam aspirants. If you are under 18, please use the Service with the consent and supervision of a parent or legal guardian. Accounts found to be operated by a child without such consent may be removed on notice.',
      ],
    },
    {
      heading: '9. Changes to this policy',
      paragraphs: [
        'We may update this Privacy Policy from time to time. Material changes will be announced in the app and the "Last updated" date above will change. Continued use of the Service after an update means you accept the updated policy.',
      ],
    },
    {
      heading: '10. Contact & grievance officer',
      paragraphs: [
        `For privacy questions, data export/erasure help, or grievances, contact us at ${LEGAL_CONFIG.supportEmail}. Please write from your registered email and include your registered name and target exam so we can find your account quickly.`,
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Terms of Service
// ---------------------------------------------------------------------------
const terms = {
  id: 'terms',
  title: 'Terms of Service',
  subtitle: 'Rules for using RankVolt accounts, tests, notes and RankVolt Pass',
  summary: [
    'RankVolt is an independent practice platform — not affiliated with any government exam body.',
    'Start free: content explicitly marked Free and eligible Mistake Vault items with verified source access. Remaining locked content unlocks with RankVolt Pass.',
    'Pass is a one-time payment — no AutoPay, no auto-renewal. Refund rules are in the Refund Policy (7-day money-back).',
  ],
  sections: [
    {
      heading: '1. Acceptance & eligibility',
      paragraphs: [
        'By creating an account or using RankVolt, you agree to these Terms of Service and our Privacy Policy and Refund Policy. RankVolt is an independent exam-preparation service for AAI JE (ATC), AFCAT, ICG AC (CGCAT), UPSC CDS and UPSC NDA. It is not affiliated with AAI, the Indian Air Force, the Indian Coast Guard, UPSC or the Indian Armed Forces.',
        'You must be 18 or older, or use the Service with a parent/guardian\'s consent if you are under 18. You are responsible for activity on your account — please keep your Google account secure.',
      ],
    },
    {
      heading: '2. Your account',
      paragraphs: [
        'Sign-in is only through Google ("Continue with Google"). One person should use one account; sharing accounts or selling access is not allowed. Your display name, avatar, scores and XP may appear on the Weekly Rankers leaderboard. If any information is inaccurate, update it in the app or contact support.',
      ],
    },
    {
      heading: '3. Always Free vs RankVolt Pass',
      paragraphs: [
        'Always Free (no payment): content explicitly marked Free and eligible Mistake Vault save/view/re-attempt/practice when its source content is free or its completed attempt is server-verified. Other content opens only when explicitly marked Free or with an active Pass.',
        'RankVolt Pass (paid, one-time): unlocks all 5 exams and all chapter-wise mock sets, full mocks, PYQ vaults, short notes, flashcards and custom tests. Pass is sold as a 3-month plan and a 1-year plan at the prices shown in INR (inclusive of applicable taxes unless stated otherwise) at checkout.',
        'Pass is a ONE-TIME payment. There is no AutoPay, no auto-renewal and no recurring charge. Your Pass activates after payment confirmation and remains valid for the plan duration (90 days for 3 months; 365 days for 1 year) counted from activation.',
        'Founding-offer prices may change for future purchases. Price changes do not affect a Pass you have already bought during its validity.',
      ],
    },
    {
      heading: '4. Fair use — please do not',
      paragraphs: [
        'Scrape, bulk-download, copy or redistribute questions, notes or flashcards, or build a competing database from our content.',
        'Manipulate scores, XP, leaderboard or referral benefits (fake accounts, bots, automated attempts), or try to bypass Pass gates.',
        'Share purchased content publicly, resell access, impersonate RankVolt staff/other students, or misuse the app, APIs or support channels.',
        'Accounts found abusing the Service may be suspended or terminated after notice where appropriate.',
      ],
    },
    {
      heading: '5. Content accuracy & exam information',
      paragraphs: [
        'We work hard to keep marking schemes, PYQ labelling and notes accurate, and we label papers honestly (for example, official model papers vs memory-based papers). Practice questions are original or appropriately reworded; invented questions are never labelled as previous-year questions.',
        'Exam pattern, syllabus, dates and marking can change. Always verify the official notification and answer keys on the respective government portal (AAI, IAF/AFCAT, Indian Coast Guard, UPSC). RankVolt does not conduct the real exams and does not guarantee selection, rank or marks.',
      ],
    },
    {
      heading: '6. Intellectual property',
      paragraphs: [
        'All RankVolt content — questions, solutions, notes, flashcards, design and software — is owned by RankVolt or used under licence. You get a personal, non-transferable licence to use it for your own preparation. Your attempts and progress data belong to you; you grant us the licence needed to store and display them to run the Service (including leaderboard display).',
      ],
    },
    {
      heading: '7. Referral & free-day benefits',
      paragraphs: [
        'Referral/partner benefits (such as free Pro days) are promotional, may change or end for new sign-ups, can be withdrawn for abuse/fraud, and have no cash value. Eligibility requires a genuine first completed test as described in the app.',
      ],
    },
    {
      heading: '8. Service availability',
      paragraphs: [
        'We aim to keep RankVolt available 24×7, but the Service is provided "as is" without warranties of uninterrupted availability. Content may be edited, corrected or removed to fix errors or follow official updates.',
      ],
    },
    {
      heading: '9. Limitation of liability',
      paragraphs: [
        'To the maximum extent permitted by law, RankVolt is not liable for indirect or consequential losses (including lost exam opportunities). Our total liability arising from the Service is limited to the amount you paid to RankVolt in the 12 months before the claim. Nothing in these Terms limits rights that cannot be limited under Indian consumer law.',
      ],
    },
    {
      heading: '10. Cancellation, refunds & account deletion',
      paragraphs: [
        'Paid Pass cancellation and refunds are governed by our Refund Policy (7-day money-back window). You can delete your account anytime in Profile → Account & Privacy; deletion removes your progress and any unused Pass validity tied to that account.',
      ],
    },
    {
      heading: '11. Changes & governing law',
      paragraphs: [
        'We may update these Terms; material changes will be announced in the app with a new "Last updated" date. These Terms are governed by the laws of India. For grievances, email us first (below) — we respond within 15 working days.',
      ],
    },
    {
      heading: '12. Contact',
      paragraphs: [
        `Questions about these Terms: ${LEGAL_CONFIG.supportEmail}. Please mention your registered email and the screen you are asking about.`,
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Cancellation & Refund Policy
// ---------------------------------------------------------------------------
const refund = {
  id: 'refund',
  title: 'Cancellation & Refund Policy',
  subtitle: 'RankVolt Pass money-back rules — simple and student-friendly',
  summary: [
    '7-day money-back: email us within 7 days of buying the Pass and get a full refund.',
    'Payment succeeded but the Pass did not activate? Paid twice by mistake? You still get a full refund.',
    'Approved refunds reach your original account/UPI within 5–7 business days.',
  ],
  sections: [
    {
      heading: '1. Our promise — 7-day money-back',
      paragraphs: [
        `If you buy RankVolt Pass and change your mind, email us within ${LEGAL_CONFIG.refundWindowDays} days of your payment date and we will refund the full amount paid for that Pass. No questions about small use in the first days — if RankVolt is not right for you, you should not be out of pocket.`,
      ],
    },
    {
      heading: '2. Always fully refundable',
      paragraphs: [
        'Payment succeeded but the Pass was not activated/visible on your account (a technical issue).',
        'Duplicate or mistaken double payment for the same plan.',
        'Payment deducted but the order failed on our/payment provider side.',
        'Refund requested within the 7-day window in Section 1, without fraud or misuse.',
      ],
    },
    {
      heading: '3. After the 7-day window',
      paragraphs: [
        'RankVolt Pass is a digital service that activates instantly. After 7 days, change-of-mind refunds are not available because the content has been delivered and used over time. However, the cases in Section 2 (non-activation, duplicate payment, payment-provider failure) remain fully refundable whenever they are proved, even after 7 days.',
        'Free days earned through referrals, promotions or gifts involve no payment and are therefore not refundable in cash. A Pass obtained by fraud/abuse may be revoked without refund after notice.',
      ],
    },
    {
      heading: '4. How to request a refund',
      paragraphs: [
        `Email ${LEGAL_CONFIG.supportEmail} from your registered RankVolt email with: (1) your registered name and email, (2) Pass plan (3 Months / 1 Year) and amount paid, (3) payment date and UTR number or payment/order ID from your UPI app, bank statement or payment receipt, and (4) a one-line reason. For manual UPI payments, attach the payment screenshot/UTR if handy.`,
        'We will verify the payment against our records and reply on the same email. Please do not raise a chargeback before giving us a chance to resolve it within the timelines below — it helps you get the money back faster.',
      ],
    },
    {
      heading: '5. Timelines & how the money returns',
      paragraphs: [
        `After approval, refunds are processed to the original payment method (same UPI account / bank / card used at checkout) within ${LEGAL_CONFIG.refundSettlementDays}. Bank/UPI settlement time after we release the refund is handled by your bank. If a payment was debited but the order never completed on the payment provider side, your bank/payment app may reverse it automatically as well — share the UTR with us so we can confirm from our side.`,
      ],
    },
    {
      heading: '6. Cancellation of auto-anything',
      paragraphs: [
        'RankVolt Pass is one-time: there is no AutoPay, subscription renewal or recurring charge to cancel. If you see a recurring charge mentioning RankVolt, email us immediately with the UTR/order ID — it is not our billing model and we will help trace/refund it.',
      ],
    },
    {
      heading: '7. Account deletion & refunds',
      paragraphs: [
        'Deleting your account (Profile → Account & Privacy) removes your progress and Pass validity. If you also want a refund within the 7-day window, email us first or together with the deletion request — after full account erasure we may need your payment UTR to verify and repay you.',
      ],
    },
    {
      heading: '8. Contact for refunds & grievances',
      paragraphs: [
        `Refund help: ${LEGAL_CONFIG.supportEmail}. We acknowledge refund requests promptly and aim to complete verification and release approved refunds within ${LEGAL_CONFIG.refundSettlementDays} of receiving complete details.`,
      ],
    },
  ],
};

export const LEGAL_DOCS = { privacy, terms, refund };

export function getLegalDoc(id) {
  return LEGAL_DOCS[id] || LEGAL_DOCS.privacy;
}
