# InsForge backend

KuyMase uses [InsForge](https://insforge.dev) as its hosted Postgres backend.

- API base: `https://unsnh544.ap-southeast.insforge.app`
- Project: `kuymase`
- Project ID: `a0ceda80-02cc-4525-bb60-41e3a7a586b2`
- Region: `ap-southeast`

Project credentials live in `.env.local` (ignored by git) and `.insforge/project.json`
(also ignored). Never commit the API key or admin password.

## Database

Migrations are in [`migrations/`](./migrations) and are applied with:

```bash
npx @insforge/cli db migrations up --all
```

Tables:

| Table | Purpose |
| --- | --- |
| `profiles` | App profile, role (`admin` / `writer` / `reader`), writer subscription state and counters. One row per `auth.users` row. |
| `public_profiles` (view) | Safe public author projection without email, billing or subscription fields. |
| `comment_feed` (view) | Comments on published articles joined to safe author fields for anonymous reads. |
| `categories` | Seeded editorial categories (no dummy articles). |
| `articles` | Published posts and drafts, bilingual fields, tags, counters and pin flags. |
| `comments` / `comment_likes` | Threaded comments and per-user comment likes. |
| `article_likes` / `article_claps` | Per-user article reactions; article counters are derived by triggers. |
| `bookmarks` | Reading list. |
| `reading_history` | Per-user reading history. |
| `author_follows` | Follower graph; profile counters are derived by triggers. |
| `payment_transactions` | Writer subscription payments and admin verification state. |
| `app_settings` | Admin-only key/value settings. Payment config is exposed to readers through `get_public_payment_config()` with the server key removed. |

Row Level Security is enabled on every table. Published articles, categories and
`public_profiles` are readable without a session. Drafts, bookmarks, history,
likes, claps, follows, payments and settings are scoped to the signed-in user.
Admin writes are authorized by `public.is_admin()`, which reads
`profiles.account_type = 'admin'`.

`npx @insforge/cli diagnose advisor` reports 0 critical and 0 warning findings.
The intentional `SECURITY DEFINER` helpers (`is_admin`, `can_publish`,
`ensure_profile`, `increment_article_view`, `get_public_payment_config`) and the
public read policy on `categories` are recorded as accepted risks with InsForge
advisor suppressions.

Helper RPCs:

- `ensure_profile()` creates and returns the caller's profile if the auth trigger
  has not done so yet.
- `increment_article_view(article_id)` increments a published article's view count.
- `get_public_payment_config()` returns the checkout-safe payment configuration.

## Admin account

The admin identity is an InsForge auth user:

- Email: `pupungardi@kuymase.com`
- Profile: `account_type = 'admin'`, role `Super Administrator`, verified.

The password is stored only as an InsForge auth hash. It is not in this repository
or in any migration. Admin access is granted by the `profiles.account_type` value,
not by the email address in client code.

## Storage

Buckets created for the app:

| Bucket | Access | Use |
| --- | --- | --- |
| `article-covers` | public | Article cover images. |
| `avatars` | public | User avatars. |
| `payment-proofs` | private | Payment proof uploads; only the owner and admins should receive access. |

## Using the SDK

```bash
npm install @insforge/sdk
```

```ts
import { createClient } from '@insforge/sdk';

const insforge = createClient({
  baseUrl: import.meta.env.VITE_INSFORGE_URL,
  anonKey: import.meta.env.VITE_INSFORGE_ANON_KEY,
});
```

The anon key is public by design. Keep the project API key server-side only.

## Useful commands

```bash
npx @insforge/cli db tables
npx @insforge/cli db policies
npx @insforge/cli db migrations list
npx @insforge/cli storage buckets
npx @insforge/cli metadata
```

## App integration status

The React app now talks to InsForge directly:

- `src/lib/insforge.ts` owns the SDK client, row types, mappers and all data/auth
  helpers.
- Sign-in, sign-up and the verification/reset code screens all use InsForge auth.
  Email verification is enabled with the `code` method, so sign-up returns
  `requireEmailVerification: true` and no session until the 6-digit code is
  confirmed. The admin flag comes from `profiles.account_type`, never local state.
- The whole app is login-gated in `src/App.tsx`: until a session is restored the
  visitor sees a loading screen, then only the login or register screen. `/admin`
  and every other view require a session.
- Published articles, comments, reactions, bookmarks, follows, drafts, payments
  and admin payment settings sync with Postgres. localStorage is kept only for
  UI preferences (theme, language, reading settings).
- Sessions persist through a refresh token exchanged on startup, which works in
  the browser, Capacitor WebViews and Tauri.
- CI builds receive `VITE_INSFORGE_URL` and `VITE_INSFORGE_ANON_KEY` from GitHub
  repository variables.

Still to wire if needed:

1. Upload covers/avatars to the `article-covers` / `avatars` buckets and payment
   proofs to the private `payment-proofs` bucket. The tables already store URLs.
2. Optional realtime subscriptions for comments and payment verification.
3. Outbound email uses InsForge's built-in relay (`smtpConfig.enabled: false`).
   No SMTP provider is required for verification or password-reset codes.

## Current auth mode: email verification with codes

`insforge.toml` sets `auth.require_email_verification = true` and
`auth.verify_email_method = "code"`, and both are applied to the `kuymase`
project (`reset_password_method = "code"` as well).

- Sign-up returns `requireEmailVerification: true` and no session. The client
  shows the 6-digit code screen, and `verifyEmailCode` exchanges a valid code for
  a session.
- Password reset requests a code and confirms it with `resetPasswordWithCode`.
- No SMTP provider is configured; InsForge delivers through its own relay. Smoke
  tests returned `202` and the backend logged `Email sent successfully`.
- Deliverability lives on the InsForge relay sender domain for now. Configuring a
  custom sender is an optional upgrade (below).

Trade-off to remember: once a custom sender is verified, codes come from
`no-reply@kuymase.com` and are far more likely to reach the inbox than spam.

## Optional upgrade: Sumopod SMTP as custom sender

Sumopod SMTP was purchased and configured once
(`smtp.sumopod.com:465`, sender `KuyMase <no-reply@kuymase.com>`), but sending
fails until `kuymase.com` is verified as a Sumopod custom domain:

```
450 Relay failed: Custom sender domain ownership not verified
```

To finish it later:

1. Add the three TXT records Sumopod shows under **Custom Domain** to Cloudflare
   (TXT records are DNS-only, never proxied; leave the root MX alone):
   - `trx_ke._domainkey` → `v=DKIM1; k=rsa; p=...`
   - `@` → `v=spf1 mx include:spf.kirim.email ~all`
   - `@` → `sumo-verification=<token>`
2. Click **Verify DNS settings** in Sumopod until the domain is **Verified**.
3. Enable SMTP in InsForge:
   `PUT /api/auth/smtp-config` with the admin key and
   `enabled: true`, `host`, `port`, `username`, `password`, `senderEmail`,
   `senderName`.
4. Send a password-reset code to `pupungardi@kuymase.com` and confirm delivery.

Sumopod credentials must never be committed: they belong in `.env.local` or in the
InsForge SMTP settings, which stores the password write-only.

## Abandoned: Resend

Resend was evaluated and dropped. Open Domains (`open-domains.com`) licenses
subdomains for non-commercial use only and can revoke them, which rules out
KuyMase because it sells writer subscriptions. There was also no purchased domain
at that time. `kuymase.com` now exists, so Resend remains a viable fallback with
SPF/DKIM records in Cloudflare.
