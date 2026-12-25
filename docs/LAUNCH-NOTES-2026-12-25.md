# Launch Notes — 25 Dec 2026 (UI/UX + Legal)

Owner ke kehne par: app ko launch-ready, saaf (decluttered), bada text, aur
students ke liye zero-confusion banaya. Payment gateway abhi NAHI chheda —
backend me Razorpay/UPI hook pehle jaisa hi hai.

## Kya change hua

### Legal (koi dikkat nahi honi chahiye)
- Nayi ek-jagah source file: `src/core/legal.js` — Privacy Policy, Terms of
  Service, Cancellation & Refund Policy. Support/grievance email aur refund
  window yahi se badalti hai (`LEGAL_CONFIG`).
- Public URLs (bina login khulte hain — payment gateway / Play Store ke liye):
  `/privacy-policy`, `/terms-of-service`, `/refund-policy` (+ sitemap me jode).
- Har doc ke upar "Simple words me summary" (Hinglish) — student pehle wahi padhta hai.
- Refund rule (student-friendly): **7 din money-back** — payment ke 7 din ke
  andar email par full refund; duplicate payment / Pass activate na hone par
  hamesha full refund; approve ke 5–7 business days me original account me.
- In-app legal modal bhi ab poora doc dikhata hai (pehle sirf 4 line thi),
  Privacy/Terms/Refund tabs ke saath. Login aur Profile dono jagah links hain.
- ⚠️ Owner confirm karein: grievance email abhi personal Gmail hai (code me
  pehle se wahi tha). Brand email (jaise support@rankvolt domain) ho to
  `src/core/legal.js` me ek line badalni hai. Launch se pehle ek baar
  lawyer review bhi karwa lena — ye draft DPDP-aligned hai, final advice nahi.

### PWA Install ("link open karte hi install aana chahiye")
- Chrome ka `beforeinstallprompt` ab `main.jsx` me sabse pehle capture hota
  hai (pehle React mount hone tak event miss ho sakta tha — isiliye kabhi
  "Install dabate hi steps dikhte the, install nahi hota tha").
- Login page par hi bada "Install RankVolt App" button hai (login se pehle).
  Native prompt mile to 1 tap me install; iPhone/in-app browser par
  step-by-step guide sheet.
- Login → exam choose → install sheet auto-show (pehle jaisa), TopBar me bhi
  labelled Install pill. Service worker cache v11-launch bump.

### First-time flow
- Login page: ab 3-step flow dikhta hai (1 Login → 2 Exam choose → 3 FREE mock).
- Exam picker: pehle pehla exam auto-select tha (galat exam me entry ka risk).
  Ab student khud ek exam tap karke hi aage badhega; CTA par selected exam ka
  naam dikhta hai. "Step 2 of 2" heading ke saath.

### Home declutter + text size
- Base font 14px → 16px (rem text ~14% bada), system type scale bhi +1 notch.
- Home: 2 bade progress boxes hata kar **ek saaf progress strip**
  (Readiness / Accuracy / Questions / Syllabus + streak bars).
- Upar wala 3-pill tools strip hata diya — ab "More tools" ek compact row me
  study options ke neeche hai. Ek hi bada primary CTA rakha hai.
- Study tiles plain language me: **Chapter-Wise Mocks** ("Ek chapter ke 20
  sawal"), PYQs, Full Mocks, Short Notes, Flashcards — Hinglish subtitles.

### Renaming: "Chapter Blocks" → "Chapter-Wise Mocks"
- Student ko dikhne wala saara text badla (Home, Exam Workspace, Drawer,
  Resume sheet, Custom Test, Pass poster, Paywall, daily goals).
- Andar ka data/code naam (`block_number`, pillar id `blocks`) NAHI badla —
  koi data migration nahi, purana content waise hi chalega.

### Pass poster
- Hero me perk chips (All 5 Exams · No AutoPay · 7-Day Money-Back),
  "7 din me full refund" trust line + Refund Policy link, aur neeche
  3 common sawal (activation / AutoPay / refund) ki FAQ.
- Galat "94+ Chapters" highlight hata kar "Har Chapter · All Sets" kiya.

## Owner ko confirm karna hai (code me ek jagah badlega)
1. Refund window 7 din theek hai? (`src/core/legal.js` → `refundWindowDays`)
2. Support/grievance email personal Gmail hi rakhein ya brand email?
3. Payment gateway jab lagao (Razorpay/UPI) — legal pages ready hain,
   sirf checkout wiring karni hogi, policy dobara nahi likhni.

## Tests
- Poora suite green: node tests 71/71, vitest 87/87 (naye `legalLaunch` tests
  samet), lint me sirf ek purani warning (content-engine, is change se alag).
- Rename ki wajah se kuch test expectations naye naam par update ki gayi hain
  (home/appRendering/admin/ultra) — behaviour wahi, sirf label badla.
