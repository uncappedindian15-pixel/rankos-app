# RANKOS Phase 3 Human + Browser-Gemini Execution Pack

This pack is based on the checked-in Phase 1/2 implementation on `arena/89a5ac00-rankos-app`.

## What the repository currently expects

- `vercel.json` only rewrites non-API/non-asset routes to `/index.html`; Vercel auto-discovers every file in `api/` as a Function. No extra Vercel route is required.
- The public browser catalog uses `VITE_R2_PUBLIC_CDN_URL` and fetches `catalog_manifest.json` plus immutable `*.public.json` artifacts from R2.
- Server Functions use `R2_PUBLIC_CDN_URL`, `R2_PUBLIC_BUCKET`, `R2_PRIVATE_BUCKET`, and the R2 S3 credentials.
- `FIREBASE_SERVICE_ACCOUNT_JSON` is an optional alternative. Use either that one JSON variable or the three explicit Firebase Admin variables; the code gives the JSON variable precedence if both are set. Recommended: use the three explicit variables in Vercel.
- `VERCEL_URL` is supplied by Vercel automatically. Do not manually create it unless doing a local API integration test.
- `RAZORPAY_KEY_ID` is used by the server and `VITE_RAZORPAY_KEY_ID` is used by browser Checkout. They can contain the same public Key ID, but `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` must never receive a `VITE_` prefix.
- `firestore.rules` intentionally keeps legacy `/tests` and `/test_questions` reads for migration fallback. Before calling production secure, delete or sanitize any legacy answer-bearing documents after verifying the R2 artifacts. New private keys belong in R2 private storage and Admin-only Firestore collections.

## Recommended order

1. Step A — Cloudflare R2.
2. Step B — Firebase project, Admin key, Auth domains, and exact rules.
3. Step C — Vercel environment variables and redeploy.
4. Step D — Grant the Firebase `admin: true` custom claim.
5. Sign in as the admin and publish at least one validated test through Owner/Admin Studio so R2 gets `catalog_manifest.json`, public artifacts, and private artifacts.
6. Step E — Razorpay Test mode first, then Live mode after a human approves production billing activation.
7. Run the smoke checklist.
8. Step F — optional Play Store/TWA work.

---

## Step A — Cloudflare R2

Isse public question catalog/CDN aur private server-only answer-key storage ready hota hai; private bucket kabhi public mat karna.  
Login: haan, Browser Gemini ko Cloudflare account mein login state chahiye; password/OTP khud enter na karna.

```text
BROWSER GEMINI PROMPT — STEP A

Open https://dash.cloudflare.com/ and work only in the Cloudflare account and R2 resources belonging to RANKOS. Do not guess an account, bucket, domain, or credential. If the user is not already logged in, ask the user to log in; never type or request the password, OTP, recovery code, or API token. Pause and ask the user before clicking any final payment/billing confirmation or entering passwords/OTP.

Goal: configure exactly two R2 buckets for the RANKOS Vercel project at https://rankos-app-gamma.vercel.app/.

1. Open R2 Object Storage.
2. Create a bucket named exactly `rankos-public` if it does not already exist. Use the default compatible settings unless Cloudflare requires a location choice; do not create a differently named bucket.
3. Create a second bucket named exactly `rankos-private` if it does not already exist.
4. For `rankos-public`, enable public access. Prefer an R2.dev public URL for the first launch if a custom CDN domain is not already configured. If a verified custom domain already exists, it may be used instead. The final public URL must serve `catalog_manifest.json` and public test objects directly over HTTPS. Do not use the S3 API endpoint as the browser CDN URL.
5. For `rankos-private`, leave public access disabled. Do not enable R2.dev or a public custom domain for this bucket.
6. Configure CORS on `rankos-public` by opening the bucket Settings → CORS Policy and pasting this exact JSON:
[
  {
    "AllowedOrigins": [
      "https://rankos-app-gamma.vercel.app",
      "http://localhost:5173"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag", "Content-Length"],
    "MaxAgeSeconds": 3600
  }
]
Save the policy. If Cloudflare also exposes a CORS editor for the private bucket, use the same policy only for controlled troubleshooting, but keep the private bucket non-public and do not expose any private object URL to the browser.
7. Find the Cloudflare Account ID shown in the R2 Overview or account URL. Record it as `R2_ACCOUNT_ID`.
8. Open R2 → Manage R2 API Tokens → Create API token. Create a scoped token for RANKOS with Object Read & Write permission and restrict it to the two buckets `rankos-public` and `rankos-private`. Do not grant unrelated account-wide permissions. If Cloudflare shows an expiration option, choose a documented rotation period approved by the user; do not silently choose an unsafe permanent credential.
9. Copy the generated Access Key ID and Secret Access Key exactly once into a secure local password manager or directly into the Vercel environment-variable form in the next step. Do not put them in Git, screenshots, browser history, or a public document.
10. Verify the public URL has no trailing slash and can later be used as:
    `<R2_PUBLIC_CDN_URL>/catalog_manifest.json`
Do not invent the URL. Use the exact R2.dev URL or custom-domain URL shown by Cloudflare.

At the end, list every generated/configured value in exact KEY=VALUE format ready to paste into Vercel, with no markdown table and no extra punctuation:
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_PUBLIC_BUCKET=rankos-public
R2_PRIVATE_BUCKET=rankos-private
R2_PUBLIC_CDN_URL=
VITE_R2_PUBLIC_CDN_URL=
Also state explicitly whether the public URL is R2.dev or a custom domain, and confirm that `rankos-private` remains non-public. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

### Step A human safety check

- `R2_PUBLIC_CDN_URL` and `VITE_R2_PUBLIC_CDN_URL` must be the same HTTPS public base URL, without a trailing slash.
- Never put `R2_ACCESS_KEY_ID` or `R2_SECRET_ACCESS_KEY` in a `VITE_*` variable.
- The private bucket must not be browsable, and its URL must never be put into the frontend.

---

## Step B — Firebase Console

Isse Google login, Admin SDK server access, Firestore metadata, and custom-claim rules secure hote hain.  
Login: haan, Firebase Console login chahiye; Browser Gemini password/OTP enter na kare, aur service-account JSON public chat mein na daale.

```text
BROWSER GEMINI PROMPT — STEP B

Open https://console.firebase.google.com/ and select the Firebase project whose project ID is `rankos-app` (this is the repository's checked-in public fallback; if the account has a deliberately configured VITE_FIREBASE_PROJECT_ID, verify that value before changing anything). Do not create a second project. If the user is not logged in, ask the user to log in; never type or request the password, OTP, recovery code, or private key. Pause and ask the user before clicking any final payment/billing confirmation or entering passwords/OTP.

A. Firebase Web app values
1. Open Project settings → General.
2. Under Your apps, select the existing Web app for RANKOS. If no Web app exists, create one with the nickname `RANKOS Web`; do not enable Firebase Hosting just for this task.
3. Copy the exact Web SDK config values into these names:
   VITE_FIREBASE_API_KEY
   VITE_FIREBASE_AUTH_DOMAIN
   VITE_FIREBASE_PROJECT_ID
   VITE_FIREBASE_STORAGE_BUCKET
   VITE_FIREBASE_MESSAGING_SENDER_ID
   VITE_FIREBASE_APP_ID
Do not modify the values or substitute an API key from another project.

B. Firebase Admin service account
1. In Project settings → Service accounts, choose Firebase Admin SDK.
2. Click Generate new private key and download the JSON only after confirming it is the `rankos-app` project. Store it in a secure private location. Do not upload the JSON to GitHub, R2 public, a screenshot, or a public chat.
3. From that JSON, prepare the three recommended Vercel variables:
   FIREBASE_PROJECT_ID = JSON `project_id`
   FIREBASE_CLIENT_EMAIL = JSON `client_email`
   FIREBASE_PRIVATE_KEY = JSON `private_key`
Preserve the complete `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` PEM value. If the Vercel editor requires one line, use escaped `\n` characters; the server code converts escaped newlines back to real newlines.
4. Do not populate `FIREBASE_SERVICE_ACCOUNT_JSON` when using the three explicit variables. It is an optional alternative, not an additional credential requirement.

C. Google Auth
1. Open Build → Authentication → Sign-in method.
2. Enable the Google provider if it is disabled, select the correct project support email, and save. Do not change unrelated providers.
3. Open Authentication → Settings → Authorized domains.
4. Keep the default Firebase domains. Ensure these exact domains are authorized:
   rankos-app-gamma.vercel.app
   localhost
5. Add each real Vercel preview hostname that will be used for Browser/Preview testing as an exact domain. Do not assume a wildcard is accepted. Do not remove `rankos-app.firebaseapp.com` if it is already present.

D. Firestore database and rules
1. Open Build → Firestore Database. If a database already exists, do not create another one. If it does not exist, start it in Production mode. Firestore location is difficult to change later; if a location must be chosen, pause and ask the user before the irreversible location confirmation. Prefer the region approved by the user, such as the closest supported India region.
2. Open the Rules tab.
3. Replace the editor contents with the exact contents below from `/home/user/rankos-app/firestore.rules`. Do not use the stale embedded App.jsx snippet and do not loosen any rule. Publish the rules only after checking that the text matches the repository file exactly.

rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }

    function isAdmin() {
      return signedIn() && request.auth.token.admin == true;
    }

    function isSelf(uid) {
      return signedIn() && request.auth.uid == uid;
    }

    function changedOnly(fields) {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(fields);
    }

    match /users/{uid} {
      // Admin SDK creates/updates operational fields such as xp, plan and entitlements.
      allow read: if isSelf(uid) || isAdmin();
      allow create: if isAdmin() || (isSelf(uid)
        && request.resource.data.keys().hasOnly([
          'displayName', 'avatar', 'accentSkin', 'targetExam', 'examDate', 'liteMode'
        ]));
      allow update: if isAdmin() || (isSelf(uid) && changedOnly([
        'displayName', 'avatar', 'accentSkin', 'targetExam', 'examDate', 'liteMode'
      ]));
      allow delete: if isAdmin();
    }

    match /attempts/{attemptId} {
      allow read: if isAdmin() || (signedIn() && resource.data.uid == request.auth.uid);
      allow write: if isAdmin();
    }

    match /mistake_vault/{mistakeId} {
      allow read: if isAdmin() || (signedIn() && resource.data.uid == request.auth.uid);
      allow write: if isAdmin();
    }

    match /leaderboard/{uid} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /active_sessions/{sessionId} {
      allow read, write: if false;
    }

    match /payment_events/{paymentId} {
      allow read, write: if isAdmin();
    }

    match /creator_commissions/{commissionId} {
      allow read, write: if isAdmin();
    }

    match /test_private/{testId} {
      allow read, write: if isAdmin();
    }

    match /test_keys/{testId} {
      allow read, write: if isAdmin();
    }

    match /private_tests/{testId} {
      allow read, write: if isAdmin();
    }

    // Public catalog metadata and legacy public test documents remain readable.
    // New publishing uses R2 public artifacts; answer keys are never written there.
    match /test_meta/{testId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /tests/{testId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // Kept for migration compatibility with old public Firestore test packs.
    // New answer keys are stored in test_private and R2 private storage.
    match /test_questions/{testId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /notes/{noteId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /exam_config/{examId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /exam_votes/{voteId} {
      allow read: if true;
      allow create: if signedIn()
        && voteId == request.auth.uid + '_' + request.resource.data.examId
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.keys().hasOnly(['examId', 'uid', 'referralUid', 'createdAt']);
      allow update, delete: if false;
    }

    match /question_reports/{reportId} {
      allow create: if signedIn()
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.keys().hasOnly([
          'reportId', 'testId', 'questionId', 'uid', 'issueType', 'message', 'status', 'createdAt'
        ]);
      allow read, update, delete: if isAdmin();
    }

    match /app_settings/{settingId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // Everything not explicitly listed above is denied by default.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}

E. Remove the legacy answer exposure before production sign-off
1. In Firestore → Data, inspect `tests` and `test_questions` after confirming that the new R2 public artifacts are available.
2. If any legacy document contains `correct_index`, `correctOption`, `answer`, `answer_key`, `solution`, `explanation`, `short_trick`, or `exam_trap`, do not leave it publicly readable. Either delete the legacy document/collection after R2 is verified or sanitize it to public question fields only.
3. Keep `test_meta` metadata and Admin-only `test_private` documents. Do not make `test_private`, `test_keys`, or `private_tests` public.
4. Do not call the system production-secure while answer-bearing legacy documents remain in public-read collections.

At the end, list the Firebase values in exact KEY=VALUE format ready to paste into Vercel. Use escaped newlines for the PEM on one line and include no markdown table:
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
FIREBASE_SERVICE_ACCOUNT_JSON=
Leave `FIREBASE_SERVICE_ACCOUNT_JSON` blank if the three explicit Firebase Admin variables are used. Also report the exact authorized domains and whether the exact rules above were published. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

### Step B human safety check

The public Firebase Web SDK values are not secret, but the Admin private key is. Never use the Firebase Web API key as the Admin credential. The Admin claim is not granted by email in rules; it must be present as `request.auth.token.admin == true`.

---

## Step C — Vercel environment variables and redeploy

Isse browser build ko Firebase/R2/Razorpay public config aur server Functions ko private credentials milte hain.  
Login: haan, Vercel account/project access chahiye; password/OTP Browser Gemini enter na kare.

```text
BROWSER GEMINI PROMPT — STEP C

Open https://vercel.com/dashboard and open the Vercel project that serves `https://rankos-app-gamma.vercel.app/` (search for `rankos-app`). If the user is not logged in, ask the user to log in; never type or request the password, OTP, recovery code, service-account key, R2 secret, or Razorpay secret. Pause and ask the user before clicking any final payment/billing confirmation or entering passwords/OTP.

Use the exact key/value outputs from Steps A, B, and E. Do not invent values. Do not paste secrets into a Git repository, commit, preview URL, or chat transcript.

1. Open Project Settings → Environment Variables.
2. Add each variable below for Production and Preview. Use the Production Razorpay credentials and production webhook secret only for Production. Use Razorpay Test credentials and a Test webhook secret only for Preview if a Preview webhook is configured. Do not mix Test and Live values.
3. Public variables:
   VITE_FIREBASE_API_KEY
   VITE_FIREBASE_AUTH_DOMAIN
   VITE_FIREBASE_PROJECT_ID
   VITE_FIREBASE_STORAGE_BUCKET
   VITE_FIREBASE_MESSAGING_SENDER_ID
   VITE_FIREBASE_APP_ID
   VITE_R2_PUBLIC_CDN_URL
   VITE_RAZORPAY_KEY_ID
   VITE_APP_URL
4. Server-only variables:
   FIREBASE_PROJECT_ID
   FIREBASE_CLIENT_EMAIL
   FIREBASE_PRIVATE_KEY
   R2_ACCOUNT_ID
   R2_ACCESS_KEY_ID
   R2_SECRET_ACCESS_KEY
   R2_PUBLIC_BUCKET
   R2_PRIVATE_BUCKET
   R2_PUBLIC_CDN_URL
   RAZORPAY_KEY_ID
   RAZORPAY_KEY_SECRET
   RAZORPAY_WEBHOOK_SECRET
   CREATOR_REFERRAL_CODES
   CREATOR_COMMISSION_PAISE
   ALLOWED_ORIGIN
5. Set exact stable values where applicable:
   R2_PUBLIC_BUCKET=rankos-public
   R2_PRIVATE_BUCKET=rankos-private
   VITE_APP_URL=https://rankos-app-gamma.vercel.app
   ALLOWED_ORIGIN=https://rankos-app-gamma.vercel.app for Production.
   CREATOR_COMMISSION_PAISE=0 unless the user has intentionally approved a commission.
6. `FIREBASE_SERVICE_ACCOUNT_JSON` is optional. Because the recommended setup uses `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`, leave `FIREBASE_SERVICE_ACCOUNT_JSON` unset or blank. Do not configure both credential methods with different values.
7. Do not manually create `VERCEL_URL`; Vercel supplies it automatically. Do not add any `VITE_` prefix to server-only secrets.
8. For Preview, set `ALLOWED_ORIGIN` to the exact preview origin only if cross-origin calls are being made from that origin. Same-origin Vercel preview requests do not need a wildcard. Never use `*` for a credentialed production API.
9. Check that `FIREBASE_PRIVATE_KEY` retained the full PEM header/footer and newline formatting. The server supports either real newlines or escaped `\n` sequences.
10. Save the variables, open Deployments, and trigger a fresh Redeploy of the current production commit. Redeploy is required because Vite embeds `VITE_*` variables at build time. Do not click any billing-plan upgrade or paid Vercel confirmation; pause and ask the user if Vercel presents one.
11. After redeploy, verify these URLs return the app/assets rather than a Vercel 404:
    https://rankos-app-gamma.vercel.app/
    https://rankos-app-gamma.vercel.app/manifest.json
    https://rankos-app-gamma.vercel.app/sw.js
    https://rankos-app-gamma.vercel.app/.well-known/assetlinks.json
12. Do not expect a browser to access `R2_PRIVATE_BUCKET` or any server secret.

At the end, list every configured environment variable in exact KEY=VALUE format ready to paste into Vercel, grouped under `# Production` and `# Preview`. Include all names below even when an optional value is blank, but never replace a real secret with a made-up value:
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_R2_PUBLIC_CDN_URL=
VITE_RAZORPAY_KEY_ID=
VITE_APP_URL=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
FIREBASE_SERVICE_ACCOUNT_JSON=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_PUBLIC_BUCKET=rankos-public
R2_PRIVATE_BUCKET=rankos-private
R2_PUBLIC_CDN_URL=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
CREATOR_REFERRAL_CODES=
CREATOR_COMMISSION_PAISE=0
ALLOWED_ORIGIN=
Also report the production deployment URL, deployment commit, and whether the fresh redeploy completed. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

### Step C exact environment inventory from `.env.example`

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_R2_PUBLIC_CDN_URL
VITE_RAZORPAY_KEY_ID
VITE_APP_URL
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY
FIREBASE_SERVICE_ACCOUNT_JSON   # optional alternative to the three explicit Admin variables
R2_ACCOUNT_ID
R2_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY
R2_PUBLIC_BUCKET
R2_PRIVATE_BUCKET
R2_PUBLIC_CDN_URL
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
CREATOR_REFERRAL_CODES           # optional allow-list, comma-separated
CREATOR_COMMISSION_PAISE         # optional; default 0
ALLOWED_ORIGIN
VERCEL_URL                       # Vercel-provided; normally do not add manually
```

---

## Step D — Set the Firebase Admin custom claim

Isse sirf Firebase custom claim `admin: true` wala account Owner/Admin Studio aur protected APIs unlock karega.  
Login: Cloud Shell/local terminal aur Firebase service-account access chahiye; password/OTP/private key Browser Gemini enter na kare.

### Exact one-line command

Run this from the repository root after loading `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (or `FIREBASE_SERVICE_ACCOUNT_JSON`) into the terminal environment:

```bash
node scripts/set-admin-claim.mjs --email=pushpendrasinghnitharwal@gmail.com
```

To revoke it later:

```bash
node scripts/set-admin-claim.mjs --email=pushpendrasinghnitharwal@gmail.com --revoke
```

The script also accepts `--uid=<firebase-uid>`. After granting the claim, sign out and sign in again or force an ID-token refresh; an already-issued Firebase token will not immediately contain the new claim.

```text
BROWSER GEMINI PROMPT — STEP D

Open https://console.cloud.google.com/ and use Google Cloud Shell for the Firebase Admin claim operation. If the user is not logged in, ask the user to log in; never type or request the password, OTP, recovery code, or service-account private key. Pause and ask the user before clicking any final payment/billing confirmation or entering passwords/OTP.

1. Open Cloud Shell in the Google/Firebase project `rankos-app`.
2. Clone the repository and enter it:
   git clone https://github.com/uncappedindian15-pixel/rankos-app.git
   cd rankos-app
3. Install dependencies:
   npm ci --omit=dev
4. Use the service-account JSON downloaded in Step B only from a private Cloud Shell file path. Do not paste it into public chat. Set the server credential as a secure shell variable, for example:
   export FIREBASE_SERVICE_ACCOUNT_JSON="$(cat /secure/private/path/rankos-app-service-account.json)"
   If the JSON file is not available, set the three explicit variables instead: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.
5. Run exactly:
   node scripts/set-admin-claim.mjs --email=pushpendrasinghnitharwal@gmail.com
6. Confirm the output says the admin claim was granted for `pushpendrasinghnitharwal@gmail.com`.
7. Do not use an email-only UI toggle as a substitute. The server and Firestore rules require the decoded Firebase token to contain `admin === true`.
8. Remove the temporary service-account file from Cloud Shell after the command succeeds. Do not commit it.
9. Tell the user to sign out and sign back in at https://rankos-app-gamma.vercel.app/ so the new ID token is refreshed.
10. Verify as the owner that Owner/Admin Studio is visible. Verify that a non-admin account cannot open it and that `/api/admin-publish-test` would return `ADMIN_REQUIRED` for that account.

At the end, list the exact command and result in this format, plus any generated keys in exact KEY=VALUE format ready to paste into Vercel. This step generates no new Vercel secret:
ADMIN_CLAIM_EMAIL=pushpendrasinghnitharwal@gmail.com
ADMIN_CLAIM_COMMAND=node scripts/set-admin-claim.mjs --email=pushpendrasinghnitharwal@gmail.com
ADMIN_CLAIM_STATUS=
Do not print the service-account JSON or private key in the final report. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

---

## Required release action after Steps C and D — publish the first R2 test pack

R2 buckets alone do not create a catalog. The admin publishing endpoint validates the test, writes immutable public/private R2 artifacts, updates `catalog_manifest.json`, and writes Firestore metadata/private fallback data.

1. Prepare a real master test JSON accepted by `scripts/validate-question-bank.mjs`. Every question must have one integer answer index, bilingual question/options where required by the validator, and valid solution fields. Do not upload answer-bearing data through any public CDN manually.
2. Open `https://rankos-app-gamma.vercel.app/` after the admin claim token is refreshed.
3. Open Owner/Admin Studio and use **Publish to R2 CDN**.
4. Paste/upload the validated test JSON and publish.
5. Verify that the response succeeds and that the public CDN now serves `catalog_manifest.json`. The private artifact must exist only in `rankos-private`; do not open its URL from a browser.
6. Refresh the app and confirm the catalog uses the R2 manifest. Keep `test_meta` metadata available for the server launch route.

Optional Browser Gemini prompt for this release operation:

```text
BROWSER GEMINI PROMPT — REQUIRED RANKOS CONTENT PUBLISH

Open https://rankos-app-gamma.vercel.app/ and sign in with the Firebase account `pushpendrasinghnitharwal@gmail.com`. If sign-in asks for a password or OTP, pause and ask the user; never enter it yourself. Do not attempt a payment.

1. Confirm the account has a fresh Firebase ID token containing the custom claim `admin: true` by signing out and signing back in if necessary.
2. Open Owner/Admin Studio.
3. Use the `Publish to R2 CDN` workflow.
4. Ask the user for the approved master test JSON if it is not already available in the current task. Do not invent production questions and do not paste secrets into the test JSON.
5. Submit the JSON. The endpoint must be `/api/admin-publish-test`; confirm the response is `ok: true`.
6. Verify the public result by opening the configured `VITE_R2_PUBLIC_CDN_URL` followed by `/catalog_manifest.json`. Confirm it is JSON and contains the published test entry. Do not open or expose the private artifact URL.
7. Verify the app catalog refreshes from the R2 manifest and that the test can launch.

At the end, report the published test IDs, manifest version, public CDN URL, and any generated keys in exact KEY=VALUE format ready to paste into Vercel. Do not print private answer keys. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

---

## Step E — Razorpay UPI, API keys, and webhook

Isse one-time ₹199/3-month aur ₹449/annual passes, UPI checkout, aur idempotent entitlement webhook live hota hai.  
Login: haan, Razorpay Dashboard login/KYC access chahiye; Test se Live switch ya payment/billing confirmation se pehle user se pause karke approval lo.

```text
BROWSER GEMINI PROMPT — STEP E

Open https://dashboard.razorpay.com/ and use the RANKOS Razorpay account. If the user is not logged in, ask the user to log in; never type or request the password, OTP, recovery code, API secret, or bank/KYC information. Pause and ask the user before clicking any final payment/billing confirmation or entering passwords/OTP.

1. Configure Test mode first. Use the mode switch in the Razorpay dashboard and make sure the labels say Test before generating test credentials.
2. Open Account & Settings → Payment Methods (the exact menu may be named Payment Methods or Payment Configuration). Enable UPI/UPI Checkout for the account. This app sells one-time passes, not UPI AutoPay subscriptions; do not enable a recurring mandate unless the user explicitly wants one. If Razorpay requires KYC, activation, or a billing confirmation, pause and ask the user.
3. Open Account & Settings → API Keys → Generate Key. Copy the Test Key ID and Test Key Secret exactly once into a secure location. The Test Key ID is used as both:
   VITE_RAZORPAY_KEY_ID for Preview
   RAZORPAY_KEY_ID for Preview
The Test Key Secret is `RAZORPAY_KEY_SECRET` for Preview. Never expose the secret in a VITE_* variable.
4. Open Webhooks in Test mode and create a webhook with exactly:
   URL: https://rankos-app-gamma.vercel.app/api/razorpay-webhook
   Event: payment.captured
   Secret: generate a strong webhook signing secret in Razorpay and copy it to `RAZORPAY_WEBHOOK_SECRET` for Preview.
Subscribe only to `payment.captured` for this Phase 2 implementation. Save the webhook only after checking the URL and event. If Razorpay asks for an irreversible billing activation or test/live confirmation, pause and ask the user.
5. Switch to Live mode only after the user explicitly approves production payment activation and the Razorpay account is KYC/UPI-ready.
6. In Live mode, generate the Live Key ID and Secret. Configure UPI/UPI Checkout if it is not already enabled in Live mode.
7. Create the Live webhook at the same exact production URL:
   https://rankos-app-gamma.vercel.app/api/razorpay-webhook
Subscribe exactly to `payment.captured`, generate/copy the Live webhook signing secret, and use that value as the Production `RAZORPAY_WEBHOOK_SECRET`. Do not put the Test secret in Production.
8. Verify the RANKOS server amounts match the code exactly: `sprint_3m` is ₹199, represented as `19900` paise; `annual_12m` is ₹449, represented as `44900` paise. Do not create a different amount in the client or webhook.
9. Optional creator attribution: only provide uppercase codes in `CREATOR_REFERRAL_CODES`, comma-separated. If no allow-list is approved, leave it blank and keep `CREATOR_COMMISSION_PAISE=0`. Do not hardcode creator codes into Razorpay notes or the client.
10. Do not make a Live purchase during setup. For a Test checkout smoke test, use a test account and pause before any final payment confirmation.

At the end, list generated values in exact KEY=VALUE format ready to paste into Vercel, grouped as `# Preview / Test` and `# Production / Live`:
VITE_RAZORPAY_KEY_ID=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
CREATOR_REFERRAL_CODES=
CREATOR_COMMISSION_PAISE=0
Also report that the webhook URL is exactly `https://rankos-app-gamma.vercel.app/api/razorpay-webhook`, the subscribed event is exactly `payment.captured`, UPI status, and whether the values are Test or Live. Never print a payment card, bank detail, password, or OTP. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

### Step E webhook/security checks

The webhook verifies `x-razorpay-signature` with `RAZORPAY_WEBHOOK_SECRET`, rejects invalid amounts, and idempotently writes `payment_events`. A webhook retry with the same payment ID must not grant the entitlement twice. The server does not trust a client-provided price or creator code.

---

## Step F — Optional Play Store / Bubblewrap TWA

Isse RANKOS ko `com.rankos.app` Android TWA ke roop mein Play Store ke liye package kiya ja sakta hai; normal web launch ke liye yeh optional hai.  
Login: Bubblewrap/Cloud Shell aur Play Console login chahiye; signing-key, Play billing, upload, ya release confirmation se pehle user se pause karo.

```text
BROWSER GEMINI PROMPT — STEP F

Open https://shell.cloud.google.com/ for the optional Bubblewrap build. Do not do this step until https://rankos-app-gamma.vercel.app/manifest.json and https://rankos-app-gamma.vercel.app/sw.js return successfully. If the user is not logged in, ask the user to log in; never type or request the password, OTP, keystore password, Play Console password, or signing key. Pause and ask the user before clicking any final payment/billing confirmation or entering passwords/OTP.

Use the checked-in `twa-manifest.json` values exactly:
packageId: com.rankos.app
host: rankos-app-gamma.vercel.app
webManifestUrl: https://rankos-app-gamma.vercel.app/manifest.json
startUrl: /
orientation: portrait

1. In Cloud Shell, create a private working directory and install the official Bubblewrap CLI:
   mkdir -p ~/rankos-twa
   cd ~/rankos-twa
   npm install --global @bubblewrap/cli
2. Initialize from the live web manifest:
   bubblewrap init --manifest https://rankos-app-gamma.vercel.app/manifest.json
3. When Bubblewrap asks for values, use `com.rankos.app`, host `rankos-app-gamma.vercel.app`, start URL `/`, portrait orientation, and the live manifest icons. Do not change the package ID or host. Keep the generated keystore private.
4. Run the Bubblewrap validation/build command shown by the installed CLI. Normally this is:
   bubblewrap build
Do not upload an AAB or confirm a Play release without asking the user first.
5. Obtain the SHA-256 fingerprint of the certificate that will sign the installed Play Store app. For a Play-distributed TWA, use the Play Console App signing certificate SHA-256, not only the local upload-key fingerprint. If local sideloading is also required, a second fingerprint may be added to the array.
6. In the repository file `public/.well-known/assetlinks.json`, replace only `REPLACE_WITH_SHA256_FINGERPRINT` with the exact uppercase colon-separated SHA-256 fingerprint, keeping:
   package_name: com.rankos.app
   relation: delegate_permission/common.handle_all_urls
7. Do not use a random fingerprint, upload-key fingerprint, or SHA-1 value. Commit/deploy the changed assetlinks file through the normal repository workflow, then verify:
   https://rankos-app-gamma.vercel.app/.well-known/assetlinks.json
returns the JSON with the correct fingerprint.
8. Optionally validate the relationship using the Digital Asset Links verification endpoint or Play Console's TWA/app-link validation. Stop and ask before any Play Store paid-account, release, or production submission confirmation.

At the end, list non-secret outputs in exact KEY=VALUE format ready to record:
TWA_PACKAGE_ID=com.rankos.app
TWA_HOST=rankos-app-gamma.vercel.app
TWA_WEB_MANIFEST=https://rankos-app-gamma.vercel.app/manifest.json
SHA256_CERT_FINGERPRINT=
ASSETLINKS_URL=https://rankos-app-gamma.vercel.app/.well-known/assetlinks.json
Also state whether the fingerprint is the Play App Signing certificate or a local upload/release certificate. Do not print keystore passwords or private signing material. Pause and ask the user before clicking final payment/billing confirmations or entering passwords/OTP.
```

---

# 5-minute Live Smoke Test Checklist

1. **Answer key hidden:** Signed-in user se timed test start karo. DevTools → Network/Sources mein `/api/start-test` response aur R2 `catalog_manifest.json`/`*.public.json` search karo. `correct_index`, `correctOption`, `answer_key`, `solution`, `explanation`, `short_trick`, `exam_trap` browser response/source mein nahi hone chahiye. `/api/submit-test` request mein sirf user responses/timing honi chahiye; private artifact browser ko kabhi nahi milna chahiye.
2. **Server score + XP:** Published test launch karke known answers submit karo. Network response `/api/submit-test` mein `ok: true`, `serverVerified: true`, expected score/scorecard, and `earnedXp` dekho. Score ko browser ke local state se manually change karke reload karo; server result authoritative rehna chahiye.
3. **XP tampering blocked:** Firebase Rules Playground ya authenticated client write test se apne `/users/{uid}` document ka `xp`, `weeklyXp`, `plan`, ya `entitlements` change try karo. Expected result `PERMISSION_DENIED` hai. Sirf allowed cosmetic fields (`displayName`, `avatar`, `accentSkin`, `targetExam`, `examDate`, `liteMode`) self-write ho sakte hain; attempts/leaderboard/XP writes client se deny honi chahiye.
4. **R2 is the public catalog:** DevTools Network mein `catalog_manifest.json` aur published `*.public.json` ko configured R2 CDN URL se 200 dekho. App catalog/question load ke waqt legacy Firestore `tests`/`test_questions` reads nahi hone chahiye. Note: secure server launch/submission still reads `test_meta`/session/private data on the server; the zero-extra-read claim is for browser public catalog/question loading.
5. **Admin claim only:** Owner account ko sign out/in karke Owner/Admin Studio open karo. A second non-admin Google account se Admin Studio hidden/blocked hona chahiye, and direct `/api/admin-publish-test` should return `403` with `ADMIN_REQUIRED`. Email text alone must not unlock admin access; token claim `admin === true` is the authority.

## Production stop conditions

Do not call RANKOS fully live if any of these are true: private R2 bucket is public; live Vercel has Test Razorpay credentials; service-account/private/R2 secrets appear in a `VITE_*` variable or Git; legacy public Firestore documents contain answer keys; the admin claim was granted only by email UI; the webhook secret does not match the Razorpay mode; or public R2 artifacts contain any blocked answer/solution fields.
