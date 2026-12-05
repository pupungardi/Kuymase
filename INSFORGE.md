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

## Remaining app work

The database is provisioned. The React app still uses its local storage data layer,
so these integration steps remain:

1. Add `@insforge/sdk` and a client module using `VITE_INSFORGE_URL` /
   `VITE_INSFORGE_ANON_KEY`.
2. Replace the local admin login with InsForge `signInWithPassword`, then read the
   `profiles` row to determine `account_type`.
3. Sync articles, comments, reactions, bookmarks, follows and payment settings
   between the context state and the InsForge tables.
4. Upload covers/avatars to the storage buckets and payment proofs to the private
   bucket.
5. Add `VITE_INSFORGE_URL` / `VITE_INSFORGE_ANON_KEY` to the GitHub Actions build
   environment (repository variables) and rebuild the installable apps.
