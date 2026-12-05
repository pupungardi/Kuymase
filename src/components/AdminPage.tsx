import React, { useMemo, useState } from 'react';
import { useBlog } from '../context/BlogContext';
import { Article, Author, PaymentTransaction, TransactionStatus } from '../types';
import { CATEGORIES } from '../data/initialArticles';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  LayoutDashboard,
  Lock,
  MessageSquare,
  PenSquare,
  Pin,
  PinOff,
  QrCode,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  Users,
  Wallet,
  XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type AdminTab = 'overview' | 'articles' | 'transactions' | 'authors' | 'payments';
type ArticleStatusFilter = 'all' | 'published' | 'draft';
type ManagedArticleKind = 'published' | 'draft';

interface ManagedArticle {
  key: string;
  kind: ManagedArticleKind;
  id: string;
  title: string;
  category: string;
  coverImage: string;
  date: string;
  views: number;
  likes: number;
  comments: number;
  authorName: string;
  isPinned: boolean;
  source: Article | Partial<Article>;
}

interface DeleteTarget {
  kind: 'article' | 'draft' | 'transaction';
  id: string;
  title: string;
}

const formatNumber = (value: number) =>
  new Intl.NumberFormat('id-ID').format(Number.isFinite(value) ? value : 0);

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const formatDate = (value?: string) => {
  if (!value) return '-';
  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
};

const categoryLabel = (id?: string) => {
  if (!id) return 'Tanpa kategori';
  return CATEGORIES.find((category) => category.id === id)?.name || id;
};

const transactionStatusMeta: Record<
  TransactionStatus,
  { label: string; className: string; icon: React.ElementType }
> = {
  pending_verification: {
    label: 'Menunggu Verifikasi',
    className: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    icon: Clock,
  },
  verified: {
    label: 'Terverifikasi',
    className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Ditolak',
    className: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
    icon: XCircle,
  },
};

export const AdminPage: React.FC = () => {
  const {
    articles,
    drafts,
    transactions,
    adminPaymentConfig,
    userProfile,
    readingSettings,
    openProfile,
    navigateToFeed,
    openEditor,
    readArticle,
    viewAuthor,
    deleteArticle,
    togglePinArticle,
    isPinnedArticle,
    deleteDraft,
    publishDraft,
    verifyTransaction,
    rejectTransaction,
    deleteTransaction,
    switchAccountType,
    openAdminPaymentModal,
    showToast,
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [articleSearch, setArticleSearch] = useState('');
  const [articleStatus, setArticleStatus] = useState<ArticleStatusFilter>('all');
  const [articleCategory, setArticleCategory] = useState('all');
  const [transactionSearch, setTransactionSearch] = useState('');
  const [transactionStatus, setTransactionStatus] = useState<'all' | TransactionStatus>('all');
  const [authorSearch, setAuthorSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PaymentTransaction | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const isAdmin = userProfile.accountType === 'admin';

  const publishedArticles = useMemo(
    () => articles.filter((article) => article.status === 'published' || !article.status),
    [articles]
  );

  const totalViews = useMemo(
    () => articles.reduce((sum, article) => sum + (article.views || 0), 0),
    [articles]
  );

  const totalLikes = useMemo(
    () => articles.reduce((sum, article) => sum + (article.likes ?? article.claps ?? 0), 0),
    [articles]
  );

  const totalComments = useMemo(
    () => articles.reduce((sum, article) => sum + (article.comments?.length || 0), 0),
    [articles]
  );

  const pendingTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.status === 'pending_verification'),
    [transactions]
  );

  const verifiedRevenue = useMemo(
    () =>
      transactions
        .filter((transaction) => transaction.status === 'verified')
        .reduce((sum, transaction) => sum + (transaction.amount || 0), 0),
    [transactions]
  );

  const managedArticles = useMemo<ManagedArticle[]>(() => {
    const published: ManagedArticle[] = articles.map((article) => ({
      key: `published-${article.id}`,
      kind: 'published',
      id: article.id,
      title: article.title || 'Tanpa judul',
      category: article.category || '',
      coverImage: article.coverImage || '',
      date: article.publishedAt || article.updatedAt || '',
      views: article.views || 0,
      likes: article.likes ?? article.claps ?? 0,
      comments: article.comments?.length || 0,
      authorName: article.author?.name || 'Anonim',
      isPinned: Boolean(article.isPinned || isPinnedArticle(article.id)),
      source: article,
    }));

    const draftItems: ManagedArticle[] = drafts.map((draft) => ({
      key: `draft-${draft.id || 'tmp'}`,
      kind: 'draft',
      id: draft.id || '',
      title: draft.title || 'Draf tanpa judul',
      category: draft.category || '',
      coverImage: draft.coverImage || '',
      date: draft.updatedAt || draft.publishedAt || '',
      views: 0,
      likes: 0,
      comments: 0,
      authorName: userProfile.name || 'Draf saya',
      isPinned: false,
      source: draft,
    }));

    return [...published, ...draftItems].sort((a, b) => {
      const dateA = a.date ? new Date(a.date).getTime() : 0;
      const dateB = b.date ? new Date(b.date).getTime() : 0;
      return dateB - dateA;
    });
  }, [articles, drafts, userProfile.name, isPinnedArticle]);

  const availableCategories = useMemo(() => {
    const ids = new Set<string>();
    articles.forEach((article) => article.category && ids.add(article.category));
    drafts.forEach((draft) => draft.category && ids.add(draft.category));
    return Array.from(ids);
  }, [articles, drafts]);

  const filteredArticles = useMemo(() => {
    const query = articleSearch.trim().toLowerCase();
    return managedArticles.filter((item) => {
      if (articleStatus === 'published' && item.kind !== 'published') return false;
      if (articleStatus === 'draft' && item.kind !== 'draft') return false;
      if (articleCategory !== 'all' && item.category !== articleCategory) return false;
      if (query && !item.title.toLowerCase().includes(query) && !item.authorName.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [managedArticles, articleSearch, articleStatus, articleCategory]);

  const filteredTransactions = useMemo(() => {
    const query = transactionSearch.trim().toLowerCase();
    return transactions
      .filter((transaction) => {
        if (transactionStatus !== 'all' && transaction.status !== transactionStatus) return false;
        if (!query) return true;
        return (
          transaction.userName.toLowerCase().includes(query) ||
          transaction.userEmail.toLowerCase().includes(query) ||
          transaction.userHandle.toLowerCase().includes(query) ||
          transaction.paymentReference.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transactions, transactionSearch, transactionStatus]);

  const authors = useMemo(() => {
    const map = new Map<
      string,
      {
        author: Author;
        articleCount: number;
        views: number;
        likes: number;
        comments: number;
      }
    >();

    articles.forEach((article) => {
      const author = article.author;
      if (!author) return;
      const key = author.id || author.handle || author.name || 'unknown';
      const existing = map.get(key);
      if (existing) {
        existing.articleCount += 1;
        existing.views += article.views || 0;
        existing.likes += article.likes ?? article.claps ?? 0;
        existing.comments += article.comments?.length || 0;
      } else {
        map.set(key, {
          author,
          articleCount: 1,
          views: article.views || 0,
          likes: article.likes ?? article.claps ?? 0,
          comments: article.comments?.length || 0,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.views - a.views);
  }, [articles]);

  const filteredAuthors = useMemo(() => {
    const query = authorSearch.trim().toLowerCase();
    if (!query) return authors;
    return authors.filter(
      (entry) =>
        entry.author.name.toLowerCase().includes(query) ||
        (entry.author.handle || '').toLowerCase().includes(query)
    );
  }, [authors, authorSearch]);

  const tabs: { id: AdminTab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'articles', label: 'Artikel', icon: FileText, count: managedArticles.length },
    { id: 'transactions', label: 'Transaksi', icon: CreditCard, count: pendingTransactions.length },
    { id: 'authors', label: 'Penulis', icon: Users, count: authors.length },
    { id: 'payments', label: 'Pembayaran', icon: Settings },
  ];

  const changeRole = (role: 'admin' | 'writer' | 'reader', label: string) => {
    switchAccountType(role);
    showToast(`Peran diubah menjadi ${label}.`, 'info');
    if (role !== 'admin') {
      navigateToFeed();
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'article') deleteArticle(deleteTarget.id);
    if (deleteTarget.kind === 'draft') deleteDraft(deleteTarget.id);
    if (deleteTarget.kind === 'transaction') deleteTransaction(deleteTarget.id);
    setDeleteTarget(null);
  };

  const confirmReject = () => {
    if (!rejectTarget) return;
    rejectTransaction(rejectTarget.id, rejectReason.trim() || undefined);
    setRejectTarget(null);
    setRejectReason('');
  };

  const openTransactionReject = (transaction: PaymentTransaction) => {
    setRejectTarget(transaction);
    setRejectReason('');
  };

  const openFirstArticleEditor = () => {
    openEditor();
  };

  if (!isAdmin) {
    return (
      <div
        className={`min-h-screen flex flex-col font-sans ${
          isDarkMode ? 'bg-[#121214] text-white' : 'bg-[#F8F9FA] text-stone-900'
        }`}
      >
        <header
          className={`sticky top-0 z-20 px-4 py-3.5 border-b backdrop-blur-md flex items-center gap-3 ${
            isDarkMode
              ? 'border-stone-800 bg-[#121214]/90'
              : 'border-stone-200 bg-[#F8F9FA]/90'
          }`}
        >
          <button
            type="button"
            onClick={openProfile}
            className={`p-2 -ml-2 rounded-full transition-colors cursor-pointer ${
              isDarkMode
                ? 'hover:bg-stone-800 text-stone-300 hover:text-white'
                : 'hover:bg-stone-200 text-stone-700 hover:text-stone-900'
            }`}
            aria-label="Kembali ke Profil"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold leading-tight">Admin Panel</h1>
            <p className="text-xs text-[#FF7A00] font-medium leading-none mt-0.5">
              KuyMase Control Center
            </p>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`max-w-md w-full rounded-2xl p-6 text-center ${
              isDarkMode
                ? 'bg-[#1c1c1f] border border-stone-800'
                : 'bg-white border border-stone-200 shadow-sm'
            }`}
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/25 text-purple-400 flex items-center justify-center mb-4">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold mb-2">Akses Ditolak</h2>
            <p className="text-xs text-stone-400 leading-relaxed mb-6">
              Halaman ini hanya dapat diakses oleh akun administrator. Akun pembaca maupun penulis
              tidak memiliki izin untuk membuka panel pengelolaan.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigateToFeed()}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                }`}
              >
                Kembali ke Beranda
              </button>
              <button
                type="button"
                onClick={openProfile}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#121214] hover:bg-stone-800 text-stone-300 border border-stone-800'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                }`}
              >
                Buka Profil
              </button>
            </div>

            <p className="text-[11px] text-stone-500 leading-relaxed mt-5">
              Peran administrator hanya dapat diberikan melalui konfigurasi sistem atau oleh
              administrator yang sudah ada. Akun pembaca dan penulis tidak dapat menaikkan
              perannya sendiri.
            </p>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col font-sans ${
        isDarkMode ? 'bg-[#121214] text-white' : 'bg-[#F8F9FA] text-stone-900'
      }`}
    >
      {/* Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDarkMode
            ? 'border-stone-800 bg-[#121214]/95'
            : 'border-stone-200 bg-[#F8F9FA]/95'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={openProfile}
              className={`p-2 -ml-2 rounded-full transition-colors cursor-pointer ${
                isDarkMode
                  ? 'hover:bg-stone-800 text-stone-300 hover:text-white'
                  : 'hover:bg-stone-200 text-stone-700 hover:text-stone-900'
              }`}
              aria-label="Kembali ke Profil"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold leading-tight flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Admin Panel</span>
              </h1>
              <p className="text-[11px] text-stone-500 truncate">
                KuyMase Control Center · {userProfile.name || 'Administrator'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              <ShieldCheck className="w-3 h-3" />
              ADMIN
            </span>
            <button
              type="button"
              onClick={() => changeRole('reader', 'Pembaca')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
              title="Keluar dari mode admin"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-2 sm:px-6">
          <nav className="flex gap-1 overflow-x-auto pb-2 scrollbar-thin">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/20'
                      : isDarkMode
                        ? 'text-stone-400 hover:text-white hover:bg-stone-800'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? 'bg-white/20 text-white'
                          : isDarkMode
                            ? 'bg-stone-800 text-stone-400'
                            : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 pb-20">
        {activeTab === 'overview' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {/* Welcome banner */}
            <div
              className={`rounded-2xl p-5 mb-4 ${
                isDarkMode
                  ? 'bg-gradient-to-br from-purple-600/20 via-[#1c1c1f] to-[#1c1c1f] border border-purple-500/20'
                  : 'bg-gradient-to-br from-purple-50 to-white border border-purple-200 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-purple-400 mb-1">
                    Dashboard
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold mb-1">
                    Selamat datang, {userProfile.name || 'Administrator'}
                  </h2>
                  <p className="text-xs text-stone-400 max-w-lg leading-relaxed">
                    Pantau performa konten, verifikasi pembayaran penulis, dan kelola konfigurasi
                    platform KuyMase dari satu tempat.
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-400 flex items-center justify-center flex-shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {[
                {
                  label: 'Total Artikel',
                  value: formatNumber(articles.length),
                  sub: `${publishedArticles.length} terbit · ${drafts.length} draf`,
                  icon: FileText,
                  color: 'text-sky-400',
                  bg: 'bg-sky-500/10 border-sky-500/25',
                },
                {
                  label: 'Total Tayangan',
                  value: formatNumber(totalViews),
                  sub: `${formatNumber(totalComments)} komentar`,
                  icon: Eye,
                  color: 'text-purple-400',
                  bg: 'bg-purple-500/10 border-purple-500/25',
                },
                {
                  label: 'Total Suka',
                  value: formatNumber(totalLikes),
                  sub: 'Dari seluruh artikel',
                  icon: Heart,
                  color: 'text-rose-400',
                  bg: 'bg-rose-500/10 border-rose-500/25',
                },
                {
                  label: 'Pendapatan',
                  value: formatCurrency(verifiedRevenue),
                  sub: `${pendingTransactions.length} menunggu verifikasi`,
                  icon: Wallet,
                  color: 'text-emerald-400',
                  bg: 'bg-emerald-500/10 border-emerald-500/25',
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className={`rounded-2xl p-4 ${
                      isDarkMode
                        ? 'bg-[#1c1c1f] border border-stone-800/80'
                        : 'bg-white border border-stone-200 shadow-xs'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-3 ${stat.bg}`}>
                      <Icon className={`w-4 h-4 ${stat.color}`} />
                    </div>
                    <p className="text-[11px] text-stone-500 font-medium">{stat.label}</p>
                    <p className="text-base sm:text-lg font-bold leading-tight mt-0.5 break-words">
                      {stat.value}
                    </p>
                    <p className="text-[10px] text-stone-500 mt-1">{stat.sub}</p>
                  </div>
                );
              })}
            </div>

            {/* Quick actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              {[
                {
                  label: 'Tulis Artikel',
                  icon: PenSquare,
                  onClick: openFirstArticleEditor,
                },
                {
                  label: 'Kelola Artikel',
                  icon: FileText,
                  onClick: () => setActiveTab('articles'),
                },
                {
                  label: 'Verifikasi Transaksi',
                  icon: CheckCircle2,
                  onClick: () => setActiveTab('transactions'),
                },
                {
                  label: 'Atur Pembayaran',
                  icon: Settings,
                  onClick: openAdminPaymentModal,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    className={`p-3 rounded-xl text-left transition-all cursor-pointer active:scale-[0.98] ${
                      isDarkMode
                        ? 'bg-[#1c1c1f] border border-stone-800/80 hover:border-purple-500/40 hover:bg-[#232327]'
                        : 'bg-white border border-stone-200 shadow-xs hover:border-purple-300 hover:bg-purple-50/40'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-purple-400 mb-2" />
                    <span className="block text-xs font-semibold">{action.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              {/* Recent content */}
              <section
                className={`rounded-2xl overflow-hidden ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <div
                  className={`px-4 py-3 flex items-center justify-between border-b ${
                    isDarkMode ? 'border-stone-800' : 'border-stone-100'
                  }`}
                >
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-400" />
                    Konten Terbaru
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('articles')}
                    className="text-[11px] font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-0.5 cursor-pointer"
                  >
                    Semua <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {managedArticles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-500">
                    Belum ada artikel. Mulai tulis artikel pertama Anda.
                  </div>
                ) : (
                  <div className={`divide-y ${isDarkMode ? 'divide-stone-800/60' : 'divide-stone-100'}`}>
                    {managedArticles.slice(0, 5).map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          item.kind === 'published'
                            ? readArticle(item.source as Article)
                            : openEditor(item.source)
                        }
                        className={`w-full p-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                          isDarkMode ? 'hover:bg-[#232327]' : 'hover:bg-stone-50'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-stone-800 flex-shrink-0">
                          {item.coverImage ? (
                            <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-stone-500">
                              <FileText className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">{item.title}</p>
                          <p className="text-[10px] text-stone-500 mt-0.5">
                            {item.kind === 'draft' ? 'Draf' : categoryLabel(item.category)} ·{' '}
                            {formatDate(item.date)}
                          </p>
                        </div>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border flex-shrink-0 ${
                            item.kind === 'draft'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                          }`}
                        >
                          {item.kind === 'draft' ? 'DRAF' : 'TERBIT'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Pending transactions */}
              <section
                className={`rounded-2xl overflow-hidden ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <div
                  className={`px-4 py-3 flex items-center justify-between border-b ${
                    isDarkMode ? 'border-stone-800' : 'border-stone-100'
                  }`}
                >
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    Menunggu Verifikasi
                    {pendingTransactions.length > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/25">
                        {pendingTransactions.length}
                      </span>
                    )}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('transactions')}
                    className="text-[11px] font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-0.5 cursor-pointer"
                  >
                    Semua <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {pendingTransactions.length === 0 ? (
                  <div className="p-6 text-center">
                    <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
                    <p className="text-xs text-stone-500">Tidak ada transaksi yang menunggu.</p>
                  </div>
                ) : (
                  <div className={`divide-y ${isDarkMode ? 'divide-stone-800/60' : 'divide-stone-100'}`}>
                    {pendingTransactions.slice(0, 4).map((transaction) => (
                      <div key={transaction.id} className="p-3 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center flex-shrink-0">
                          <Wallet className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">{transaction.userName}</p>
                          <p className="text-[10px] text-stone-500 truncate">
                            {transaction.formattedAmount || formatCurrency(transaction.amount)} ·{' '}
                            {transaction.paymentMethod}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => verifyTransaction(transaction.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer flex-shrink-0"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Verifikasi
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}

        {activeTab === 'articles' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold">Kelola Artikel</h2>
                <p className="text-[11px] text-stone-500">
                  {filteredArticles.length} dari {managedArticles.length} konten
                </p>
              </div>
              <button
                type="button"
                onClick={openFirstArticleEditor}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors cursor-pointer active:scale-[0.98]"
              >
                <PenSquare className="w-3.5 h-3.5" />
                Tulis Artikel
              </button>
            </div>

            {/* Filters */}
            <div
              className={`rounded-2xl p-3 mb-3 flex flex-col sm:flex-row gap-2 ${
                isDarkMode
                  ? 'bg-[#1c1c1f] border border-stone-800/80'
                  : 'bg-white border border-stone-200 shadow-xs'
              }`}
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={articleSearch}
                  onChange={(event) => setArticleSearch(event.target.value)}
                  placeholder="Cari judul atau penulis..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none transition-colors ${
                    isDarkMode
                      ? 'bg-[#121214] border border-stone-800 text-white placeholder-stone-500 focus:border-purple-500/60'
                      : 'bg-stone-50 border border-stone-200 text-stone-900 placeholder-stone-400 focus:border-purple-400'
                  }`}
                />
              </div>
              <select
                value={articleStatus}
                onChange={(event) => setArticleStatus(event.target.value as ArticleStatusFilter)}
                className={`px-3 py-2 rounded-xl text-xs font-medium outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#121214] border border-stone-800 text-white'
                    : 'bg-stone-50 border border-stone-200 text-stone-900'
                }`}
              >
                <option value="all">Semua Status</option>
                <option value="published">Terbit</option>
                <option value="draft">Draf</option>
              </select>
              <select
                value={articleCategory}
                onChange={(event) => setArticleCategory(event.target.value)}
                className={`px-3 py-2 rounded-xl text-xs font-medium outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#121214] border border-stone-800 text-white'
                    : 'bg-stone-50 border border-stone-200 text-stone-900'
                }`}
              >
                <option value="all">Semua Kategori</option>
                {availableCategories.map((category) => (
                  <option key={category} value={category}>
                    {categoryLabel(category)}
                  </option>
                ))}
              </select>
            </div>

            {/* Article list */}
            {filteredArticles.length === 0 ? (
              <div
                className={`rounded-2xl p-10 text-center ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <FileText className="w-8 h-8 text-stone-500 mx-auto mb-2" />
                <p className="text-sm font-semibold mb-1">Tidak ada artikel ditemukan</p>
                <p className="text-xs text-stone-500">Coba ubah kata kunci atau filter.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredArticles.map((item) => (
                  <article
                    key={item.key}
                    className={`rounded-2xl p-3 sm:p-4 ${
                      isDarkMode
                        ? 'bg-[#1c1c1f] border border-stone-800/80'
                        : 'bg-white border border-stone-200 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-stone-800 flex-shrink-0">
                        {item.coverImage ? (
                          <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-500">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-xs sm:text-sm font-semibold leading-snug line-clamp-2">
                            {item.title}
                          </h3>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                item.kind === 'published'
                                  ? readArticle(item.source as Article)
                                  : openEditor(item.source)
                              }
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isDarkMode
                                  ? 'hover:bg-stone-800 text-stone-400 hover:text-white'
                                  : 'hover:bg-stone-100 text-stone-500 hover:text-stone-900'
                              }`}
                              title={item.kind === 'published' ? 'Lihat artikel' : 'Edit draf'}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditor(item.source)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isDarkMode
                                  ? 'hover:bg-stone-800 text-stone-400 hover:text-white'
                                  : 'hover:bg-stone-100 text-stone-500 hover:text-stone-900'
                              }`}
                              title="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {item.kind === 'published' && (
                              <button
                                type="button"
                                onClick={() => togglePinArticle(item.id)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  item.isPinned
                                    ? 'bg-purple-500/10 text-purple-400 hover:bg-purple-500/20'
                                    : isDarkMode
                                      ? 'hover:bg-stone-800 text-stone-400 hover:text-purple-300'
                                      : 'hover:bg-stone-100 text-stone-500 hover:text-purple-600'
                                }`}
                                title={item.isPinned ? 'Lepas sematan' : 'Sematkan'}
                              >
                                {item.isPinned ? (
                                  <PinOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Pin className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  kind: item.kind === 'draft' ? 'draft' : 'article',
                                  id: item.id,
                                  title: item.title,
                                })
                              }
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isDarkMode
                                  ? 'hover:bg-rose-500/10 text-stone-400 hover:text-rose-400'
                                  : 'hover:bg-rose-50 text-stone-500 hover:text-rose-600'
                              }`}
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${
                              item.kind === 'draft'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                            }`}
                          >
                            {item.kind === 'draft' ? 'DRAF' : 'TERBIT'}
                          </span>
                          <span className="text-[10px] text-stone-500">{categoryLabel(item.category)}</span>
                          <span className="text-[10px] text-stone-500 flex items-center gap-0.5">
                            <Calendar className="w-3 h-3" /> {formatDate(item.date)}
                          </span>
                          <span className="text-[10px] text-stone-500 flex items-center gap-0.5">
                            <Eye className="w-3 h-3" /> {formatNumber(item.views)}
                          </span>
                          <span className="text-[10px] text-stone-500 flex items-center gap-0.5">
                            <Heart className="w-3 h-3" /> {formatNumber(item.likes)}
                          </span>
                          <span className="text-[10px] text-stone-500 flex items-center gap-0.5">
                            <MessageSquare className="w-3 h-3" /> {formatNumber(item.comments)}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-500 mt-1 truncate">oleh {item.authorName}</p>

                        {item.kind === 'draft' && item.id && (
                          <button
                            type="button"
                            onClick={() => publishDraft(item.id)}
                            className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold transition-colors cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            Publikasikan
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'transactions' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold">Transaksi & Langganan</h2>
                <p className="text-[11px] text-stone-500">
                  Verifikasi pembayaran penulis dan pantau pendapatan.
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-stone-500">Pendapatan terverifikasi</p>
                <p className="text-sm font-bold text-emerald-400">{formatCurrency(verifiedRevenue)}</p>
              </div>
            </div>

            {/* Transaction stats */}
            <div className="grid grid-cols-3 gap-2.5 mb-3">
              {[
                {
                  label: 'Menunggu',
                  value: transactions.filter((t) => t.status === 'pending_verification').length,
                  className: 'text-amber-400',
                },
                {
                  label: 'Terverifikasi',
                  value: transactions.filter((t) => t.status === 'verified').length,
                  className: 'text-emerald-400',
                },
                {
                  label: 'Ditolak',
                  value: transactions.filter((t) => t.status === 'rejected').length,
                  className: 'text-rose-400',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-xl p-3 ${
                    isDarkMode
                      ? 'bg-[#1c1c1f] border border-stone-800/80'
                      : 'bg-white border border-stone-200 shadow-xs'
                  }`}
                >
                  <p className="text-[10px] text-stone-500">{stat.label}</p>
                  <p className={`text-lg font-bold ${stat.className}`}>{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div
              className={`rounded-2xl p-3 mb-3 flex flex-col sm:flex-row gap-2 ${
                isDarkMode
                  ? 'bg-[#1c1c1f] border border-stone-800/80'
                  : 'bg-white border border-stone-200 shadow-xs'
              }`}
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={transactionSearch}
                  onChange={(event) => setTransactionSearch(event.target.value)}
                  placeholder="Cari nama, email, handle, atau referensi..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none transition-colors ${
                    isDarkMode
                      ? 'bg-[#121214] border border-stone-800 text-white placeholder-stone-500 focus:border-purple-500/60'
                      : 'bg-stone-50 border border-stone-200 text-stone-900 placeholder-stone-400 focus:border-purple-400'
                  }`}
                />
              </div>
              <select
                value={transactionStatus}
                onChange={(event) =>
                  setTransactionStatus(event.target.value as 'all' | TransactionStatus)
                }
                className={`px-3 py-2 rounded-xl text-xs font-medium outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#121214] border border-stone-800 text-white'
                    : 'bg-stone-50 border border-stone-200 text-stone-900'
                }`}
              >
                <option value="all">Semua Status</option>
                <option value="pending_verification">Menunggu Verifikasi</option>
                <option value="verified">Terverifikasi</option>
                <option value="rejected">Ditolak</option>
              </select>
            </div>

            {filteredTransactions.length === 0 ? (
              <div
                className={`rounded-2xl p-10 text-center ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <CreditCard className="w-8 h-8 text-stone-500 mx-auto mb-2" />
                <p className="text-sm font-semibold mb-1">Belum ada transaksi</p>
                <p className="text-xs text-stone-500">
                  Transaksi dari pendaftaran penulis akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTransactions.map((transaction) => {
                  const statusMeta = transactionStatusMeta[transaction.status];
                  const StatusIcon = statusMeta.icon;
                  return (
                    <article
                      key={transaction.id}
                      className={`rounded-2xl p-3 sm:p-4 ${
                        isDarkMode
                          ? 'bg-[#1c1c1f] border border-stone-800/80'
                          : 'bg-white border border-stone-200 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-400 flex items-center justify-center flex-shrink-0">
                            <Wallet className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold truncate">
                              {transaction.userName}
                            </p>
                            <p className="text-[10px] text-stone-500 truncate">
                              {transaction.userEmail} · @{transaction.userHandle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 flex-shrink-0 ${statusMeta.className}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-[10px]">
                        <div>
                          <p className="text-stone-500">Paket</p>
                          <p className="font-semibold">
                            {transaction.plan === 'yearly' ? 'Tahunan' : 'Bulanan'}
                          </p>
                        </div>
                        <div>
                          <p className="text-stone-500">Nominal</p>
                          <p className="font-semibold text-emerald-400">
                            {transaction.formattedAmount || formatCurrency(transaction.amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-stone-500">Metode</p>
                          <p className="font-semibold truncate">{transaction.paymentMethod}</p>
                        </div>
                        <div>
                          <p className="text-stone-500">Tanggal</p>
                          <p className="font-semibold">{formatDate(transaction.createdAt)}</p>
                        </div>
                      </div>

                      <div className="mt-2 text-[10px] text-stone-500 space-y-0.5">
                        <p>
                          Ref: <span className="font-mono text-stone-400">{transaction.paymentReference}</span>
                        </p>
                        {(transaction.senderAccountName || transaction.senderBankOrWallet) && (
                          <p>
                            Pengirim: {transaction.senderAccountName || '-'}
                            {transaction.senderBankOrWallet ? ` · ${transaction.senderBankOrWallet}` : ''}
                          </p>
                        )}
                        {transaction.status === 'verified' && transaction.verifiedAt && (
                          <p className="text-emerald-400">
                            Diverifikasi {formatDate(transaction.verifiedAt)}
                            {transaction.verifiedBy ? ` oleh ${transaction.verifiedBy}` : ''}
                          </p>
                        )}
                        {transaction.status === 'rejected' && transaction.rejectionReason && (
                          <p className="text-rose-400">Alasan: {transaction.rejectionReason}</p>
                        )}
                        {transaction.paymentProofUrl && (
                          <a
                            href={transaction.paymentProofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-purple-400 hover:text-purple-300"
                          >
                            <ExternalLink className="w-3 h-3" /> Lihat bukti pembayaran
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-stone-800/30">
                        {transaction.status === 'pending_verification' && (
                          <>
                            <button
                              type="button"
                              onClick={() => verifyTransaction(transaction.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Verifikasi
                            </button>
                            <button
                              type="button"
                              onClick={() => openTransactionReject(transaction)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" />
                              Tolak
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'transaction',
                              id: transaction.id,
                              title: `transaksi ${transaction.userName}`,
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                            isDarkMode
                              ? 'bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-rose-400'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-rose-600'
                          }`}
                        >
                          <Trash2 className="w-3 h-3" />
                          Hapus
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'authors' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold">Penulis</h2>
                <p className="text-[11px] text-stone-500">
                  {authors.length} penulis dari artikel yang dipublikasikan.
                </p>
              </div>
              <div className="relative sm:w-64">
                <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={authorSearch}
                  onChange={(event) => setAuthorSearch(event.target.value)}
                  placeholder="Cari penulis..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none transition-colors ${
                    isDarkMode
                      ? 'bg-[#121214] border border-stone-800 text-white placeholder-stone-500 focus:border-purple-500/60'
                      : 'bg-stone-50 border border-stone-200 text-stone-900 placeholder-stone-400 focus:border-purple-400'
                  }`}
                />
              </div>
            </div>

            {filteredAuthors.length === 0 ? (
              <div
                className={`rounded-2xl p-10 text-center ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <Users className="w-8 h-8 text-stone-500 mx-auto mb-2" />
                <p className="text-sm font-semibold mb-1">Belum ada penulis</p>
                <p className="text-xs text-stone-500">
                  Profil penulis muncul otomatis setelah artikel dipublikasikan.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredAuthors.map((entry) => (
                  <article
                    key={entry.author.id || entry.author.handle || entry.author.name}
                    className={`rounded-2xl p-3 sm:p-4 flex items-center gap-3 ${
                      isDarkMode
                        ? 'bg-[#1c1c1f] border border-stone-800/80'
                        : 'bg-white border border-stone-200 shadow-xs'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-stone-800 flex-shrink-0">
                      {entry.author.avatar ? (
                        <img
                          src={entry.author.avatar}
                          alt={entry.author.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-500">
                          <Users className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs sm:text-sm font-semibold truncate">
                          {entry.author.name}
                        </p>
                        {entry.author.isVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-stone-500 truncate">
                        {entry.author.handle ? `@${entry.author.handle}` : entry.author.role || 'Penulis'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[10px] text-stone-500">
                        <span className="flex items-center gap-0.5">
                          <FileText className="w-3 h-3" /> {entry.articleCount} artikel
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Eye className="w-3 h-3" /> {formatNumber(entry.views)}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Heart className="w-3 h-3" /> {formatNumber(entry.likes)}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <MessageSquare className="w-3 h-3" /> {formatNumber(entry.comments)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => viewAuthor(entry.author)}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer flex-shrink-0 ${
                        isDarkMode
                          ? 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                      }`}
                    >
                      Profil
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'payments' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold">Pembayaran & Akses</h2>
                <p className="text-[11px] text-stone-500">
                  Kelola metode pembayaran dan peran akun administrator.
                </p>
              </div>
              <button
                type="button"
                onClick={openAdminPaymentModal}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors cursor-pointer active:scale-[0.98]"
              >
                <Settings className="w-3.5 h-3.5" />
                Konfigurasi Pembayaran
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              {/* QRIS */}
              <section
                className={`rounded-2xl p-4 ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-purple-400" />
                    QRIS
                  </h3>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${
                      adminPaymentConfig.qris.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : 'bg-stone-500/10 text-stone-400 border-stone-500/25'
                    }`}
                  >
                    {adminPaymentConfig.qris.isActive ? 'AKTIF' : 'NONAKTIF'}
                  </span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Merchant</span>
                    <span className="font-medium text-right truncate">
                      {adminPaymentConfig.qris.merchantName || 'Belum diatur'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">NMID</span>
                    <span className="font-mono text-right truncate">
                      {adminPaymentConfig.qris.nmid || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Acquirer</span>
                    <span className="font-medium text-right truncate">
                      {adminPaymentConfig.qris.acquirerName || '-'}
                    </span>
                  </div>
                </div>
              </section>

              {/* Card gateway */}
              <section
                className={`rounded-2xl p-4 ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-sky-400" />
                    Kartu Debit/Kredit
                  </h3>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${
                      adminPaymentConfig.cardGateway.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : 'bg-stone-500/10 text-stone-400 border-stone-500/25'
                    }`}
                  >
                    {adminPaymentConfig.cardGateway.isActive ? 'AKTIF' : 'NONAKTIF'}
                  </span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Gateway</span>
                    <span className="font-medium text-right truncate">
                      {adminPaymentConfig.cardGateway.gatewayName || 'Belum diatur'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Merchant ID</span>
                    <span className="font-mono text-right truncate">
                      {adminPaymentConfig.cardGateway.merchantId || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Jaringan</span>
                    <span className="font-medium text-right truncate">
                      {adminPaymentConfig.cardGateway.supportedNetworks.length > 0
                        ? adminPaymentConfig.cardGateway.supportedNetworks.join(', ')
                        : '-'}
                    </span>
                  </div>
                </div>
              </section>

              {/* Bank accounts */}
              <section
                className={`rounded-2xl p-4 ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-emerald-400" />
                    Rekening Bank
                  </h3>
                  <span className="text-[10px] text-stone-500">
                    {adminPaymentConfig.bankAccounts.length} rekening
                  </span>
                </div>
                {adminPaymentConfig.bankAccounts.length === 0 ? (
                  <p className="text-[11px] text-stone-500">Belum ada rekening bank.</p>
                ) : (
                  <div className="space-y-2">
                    {adminPaymentConfig.bankAccounts.map((bank) => (
                      <div
                        key={bank.id}
                        className={`rounded-xl p-2.5 ${
                          isDarkMode ? 'bg-[#121214] border border-stone-800' : 'bg-stone-50 border border-stone-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold">{bank.bankName || 'Bank'}</p>
                          <span
                            className={`text-[9px] font-bold ${
                              bank.isActive ? 'text-emerald-400' : 'text-stone-500'
                            }`}
                          >
                            {bank.isActive ? 'AKTIF' : 'NONAKTIF'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono">{bank.accountNumber || '-'}</p>
                        <p className="text-[10px] text-stone-500">{bank.accountHolder || '-'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* E-wallets */}
              <section
                className={`rounded-2xl p-4 ${
                  isDarkMode
                    ? 'bg-[#1c1c1f] border border-stone-800/80'
                    : 'bg-white border border-stone-200 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-amber-400" />
                    E-Wallet
                  </h3>
                  <span className="text-[10px] text-stone-500">
                    {adminPaymentConfig.eWallets.length} akun
                  </span>
                </div>
                {adminPaymentConfig.eWallets.length === 0 ? (
                  <p className="text-[11px] text-stone-500">Belum ada e-wallet.</p>
                ) : (
                  <div className="space-y-2">
                    {adminPaymentConfig.eWallets.map((wallet, index) => (
                      <div
                        key={`${wallet.providerName}-${index}`}
                        className={`rounded-xl p-2.5 ${
                          isDarkMode ? 'bg-[#121214] border border-stone-800' : 'bg-stone-50 border border-stone-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold">{wallet.providerName || 'E-Wallet'}</p>
                          <span
                            className={`text-[9px] font-bold ${
                              wallet.isActive ? 'text-emerald-400' : 'text-stone-500'
                            }`}
                          >
                            {wallet.isActive ? 'AKTIF' : 'NONAKTIF'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono">{wallet.phoneNumber || '-'}</p>
                        <p className="text-[10px] text-stone-500">{wallet.accountHolder || '-'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Production gateway */}
            <section
              className={`rounded-2xl p-4 mb-4 ${
                isDarkMode
                  ? 'bg-[#1c1c1f] border border-stone-800/80'
                  : 'bg-white border border-stone-200 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-rose-400" />
                  Gateway Produksi
                </h3>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${
                    adminPaymentConfig.productionGateway.isActive
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                      : 'bg-stone-500/10 text-stone-400 border-stone-500/25'
                  }`}
                >
                  {adminPaymentConfig.productionGateway.isActive ? 'AKTIF' : 'NONAKTIF'}
                </span>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-[11px]">
                <div>
                  <p className="text-stone-500">Provider</p>
                  <p className="font-semibold capitalize">
                    {adminPaymentConfig.productionGateway.provider || 'manual'}
                  </p>
                </div>
                <div>
                  <p className="text-stone-500">Environment</p>
                  <p className="font-semibold capitalize">
                    {adminPaymentConfig.productionGateway.environment || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-stone-500">Webhook</p>
                  <p className="font-mono truncate">
                    {adminPaymentConfig.productionGateway.webhookUrl || '-'}
                  </p>
                </div>
              </div>
              {adminPaymentConfig.updatedAt && (
                <p className="text-[10px] text-stone-500 mt-3">
                  Terakhir diperbarui {formatDate(adminPaymentConfig.updatedAt)}
                  {adminPaymentConfig.updatedBy ? ` oleh ${adminPaymentConfig.updatedBy}` : ''}
                </p>
              )}
            </section>

            {/* Role & access */}
            <section
              className={`rounded-2xl p-4 ${
                isDarkMode
                  ? 'bg-[#1c1c1f] border border-stone-800/80'
                  : 'bg-white border border-stone-200 shadow-xs'
              }`}
            >
              <h3 className="text-sm font-bold flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Peran & Akses
              </h3>
              <p className="text-[11px] text-stone-500 mb-3">
                Peran saat ini: <span className="font-semibold text-purple-400">Administrator</span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { role: 'admin' as const, label: 'Admin' },
                  { role: 'writer' as const, label: 'Penulis' },
                  { role: 'reader' as const, label: 'Pembaca' },
                ].map((option) => (
                  <button
                    key={option.role}
                    type="button"
                    onClick={() => {
                      changeRole(option.role, option.label);
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      userProfile.accountType === option.role
                        ? 'bg-purple-600 text-white'
                        : isDarkMode
                          ? 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-stone-500 mt-2 leading-relaxed">
                Mengubah peran akan menyesuaikan hak akses tombol Pin, publikasi, dan halaman
                admin di perangkat ini.
              </p>
            </section>
          </motion.div>
        )}
      </main>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`max-w-sm w-full p-5 rounded-2xl ${
                isDarkMode
                  ? 'bg-[#1c1c1f] border border-stone-800 text-white'
                  : 'bg-white border border-stone-200 text-stone-900 shadow-xl'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold mb-1">Konfirmasi Hapus</h3>
              <p className="text-xs text-stone-400 leading-relaxed mb-5">
                Hapus &ldquo;<span className="font-semibold text-stone-200">{deleteTarget.title}</span>
                &rdquo;? Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isDarkMode
                      ? 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-md shadow-rose-600/20"
                >
                  Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reject reason modal */}
      <AnimatePresence>
        {rejectTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`max-w-sm w-full p-5 rounded-2xl ${
                isDarkMode
                  ? 'bg-[#1c1c1f] border border-stone-800 text-white'
                  : 'bg-white border border-stone-200 text-stone-900 shadow-xl'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
                <XCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold mb-1">Tolak Transaksi</h3>
              <p className="text-xs text-stone-400 leading-relaxed mb-3">
                Tolak pembayaran dari{' '}
                <span className="font-semibold text-stone-200">{rejectTarget.userName}</span>?
              </p>
              <label className="block text-[11px] font-semibold text-stone-400 mb-1.5">
                Alasan penolakan (opsional)
              </label>
              <textarea
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                rows={3}
                placeholder="Contoh: Bukti pembayaran tidak valid."
                className={`w-full px-3 py-2 rounded-xl text-xs outline-none resize-none mb-4 ${
                  isDarkMode
                    ? 'bg-[#121214] border border-stone-800 text-white placeholder-stone-500 focus:border-rose-500/60'
                    : 'bg-stone-50 border border-stone-200 text-stone-900 placeholder-stone-400 focus:border-rose-400'
                }`}
              />
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRejectTarget(null);
                    setRejectReason('');
                  }}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isDarkMode
                      ? 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmReject}
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-md shadow-rose-600/20"
                >
                  Tolak Transaksi
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminPage;
