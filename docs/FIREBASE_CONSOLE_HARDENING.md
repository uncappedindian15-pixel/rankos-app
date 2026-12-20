# Firebase / Google Cloud console hardening follow-up

This checklist records the review of the console screenshots supplied on 2026-12-20. No Google Cloud or Firebase console settings were changed by the repository audit.

## Browser API key

The screenshots show the browser key has **Website / HTTP referrer** application restrictions, with patterns for:

- `rankos-app-gamma.vercel.app`
- `rankos-app.firebaseapp.com`
- `rankos-in.vercel.app`

No localhost entry is shown. Confirm each domain is still in use before removing one; preview domains should not be allowlisted broadly unless required. Keep local development on a separate key with local-only restrictions if needed.

The key is currently restricted to **25 APIs**. This repository's browser Firebase code imports Firebase App, Auth (Google sign-in), and Firestore. It does not directly import Firebase Storage, Cloud SQL, FCM/Messaging, ML Kit, or App Check SDKs. A prudent review is to narrow the key to the APIs actually observed in production network traffic and required by the installed Firebase SDK. Likely candidates to verify include Identity Toolkit, Token Service / Secure Token, Cloud Firestore, and (if SDK traffic requires it) Firebase Installations. Do not remove APIs solely from source-level inspection: use a staging key and test sign-in, token refresh, Firestore reads/writes, and app startup before applying changes to production.

A Firebase web API key is public client configuration, not a server-side authorization credential. Referrer/API restrictions reduce abuse but do not replace Firebase Authentication, Firestore Security Rules, or server-side authorization. Never put service-account credentials or payment secrets in the frontend.

## Firebase App Check

The supplied screenshots do not establish whether the production web app is registered in App Check or whether Firestore enforcement is enabled. An authorized owner should inspect **Firebase Console → Build → App Check**, check both the web app registration and the Firestore API metrics, and confirm supported legitimate clients are sending valid attestation tokens before enabling enforcement. This app does not currently initialize an App Check provider in its browser code, so enforcement could block current clients. Register/configure the provider and release a tested client before enforcing; do not enable enforcement as a blind security toggle.

## Remaining external checks

- Confirm the three referrer domains and remove only domains confirmed obsolete.
- Inspect the exact 25-API allowlist and test a narrowed key in staging.
- Verify App Check registration, metrics, and enforcement state with project-owner access.
- Review Firebase Authentication authorized domains and Firestore rules in the live project; repository rules are not proof that deployed rules match.
