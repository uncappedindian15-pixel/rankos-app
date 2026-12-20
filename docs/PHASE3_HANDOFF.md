# RANKOS Phase 3 handoff

Phase 2 code is intentionally deploy-safe without live service credentials. Complete these external dashboard steps before enabling production delivery:

1. **Vercel:** add the variables in `.env.example`. Keep Firebase Admin, R2 secret, Razorpay secret, and webhook secret server-only. Add `VITE_R2_PUBLIC_CDN_URL` and `VITE_RAZORPAY_KEY_ID` only as public browser values.
2. **Firebase:** deploy `firestore.rules`, then grant the owner claim with `node scripts/set-admin-claim.mjs --email=<owner-email>`. The owner must refresh Google Auth after the claim is granted.
3. **Cloudflare R2:** create the public/private buckets, create a scoped S3 API token, configure a custom public CDN domain, and publish `catalog_manifest.json` plus public test artifacts through `/api/admin-publish-test`.
4. **Razorpay:** configure the webhook URL as `https://rankos-app-gamma.vercel.app/api/razorpay-webhook`, subscribe to `payment.captured`, and copy the signing secret to `RAZORPAY_WEBHOOK_SECRET`.
5. **TWA:** replace `REPLACE_WITH_SHA256_FINGERPRINT` in `public/.well-known/assetlinks.json` with the release signing certificate fingerprint, then validate the package/host association in Play Console.
6. **Smoke test:** publish a disposable test, start it as an authenticated user, submit it, confirm the server attempt/mistake/XP transaction, verify a shadow-banned test does not create a leaderboard write, and run a sandbox Razorpay payment before launch.

Until these steps are complete, the frontend keeps local/seeded Firestore fallbacks, the payment cards show **Coming Soon** when no public Razorpay key exists, and server endpoints return explicit configuration errors without exposing secrets.
