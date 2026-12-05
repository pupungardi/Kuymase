import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { 
  Article, 
  Author, 
  Comment, 
  ReadingSettings, 
  SortOption, 
  ViewMode, 
  UserProfile,
  AdminPaymentConfig,
  BankAccountItem,
  QRISConfig,
  CardGatewayConfig,
  EWalletConfig,
  ProductionGatewayConfig,
  PaymentTransaction,
  TransactionStatus
} from '../types';
import { INITIAL_ARTICLES } from '../data/initialArticles';
import { shareArticle as shareArticleUtil, getArticleShareUrl } from '../utils/share';
import { resetDefaultMetadata } from '../utils/meta';
import { sanitizeContent, sanitizePlainText } from '../utils/security';
import { DEFAULT_AVATAR } from '../utils/placeholder';

interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface BlogContextType {
  articles: Article[];
  currentArticle: Article | null;
  notFoundArticleId: string | null;
  activeView: ViewMode;
  activeCategory: string | null;
  selectedCategory: string;
  selectedTag: string | null;
  searchQuery: string;
  sortBy: SortOption;
  bookmarks: string[]; // article IDs
  likedArticles: string[]; // article IDs
  readingHistory: { articleId: string; readAt: string }[];
  drafts: Partial<Article>[];
  pinnedArticles: string[]; // pinned article IDs
  followedAuthors: string[];
  readingSettings: ReadingSettings;
  userProfile: UserProfile;
  selectedAuthor: Author | null;
  toasts: ToastNotification[];
  writerFollowerCount: number;
  writerStoriesCount: number;
  
  currentLang: 'id' | 'en';
  setCurrentLang: (lang: 'id' | 'en') => void;
  
  // Navigation & View Actions
  navigateToFeed: (category?: string) => void;
  readArticle: (article: Article | string) => void;
  openEditor: (draftOrArticle?: Partial<Article> | null) => void;
  openProfile: () => void;
  openBookmark: () => void;
  openMenu: () => void;
  openCategory: (category: string) => void;
  openEditProfile: () => void;
  openAllStories: () => void;
  openDrafts: () => void;
  openPinnedPosts: () => void;
  openSaved: () => void;
  openLogin: () => void;
  openRegister: () => void;
  openAdmin: () => void;
  viewAuthor: (author: Author) => void;
  isWriterOwnArticle: (article: Article | Partial<Article> | null | undefined) => boolean;
  
  // Filter & Search Actions
  setSelectedCategory: (cat: string) => void;
  setSelectedTag: (tag: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sort: SortOption) => void;
  
  // Article Actions
  addClap: (articleId: string) => void;
  toggleLike: (articleId: string) => boolean;
  isLiked: (articleId: string) => boolean;
  toggleBookmark: (articleId: string) => void;
  isBookmarked: (articleId: string) => boolean;
  addComment: (articleId: string, content: string, authorName?: string) => void;
  likeComment: (articleId: string, commentId: string) => void;
  saveArticle: (articleData: Partial<Article>) => Article;
  deleteArticle: (articleId: string) => void;
  togglePinArticle: (articleId: string) => void;
  isPinnedArticle: (articleId: string) => boolean;
  unpinArticle: (articleId: string) => void;
  
  // Author Actions
  toggleFollowAuthor: (authorIdentifier: string, authorName?: string) => void;
  isFollowingAuthor: (authorIdentifier: string) => boolean;
  
  // Draft Actions
  saveDraft: (draftData: Partial<Article>) => void;
  deleteDraft: (draftId: string) => void;
  publishDraft: (draftId: string) => void;
  
  // Profile Actions
  updateUserProfile: (profile: Partial<UserProfile>) => void;

  // Settings Actions
  updateReadingSettings: (settings: Partial<ReadingSettings>) => void;
  
  // Notification Actions
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  dismissToast: (id: string) => void;

  // Share Actions
  handleShareArticle: (article: Article) => Promise<boolean>;
  getShareUrl: (article: Article) => string;

  // Role & Subscription Actions
  canPinArticle: (articleOrId: Article | Partial<Article> | string | null | undefined) => boolean;
  canWriteArticles: () => boolean;
  isWriterModalOpen: boolean;
  writerModalReason: string;
  openWriterSubscription: (reason?: string) => void;
  closeWriterSubscription: () => void;
  subscribeAsWriter: (formData: {
    name: string;
    email: string;
    handle: string;
    planPeriod: 'monthly' | 'yearly';
    paymentMethod: string;
    paymentReference?: string;
  }) => void;
  switchAccountType: (accountType: 'admin' | 'writer' | 'reader') => void;

  // Admin Payment Configuration Actions
  adminPaymentConfig: AdminPaymentConfig;
  updateAdminPaymentConfig: (newConfig: Partial<AdminPaymentConfig>) => void;
  updateBankAccount: (bank: BankAccountItem) => void;
  addBankAccount: (bank: Omit<BankAccountItem, 'id'>) => void;
  deleteBankAccount: (bankId: string) => void;
  updateQRISConfig: (qris: Partial<QRISConfig>) => void;
  updateCardGatewayConfig: (card: Partial<CardGatewayConfig>) => void;
  resetAdminPaymentConfig: () => void;
  isAdminPaymentModalOpen: boolean;
  openAdminPaymentModal: () => void;
  closeAdminPaymentModal: () => void;

  // Real Production Payment & Transaction Actions
  transactions: PaymentTransaction[];
  pendingTransactionsCount: number;
  submitPaymentTransaction: (transactionData: {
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
    autoVerify?: boolean;
  }) => PaymentTransaction;
  verifyTransaction: (transactionId: string) => void;
  rejectTransaction: (transactionId: string, reason?: string) => void;
  deleteTransaction: (transactionId: string) => void;
  cancelPendingSubscription: () => void;
}

const STORAGE_KEYS = {
  ARTICLES: 'chronicle_articles_v5',
  BOOKMARKS: 'chronicle_bookmarks_v5',
  LIKED_ARTICLES: 'chronicle_liked_articles_v5',
  HISTORY: 'chronicle_history_v5',
  DRAFTS: 'chronicle_drafts_v5',
  PINNED_ARTICLES: 'chronicle_pinned_articles_v5',
  SETTINGS: 'chronicle_reading_settings_v5',
  USER_PROFILE: 'chronicle_user_profile_v5',
  FOLLOWED_AUTHORS: 'chronicle_followed_authors_v5',
  ADMIN_PAYMENT_CONFIG: 'chronicle_admin_payment_config_v5',
  TRANSACTIONS: 'chronicle_payment_transactions_v5',
};

// Konfigurasi pembayaran kosong. Diisi oleh admin melalui pengaturan pembayaran.
const DEFAULT_ADMIN_PAYMENT_CONFIG: AdminPaymentConfig = {
  qris: {
    merchantName: '',
    nmid: '',
    qrisPayload: '',
    acquirerName: '',
    city: '',
    postalCode: '',
    notes: '',
    isActive: false,
  },
  bankAccounts: [],
  cardGateway: {
    gatewayName: '',
    merchantId: '',
    supportedNetworks: [],
    is3DSecureEnabled: false,
    notes: '',
    isActive: false,
  },
  eWallets: [],
  productionGateway: {
    provider: 'manual',
    environment: 'production',
    merchantId: '',
    clientKey: '',
    serverKey: '',
    webhookUrl: '',
    isActive: false,
    notes: '',
  },
  updatedAt: '',
  updatedBy: '',
};

// Profil awal netral (belum ada data pengguna).
const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'user-me',
  name: '',
  handle: '',
  accountType: 'reader',
  role: '',
  bio: '',
  email: '',
  avatar: DEFAULT_AVATAR,
  isVerified: false,
  location: '',
  followerCount: 0,
  followingCount: 0,
};

const DEFAULT_SETTINGS: ReadingSettings = {
  theme: 'dark',
  font: 'sans',
  fontSize: 'base',
  lineWidth: 'normal',
};

// URL parser to extract target article or view from pathname, search, or hash
const parseRouteFromUrl = (articlesList: Article[]): {
  view: ViewMode;
  article: Article | null;
  notFoundId: string | null;
  category: string | null;
} => {
  if (typeof window === 'undefined') {
    return { view: 'feed', article: null, notFoundId: null, category: null };
  }

  const pathname = window.location.pathname;
  const search = window.location.search;
  const hash = window.location.hash;

  // 1. Path routing: /article/:id, /article/:slug, /blog/:slug
  let articleId: string | null = null;
  const articleMatch = pathname.match(/^\/(?:article|blog)\/([^/?#]+)/i);
  if (articleMatch && articleMatch[1]) {
    articleId = decodeURIComponent(articleMatch[1]);
  }

  // 2. Query param routing: ?article=... or ?id=...
  if (!articleId && search) {
    const params = new URLSearchParams(search);
    articleId = params.get('article') || params.get('id') || params.get('story');
  }

  // 3. Hash routing: #/article/... or #article-...
  if (!articleId && hash) {
    const hashMatch = hash.match(/#(?:article\/|blog\/|article-)?([^/?#]+)/i);
    if (hashMatch && hashMatch[1]) {
      articleId = decodeURIComponent(hashMatch[1]);
    }
  }

  if (articleId) {
    const cleanId = articleId.trim();
    const cleanIdLower = cleanId.toLowerCase();
    const target = articlesList.find((a) => {
      if (a.id.toLowerCase() === cleanIdLower) return true;
      if (a.slug && a.slug.toLowerCase() === cleanIdLower) return true;
      if (a.id.replace(/^art-/, '') === cleanId.replace(/^art-/, '')) return true;
      return false;
    });

    if (target) {
      return { view: 'read', article: target, notFoundId: null, category: null };
    } else {
      return { view: 'read', article: null, notFoundId: cleanId, category: null };
    }
  }

  // Category routing: /category/:id
  const catMatch = pathname.match(/^\/category\/([^/?#]+)/i);
  if (catMatch && catMatch[1]) {
    return { view: 'category', article: null, notFoundId: null, category: decodeURIComponent(catMatch[1]) };
  }

  if (pathname === '/write' || hash === '#write') {
    return { view: 'write', article: null, notFoundId: null, category: null };
  }
  if (pathname === '/profile' || hash === '#profile') {
    return { view: 'profile', article: null, notFoundId: null, category: null };
  }
  if (pathname === '/bookmark' || hash === '#bookmark') {
    return { view: 'bookmark', article: null, notFoundId: null, category: null };
  }
  if (pathname === '/menu' || hash === '#menu') {
    return { view: 'menu', article: null, notFoundId: null, category: null };
  }
  if (pathname === '/login' || hash === '#login') {
    return { view: 'login', article: null, notFoundId: null, category: null };
  }
  if (pathname === '/register' || hash === '#register') {
    return { view: 'register', article: null, notFoundId: null, category: null };
  }
  if (pathname === '/admin' || hash === '#admin') {
    return { view: 'admin', article: null, notFoundId: null, category: null };
  }

  return { view: 'feed', article: null, notFoundId: null, category: null };
};

const BlogContext = createContext<BlogContextType | null>(null);

export const BlogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Articles state
  const [articles, setArticles] = useState<Article[]>(() => {
    // Purge legacy storage keys completely
    try {
      const keysToPurge = [
        'chronicle_articles',
        'chronicle_articles_v1',
        'chronicle_articles_v2',
        'chronicle_articles_v3',
        'chronicle_bookmarks',
        'chronicle_bookmarks_v1',
        'chronicle_bookmarks_v2',
        'chronicle_bookmarks_v3',
        // Versi lama yang masih menyimpan data contoh
        'chronicle_articles_v4',
        'chronicle_bookmarks_v4',
        'chronicle_liked_articles_v4',
        'chronicle_history_v4',
        'chronicle_drafts_v4',
        'chronicle_pinned_articles_v4',
        'chronicle_reading_settings_v4',
        'chronicle_user_profile_v4',
        'chronicle_followed_authors_v4',
        'chronicle_admin_payment_config_v4',
        'chronicle_payment_transactions_v4',
      ];
      keysToPurge.forEach((k) => localStorage.removeItem(k));
    } catch {}

    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ARTICLES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const legacyDummyIds = ['art-1', 'art-2', 'art-3', 'art-4', 'art-5', 'art-6', 'art-7'];
          // Keep only user-created articles that are not legacy dummy items and not in initial articles
          const userCreated = parsed.filter(
            (item: Article) =>
              item &&
              item.id &&
              !legacyDummyIds.includes(item.id) &&
              !INITIAL_ARTICLES.some((init) => init.id === item.id)
          );
          return [...userCreated, ...INITIAL_ARTICLES];
        }
      }
    } catch (e) {
      console.warn('Failed to load articles from storage', e);
    }
    return INITIAL_ARTICLES;
  });

  // Calculate initial route synchronously from initial articles
  const [initialRouteResult] = useState(() => parseRouteFromUrl(articles));

  // Current view & route states
  const [activeView, setActiveView] = useState<ViewMode>(() => initialRouteResult.view);
  const [activeCategory, setActiveCategory] = useState<string | null>(() => initialRouteResult.category);
  const [currentArticle, setCurrentArticle] = useState<Article | null>(() => initialRouteResult.article);
  const [notFoundArticleId, setNotFoundArticleId] = useState<string | null>(() => initialRouteResult.notFoundId);
  const [selectedAuthor, setSelectedAuthor] = useState<Author | null>(null);

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('trending');

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const legacyDummyIds = ['art-1', 'art-2', 'art-3', 'art-4', 'art-5', 'art-6', 'art-7'];
          return parsed.filter((id: string) => !legacyDummyIds.includes(id));
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Liked articles state (Guest reader like persistence)
  const [likedArticles, setLikedArticles] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LIKED_ARTICLES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const legacyDummyIds = ['art-1', 'art-2', 'art-3', 'art-4', 'art-5', 'art-6', 'art-7'];
          return parsed.filter((id: string) => !legacyDummyIds.includes(id));
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Reading history
  const [readingHistory, setReadingHistory] = useState<{ articleId: string; readAt: string }[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const legacyDummyIds = ['art-1', 'art-2', 'art-3', 'art-4', 'art-5', 'art-6', 'art-7'];
          return parsed.filter((h: { articleId: string }) => h && !legacyDummyIds.includes(h.articleId));
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Followed Authors
  const [followedAuthors, setFollowedAuthors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FOLLOWED_AUTHORS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Drafts
  const [drafts, setDrafts] = useState<Partial<Article>[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DRAFTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const legacyDraftIds = ['draft-initial-1', 'draft-initial-2'];
          const filtered = parsed.filter((d: Partial<Article>) => d.id && !legacyDraftIds.includes(d.id));
          if (filtered.length > 0) return filtered;
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Pinned Articles (article IDs)
  const [pinnedArticles, setPinnedArticles] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PINNED_ARTICLES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Reading Settings
  const [readingSettings, setReadingSettings] = useState<ReadingSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved), theme: 'dark' } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  // User Profile
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      return saved ? { ...DEFAULT_USER_PROFILE, ...JSON.parse(saved) } : DEFAULT_USER_PROFILE;
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  });

  // Writer Subscription Modal State
  const [isWriterModalOpen, setIsWriterModalOpen] = useState(false);
  const [writerModalReason, setWriterModalReason] = useState('');

  const openWriterSubscription = (reason?: string) => {
    setWriterModalReason(reason || '');
    setIsWriterModalOpen(true);
  };

  const closeWriterSubscription = () => {
    setIsWriterModalOpen(false);
    setWriterModalReason('');
  };

  const subscribeAsWriter = (formData: {
    name: string;
    email: string;
    handle: string;
    planPeriod: 'monthly' | 'yearly';
    paymentMethod: string;
  }) => {
    const expiresDate = new Date();
    if (formData.planPeriod === 'yearly') {
      expiresDate.setFullYear(expiresDate.getFullYear() + 1);
    } else {
      expiresDate.setMonth(expiresDate.getMonth() + 1);
    }

    const updatedProfile: UserProfile = {
      ...userProfile,
      name: formData.name,
      email: formData.email,
      handle: formData.handle,
      accountType: 'writer',
      role: 'Penulis Terverifikasi & Kreator Konten',
      isVerified: true,
      subscription: {
        status: 'active',
        plan: formData.planPeriod === 'yearly' ? 'yearly_writer' : 'monthly_writer',
        priceFormatted: formData.planPeriod === 'yearly' ? 'Rp 490.000 / tahun' : 'Rp 49.000 / bulan',
        monthlyFee: formData.planPeriod === 'yearly' ? 490000 : 49000,
        startDate: new Date().toISOString(),
        expiresAt: expiresDate.toISOString(),
        autoRenew: true,
        paymentMethod: formData.paymentMethod,
      },
    };

    setUserProfile(updatedProfile);
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updatedProfile));
    } catch {}
  };

  const switchAccountType = (accountType: 'admin' | 'writer' | 'reader') => {
    // Pengguna biasa dan penulis tidak boleh menaikkan dirinya menjadi admin.
    if (accountType === 'admin' && userProfile.accountType !== 'admin') {
      showToast(
        currentLang === 'id'
          ? 'Akses admin hanya dapat diberikan oleh administrator.'
          : 'Admin access can only be granted by an administrator.',
        'error'
      );
      return;
    }

    let roleTitle = 'Pembaca / Regular Reader';
    let isVerified = false;
    let sub = undefined;

    if (accountType === 'admin') {
      roleTitle = 'Super Administrator';
      isVerified = true;
    } else if (accountType === 'writer') {
      roleTitle = 'Penulis';
      isVerified = true;
      sub = {
        status: 'active' as const,
        plan: 'monthly_writer' as const,
        priceFormatted: 'Rp 49.000 / bulan',
        monthlyFee: 49000,
        startDate: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        autoRenew: true,
        paymentMethod: 'QRIS',
      };
    }

    const updated: UserProfile = {
      ...userProfile,
      accountType,
      role: roleTitle,
      isVerified,
      subscription: sub,
    };

    setUserProfile(updated);
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
    } catch {}

    const roleLabels = {
      admin: currentLang === 'id' ? 'Admin (Bisa Pin Semua Artikel)' : 'Admin (Can Pin All Articles)',
      writer: currentLang === 'id' ? 'Penulis (Langganan Aktif - Bisa Pin Artikel Sendiri)' : 'Writer (Active Subscription - Can Pin Own Articles)',
      reader: currentLang === 'id' ? 'User Biasa / Pembaca (Tidak Boleh Pakai Pin)' : 'Reader / Regular User (Cannot Use Pin)',
    };

    showToast(roleLabels[accountType], 'info');
  };

  // Admin Payment Configuration State & Handlers
  const [adminPaymentConfig, setAdminPaymentConfig] = useState<AdminPaymentConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ADMIN_PAYMENT_CONFIG);
      if (saved) {
        return { ...DEFAULT_ADMIN_PAYMENT_CONFIG, ...JSON.parse(saved) };
      }
      return DEFAULT_ADMIN_PAYMENT_CONFIG;
    } catch {
      return DEFAULT_ADMIN_PAYMENT_CONFIG;
    }
  });

  const [isAdminPaymentModalOpen, setIsAdminPaymentModalOpen] = useState(false);

  const openAdminPaymentModal = () => setIsAdminPaymentModalOpen(true);
  const closeAdminPaymentModal = () => setIsAdminPaymentModalOpen(false);

  const saveAdminPaymentConfigToStorage = (newConfig: AdminPaymentConfig) => {
    setAdminPaymentConfig(newConfig);
    try {
      localStorage.setItem(STORAGE_KEYS.ADMIN_PAYMENT_CONFIG, JSON.stringify(newConfig));
    } catch {}
  };

  const updateAdminPaymentConfig = (newConfig: Partial<AdminPaymentConfig>) => {
    const updated: AdminPaymentConfig = {
      ...adminPaymentConfig,
      ...newConfig,
      updatedAt: new Date().toISOString(),
      updatedBy: userProfile.name || 'Admin',
    };
    saveAdminPaymentConfigToStorage(updated);
    showToast(
      currentLang === 'id' 
        ? 'Data rekening & konfigurasi pembayaran berhasil disimpan oleh Admin!' 
        : 'Payment accounts & gateway configuration successfully saved by Admin!', 
      'success'
    );
  };

  const updateBankAccount = (updatedBank: BankAccountItem) => {
    const updatedBanks = adminPaymentConfig.bankAccounts.map((b) => 
      b.id === updatedBank.id ? updatedBank : b
    );
    updateAdminPaymentConfig({ bankAccounts: updatedBanks });
  };

  const addBankAccount = (newBank: Omit<BankAccountItem, 'id'>) => {
    const bankItem: BankAccountItem = {
      ...newBank,
      id: `bank-${Date.now()}`,
    };
    const updatedBanks = [...adminPaymentConfig.bankAccounts, bankItem];
    updateAdminPaymentConfig({ bankAccounts: updatedBanks });
  };

  const deleteBankAccount = (bankId: string) => {
    const updatedBanks = adminPaymentConfig.bankAccounts.filter((b) => b.id !== bankId);
    updateAdminPaymentConfig({ bankAccounts: updatedBanks });
  };

  const updateQRISConfig = (qrisPartial: Partial<QRISConfig>) => {
    const updatedQRIS: QRISConfig = {
      ...adminPaymentConfig.qris,
      ...qrisPartial,
    };
    updateAdminPaymentConfig({ qris: updatedQRIS });
  };

  const updateCardGatewayConfig = (cardPartial: Partial<CardGatewayConfig>) => {
    const updatedCard: CardGatewayConfig = {
      ...adminPaymentConfig.cardGateway,
      ...cardPartial,
    };
    updateAdminPaymentConfig({ cardGateway: updatedCard });
  };

  const resetAdminPaymentConfig = () => {
    saveAdminPaymentConfigToStorage(DEFAULT_ADMIN_PAYMENT_CONFIG);
    showToast(
      currentLang === 'id' ? 'Konfigurasi pembayaran dikembalikan ke data default resmi.' : 'Payment configuration restored to official defaults.',
      'info'
    );
  };

  // Real Transactions State & Storage
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (saved) {
        return JSON.parse(saved);
      }
      return [];
    } catch {
      return [];
    }
  });

  const saveTransactionsToStorage = (updatedList: PaymentTransaction[]) => {
    setTransactions(updatedList);
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(updatedList));
    } catch {}
  };

  const pendingTransactionsCount = transactions.filter((t) => t.status === 'pending_verification').length;

  const submitPaymentTransaction = (transactionData: {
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
    autoVerify?: boolean;
  }): PaymentTransaction => {
    const newTx: PaymentTransaction = {
      id: `TRX-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      userId: userProfile.id || 'user-me',
      userName: transactionData.userName,
      userEmail: transactionData.userEmail,
      userHandle: transactionData.userHandle,
      plan: transactionData.plan,
      amount: transactionData.amount,
      formattedAmount: transactionData.formattedAmount,
      paymentMethod: transactionData.paymentMethod,
      paymentReference: transactionData.paymentReference,
      senderAccountName: transactionData.senderAccountName,
      senderBankOrWallet: transactionData.senderBankOrWallet,
      paymentProofUrl: transactionData.paymentProofUrl,
      notes: transactionData.notes,
      status: transactionData.autoVerify ? 'verified' : 'pending_verification',
      createdAt: new Date().toISOString(),
      verifiedAt: transactionData.autoVerify ? new Date().toISOString() : undefined,
      verifiedBy: transactionData.autoVerify ? 'Payment Gateway Automated Verification' : undefined,
    };

    const updatedList = [newTx, ...transactions];
    saveTransactionsToStorage(updatedList);

    // If auto-verified (e.g. production card 3DS / Live Webhook)
    if (transactionData.autoVerify) {
      const expiresDate = new Date();
      if (transactionData.plan === 'yearly') {
        expiresDate.setFullYear(expiresDate.getFullYear() + 1);
      } else {
        expiresDate.setMonth(expiresDate.getMonth() + 1);
      }

      const updatedProfile: UserProfile = {
        ...userProfile,
        name: transactionData.userName,
        email: transactionData.userEmail,
        handle: transactionData.userHandle,
        accountType: 'writer',
        role: 'Penulis Terverifikasi & Kreator Konten',
        isVerified: true,
        pendingSubscription: undefined,
        subscription: {
          status: 'active',
          plan: transactionData.plan === 'yearly' ? 'yearly_writer' : 'monthly_writer',
          priceFormatted: transactionData.formattedAmount,
          monthlyFee: transactionData.amount,
          startDate: new Date().toISOString(),
          expiresAt: expiresDate.toISOString(),
          autoRenew: true,
          paymentMethod: transactionData.paymentMethod,
          paymentReference: transactionData.paymentReference,
          transactionId: newTx.id,
        },
      };

      setUserProfile(updatedProfile);
      try {
        localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updatedProfile));
      } catch {}
      showToast('Pembayaran berhasil diproses dan status Penulis Anda telah aktif!', 'success');
    } else {
      // Pending manual/admin verification
      const updatedProfile: UserProfile = {
        ...userProfile,
        name: transactionData.userName,
        email: transactionData.userEmail,
        handle: transactionData.userHandle,
        pendingSubscription: newTx,
      };

      setUserProfile(updatedProfile);
      try {
        localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updatedProfile));
      } catch {}
      showToast('Bukti pembayaran Anda berhasil dikirim! Admin akan memverifikasi dan mengaktifkan akun Penulis Anda.', 'info');
    }

    return newTx;
  };

  const verifyTransaction = (transactionId: string) => {
    let targetTx: PaymentTransaction | undefined;
    const updatedList = transactions.map((t) => {
      if (t.id === transactionId) {
        targetTx = {
          ...t,
          status: 'verified' as const,
          verifiedAt: new Date().toISOString(),
          verifiedBy: userProfile.name || 'Super Administrator',
        };
        return targetTx;
      }
      return t;
    });

    saveTransactionsToStorage(updatedList);

    if (targetTx) {
      const expiresDate = new Date();
      if (targetTx.plan === 'yearly') {
        expiresDate.setFullYear(expiresDate.getFullYear() + 1);
      } else {
        expiresDate.setMonth(expiresDate.getMonth() + 1);
      }

      // If this transaction belongs to current active user profile
      const updatedProfile: UserProfile = {
        ...userProfile,
        accountType: 'writer',
        role: 'Penulis Terverifikasi & Kreator Konten',
        isVerified: true,
        pendingSubscription: undefined,
        subscription: {
          status: 'active',
          plan: targetTx.plan === 'yearly' ? 'yearly_writer' : 'monthly_writer',
          priceFormatted: targetTx.formattedAmount,
          monthlyFee: targetTx.amount,
          startDate: new Date().toISOString(),
          expiresAt: expiresDate.toISOString(),
          autoRenew: true,
          paymentMethod: targetTx.paymentMethod,
          paymentReference: targetTx.paymentReference,
          transactionId: targetTx.id,
        },
      };

      setUserProfile(updatedProfile);
      try {
        localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updatedProfile));
      } catch {}

      showToast(`Transaksi ${targetTx.id} terverifikasi! Akun penulis berhasil diaktifkan.`, 'success');
    }
  };

  const rejectTransaction = (transactionId: string, reason?: string) => {
    const updatedList = transactions.map((t) => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'rejected' as const,
          rejectionReason: reason || 'Bukti transfer tidak sesuai nominal atau tidak valid.',
          verifiedAt: new Date().toISOString(),
          verifiedBy: userProfile.name || 'Super Administrator',
        };
      }
      return t;
    });

    saveTransactionsToStorage(updatedList);

    if (userProfile.pendingSubscription?.id === transactionId) {
      const updatedProfile = {
        ...userProfile,
        pendingSubscription: undefined,
      };
      setUserProfile(updatedProfile);
      try {
        localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updatedProfile));
      } catch {}
    }

    showToast(`Transaksi ${transactionId} ditolak.`, 'error');
  };

  const deleteTransaction = (transactionId: string) => {
    const updatedList = transactions.filter((t) => t.id !== transactionId);
    saveTransactionsToStorage(updatedList);
    showToast('Data transaksi berhasil dihapus.', 'info');
  };

  const cancelPendingSubscription = () => {
    const updatedProfile = {
      ...userProfile,
      pendingSubscription: undefined,
    };
    setUserProfile(updatedProfile);
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updatedProfile));
    } catch {}
    showToast('Pengajuan langganan dibatalkan.', 'info');
  };

  // Check if article belongs to the current local user
  const isWriterOwnArticle = useCallback((article: Article | Partial<Article> | null | undefined): boolean => {
    if (!article) return false;
    if (!article.author) return true; // Created in editor by default author
    const authorId = (article.author.id || '').trim().toLowerCase();
    const authorName = (article.author.name || '').trim().toLowerCase();
    const userName = (userProfile.name || '').trim().toLowerCase();
    const ownId = (userProfile.id || 'user-me').trim().toLowerCase();

    return (
      authorId === ownId ||
      authorId === 'user-me' ||
      (userName !== '' && authorName === userName)
    );
  }, [userProfile.name, userProfile.id]);

  // Check if current user has permission to write/publish
  const canWriteArticles = useCallback((): boolean => {
    if (userProfile.accountType === 'admin') return true;
    if (userProfile.accountType === 'writer') {
      return userProfile.subscription?.status === 'active';
    }
    return false;
  }, [userProfile.accountType, userProfile.subscription]);

  // Check if user is allowed to pin a specific article
  const canPinArticle = useCallback(
    (articleOrId: Article | Partial<Article> | string | null | undefined): boolean => {
      if (!articleOrId) return false;
      
      // Admin has universal pin privileges
      if (userProfile.accountType === 'admin') {
        return true;
      }

      // Readers / regular users CANNOT pin any article
      if (userProfile.accountType === 'reader' || !userProfile.accountType) {
        return false;
      }

      // Writer can pin ONLY their own articles
      if (userProfile.accountType === 'writer') {
        const targetArticle = typeof articleOrId === 'string' 
          ? articles.find((a) => a.id === articleOrId) 
          : articleOrId;
        return isWriterOwnArticle(targetArticle);
      }

      return false;
    },
    [userProfile.accountType, articles, isWriterOwnArticle]
  );

  // Language
  const [currentLang, setCurrentLang] = useState<'id' | 'en'>(() => {
    try {
      const saved = localStorage.getItem('chronicle_lang');
      return (saved === 'id' || saved === 'en') ? saved : 'id';
    } catch {
      return 'id';
    }
  });

  useEffect(() => {
    localStorage.setItem('chronicle_lang', currentLang);
  }, [currentLang]);

  // Toasts
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Action Rate Limiting Timestamps
  const actionTimestamps = useRef<{
    lastComment: number;
    lastLike: number;
    lastFollow: number;
  }>({
    lastComment: 0,
    lastLike: 0,
    lastFollow: 0,
  });

  // Persist articles
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
    } catch (e) {
      console.error(e);
    }
  }, [articles]);

  // Persist bookmarks
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
    } catch (e) {
      console.error(e);
    }
  }, [bookmarks]);

  // Persist liked articles
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LIKED_ARTICLES, JSON.stringify(likedArticles));
    } catch (e) {
      console.error(e);
    }
  }, [likedArticles]);

  // Persist history
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(readingHistory));
    } catch (e) {
      console.error(e);
    }
  }, [readingHistory]);

  // Persist drafts
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));
    } catch (e) {
      console.error(e);
    }
  }, [drafts]);

  // Persist pinned articles
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PINNED_ARTICLES, JSON.stringify(pinnedArticles));
    } catch (e) {
      console.error(e);
    }
  }, [pinnedArticles]);

  // Persist reading settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(readingSettings));
    } catch (e) {
      console.error(e);
    }
  }, [readingSettings]);

  // Persist user profile
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(userProfile));
    } catch (e) {
      console.error(e);
    }
  }, [userProfile]);

  // Persist followed authors
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FOLLOWED_AUTHORS, JSON.stringify(followedAuthors));
    } catch (e) {
      console.error(e);
    }
  }, [followedAuthors]);

  // Toast Helpers
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Synchronize route state when browser Back / Forward is clicked
  useEffect(() => {
    const handlePopState = () => {
      const route = parseRouteFromUrl(articles);
      setActiveView(route.view);
      setCurrentArticle(route.article);
      setNotFoundArticleId(route.notFoundId);
      if (route.category) {
        setActiveCategory(route.category);
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [articles]);

  // Record initial article view if launched directly from a unique article URL
  useEffect(() => {
    if (initialRouteResult.article) {
      const art = initialRouteResult.article;
      setArticles((prev) =>
        prev.map((a) => (a.id === art.id ? { ...a, views: a.views + 1 } : a))
      );
      setReadingHistory((prev) => {
        const filtered = prev.filter((item) => item.articleId !== art.id);
        return [{ articleId: art.id, readAt: new Date().toISOString() }, ...filtered.slice(0, 40)];
      });
    }
  }, []);

  // Navigation handlers
  const navigateToFeed = (category?: string) => {
    if (category) setSelectedCategory(category);
    setActiveView('feed');
    setCurrentArticle(null);
    setNotFoundArticleId(null);
    resetDefaultMetadata();

    try {
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.pushState({ view: 'feed' }, '', '/');
      }
    } catch (e) {
      console.warn('Could not push history state', e);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const readArticle = (articleOrId: Article | string) => {
    let target: Article | undefined;
    let identifier = '';
    
    if (typeof articleOrId === 'string') {
      identifier = articleOrId.trim();
      const lower = identifier.toLowerCase();
      target = articles.find((a) => 
        a.id.toLowerCase() === lower || 
        (a.slug && a.slug.toLowerCase() === lower) ||
        a.id.replace(/^art-/, '') === lower.replace(/^art-/, '')
      );
    } else {
      target = articleOrId;
      identifier = articleOrId.id;
    }

    if (target) {
      // Increment view count and ensure article exists in state
      setArticles((prev) => {
        const exists = prev.some((a) => a.id === target!.id);
        if (exists) {
          return prev.map((a) => (a.id === target!.id ? { ...target!, views: (a.views || 0) + 1 } : a));
        }
        return [{ ...target!, views: (target!.views || 0) + 1 }, ...prev];
      });

      // Add to reading history
      setReadingHistory((prev) => {
        const filtered = prev.filter((item) => item.articleId !== target!.id);
        return [{ articleId: target!.id, readAt: new Date().toISOString() }, ...filtered.slice(0, 40)];
      });

      setCurrentArticle({ ...target, views: (target.views || 0) + 1 });
      setNotFoundArticleId(null);
      setActiveView('read');

      try {
        if (typeof window !== 'undefined') {
          const newPath = `/article/${target.id}`;
          if (window.location.pathname !== newPath) {
            window.history.pushState({ view: 'read', articleId: target.id }, '', newPath);
          }
        }
      } catch (e) {
        console.warn('Could not push history state', e);
      }
    } else {
      // Article not found
      setCurrentArticle(null);
      setNotFoundArticleId(identifier);
      setActiveView('read');

      try {
        if (typeof window !== 'undefined') {
          const newPath = `/article/${identifier}`;
          if (window.location.pathname !== newPath) {
            window.history.pushState({ view: 'read', articleId: identifier }, '', newPath);
          }
        }
      } catch (e) {
        console.warn('Could not push history state', e);
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditor = (draftOrArticle?: Partial<Article> | null) => {
    // If user is a regular reader, enforce writer registration and subscription
    if (userProfile.accountType === 'reader') {
      showToast(
        currentLang === 'id' 
          ? 'Fitur menulis khusus untuk Penulis Terdaftar & Admin.' 
          : 'Writing is exclusive for Registered Writers & Admins.', 
        'info'
      );
      openWriterSubscription(
        currentLang === 'id'
          ? 'Ingin mempublikasikan karya dan mengelola artikel di KuyMase? Daftar akun & aktifkan langganan Penulis Bulanan Rp 49.000 / bulan.'
          : 'Want to publish stories and manage articles on KuyMase? Register & activate the Monthly Writer Subscription for Rp 49,000 / month.'
      );
      return;
    }

    if (draftOrArticle && (draftOrArticle as Article).id) {
      const match = articles.find((a) => a.id === (draftOrArticle as Article).id);
      if (match) {
        setCurrentArticle(match);
      } else {
        setCurrentArticle(draftOrArticle as Article);
      }
    } else if (draftOrArticle) {
      setCurrentArticle(draftOrArticle as Article);
    } else {
      setCurrentArticle(null);
    }
    setActiveView('write');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProfile = () => {
    setActiveView('profile');
    resetDefaultMetadata();
    try {
      if (typeof window !== 'undefined' && window.location.pathname !== '/profile') {
        window.history.pushState({ view: 'profile' }, '', '/profile');
      }
    } catch (e) {
      console.warn('Could not push history state', e);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBookmark = () => {
    setActiveView('bookmark');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openMenu = () => {
    setActiveView('menu');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCategory = (category: string) => {
    setActiveCategory(category);
    setActiveView('category');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditProfile = () => {
    setActiveView('edit-profile');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAllStories = () => {
    setActiveView('all-stories');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDrafts = () => {
    setActiveView('drafts');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPinnedPosts = () => {
    setActiveView('pinned');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSaved = () => {
    setActiveView('saved');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLogin = () => {
    setActiveView('login');
    resetDefaultMetadata();
    try {
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.history.pushState({ view: 'login' }, '', '/login');
      }
    } catch (e) {
      console.warn('Could not push history state', e);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openRegister = () => {
    setActiveView('register');
    resetDefaultMetadata();
    try {
      if (typeof window !== 'undefined' && window.location.pathname !== '/register') {
        window.history.pushState({ view: 'register' }, '', '/register');
      }
    } catch (e) {
      console.warn('Could not push history state', e);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdmin = () => {
    setCurrentArticle(null);
    setNotFoundArticleId(null);
    setActiveView('admin');
    resetDefaultMetadata();
    try {
      if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
        window.history.pushState({ view: 'admin' }, '', '/admin');
      }
    } catch (e) {
      console.warn('Could not push history state', e);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewAuthor = (author: Author) => {
    setSelectedAuthor(author);
    setActiveView('author');
    resetDefaultMetadata();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Writer follower count from profile, plus guest reader follows
  const isWriterFollowed = followedAuthors.some((a) => {
    const clean = a.trim().toLowerCase();
    const userId = (userProfile.id || 'user-me').trim().toLowerCase();
    const userName = (userProfile.name || '').trim().toLowerCase();
    return clean === userId || (userName !== '' && clean === userName);
  });
  const writerFollowerCount = (userProfile.followerCount || 0) + (isWriterFollowed ? 1 : 0);

  // Writer published stories count (number of published articles authored by current user, excluding drafts)
  const writerStoriesCount = articles.filter(
    (a) => (a.status === 'published' || !a.status) && isWriterOwnArticle(a)
  ).length;

  // Article interactions
  const isLiked = useCallback((articleId: string) => {
    return likedArticles.includes(articleId);
  }, [likedArticles]);

  const toggleLike = useCallback((articleId: string): boolean => {
    const now = Date.now();
    if (now - actionTimestamps.current.lastLike < 500) {
      // Ignore rapid clicks (under 500ms)
      return likedArticles.includes(articleId);
    }
    actionTimestamps.current.lastLike = now;

    const isAlreadyLiked = likedArticles.includes(articleId);
    const nextLiked = isAlreadyLiked
      ? likedArticles.filter((id) => id !== articleId)
      : [...likedArticles, articleId];

    setLikedArticles(nextLiked);

    setArticles((prev) =>
      prev.map((a) => {
        if (a.id === articleId) {
          const delta = isAlreadyLiked ? -1 : 1;
          const currentCount = a.likes ?? a.claps ?? 0;
          const newLikes = Math.max(0, currentCount + delta);
          const newClaps = Math.max(0, (a.claps || 0) + delta);
          return {
            ...a,
            likes: newLikes,
            claps: newClaps,
            isLikedByUser: !isAlreadyLiked,
          };
        }
        return a;
      })
    );

    if (currentArticle && currentArticle.id === articleId) {
      setCurrentArticle((prev) => {
        if (!prev) return null;
        const delta = isAlreadyLiked ? -1 : 1;
        const currentCount = prev.likes ?? prev.claps ?? 0;
        const newLikes = Math.max(0, currentCount + delta);
        const newClaps = Math.max(0, (prev.claps || 0) + delta);
        return {
          ...prev,
          likes: newLikes,
          claps: newClaps,
          isLikedByUser: !isAlreadyLiked,
        };
      });
    }

    if (!isAlreadyLiked) {
      showToast(currentLang === 'id' ? 'Menyukai artikel' : 'Liked article', 'success');
    } else {
      showToast(currentLang === 'id' ? 'Batal menyukai' : 'Unliked article', 'info');
    }

    return !isAlreadyLiked;
  }, [likedArticles, currentArticle, currentLang]);

  const addClap = (articleId: string) => {
    // Sync clap with like
    toggleLike(articleId);
  };

  const toggleBookmark = (articleId: string) => {
    setBookmarks((prev) => {
      const exists = prev.includes(articleId);
      if (exists) {
        showToast('Removed from reading list', 'info');
        return prev.filter((id) => id !== articleId);
      } else {
        showToast('Saved to reading list', 'success');
        return [articleId, ...prev];
      }
    });
  };

  const isBookmarked = (articleId: string) => bookmarks.includes(articleId);

  const addComment = (articleId: string, content: string, authorName = 'Thoughtful Reader') => {
    const trimmedContent = content.trim();
    if (!trimmedContent) return;

    if (trimmedContent.length > 2000) {
      showToast(currentLang === 'id' ? 'Komentar terlalu panjang (Maks. 2000 karakter)' : 'Comment is too long (Max 2000 chars)', 'error');
      return;
    }

    const now = Date.now();
    // 30 seconds cooldown for comments
    if (now - actionTimestamps.current.lastComment < 30000) {
      showToast(currentLang === 'id' ? 'Tunggu 30 detik sebelum komentar lagi' : 'Please wait 30 seconds before commenting again', 'error');
      return;
    }
    actionTimestamps.current.lastComment = now;

    // Sanitize user inputs
    const cleanContent = sanitizeContent(trimmedContent);
    const cleanAuthor = sanitizePlainText(authorName.trim(), 50) || 'Thoughtful Reader';

    const newComment: Comment = {
      id: 'c_' + Date.now(),
      authorName: cleanAuthor,
      authorAvatar: userProfile.avatar || DEFAULT_AVATAR,
      content: cleanContent,
      createdAt: new Date().toISOString(),
      likes: 0,
    };

    setArticles((prev) =>
      prev.map((a) => {
        if (a.id === articleId) {
          return {
            ...a,
            comments: [newComment, ...(a.comments || [])],
          };
        }
        return a;
      })
    );

    if (currentArticle && currentArticle.id === articleId) {
      setCurrentArticle((prev) =>
        prev
          ? {
              ...prev,
              comments: [newComment, ...(prev.comments || [])],
            }
          : null
      );
    }

    showToast(currentLang === 'id' ? 'Komentar Anda diterbitkan' : 'Your comment was published', 'success');
  };

  const likeComment = (articleId: string, commentId: string) => {
    setArticles((prev) =>
      prev.map((a) => {
        if (a.id === articleId) {
          const updatedComments = (a.comments || []).map((c) => {
            if (c.id === commentId) {
              const isLiked = !c.isLikedByUser;
              return {
                ...c,
                likes: isLiked ? c.likes + 1 : Math.max(0, c.likes - 1),
                isLikedByUser: isLiked,
              };
            }
            return c;
          });
          return { ...a, comments: updatedComments };
        }
        return a;
      })
    );

    if (currentArticle && currentArticle.id === articleId) {
      setCurrentArticle((prev) => {
        if (!prev) return null;
        const updatedComments = (prev.comments || []).map((c) => {
          if (c.id === commentId) {
            const isLiked = !c.isLikedByUser;
            return {
              ...c,
              likes: isLiked ? c.likes + 1 : Math.max(0, c.likes - 1),
              isLikedByUser: isLiked,
            };
          }
          return c;
        });
        return { ...prev, comments: updatedComments };
      });
    }
  };

  // Save / Publish Article
  const saveArticle = (articleData: Partial<Article>): Article => {
    const isInitialArticle = INITIAL_ARTICLES.some((init) => init.id === articleData.id);
    const existingIndex = (!isInitialArticle && articleData.id) 
      ? articles.findIndex((a) => a.id === articleData.id) 
      : -1;
    const wordCount = (articleData.content || '').trim().split(/\s+/).length;
    const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

    // Determine the author:
    const isNewArticle = existingIndex < 0;
    const articleAuthor = isNewArticle 
      ? {
          id: userProfile.id || 'user-me',
          name: userProfile.name || 'Anonim',
          handle: userProfile.handle || '',
          avatar: userProfile.avatar || DEFAULT_AVATAR,
          bio: userProfile.bio || '',
          role: userProfile.role || 'Penulis',
          isVerified: userProfile.isVerified ?? false,
          followerCount: writerFollowerCount,
          followingCount: userProfile.followingCount || 0,
          location: userProfile.location || '',
        }
      : (articleData.author || {
          id: userProfile.id || 'user-me',
          name: userProfile.name || 'Anonim',
          handle: userProfile.handle || '',
          avatar: userProfile.avatar || DEFAULT_AVATAR,
          role: userProfile.role || 'Penulis',
          bio: '',
        });

    const generatedId = (isNewArticle || !articleData.id || isInitialArticle)
      ? 'user-art-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7)
      : articleData.id;

    const rawTitle = articleData.title?.trim() || 'Untitled Post';
    const rawSubtitle = articleData.subtitle?.trim() || '';
    const rawContent = articleData.content || '';
    const rawSummary = articleData.summary || rawSubtitle || rawTitle;

    const finalArticle: Article = {
      id: generatedId,
      title: rawTitle,
      title_id: articleData.title_id || rawTitle,
      subtitle: rawSubtitle,
      subtitle_id: articleData.subtitle_id || rawSubtitle,
      slug: (articleData.title || 'untitled')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, ''),
      content: rawContent,
      content_id: articleData.content_id || rawContent,
      summary: rawSummary,
      summary_id: articleData.summary_id || rawSummary,
      coverImage: articleData.coverImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1600&q=80',
      category: (articleData.category || 'tutorial').toLowerCase(),
      tags: articleData.tags && articleData.tags.length > 0 ? articleData.tags : ['Artikel', 'Tutorial'],
      author: articleAuthor,
      publishedAt: articleData.publishedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      readTimeMinutes,
      views: articleData.views || 1,
      claps: articleData.claps || 0,
      likes: articleData.likes ?? articleData.claps ?? 0,
      shares: articleData.shares ?? 0,
      status: 'published',
      keyTakeaways: articleData.keyTakeaways || [],
      keyTakeaways_id: articleData.keyTakeaways_id || articleData.keyTakeaways || [],
      comments: articleData.comments || [],
    };

    if (existingIndex >= 0) {
      setArticles((prev) => {
        const copy = [...prev];
        copy[existingIndex] = finalArticle;
        return copy;
      });
      showToast('Artikel berhasil diperbarui!', 'success');
    } else {
      setArticles((prev) => [finalArticle, ...prev.filter((a) => a.id !== finalArticle.id)]);
      showToast('Artikel berhasil dipublikasikan!', 'success');
    }

    // Immediately persist to localStorage for instant availability
    try {
      const currentStorage = localStorage.getItem(STORAGE_KEYS.ARTICLES);
      const parsedStorage: Article[] = currentStorage ? JSON.parse(currentStorage) : [];
      const updatedStorage = [finalArticle, ...parsedStorage.filter((a) => a.id !== finalArticle.id)];
      localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(updatedStorage));
    } catch {}

    // Remove from drafts if existed
    if (articleData.id) {
      deleteDraft(articleData.id);
    }

    setCurrentArticle(finalArticle);
    return finalArticle;
  };

  const deleteArticle = (articleId: string) => {
    setArticles((prev) => prev.filter((a) => a.id !== articleId));
    setBookmarks((prev) => prev.filter((id) => id !== articleId));
    if (currentArticle?.id === articleId) {
      setCurrentArticle(null);
      setActiveView('feed');
    }
    showToast('Article deleted', 'info');
  };

  const isPinnedArticle = (articleId: string) => {
    if (!articleId) return false;
    const exists = pinnedArticles.includes(articleId);
    if (exists) return true;
    const art = articles.find((a) => a.id === articleId);
    return !!art?.isPinned;
  };

  const togglePinArticle = (articleId: string) => {
    if (!articleId) return;
    const targetArticle = articles.find((a) => a.id === articleId);

    // 1. Regular User / Reader cannot use Pin button at all
    if (userProfile.accountType === 'reader' || !userProfile.accountType) {
      showToast(
        currentLang === 'id'
          ? 'Tombol Pin hanya untuk Admin & Penulis artikel ini. User biasa tidak boleh pakai pin.'
          : 'Pin button is restricted to Admins & Article Authors. Regular users cannot pin.',
        'error'
      );
      openWriterSubscription(
        currentLang === 'id'
          ? 'User biasa tidak diizinkan menggunakan tombol Pin. Fitur Pin hanya untuk Admin dan Penulis artikel ini. Silakan daftar akun & bayar langganan Penulis Bulanan Rp 49.000 / bulan untuk menjadi penulis resmi.'
          : 'Regular users cannot use the Pin button. Only Admins and Article Authors can pin posts. Register & subscribe to the Monthly Writer plan (Rp 49,000/mo) to become an official writer.'
      );
      return;
    }

    // 2. Writer role: Can ONLY pin their own article
    if (userProfile.accountType === 'writer' && targetArticle && !isWriterOwnArticle(targetArticle)) {
      showToast(
        currentLang === 'id'
          ? 'Penulis hanya dapat menyematkan (Pin) artikel karya sendiri. Hanya Admin yang dapat menyematkan semua artikel.'
          : 'Writers can only pin their own articles. Only Admins can pin any article across the platform.',
        'error'
      );
      return;
    }

    // 3. Allowed (Admin or Author of the article)
    const isCurrentlyPinned = pinnedArticles.includes(articleId) || !!targetArticle?.isPinned;

    if (isCurrentlyPinned) {
      setPinnedArticles((prev) => prev.filter((id) => id !== articleId));
      setArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, isPinned: false, isFeatured: false, isStaffPick: false } : a))
      );
      showToast(
        currentLang === 'id' 
          ? (userProfile.accountType === 'admin' ? '[Admin] Postingan dilepas dari Pinned Posts' : 'Postingan dilepas dari Pinned Posts Anda') 
          : 'Post unpinned from Pinned Posts', 
        'info'
      );
    } else {
      setPinnedArticles((prev) => [articleId, ...prev.filter((id) => id !== articleId)]);
      setArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, isPinned: true } : a))
      );
      showToast(
        currentLang === 'id' 
          ? (userProfile.accountType === 'admin' ? '[Admin] Postingan berhasil disematkan ke Pinned Posts!' : 'Postingan karya Anda berhasil disematkan ke Pinned Posts!') 
          : 'Post pinned to Pinned Posts!', 
        'success'
      );
    }
  };

  const unpinArticle = (articleId: string) => {
    togglePinArticle(articleId);
  };

  // Follow Author
  const isFollowingAuthor = (authorIdentifier: string) => {
    if (!authorIdentifier) return false;
    const cleanId = authorIdentifier.trim().toLowerCase();
    return followedAuthors.some((a) => a.trim().toLowerCase() === cleanId);
  };

  const toggleFollowAuthor = (authorIdentifier: string, authorName?: string) => {
    if (!authorIdentifier) return;
    
    const now = Date.now();
    if (now - actionTimestamps.current.lastFollow < 500) {
      return; // Ignore rapid toggling
    }
    actionTimestamps.current.lastFollow = now;

    const cleanId = authorIdentifier.trim().toLowerCase();
    const displayName = authorName || authorIdentifier;
    const isCurrentlyFollowing = isFollowingAuthor(authorIdentifier);

    if (isCurrentlyFollowing) {
      setFollowedAuthors((prev) => prev.filter((a) => a.trim().toLowerCase() !== cleanId));
      showToast(currentLang === 'id' ? `Batal mengikuti ${displayName}` : `Unfollowed ${displayName}`, 'info');
    } else {
      setFollowedAuthors((prev) => [...prev, cleanId]);
      showToast(currentLang === 'id' ? `Mengikuti ${displayName}` : `Following ${displayName}`, 'success');
    }
  };

  // Drafts
  const saveDraft = (draftData: Partial<Article>) => {
    const draftId = draftData.id || 'draft-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    const cleanTitle = draftData.title ? sanitizePlainText(draftData.title.trim(), 150) : 'Draf Tanpa Judul';
    const cleanContent = draftData.content ? sanitizeContent(draftData.content.trim()) : '';
    const cleanCategory = draftData.category ? sanitizePlainText(draftData.category.trim(), 40).toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'tutorial';

    const updatedDraft: Partial<Article> = {
      ...draftData,
      id: draftId,
      title: cleanTitle,
      subtitle: draftData.subtitle || (cleanTitle.length > 60 ? cleanTitle.substring(0, 60) + '...' : ''),
      content: cleanContent,
      category: cleanCategory,
      coverImage: draftData.coverImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80',
      tags: draftData.tags && draftData.tags.length > 0 ? draftData.tags : ['Draf', 'Catatan'],
      updatedAt: new Date().toISOString(),
      publishedAt: draftData.publishedAt || new Date().toISOString(),
      status: 'draft',
      summary: cleanTitle,
    };

    setDrafts((prev) => {
      const idx = prev.findIndex((d) => d.id === draftId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updatedDraft;
        return copy;
      }
      return [updatedDraft, ...prev];
    });

    showToast(currentLang === 'id' ? 'Disimpan ke folder Drafts' : 'Saved to Drafts folder', 'info');
  };

  const deleteDraft = (draftId: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== draftId));
    showToast('Draf dihapus', 'info');
  };

  const publishDraft = (draftId: string) => {
    const draft = drafts.find((d) => d.id === draftId);
    if (!draft) return;

    saveArticle({
      ...draft,
      status: 'published',
      publishedAt: new Date().toISOString(),
    });
    deleteDraft(draftId);
    showToast('Draf berhasil dipublikasikan!', 'success');
  };

  const updateUserProfile = (profileData: Partial<UserProfile>) => {
    setUserProfile((prev) => ({ 
      ...prev, 
      ...profileData,
      name: profileData.name ? sanitizePlainText(profileData.name, 50) : prev.name,
      handle: profileData.handle ? sanitizePlainText(profileData.handle, 30) : prev.handle,
      role: profileData.role ? sanitizePlainText(profileData.role, 50) : prev.role,
      bio: profileData.bio ? sanitizePlainText(profileData.bio, 200) : prev.bio,
      location: profileData.location ? sanitizePlainText(profileData.location, 50) : prev.location,
    }));
  };

  const updateReadingSettings = (settings: Partial<ReadingSettings>) => {
    setReadingSettings((prev) => ({ ...prev, ...settings, theme: 'dark' }));
  };

  const handleShareArticle = useCallback(async (article: Article): Promise<boolean> => {
    // Increment share count and persist
    setArticles((prev) =>
      prev.map((a) => {
        if (a.id === article.id) {
          const currentShares = a.shares || 0;
          return { ...a, shares: currentShares + 1 };
        }
        return a;
      })
    );

    if (currentArticle && currentArticle.id === article.id) {
      setCurrentArticle((prev) => (prev ? { ...prev, shares: (prev.shares || 0) + 1 } : null));
    }

    return shareArticleUtil(article, showToast, currentLang);
  }, [currentLang, currentArticle]);

  const getShareUrl = useCallback((article: Article): string => {
    return getArticleShareUrl(article);
  }, []);

  return (
    <BlogContext.Provider
      value={{
        articles,
        currentArticle,
        notFoundArticleId,
        activeView,
        activeCategory,
        selectedCategory,
        selectedTag,
        searchQuery,
        sortBy,
        bookmarks,
        likedArticles,
        readingHistory,
        drafts,
        pinnedArticles,
        followedAuthors,
        readingSettings,
        userProfile,
        selectedAuthor,
        toasts,
        writerFollowerCount,
        writerStoriesCount,
        currentLang,
        setCurrentLang,
        navigateToFeed,
        readArticle,
        openEditor,
        openProfile,
        openBookmark,
        openMenu,
        openCategory,
        openEditProfile,
        openAllStories,
        openDrafts,
        openPinnedPosts,
        openSaved,
        openLogin,
        openRegister,
        openAdmin,
        viewAuthor,
        isWriterOwnArticle,
        setSelectedCategory,
        setSelectedTag,
        setSearchQuery,
        setSortBy,
        addClap,
        toggleLike,
        isLiked,
        toggleBookmark,
        isBookmarked,
        addComment,
        likeComment,
        saveArticle,
        deleteArticle,
        togglePinArticle,
        isPinnedArticle,
        unpinArticle,
        toggleFollowAuthor,
        isFollowingAuthor,
        saveDraft,
        deleteDraft,
        publishDraft,
        updateUserProfile,
        updateReadingSettings,
        showToast,
        dismissToast,
        handleShareArticle,
        getShareUrl,
        canPinArticle,
        canWriteArticles,
        isWriterModalOpen,
        writerModalReason,
        openWriterSubscription,
        closeWriterSubscription,
        subscribeAsWriter,
        switchAccountType,
        adminPaymentConfig,
        updateAdminPaymentConfig,
        updateBankAccount,
        addBankAccount,
        deleteBankAccount,
        updateQRISConfig,
        updateCardGatewayConfig,
        resetAdminPaymentConfig,
        isAdminPaymentModalOpen,
        openAdminPaymentModal,
        closeAdminPaymentModal,
        transactions,
        pendingTransactionsCount,
        submitPaymentTransaction,
        verifyTransaction,
        rejectTransaction,
        deleteTransaction,
        cancelPendingSubscription,
      }}
    >
      {children}
    </BlogContext.Provider>
  );
};

export const useBlog = () => {
  const context = useContext(BlogContext);
  if (!context) {
    throw new Error('useBlog must be used within a BlogProvider');
  }
  return context;
};
