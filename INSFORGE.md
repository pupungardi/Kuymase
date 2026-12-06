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
  Verification is currently disabled server-side (see below), so sign-up returns a
  session directly. The admin flag comes from `profiles.account_type`, never local
  state.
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
3. Outbound email. InsForge SMTP is still disabled (`smtpConfig.enabled: false`),
   so password-reset codes cannot be delivered yet.

## Current auth mode: verification disabled (temporary)

`insforge.toml` sets `auth.require_email_verification = false` and it is applied
to the `kuymase` project. This is a deliberate temporary trade-off while no
sending domain exists:

- Sign-up now returns a session immediately (`requireEmailVerification: false`),
  and the profile trigger creates the `public.profiles` row. Verified by creating
  and then deleting a throwaway account.
- Codes for email verification are no longer requested, so the broken SMTP path
  no longer blocks registration.
- Password reset still needs SMTP and will fail until Resend is configured.
- To restore verification after the domain is live, set
  `require_email_verification = true` in `insforge.toml` and run
  `npx -y @insforge/cli config apply`.

Trade-off to remember: accounts are not email-proven, so abuse protection is
weaker and users can register with addresses they do not own.

## Deferred: Resend / SMTP setup

Resend setup is paused until a sending domain exists. Free-subdomain providers
are not suitable: Open Domains (`open-domains.com`) licenses subdomains for
non-commercial use only and can revoke them at any time, which rules out KuyMase
because it sells writer subscriptions. `open-domains.com/guides` is only a DNS
education index and contains no Resend instructions.

Planned configuration when a purchased domain exists:

- Sending domain: `mail.kuymase.com` (DNS is on Cloudflare; no DMARC record yet).
- Sender: `KuyMase <no-reply@mail.kuymase.com>`.
- Steps: create the domain in Resend, add the returned SPF/DKIM/MX (and DMARC)
  records to Cloudflare, verify the domain, create a sending API key, then paste
  the Resend SMTP host/port/username/password into InsForge auth SMTP settings.
- Nothing is stored in this repo: the API key and SMTP password stay in InsForge
  and in the CLI session, never in git or chat.

Test mode alternative: `onboarding@resend.dev` can only deliver to the Resend
account owner's address, so it is fine for a smoke test but not for production
sign-ups.
