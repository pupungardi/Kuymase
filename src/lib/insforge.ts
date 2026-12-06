import { createClient, type InsForgeClient } from '@insforge/sdk';
import type {
  AdminPaymentConfig,
  Article,
  Author,
  Comment,
  PaymentTransaction,
  TransactionStatus,
  UserProfile,
  WriterSubscription,
} from '../types';
import { DEFAULT_AVATAR } from '../utils/placeholder';

const rawBaseUrl = (import.meta.env.VITE_INSFORGE_URL as string | undefined) || '';
const rawAnonKey = (import.meta.env.VITE_INSFORGE_ANON_KEY as string | undefined) || '';

export const INSFORGE_ENABLED = Boolean(rawBaseUrl && rawAnonKey);

/**
 * InsForge is used in "server mode" on every target (web, Capacitor, Tauri).
 * That returns a refresh token in the auth response instead of relying on a
 * third-party cookie, which native webviews do not persist reliably. The token
 * is kept in local storage and exchanged for a fresh access token on startup.
 */
export const insforge: InsForgeClient | null = INSFORGE_ENABLED
  ? createClient({
      baseUrl: rawBaseUrl.replace(/\/+$/, ''),
      anonKey: rawAnonKey,
      isServerMode: true,
      timeout: 20000,
      retryCount: 2,
    })
  : null;

const REFRESH_TOKEN_KEY = 'kuymase_insforge_refresh_token';

// ---------------------------------------------------------------------------
// Database row types
// ---------------------------------------------------------------------------

export interface ProfileRow {
  id: string;
  email: string | null;
  name: string;
  handle: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: string;
  account_type: 'admin' | 'writer' | 'reader';
  is_verified: boolean;
  location: string | null;
  follower_count: number | string;
  following_count: number | string;
  subscription_status: WriterSubscription['status'] | null;
  subscription_plan: WriterSubscription['plan'] | null;
  subscription_started_at: string | null;
  subscription_expires_at: string | null;
  subscription_auto_renew: boolean;
  subscription_payment_method: string | null;
  subscription_payment_reference: string | null;
  subscription_transaction_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicProfileRow {
  id: string;
  name: string | null;
  handle: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: string | null;
  is_verified: boolean | null;
  location: string | null;
  follower_count: number | string | null;
  following_count: number | string | null;
  created_at: string | null;
}

export interface ArticleRow {
  id: string;
  author_id: string;
  title: string;
  title_id: string | null;
  subtitle: string;
  subtitle_id: string | null;
  slug: string;
  content: string;
  content_id: string | null;
  summary: string;
  summary_id: string | null;
  cover_image: string;
  category_id: string | null;
  tags: string[] | null;
  key_takeaways: string[] | null;
  key_takeaways_id: string[] | null;
  status: 'draft' | 'published';
  read_time_minutes: number;
  views: number | string;
  claps: number | string;
  likes: number | string;
  shares: number | string;
  is_featured: boolean;
  is_staff_pick: boolean;
  is_pinned: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommentFeedRow {
  id: string;
  article_id: string;
  parent_id: string | null;
  content: string;
  likes: number | string;
  created_at: string;
  author_id: string;
  author_name: string | null;
  author_avatar: string | null;
  author_handle: string | null;
  author_verified: boolean | null;
}

export interface PaymentRow {
  id: string;
  user_id: string | null;
  user_name: string;
  user_email: string;
  user_handle: string;
  plan: 'monthly' | 'yearly';
  amount: number | string;
  formatted_amount: string;
  payment_method: string;
  payment_reference: string;
  sender_account_name: string | null;
  sender_bank_or_wallet: string | null;
  payment_proof_url: string | null;
  notes: string | null;
  status: TransactionStatus;
  created_at: string;
  verified_at: string | null;
  verified_by: string | null;
  rejection_reason: string | null;
}

const ARTICLE_COLUMNS = [
  'id',
  'author_id',
  'title',
  'title_id',
  'subtitle',
  'subtitle_id',
  'slug',
  'content',
  'content_id',
  'summary',
  'summary_id',
  'cover_image',
  'category_id',
  'tags',
  'key_takeaways',
  'key_takeaways_id',
  'status',
  'read_time_minutes',
  'views',
  'claps',
  'likes',
  'shares',
  'is_featured',
  'is_staff_pick',
  'is_pinned',
  'published_at',
  'created_at',
  'updated_at',
].join(',');

const PUBLIC_PROFILE_COLUMNS =
  'id,name,handle,avatar_url,bio,role,is_verified,location,follower_count,following_count,created_at';

const COMMENT_COLUMNS =
  'id,article_id,parent_id,content,likes,created_at,author_id,author_name,author_avatar,author_handle,author_verified';

const PROFILE_COLUMNS =
  'id,email,name,handle,avatar_url,bio,role,account_type,is_verified,location,follower_count,following_count,' +
  'subscription_status,subscription_plan,subscription_started_at,subscription_expires_at,' +
  'subscription_auto_renew,subscription_payment_method,subscription_payment_reference,' +
  'subscription_transaction_id,created_at,updated_at';

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

const toNumber = (value: number | string | null | undefined): number => {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(parsed) ? Number(parsed) : 0;
};

export function profileRowToUserProfile(row: ProfileRow): UserProfile {
  const subscription: WriterSubscription | undefined = row.subscription_status
    ? {
        status: row.subscription_status,
        plan: row.subscription_plan ?? 'monthly_writer',
        priceFormatted:
          row.subscription_plan === 'yearly_writer'
            ? 'Rp 490.000 / tahun'
            : 'Rp 49.000 / bulan',
        monthlyFee: row.subscription_plan === 'yearly_writer' ? 490000 : 49000,
        startDate: row.subscription_started_at ?? '',
        expiresAt: row.subscription_expires_at ?? '',
        autoRenew: row.subscription_auto_renew,
        paymentMethod: row.subscription_payment_method ?? undefined,
        paymentReference: row.subscription_payment_reference ?? undefined,
        transactionId: row.subscription_transaction_id ?? undefined,
      }
    : undefined;

  return {
    id: row.id,
    name: row.name || '',
    role: row.role || 'Reader',
    accountType: row.account_type,
    email: row.email ?? '',
    avatar: row.avatar_url || DEFAULT_AVATAR,
    handle: row.handle ?? '',
    bio: row.bio ?? '',
    isVerified: row.is_verified,
    location: row.location ?? '',
    followerCount: toNumber(row.follower_count),
    followingCount: toNumber(row.following_count),
    subscription,
  };
}

export function publicProfileRowToAuthor(row: PublicProfileRow): Author {
  return {
    id: row.id,
    name: row.name || 'Penulis',
    handle: row.handle || '',
    avatar: row.avatar_url || DEFAULT_AVATAR,
    bio: row.bio || '',
    role: row.role || 'Penulis',
    isVerified: Boolean(row.is_verified),
    followerCount: toNumber(row.follower_count),
    followingCount: toNumber(row.following_count),
    location: row.location || '',
    joinedDate: row.created_at || undefined,
  };
}

export function articleRowToArticle(
  row: ArticleRow,
  author: Author | undefined,
  comments: Comment[]
): Article {
  const fallbackAuthor: Author = {
    id: row.author_id,
    name: 'Penulis',
    handle: '',
    avatar: DEFAULT_AVATAR,
    bio: '',
    role: 'Penulis',
  };

  return {
    id: row.id,
    title: row.title,
    title_id: row.title_id ?? row.title,
    subtitle: row.subtitle || '',
    subtitle_id: row.subtitle_id ?? row.subtitle ?? '',
    slug: row.slug,
    content: row.content || '',
    content_id: row.content_id ?? row.content ?? '',
    summary: row.summary || row.subtitle || row.title,
    summary_id: row.summary_id ?? row.summary ?? row.subtitle ?? row.title,
    coverImage: row.cover_image || '',
    category: row.category_id || 'artikel',
    tags: row.tags ?? [],
    author: author ?? fallbackAuthor,
    publishedAt: row.published_at || row.created_at,
    updatedAt: row.updated_at,
    readTimeMinutes: toNumber(row.read_time_minutes) || 1,
    views: toNumber(row.views),
    claps: toNumber(row.claps),
    likes: toNumber(row.likes),
    shares: toNumber(row.shares),
    isFeatured: row.is_featured,
    isStaffPick: row.is_staff_pick,
    isPinned: row.is_pinned,
    status: row.status,
    keyTakeaways: row.key_takeaways ?? [],
    keyTakeaways_id: row.key_takeaways_id ?? [],
    comments,
  };
}

export function commentFeedRowToComment(row: CommentFeedRow): Comment {
  return {
    id: row.id,
    authorName: row.author_name || 'Pembaca',
    authorAvatar: row.author_avatar || DEFAULT_AVATAR,
    authorHandle: row.author_handle || undefined,
    content: row.content,
    createdAt: row.created_at,
    likes: toNumber(row.likes),
    isLikedByUser: false,
  };
}

export function paymentRowToTransaction(row: PaymentRow): PaymentTransaction {
  return {
    id: row.id,
    userId: row.user_id ?? undefined,
    userName: row.user_name,
    userEmail: row.user_email,
    userHandle: row.user_handle,
    plan: row.plan,
    amount: toNumber(row.amount),
    formattedAmount: row.formatted_amount,
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference,
    senderAccountName: row.sender_account_name ?? undefined,
    senderBankOrWallet: row.sender_bank_or_wallet ?? undefined,
    paymentProofUrl: row.payment_proof_url ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    verifiedAt: row.verified_at ?? undefined,
    verifiedBy: row.verified_by ?? undefined,
    rejectionReason: row.rejection_reason ?? undefined,
  };
}

export function errorMessage(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message?: unknown }).message || '');
  }
  return 'Permintaan ke server gagal.';
}

// ---------------------------------------------------------------------------
// Session persistence
// ---------------------------------------------------------------------------

const LOCAL_ACCOUNTS_KEY = 'kuymase_local_accounts_v1';
const LOCAL_SESSION_KEY = 'kuymase_local_session_v1';

interface LocalAccountRecord {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  profile: UserProfile;
  createdAt: string;
}

function readLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: LocalAccountRecord[]) {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors in restricted webviews.
  }
}

function readLocalSession(): UserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    return parsed?.id && parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

function storeLocalSession(profile: UserProfile | null) {
  try {
    if (profile) localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
    else localStorage.removeItem(LOCAL_SESSION_KEY);
  } catch {
    // Ignore storage errors in restricted webviews.
  }
}

async function hashLocalPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback when WebCrypto subtle is unavailable
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function makeLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeRefreshToken(token?: string | null) {
  try {
    if (token) localStorage.setItem(REFRESH_TOKEN_KEY, token);
    else localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Storage can be unavailable in private webviews; session then lives for
    // the current page only.
  }
}

export function clearStoredSession() {
  storeRefreshToken(null);
  storeLocalSession(null);
}

export function hasStoredSession(): boolean {
  return Boolean(readRefreshToken() || readLocalSession());
}

/**
 * Rehydrate a saved session. Returns the fresh profile row when the refresh
 * token is still valid, otherwise null.
 */
export async function restoreViewerSession(): Promise<UserProfile | null> {
  if (!insforge) {
    return readLocalSession();
  }
  const token = readRefreshToken();
  if (!token) return null;

  const { data, error } = await insforge.auth.refreshSession({ refreshToken: token });
  if (error || !data?.accessToken) {
    clearStoredSession();
    return null;
  }
  storeRefreshToken(data.refreshToken ?? token);
  return ensureViewerProfile(data.user?.id);
}

/** Refresh the access token in place. Returns true when the session is valid. */
export async function refreshViewerSession(): Promise<boolean> {
  if (!insforge) return false;
  const token = readRefreshToken();
  if (!token) return false;
  const { data, error } = await insforge.auth.refreshSession({ refreshToken: token });
  if (error || !data?.accessToken) {
    clearStoredSession();
    return false;
  }
  storeRefreshToken(data.refreshToken ?? token);
  return true;
}

export async function fetchViewerProfile(): Promise<UserProfile | null> {
  if (!insforge) return null;
  const { data, error } = await insforge.auth.getCurrentUser();
  if (error || !data?.user?.id) return null;
  return ensureViewerProfile(data.user.id);
}

async function ensureViewerProfile(userId?: string): Promise<UserProfile | null> {
  if (!insforge || !userId) return null;

  const ensured = await insforge.database.rpc('ensure_profile');
  if (!ensured.error && ensured.data) {
    const row = (Array.isArray(ensured.data) ? ensured.data[0] : ensured.data) as ProfileRow;
    if (row?.id) return profileRowToUserProfile(row);
  }

  const { data, error } = await insforge.database
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return profileRowToUserProfile(data as unknown as ProfileRow);
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface AuthResult {
  ok: boolean;
  error?: string;
  requiresVerification?: boolean;
  profile?: UserProfile;
}

export async function signInUser(email: string, password: string): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!insforge) {
    // Try server-side admin credentials first if configured
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (res.status === 401) {
        return { ok: false, error: 'Email atau kata sandi tidak valid.' };
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.authenticated && data?.profile) {
          const adminProfile: UserProfile = {
            id: `admin-${data.profile.handle || 'root'}`,
            name: data.profile.name || 'Administrator',
            handle: data.profile.handle || 'admin',
            email: data.profile.email || email.trim(),
            role: data.profile.role || 'Super Administrator',
            accountType: 'admin',
            avatar: DEFAULT_AVATAR,
            isVerified: Boolean(data.profile.isVerified ?? true),
            location: '',
            followerCount: 0,
            followingCount: 0,
          };
          storeLocalSession(adminProfile);
          return { ok: true, profile: adminProfile };
        }
      }
    } catch {
      // Fall through to local account lookup
    }

    const accounts = readLocalAccounts();
    const matched = accounts.find((acc) => acc.email === normalizedEmail);
    if (!matched) {
      return { ok: false, error: 'Email atau kata sandi tidak valid.' };
    }
    const computedHash = await hashLocalPassword(password, matched.salt);
    if (computedHash !== matched.passwordHash) {
      return { ok: false, error: 'Email atau kata sandi tidak valid.' };
    }
    storeLocalSession(matched.profile);
    return { ok: true, profile: matched.profile };
  }

  const { data, error } = await insforge.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { ok: false, error: error.message || 'Email atau kata sandi tidak valid.' };
  }

  storeRefreshToken(data?.refreshToken ?? null);
  const profile = await ensureViewerProfile(data?.user?.id);
  if (!profile) {
    return { ok: false, error: 'Akun ditemukan, tetapi profil gagal dimuat.' };
  }
  return { ok: true, profile };
}

export async function signUpUser(
  email: string,
  password: string,
  name: string
): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!insforge) {
    const accounts = readLocalAccounts();
    if (accounts.some((acc) => acc.email === normalizedEmail)) {
      return { ok: false, error: 'Email sudah terdaftar. Silakan masuk.' };
    }

    const id = makeLocalId();
    const localPart = normalizedEmail.split('@')[0] || 'pembaca';
    const displayName =
      name.trim() ||
      localPart
        .replace(/[._-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .split(' ')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ') ||
      'Pembaca';
    const handle = localPart.replace(/[^a-z0-9]/g, '').slice(0, 20) || 'reader';
    const salt = makeLocalId();
    const passwordHash = await hashLocalPassword(password, salt);

    const profile: UserProfile = {
      id,
      name: displayName,
      handle,
      email: normalizedEmail,
      role: 'Pembaca / Regular Reader',
      accountType: 'reader',
      avatar: DEFAULT_AVATAR,
      bio: '',
      isVerified: false,
      location: '',
      followerCount: 0,
      followingCount: 0,
    };

    const nextAccounts: LocalAccountRecord[] = [
      ...accounts,
      {
        id,
        email: normalizedEmail,
        passwordHash,
        salt,
        profile,
        createdAt: new Date().toISOString(),
      },
    ];
    writeLocalAccounts(nextAccounts);
    storeLocalSession(profile);
    return { ok: true, profile };
  }

  const { data, error } = await insforge.auth.signUp({
    email: email.trim(),
    password,
    name: name.trim() || undefined,
  });

  if (error) {
    return { ok: false, error: error.message || 'Pendaftaran gagal.' };
  }

  if (data?.requireEmailVerification) {
    return { ok: true, requiresVerification: true };
  }

  storeRefreshToken(data?.refreshToken ?? null);
  const profile = await ensureViewerProfile(data?.user?.id);
  return { ok: true, profile: profile ?? undefined };
}

export async function verifyEmailCode(email: string, otp: string): Promise<AuthResult> {
  if (!insforge) {
    return { ok: false, error: 'Verifikasi email tidak diperlukan pada mode lokal.' };
  }

  const { data, error } = await insforge.auth.verifyEmail({
    email: email.trim(),
    otp: otp.trim(),
  });

  if (error) {
    return { ok: false, error: error.message || 'Kode verifikasi tidak valid.' };
  }

  storeRefreshToken(data?.refreshToken ?? null);
  const profile = await ensureViewerProfile(data?.user?.id);
  return { ok: true, profile: profile ?? undefined };
}

export async function resendVerificationCode(email: string): Promise<AuthResult> {
  if (!insforge) {
    return { ok: false, error: 'Verifikasi email tidak diperlukan pada mode lokal.' };
  }
  const { error } = await insforge.auth.resendVerificationEmail({ email: email.trim() });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  if (!insforge) {
    return {
      ok: false,
      error: 'Reset kata sandi via email memerlukan layanan email backend.',
    };
  }
  const { error } = await insforge.auth.sendResetPasswordEmail({ email: email.trim() });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string
): Promise<AuthResult> {
  if (!insforge) {
    return {
      ok: false,
      error: 'Reset kata sandi via email memerlukan layanan email backend.',
    };
  }

  const exchanged = await insforge.auth.exchangeResetPasswordToken({
    email: email.trim(),
    code: code.trim(),
  });
  if (exchanged.error || !exchanged.data?.token) {
    return { ok: false, error: exchanged.error?.message || 'Kode reset tidak valid.' };
  }

  const { error } = await insforge.auth.resetPassword({
    newPassword,
    otp: exchanged.data.token,
  });
  if (error) return { ok: false, error: error.message || 'Kata sandi gagal diubah.' };
  return { ok: true };
}

export async function signOutUser(): Promise<void> {
  clearStoredSession();
  if (!insforge) return;
  try {
    await insforge.auth.signOut();
  } catch {
    // Local session is already cleared.
  }
}

// ---------------------------------------------------------------------------
// Public content
// ---------------------------------------------------------------------------

export async function fetchPublishedArticles(): Promise<Article[]> {
  if (!insforge) return [];

  const { data, error } = await insforge.database
    .from('articles')
    .select(ARTICLE_COLUMNS)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(100);

  if (error || !data) {
    console.warn('Could not load articles from InsForge', error);
    return [];
  }

  const rows = data as unknown as ArticleRow[];
  if (rows.length === 0) return [];

  const authorIds = Array.from(new Set(rows.map((row) => row.author_id).filter(Boolean)));
  const articleIds = rows.map((row) => row.id);

  const [profilesResult, commentsResult] = await Promise.all([
    insforge.database
      .from('public_profiles')
      .select(PUBLIC_PROFILE_COLUMNS)
      .in('id', authorIds)
      .limit(200),
    insforge.database
      .from('comment_feed')
      .select(COMMENT_COLUMNS)
      .in('article_id', articleIds)
      .order('created_at', { ascending: true })
      .limit(1000),
  ]);

  const authors = new Map<string, Author>();
  ((profilesResult.data as unknown as PublicProfileRow[]) || []).forEach((row) => {
    authors.set(row.id, publicProfileRowToAuthor(row));
  });

  const commentsByArticle = new Map<string, Comment[]>();
  ((commentsResult.data as unknown as CommentFeedRow[]) || []).forEach((row) => {
    const list = commentsByArticle.get(row.article_id) ?? [];
    list.push(commentFeedRowToComment(row));
    commentsByArticle.set(row.article_id, list);
  });

  return rows.map((row) =>
    articleRowToArticle(row, authors.get(row.author_id), commentsByArticle.get(row.id) ?? [])
  );
}

// ---------------------------------------------------------------------------
// Viewer data
// ---------------------------------------------------------------------------

export interface ViewerSnapshot {
  profile: UserProfile;
  bookmarks: string[];
  likedArticleIds: string[];
  readingHistory: { articleId: string; readAt: string }[];
  followedAuthorIds: string[];
  drafts: Partial<Article>[];
  transactions: PaymentTransaction[];
  paymentConfig: AdminPaymentConfig | null;
}

export async function fetchViewerSnapshot(
  profile: UserProfile
): Promise<Partial<ViewerSnapshot>> {
  if (!insforge || !profile.id) return {};

  const isAdmin = profile.accountType === 'admin';

  const transactionsQuery = insforge.database
    .from('payment_transactions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  const [
    bookmarkResult,
    likeResult,
    historyResult,
    followResult,
    draftResult,
    transactionResult,
    paymentResult,
  ] = await Promise.all([
    insforge.database.from('bookmarks').select('article_id').eq('user_id', profile.id).limit(500),
    insforge.database
      .from('article_likes')
      .select('article_id')
      .eq('user_id', profile.id)
      .limit(500),
    insforge.database
      .from('reading_history')
      .select('article_id,read_at')
      .eq('user_id', profile.id)
      .order('read_at', { ascending: false })
      .limit(50),
    insforge.database
      .from('author_follows')
      .select('following_id')
      .eq('follower_id', profile.id)
      .limit(500),
    insforge.database
      .from('articles')
      .select(ARTICLE_COLUMNS)
      .eq('author_id', profile.id)
      .eq('status', 'draft')
      .order('updated_at', { ascending: false })
      .limit(100),
    isAdmin ? transactionsQuery : transactionsQuery.eq('user_id', profile.id),
    isAdmin
      ? insforge.database
          .from('app_settings')
          .select('value')
          .eq('key', 'admin_payment_config')
          .maybeSingle()
      : Promise.resolve({ data: null, error: null } as {
          data: { value: unknown } | null;
          error: unknown;
        }),
  ]);

  const draftRows = (draftResult.data as unknown as ArticleRow[]) || [];
  const drafts = draftRows.map((row) => {
    const article = articleRowToArticle(row, undefined, []);
    return {
      id: article.id,
      title: article.title,
      subtitle: article.subtitle,
      content: article.content,
      summary: article.summary,
      coverImage: article.coverImage,
      category: article.category,
      tags: article.tags,
      author: article.author,
      publishedAt: article.publishedAt,
      updatedAt: article.updatedAt,
      status: 'draft' as const,
      keyTakeaways: article.keyTakeaways,
    };
  });

  return {
    bookmarks:
      ((bookmarkResult.data as unknown as { article_id: string }[]) || []).map(
        (row) => row.article_id
      ) ?? [],
    likedArticleIds:
      ((likeResult.data as unknown as { article_id: string }[]) || []).map(
        (row) => row.article_id
      ) ?? [],
    readingHistory:
      (
        (historyResult.data as unknown as { article_id: string; read_at: string }[]) || []
      ).map((row) => ({ articleId: row.article_id, readAt: row.read_at })) ?? [],
    followedAuthorIds:
      ((followResult.data as unknown as { following_id: string }[]) || []).map(
        (row) => row.following_id
      ) ?? [],
    drafts,
    transactions:
      ((transactionResult.data as unknown as PaymentRow[]) || []).map(paymentRowToTransaction) ??
      [],
    paymentConfig:
      (paymentResult.data?.value as AdminPaymentConfig | undefined) ?? null,
  };
}

export async function fetchPublicPaymentConfig(): Promise<AdminPaymentConfig | null> {
  if (!insforge) return null;
  const { data, error } = await insforge.database.rpc('get_public_payment_config');
  if (error || !data) return null;
  return data as AdminPaymentConfig;
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) || 'artikel';

export interface ArticleWriteInput {
  id?: string;
  title: string;
  title_id?: string;
  subtitle: string;
  subtitle_id?: string;
  content: string;
  content_id?: string;
  summary: string;
  summary_id?: string;
  coverImage: string;
  category: string;
  tags: string[];
  keyTakeaways?: string[];
  keyTakeaways_id?: string[];
  status: 'draft' | 'published';
  readTimeMinutes: number;
  isPinned?: boolean;
}

export async function insertArticleRecord(
  input: ArticleWriteInput
): Promise<ArticleRow | null> {
  if (!insforge) return null;

  const id = input.id || crypto.randomUUID();
  const payload = {
    id,
    title: input.title,
    title_id: input.title_id ?? input.title,
    subtitle: input.subtitle ?? '',
    subtitle_id: input.subtitle_id ?? input.subtitle ?? '',
    slug: `${slugify(input.title)}-${id.slice(0, 8)}`,
    content: input.content ?? '',
    content_id: input.content_id ?? input.content ?? '',
    summary: input.summary ?? '',
    summary_id: input.summary_id ?? input.summary ?? '',
    cover_image: input.coverImage ?? '',
    category_id: input.category || 'artikel',
    tags: input.tags ?? [],
    key_takeaways: input.keyTakeaways ?? [],
    key_takeaways_id: input.keyTakeaways_id ?? input.keyTakeaways ?? [],
    status: input.status,
    read_time_minutes: input.readTimeMinutes,
    is_pinned: Boolean(input.isPinned),
    published_at: input.status === 'published' ? new Date().toISOString() : null,
  };

  const { data, error } = await insforge.database
    .from('articles')
    .insert([payload])
    .select(ARTICLE_COLUMNS)
    .single();

  if (error) {
    console.warn('Could not save article to InsForge', error);
    return null;
  }
  return data as unknown as ArticleRow;
}

export async function updateArticleRecord(
  id: string,
  patch: Record<string, unknown>
): Promise<ArticleRow | null> {
  if (!insforge || !id) return null;
  const { data, error } = await insforge.database
    .from('articles')
    .update(patch)
    .eq('id', id)
    .select(ARTICLE_COLUMNS)
    .single();

  if (error) {
    console.warn('Could not update article in InsForge', error);
    return null;
  }
  return data as unknown as ArticleRow;
}

export async function deleteArticleRecord(id: string): Promise<void> {
  if (!insforge || !id) return;
  const { error } = await insforge.database.from('articles').delete().eq('id', id);
  if (error) console.warn('Could not delete article from InsForge', error);
}

export async function incrementArticleView(id: string): Promise<void> {
  if (!insforge || !id) return;
  await insforge.database.rpc('increment_article_view', { p_article_id: id });
}

// ---------------------------------------------------------------------------
// Reactions, comments, history, follows
// ---------------------------------------------------------------------------

export async function setArticleLike(
  articleId: string,
  userId: string,
  liked: boolean
): Promise<void> {
  if (!insforge || !articleId || !userId) return;

  if (liked) {
    const [likeResult, clapResult] = await Promise.all([
      insforge.database
        .from('article_likes')
        .upsert([{ article_id: articleId, user_id: userId }], {
          onConflict: 'article_id,user_id',
          ignoreDuplicates: true,
        }),
      insforge.database
        .from('article_claps')
        .upsert([{ article_id: articleId, user_id: userId, claps: 1 }], {
          onConflict: 'article_id,user_id',
        }),
    ]);
    if (likeResult.error) console.warn('Could not save like', likeResult.error);
    if (clapResult.error) console.warn('Could not save clap', clapResult.error);
    return;
  }

  const [likeResult, clapResult] = await Promise.all([
    insforge.database
      .from('article_likes')
      .delete()
      .eq('article_id', articleId)
      .eq('user_id', userId),
    insforge.database
      .from('article_claps')
      .delete()
      .eq('article_id', articleId)
      .eq('user_id', userId),
  ]);
  if (likeResult.error) console.warn('Could not remove like', likeResult.error);
  if (clapResult.error) console.warn('Could not remove clap', clapResult.error);
}

export async function setBookmark(
  articleId: string,
  userId: string,
  bookmarked: boolean
): Promise<void> {
  if (!insforge || !articleId || !userId) return;
  if (bookmarked) {
    const { error } = await insforge.database
      .from('bookmarks')
      .upsert([{ article_id: articleId, user_id: userId }], {
        onConflict: 'user_id,article_id',
        ignoreDuplicates: true,
      });
    if (error) console.warn('Could not save bookmark', error);
    return;
  }
  const { error } = await insforge.database
    .from('bookmarks')
    .delete()
    .eq('article_id', articleId)
    .eq('user_id', userId);
  if (error) console.warn('Could not remove bookmark', error);
}

export async function recordReadingHistory(
  articleId: string,
  userId: string
): Promise<void> {
  if (!insforge || !articleId || !userId) return;
  const { error } = await insforge.database.from('reading_history').upsert(
    [{ article_id: articleId, user_id: userId, read_at: new Date().toISOString() }],
    { onConflict: 'user_id,article_id' }
  );
  if (error) console.warn('Could not record reading history', error);
}

export async function insertComment(
  articleId: string,
  userId: string,
  content: string,
  commentId?: string
): Promise<CommentFeedRow | null> {
  if (!insforge) return null;
  const { data, error } = await insforge.database
    .from('comments')
    .insert([{ id: commentId, article_id: articleId, author_id: userId, content }])
    .select('id,article_id,parent_id,content,likes,created_at,author_id')
    .single();

  if (error) {
    console.warn('Could not publish comment', error);
    return null;
  }
  return data as unknown as CommentFeedRow;
}

export async function setCommentLike(
  commentId: string,
  userId: string,
  liked: boolean
): Promise<void> {
  if (!insforge || !commentId || !userId) return;
  if (liked) {
    const { error } = await insforge.database
      .from('comment_likes')
      .upsert([{ comment_id: commentId, user_id: userId }], {
        onConflict: 'comment_id,user_id',
        ignoreDuplicates: true,
      });
    if (error) console.warn('Could not like comment', error);
    return;
  }
  const { error } = await insforge.database
    .from('comment_likes')
    .delete()
    .eq('comment_id', commentId)
    .eq('user_id', userId);
  if (error) console.warn('Could not unlike comment', error);
}

export async function setFollowAuthor(
  followerId: string,
  followingId: string,
  follow: boolean
): Promise<void> {
  if (!insforge || !followerId || !followingId || followerId === followingId) return;
  if (follow) {
    const { error } = await insforge.database
      .from('author_follows')
      .upsert([{ follower_id: followerId, following_id: followingId }], {
        onConflict: 'follower_id,following_id',
        ignoreDuplicates: true,
      });
    if (error) console.warn('Could not follow author', error);
    return;
  }
  const { error } = await insforge.database
    .from('author_follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId);
  if (error) console.warn('Could not unfollow author', error);
}

export async function updateProfileRecord(
  userId: string,
  patch: Partial<Pick<UserProfile, 'name' | 'handle' | 'avatar' | 'bio' | 'location'>> & {
    accountType?: UserProfile['accountType'];
    role?: string;
    isVerified?: boolean;
  }
): Promise<ProfileRow | null> {
  if (!userId) return null;

  if (!insforge) {
    const accounts = readLocalAccounts();
    let updatedProfile: UserProfile | null = null;
    const nextAccounts = accounts.map((acc) => {
      if (acc.id !== userId) return acc;
      updatedProfile = {
        ...acc.profile,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.handle !== undefined ? { handle: patch.handle } : {}),
        ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
        ...(patch.location !== undefined ? { location: patch.location } : {}),
        ...(patch.accountType !== undefined ? { accountType: patch.accountType } : {}),
        ...(patch.role !== undefined ? { role: patch.role } : {}),
        ...(patch.isVerified !== undefined ? { isVerified: patch.isVerified } : {}),
      };
      return { ...acc, profile: updatedProfile };
    });
    if (updatedProfile) {
      writeLocalAccounts(nextAccounts);
    }
    const currentSession = readLocalSession();
    if (currentSession && currentSession.id === userId) {
      storeLocalSession({
        ...currentSession,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.handle !== undefined ? { handle: patch.handle } : {}),
        ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
        ...(patch.location !== undefined ? { location: patch.location } : {}),
        ...(patch.accountType !== undefined ? { accountType: patch.accountType } : {}),
        ...(patch.role !== undefined ? { role: patch.role } : {}),
        ...(patch.isVerified !== undefined ? { isVerified: patch.isVerified } : {}),
      });
    }
    return null;
  }

  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.handle !== undefined) payload.handle = patch.handle || null;
  if (patch.avatar !== undefined) payload.avatar_url = patch.avatar;
  if (patch.bio !== undefined) payload.bio = patch.bio;
  if (patch.location !== undefined) payload.location = patch.location;
  if (patch.accountType !== undefined) payload.account_type = patch.accountType;
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.isVerified !== undefined) payload.is_verified = patch.isVerified;

  if (Object.keys(payload).length === 0) return null;

  const { data, error } = await insforge.database
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) {
    console.warn('Could not update profile', error);
    return null;
  }
  return data as unknown as ProfileRow;
}

// ---------------------------------------------------------------------------
// Payments and admin settings
// ---------------------------------------------------------------------------

export async function savePaymentConfig(
  config: AdminPaymentConfig,
  adminId?: string
): Promise<boolean> {
  if (!insforge) return false;
  const { error } = await insforge.database.from('app_settings').upsert(
    [
      {
        key: 'admin_payment_config',
        value: config,
        updated_by: adminId ?? null,
      },
    ],
    { onConflict: 'key' }
  );
  if (error) {
    console.warn('Could not save payment configuration', error);
    return false;
  }
  return true;
}

export async function insertPaymentTransaction(input: {
  id?: string;
  userId?: string;
  userName: string;
  userEmail: string;
  userHandle: string;
  plan: 'monthly' | 'yearly';
  amount: number;
  formattedAmount: string;
  paymentMethod: string;
  paymentReference: string;
  senderAccountName?: string;
  senderBankOrWallet?: string;
  paymentProofUrl?: string;
  notes?: string;
}): Promise<PaymentRow | null> {
  if (!insforge) return null;
  const { data, error } = await insforge.database
    .from('payment_transactions')
    .insert([
      {
        id: input.id || crypto.randomUUID(),
        user_id: input.userId ?? null,
        user_name: input.userName,
        user_email: input.userEmail,
        user_handle: input.userHandle,
        plan: input.plan,
        amount: input.amount,
        formatted_amount: input.formattedAmount,
        payment_method: input.paymentMethod,
        payment_reference: input.paymentReference,
        sender_account_name: input.senderAccountName ?? null,
        sender_bank_or_wallet: input.senderBankOrWallet ?? null,
        payment_proof_url: input.paymentProofUrl ?? null,
        notes: input.notes ?? null,
        status: 'pending_verification',
      },
    ])
    .select('*')
    .single();

  if (error) {
    console.warn('Could not submit payment transaction', error);
    return null;
  }
  return data as unknown as PaymentRow;
}

export async function updatePaymentTransaction(
  id: string,
  patch: Record<string, unknown>
): Promise<PaymentRow | null> {
  if (!insforge || !id) return null;
  const { data, error } = await insforge.database
    .from('payment_transactions')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.warn('Could not update payment transaction', error);
    return null;
  }
  return data as unknown as PaymentRow;
}

export async function deletePaymentTransaction(id: string): Promise<void> {
  if (!insforge || !id) return;
  const { error } = await insforge.database
    .from('payment_transactions')
    .delete()
    .eq('id', id);
  if (error) console.warn('Could not delete payment transaction', error);
}

export async function activateWriterSubscription(
  userId: string,
  transaction: PaymentTransaction
): Promise<ProfileRow | null> {
  if (!insforge || !userId) return null;

  const expiresAt = new Date();
  if (transaction.plan === 'yearly') {
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  } else {
    expiresAt.setMonth(expiresAt.getMonth() + 1);
  }

  const { data, error } = await insforge.database
    .from('profiles')
    .update({
      account_type: 'writer',
      role: 'Penulis Terverifikasi & Kreator Konten',
      is_verified: true,
      subscription_status: 'active',
      subscription_plan:
        transaction.plan === 'yearly' ? 'yearly_writer' : 'monthly_writer',
      subscription_started_at: new Date().toISOString(),
      subscription_expires_at: expiresAt.toISOString(),
      subscription_auto_renew: true,
      subscription_payment_method: transaction.paymentMethod,
      subscription_payment_reference: transaction.paymentReference,
      subscription_transaction_id: transaction.id,
    })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) {
    console.warn('Could not activate writer subscription', error);
    return null;
  }
  return data as unknown as ProfileRow;
}
