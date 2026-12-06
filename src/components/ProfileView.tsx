import React, { useState } from 'react';
import { useBlog } from '../context/BlogContext';
import { requestPasswordReset } from '../lib/insforge';
import { 
  ArrowLeft, 
  PenSquare, 
  Settings, 
  Bell, 
  Lock, 
  HelpCircle, 
  LogOut, 
  ChevronRight,
  Globe,
  User,
  Type,
  Info,
  Star,
  Trash2,
  Check,
  X,
  Shield,
  KeyRound,
  Mail,
  Link2,
  ExternalLink,
  MessageSquare,
  AlertTriangle,
  FileText,
  Sliders,
  Users,
  Building2,
  CreditCard,
  QrCode,
  LayoutDashboard
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type ModalType = 
  | 'language' 
  | 'account' 
  | 'reading' 
  | 'about' 
  | 'feedback' 
  | 'notifications' 
  | 'privacy' 
  | 'help' 
  | 'delete-account' 
  | 'logout'
  | 'terms'
  | 'privacy-policy'
  | null;

export const ProfileView: React.FC = () => {
  const { 
    readingSettings, 
    updateReadingSettings, 
    openEditProfile, 
    openEditor,
    navigateToFeed,
    openBookmark,
    openAllStories,
    openDrafts,
    openPinnedPosts,
    openSaved,
    openLogin,
    writerFollowerCount,
    writerStoriesCount,
    currentLang,
    setCurrentLang,
    showToast,
    userProfile,
    openWriterSubscription,
    openAdminPaymentModal,
    openAdmin,
    signOut
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';
  const [activeModal, setActiveModal] = useState<ModalType>(null);

  // Form states for modals
  const [systemDefaultLang, setSystemDefaultLang] = useState<boolean>(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackCategory, setFeedbackCategory] = useState<string>('Tampilan & UI');
  const [feedbackText, setFeedbackText] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [notifPush, setNotifPush] = useState(true);
  const [notifArticles, setNotifArticles] = useState(true);
  const [notifComments, setNotifComments] = useState(true);
  const [notifDigest, setNotifDigest] = useState(false);
  const [privacyPublic, setPrivacyPublic] = useState(true);
  const [privacyHistory, setPrivacyHistory] = useState(true);
  const [privacy2FA, setPrivacy2FA] = useState(false);

  const handleLanguageSelect = (lang: 'id' | 'en' | 'system') => {
    if (lang === 'system') {
      setSystemDefaultLang(true);
      const browserLang = navigator.language.startsWith('id') ? 'id' : 'en';
      setCurrentLang(browserLang);
      showToast('Bahasa diatur mengikuti default sistem', 'info');
    } else {
      setSystemDefaultLang(false);
      setCurrentLang(lang);
      showToast(lang === 'id' ? 'Bahasa diubah ke Bahasa Indonesia' : 'Language switched to English', 'success');
    }
    setActiveModal(null);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Masukkan kata sandi saat ini', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Kata sandi baru minimal 6 karakter', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi kata sandi baru tidak cocok', 'error');
      return;
    }
    if (!userProfile.email) {
      showToast('Masuk terlebih dahulu untuk mengubah kata sandi', 'error');
      return;
    }

    const result = await requestPasswordReset(userProfile.email);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setActiveModal(null);
    showToast(
      result.ok
        ? 'Kode reset kata sandi dikirim ke email Anda. Buka halaman Masuk untuk membuat kata sandi baru.'
        : result.error || 'Gagal mengirim kode reset kata sandi.',
      result.ok ? 'success' : 'error'
    );
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) {
      showToast('Silakan tulis masukan Anda', 'error');
      return;
    }
    showToast('Terima kasih! Masukan Anda telah kami terima.', 'success');
    setFeedbackText('');
    setActiveModal(null);
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS') {
      showToast('Ketik "HAPUS" untuk mengonfirmasi', 'error');
      return;
    }
    showToast('Akun telah dinonaktifkan. Mengarahkan...', 'info');
    setTimeout(() => {
      setActiveModal(null);
      navigateToFeed();
    }, 1200);
  };

  const getLanguageLabel = () => {
    if (systemDefaultLang) return 'System default';
    return currentLang === 'id' ? 'Indonesia' : 'English';
  };

  const getFontSizeLabel = () => {
    switch (readingSettings.fontSize) {
      case 'sm':
        return 'Small';
      case 'lg':
      case 'xl':
        return 'Large';
      default:
        return 'Medium';
    }
  };

  return (
    <div className={`${isDarkMode ? 'bg-[#121214] text-white' : 'bg-[#F8F9FA] text-stone-900'} pt-4 px-4 pb-20 max-w-2xl mx-auto`}>
      <header className="flex items-center gap-4 mb-6">
        <button 
          onClick={() => navigateToFeed()} 
          className={`p-1.5 -ml-1.5 rounded-full ${isDarkMode ? 'hover:bg-stone-800 text-stone-300' : 'hover:bg-stone-200 text-stone-700'} transition-colors`}
          aria-label="Kembali ke Beranda"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold">Profile</h1>
      </header>

      {/* User Info Card */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => openEditProfile()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openEditProfile();
          }
        }}
        className={`w-full text-left p-5 rounded-2xl ${isDarkMode ? 'bg-[#1c1c1f] hover:bg-[#252529]' : 'bg-white hover:bg-stone-50 border border-stone-200 shadow-xs'} mb-4 transition-all hover:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer`}
      >
        <div className="flex items-center gap-4 relative">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-purple-500 flex-shrink-0">
             <img src={userProfile.avatar} alt="Profile" className="w-full h-full object-cover" />
          </div>
          <div className="flex-grow pr-10">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold">{userProfile.name || 'Pengguna Baru'}</h2>
              {userProfile.accountType === 'admin' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500/15 text-rose-400 border border-rose-500/20">
                  Admin
                </span>
              )}
              {userProfile.accountType === 'writer' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-400 border border-purple-500/20">
                  Penulis Aktif
                </span>
              )}
              {(!userProfile.accountType || userProfile.accountType === 'reader') && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-stone-500/15 text-stone-400 border border-stone-500/20">
                  User Biasa
                </span>
              )}
            </div>
            <p className="text-stone-500 text-sm mt-0.5">{userProfile.role || 'Pembaca'}</p>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] sm:text-xs leading-none whitespace-nowrap overflow-hidden">
              <span className="font-semibold text-purple-400">
                {(writerFollowerCount ?? 0).toLocaleString('id-ID')} followers
              </span>
              <span className="text-stone-500 font-bold">•</span>
              <span className="text-stone-400">
                {writerStoriesCount ?? 0} stories
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openEditor();
            }}
            aria-label="Tulis Artikel Baru"
            title="Tulis Artikel Baru"
            className="absolute top-0 right-0 w-11 h-11 flex items-center justify-center rounded-xl text-[#FF7A00] hover:bg-[#FF7A00]/10 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/40"
          >
             <PenSquare className="w-5 h-5 text-[#FF7A00]" />
          </button>
        </div>
      </div>

      {/* Writer Subscription & Role Card */}
      <div className={`p-4 rounded-2xl mb-6 border ${
        isDarkMode 
          ? 'bg-gradient-to-br from-[#1c1c24] to-[#16161a] border-purple-500/20' 
          : 'bg-gradient-to-br from-purple-50/70 to-indigo-50/40 border-purple-200 shadow-xs'
      }`}>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-400" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-purple-400">
              Hak Akses & Paket Penulis
            </h3>
          </div>
          {userProfile.subscription?.status === 'active' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Langganan Aktif
            </span>
          )}
        </div>

        {userProfile.accountType === 'reader' ? (
          <div className="space-y-3">
            <p className="text-xs text-stone-400 leading-relaxed">
              Anda saat ini berstatus <strong>User Biasa (Pembaca)</strong>. Tombol Pin dan publikasi artikel hanya dapat digunakan oleh <strong>Admin</strong> dan <strong>Penulis terdaftar</strong>.
            </p>
            <button
              type="button"
              onClick={() => openWriterSubscription('Daftar akun & aktifkan langganan bulanan Rp 49.000 untuk menjadi Penulis resmi dan membuka fitur Pin postingan karya Anda.')}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.98]"
            >
              <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
              <span>Daftar Jadi Penulis (Rp 49.000 / bln)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-stone-300">
              <span className="text-stone-400">Peran Akun:</span>
              <span className="font-semibold text-purple-300">
                {userProfile.accountType === 'admin' ? 'Platform Administrator (Superuser)' : 'Penulis Terdaftar (Creator)'}
              </span>
            </div>
            {userProfile.subscription && (
              <>
                <div className="flex items-center justify-between text-stone-300">
                  <span className="text-stone-400">Paket Langganan:</span>
                  <span className="font-medium text-stone-200">{userProfile.subscription.priceFormatted}</span>
                </div>
                <div className="flex items-center justify-between text-stone-300">
                  <span className="text-stone-400">Pembayaran:</span>
                  <span className="font-medium text-stone-200">{userProfile.subscription.paymentMethod || 'QRIS Instant'}</span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between text-stone-300 pt-1 border-t border-purple-500/10">
              <span className="text-stone-400">Hak Tombol Pin:</span>
              <span className="font-semibold text-emerald-400">
                {userProfile.accountType === 'admin' ? 'Bisa Pin Semua Artikel' : 'Bisa Pin Artikel Sendiri'}
              </span>
            </div>

            {userProfile.accountType === 'admin' && (
              <div className="pt-2 border-t border-purple-500/10">
                <button
                  type="button"
                  onClick={() => openAdminPaymentModal()}
                  id="admin-open-payment-settings-btn"
                  className="w-full py-2 px-3 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-purple-400" />
                  <span>⚙️ Kelola Data Rekening, QRIS & Gateway (Admin)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content Section */}
      <h3 className="font-bold mb-3 text-xs tracking-wider uppercase text-stone-400">CONTENT</h3>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[
          { label: 'All Stories', desc: 'Manage work', action: () => openAllStories() },
          { label: 'Drafts', desc: 'Manage work', action: () => openDrafts() },
          { label: 'Pinned Posts', desc: 'Featured', action: () => openPinnedPosts() },
          { label: 'Saved', desc: 'Reading list', action: () => openSaved() },
        ].map(item => (
            <div 
              key={item.label} 
              onClick={item.action}
              className={`p-4 rounded-xl cursor-pointer ${isDarkMode ? 'bg-[#1c1c1f] hover:bg-[#252529]' : 'bg-white hover:bg-stone-50 border border-stone-200 shadow-xs'} transition-all`}
            >
                <div className="font-medium mb-1">{item.label}</div>
                <div className="text-xs text-stone-500">{item.desc}</div>
            </div>
        ))}
      </div>

      {/* Account Section */}
      <h3 className="font-bold mb-3 text-xs tracking-wider uppercase text-stone-400">ACCOUNT</h3>
      <div className={`rounded-xl ${isDarkMode ? 'bg-[#1c1c1f]' : 'bg-white border border-stone-200 shadow-xs'} mb-6 overflow-hidden`}>
        <div 
          role="button"
          tabIndex={0}
          onClick={() => (userProfile.email ? setActiveModal('account') : openLogin())}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (userProfile.email) {
                setActiveModal('account');
              } else {
                openLogin();
              }
            }
          }}
          className={`flex items-center justify-between p-4 border-b ${isDarkMode ? 'border-stone-800 hover:bg-[#252529]' : 'border-stone-100 hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-stone-500" />
            <span>Account</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">
              {userProfile.email ||
                (currentLang === 'id' ? 'Masuk / Buat akun' : 'Sign in / Create account')}
            </span>
            <ChevronRight className="w-5 h-5 text-stone-500"/>
          </div>
        </div>

        <div 
          onClick={() => setActiveModal('privacy')}
          className={`flex items-center justify-between p-4 ${isDarkMode ? 'hover:bg-[#252529]' : 'hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-stone-500" />
            <span>Privacy & Security</span>
          </div>
          <ChevronRight className="w-5 h-5 text-stone-500"/>
        </div>
      </div>

      {/* Preferences Section */}
      <h3 className="font-bold mb-3 text-xs tracking-wider uppercase text-stone-400">PREFERENCES</h3>
      <div className={`rounded-xl ${isDarkMode ? 'bg-[#1c1c1f]' : 'bg-white border border-stone-200 shadow-xs'} mb-6 overflow-hidden`}>
        {/* Language / Bahasa */}
        <div 
          onClick={() => setActiveModal('language')}
          className={`flex items-center justify-between p-4 border-b ${isDarkMode ? 'border-stone-800 hover:bg-[#252529]' : 'border-stone-100 hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-stone-500" />
            <span>Language / Bahasa</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-purple-400 font-medium px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20">
              {getLanguageLabel()}
            </span>
            <ChevronRight className="w-5 h-5 text-stone-500"/>
          </div>
        </div>

        {/* Reading Settings */}
        <div 
          onClick={() => setActiveModal('reading')}
          className={`flex items-center justify-between p-4 border-b ${isDarkMode ? 'border-stone-800 hover:bg-[#252529]' : 'border-stone-100 hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <Type className="w-5 h-5 text-stone-500" />
            <span>Reading Settings</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#FF7A00] font-medium px-2 py-0.5 rounded-full bg-[#FF7A00]/10 border border-[#FF7A00]/20">
              {getFontSizeLabel()}
            </span>
            <ChevronRight className="w-5 h-5 text-stone-500"/>
          </div>
        </div>

        {/* Notifications */}
        <div 
          onClick={() => setActiveModal('notifications')}
          className={`flex items-center justify-between p-4 ${isDarkMode ? 'hover:bg-[#252529]' : 'hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-stone-500" />
            <span>Notifications</span>
          </div>
          <ChevronRight className="w-5 h-5 text-stone-500"/>
        </div>
      </div>

      {/* Admin Management Section (khusus administrator) */}
      {userProfile.accountType === 'admin' && (
        <>
          <h3 className="font-bold mb-3 text-xs tracking-wider uppercase text-rose-400 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            <span>ADMINISTRATION</span>
          </h3>
          <div className={`rounded-xl ${isDarkMode ? 'bg-[#1c1c1f]' : 'bg-white border border-stone-200 shadow-xs'} mb-6 overflow-hidden`}>
            <div 
              onClick={() => openAdmin()}
              id="admin-open-dashboard-row"
              className={`flex items-center justify-between p-4 ${isDarkMode ? 'hover:bg-[#252529]' : 'hover:bg-stone-50'} cursor-pointer transition-colors`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="font-semibold text-sm">Admin Dashboard</div>
                  <div className="text-xs text-stone-500">
                    Kelola artikel, penulis, transaksi, dan statistik platform
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border text-emerald-400 bg-emerald-500/10 border-emerald-500/20">
                  Buka
                </span>
                <ChevronRight className="w-5 h-5 text-stone-500"/>
              </div>
            </div>

            <div 
              onClick={() => openAdminPaymentModal()}
              id="admin-manage-payments-row"
              className={`flex items-center justify-between p-4 border-t ${isDarkMode ? 'border-stone-800 hover:bg-[#252529]' : 'border-stone-100 hover:bg-stone-50'} cursor-pointer transition-colors`}
            >
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-purple-400" />
                <div>
                  <div className="font-semibold text-sm">Data Rekening, QRIS & Gateway</div>
                  <div className="text-xs text-stone-500">Kelola nomor rekening bank, QRIS, & Kartu Debit/Kredit</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-purple-400 font-bold px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20">
                  Kelola
                </span>
                <ChevronRight className="w-5 h-5 text-stone-500"/>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Support & About Section */}
      <h3 className="font-bold mb-3 text-xs tracking-wider uppercase text-stone-400">SUPPORT & ABOUT</h3>
      <div className={`rounded-xl ${isDarkMode ? 'bg-[#1c1c1f]' : 'bg-white border border-stone-200 shadow-xs'} mb-6 overflow-hidden`}>
        {/* Send Feedback */}
        <div 
          onClick={() => setActiveModal('feedback')}
          className={`flex items-center justify-between p-4 border-b ${isDarkMode ? 'border-stone-800 hover:bg-[#252529]' : 'border-stone-100 hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <Star className="w-5 h-5 text-stone-500" />
            <span>Send Feedback</span>
          </div>
          <ChevronRight className="w-5 h-5 text-stone-500"/>
        </div>

        {/* Help Center */}
        <div 
          onClick={() => setActiveModal('help')}
          className={`flex items-center justify-between p-4 border-b ${isDarkMode ? 'border-stone-800 hover:bg-[#252529]' : 'border-stone-100 hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <HelpCircle className="w-5 h-5 text-stone-500" />
            <span>Help Center</span>
          </div>
          <ChevronRight className="w-5 h-5 text-stone-500"/>
        </div>

        {/* About */}
        <div 
          onClick={() => setActiveModal('about')}
          className={`flex items-center justify-between p-4 ${isDarkMode ? 'hover:bg-[#252529]' : 'hover:bg-stone-50'} cursor-pointer transition-colors`}
        >
          <div className="flex items-center gap-3">
            <Info className="w-5 h-5 text-stone-500" />
            <span>About</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">v2.4.0</span>
            <ChevronRight className="w-5 h-5 text-stone-500"/>
          </div>
        </div>
      </div>

      {/* Danger Zone Actions */}
      <div className="space-y-3">
        {/* Delete Account */}
        <div 
          onClick={() => setActiveModal('delete-account')}
          className={`w-full p-4 rounded-xl border ${isDarkMode ? 'bg-rose-500/5 border-rose-500/20 hover:bg-rose-500/10' : 'bg-rose-50 border-rose-200 hover:bg-rose-100'} flex items-center justify-between cursor-pointer transition-all`}
        >
          <div className="flex items-center gap-3 text-rose-500">
            <Trash2 className="w-5 h-5 text-rose-500" />
            <span className="font-medium text-sm">Delete Account</span>
          </div>
          <ChevronRight className="w-5 h-5 text-rose-500/70"/>
        </div>

        {/* Log Out */}
        <button 
          onClick={() => setActiveModal('logout')}
          className={`w-full py-3.5 rounded-xl border ${isDarkMode ? 'border-stone-800 bg-[#1c1c1f] hover:bg-[#252529] text-rose-400' : 'border-stone-200 bg-white hover:bg-stone-50 text-rose-600 shadow-xs'} flex items-center justify-center gap-2 font-medium text-sm transition-all`}
        >
          <LogOut className="w-5 h-5"/> Log Out
        </button>
      </div>

      {/* Modals & Dialogs */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />

            {/* Modal Content */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`relative w-full max-w-lg rounded-2xl ${isDarkMode ? 'bg-[#1a1a1d] text-white border border-stone-800' : 'bg-white text-stone-900 border border-stone-200 shadow-2xl'} p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden z-10`}
            >
              {/* Close Button */}
              <button 
                onClick={() => setActiveModal(null)}
                className={`absolute top-4 right-4 p-2 rounded-full ${isDarkMode ? 'hover:bg-stone-800 text-stone-400' : 'hover:bg-stone-100 text-stone-600'} transition-colors`}
              >
                <X className="w-5 h-5" />
              </button>

              {/* 1. Language Picker Modal */}
              {activeModal === 'language' && (
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Language / Bahasa</h3>
                      <p className="text-xs text-stone-500">Pilih bahasa antarmuka aplikasi</p>
                    </div>
                  </div>

                  <div className="space-y-2 mt-6">
                    {[
                      { id: 'id', title: 'Bahasa Indonesia', desc: 'Indonesian' },
                      { id: 'en', title: 'English', desc: 'Inggris' },
                      { id: 'system', title: 'System default', desc: 'Mengikuti pengaturan perangkat' }
                    ].map((item) => {
                      const isSelected = item.id === 'system' 
                        ? systemDefaultLang 
                        : (!systemDefaultLang && currentLang === item.id);

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleLanguageSelect(item.id as 'id' | 'en' | 'system')}
                          className={`w-full p-4 rounded-xl text-left flex items-center justify-between border transition-all ${
                            isSelected 
                              ? 'border-purple-500 bg-purple-500/10 text-purple-400 font-semibold' 
                              : isDarkMode ? 'border-stone-800 hover:bg-[#252529] text-stone-300' : 'border-stone-200 hover:bg-stone-50 text-stone-800'
                          }`}
                        >
                          <div>
                            <div className="text-sm">{item.title}</div>
                            <div className="text-xs text-stone-500 font-normal">{item.desc}</div>
                          </div>
                          {isSelected && <Check className="w-5 h-5 text-purple-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. Account Modal */}
              {activeModal === 'account' && (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FF7A00]/10 flex items-center justify-center text-[#FF7A00]">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Pengaturan Akun</h3>
                      <p className="text-xs text-stone-500">Kelola email, sandi, dan akun terhubung</p>
                    </div>
                  </div>

                  {/* Email info */}
                  <div className={`p-4 rounded-xl mb-5 overflow-hidden ${isDarkMode ? 'bg-[#252529]' : 'bg-stone-100'}`}>
                    <label className="text-xs text-stone-500 block mb-1.5 font-medium">Email Terdaftar</label>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                        <Mail className="w-4 h-4 text-purple-400 shrink-0" />
                        <span className="text-sm font-medium truncate text-stone-200" title={userProfile.email || 'Belum ada email'}>
                          {userProfile.email || 'Belum ada email'}
                        </span>
                      </div>
                      <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                        Terverifikasi
                      </span>
                    </div>
                  </div>

                  {/* Change Password */}
                  <form onSubmit={handlePasswordChange} className="space-y-3 mb-6">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#FF7A00]" />
                      Ubah Kata Sandi
                    </h4>
                    <div>
                      <input 
                        type="password"
                        placeholder="Kata sandi saat ini"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${isDarkMode ? 'bg-[#252529] border-stone-800 text-white placeholder:text-stone-600' : 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400'} focus:outline-none focus:border-purple-500`}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="password"
                        placeholder="Sandi baru (min. 6)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={`w-full min-w-0 px-3.5 py-2.5 text-sm rounded-xl border ${isDarkMode ? 'bg-[#252529] border-stone-800 text-white placeholder:text-stone-600' : 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400'} focus:outline-none focus:border-purple-500`}
                      />
                      <input 
                        type="password"
                        placeholder="Ulangi sandi baru"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={`w-full min-w-0 px-3.5 py-2.5 text-sm rounded-xl border ${isDarkMode ? 'bg-[#252529] border-stone-800 text-white placeholder:text-stone-600' : 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400'} focus:outline-none focus:border-purple-500`}
                      />
                    </div>
                    <button 
                      type="submit"
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-colors"
                    >
                      Perbarui Kata Sandi
                    </button>
                  </form>

                  {/* Linked Accounts */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-purple-400" />
                      Akun Terhubung
                    </h4>
                    <div className="space-y-2">
                      <div className={`p-3 rounded-xl border ${isDarkMode ? 'border-stone-800 bg-[#252529]' : 'border-stone-200 bg-stone-50'}`}>
                        <p className="text-[11px] text-stone-500 leading-relaxed">
                          Belum ada akun terhubung. Hubungkan akun Google atau GitHub untuk mempermudah proses masuk.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Reading Settings Modal */}
              {activeModal === 'reading' && (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                      <Type className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Pengaturan Tampilan Baca</h3>
                      <p className="text-xs text-stone-500">Atur ukuran teks untuk kenyamanan membaca artikel</p>
                    </div>
                  </div>

                  {/* Font Size Selector */}
                  <div className="mb-6">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-400 block mb-3">
                      Ukuran Teks Artikel
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { size: 'sm', label: 'Small', sub: '16px' },
                        { size: 'base', label: 'Medium', sub: '18px' },
                        { size: 'lg', label: 'Large', sub: '20px' },
                      ].map((item) => {
                        const isCurrent = readingSettings.fontSize === item.size || 
                          (item.size === 'lg' && readingSettings.fontSize === 'xl');

                        return (
                          <button
                            key={item.size}
                            onClick={() => {
                              updateReadingSettings({ fontSize: item.size as any });
                              showToast(`Ukuran teks diatur ke ${item.label}`, 'success');
                            }}
                            className={`p-3.5 rounded-xl border text-center transition-all ${
                              isCurrent
                                ? 'border-[#FF7A00] bg-[#FF7A00]/10 text-[#FF7A00] font-bold ring-1 ring-[#FF7A00]'
                                : isDarkMode ? 'border-stone-800 hover:bg-[#252529] text-stone-300' : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                            }`}
                          >
                            <div className="text-sm font-semibold">{item.label}</div>
                            <div className="text-[11px] opacity-60 mt-0.5">{item.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Font Family Selector */}
                  <div className="mb-6">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-400 block mb-3">
                      Gaya Tipografi
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { font: 'sans', label: 'Modern Sans', preview: 'Clean & Sharp' },
                        { font: 'serif', label: 'Editorial Serif', preview: 'Classic Novel' },
                      ].map((item) => {
                        const isCurrent = readingSettings.font === item.font;
                        return (
                          <button
                            key={item.font}
                            onClick={() => updateReadingSettings({ font: item.font as any })}
                            className={`p-3 rounded-xl border text-left transition-all ${
                              isCurrent 
                                ? 'border-purple-500 bg-purple-500/10 text-purple-400 font-bold' 
                                : isDarkMode ? 'border-stone-800 hover:bg-[#252529] text-stone-300' : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                            }`}
                          >
                            <div className={`text-sm ${item.font === 'serif' ? 'font-serif' : 'font-sans'}`}>{item.label}</div>
                            <div className="text-[10px] text-stone-500">{item.preview}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Preview Box */}
                  <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#252529] border-stone-800' : 'bg-stone-100 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-stone-500 mb-1">Pratinjau Teks</div>
                    <p className={`leading-relaxed ${
                      readingSettings.font === 'serif' ? 'font-serif' : 'font-sans'
                    } ${
                      readingSettings.fontSize === 'sm' ? 'text-sm' : readingSettings.fontSize === 'lg' || readingSettings.fontSize === 'xl' ? 'text-lg' : 'text-base'
                    }`}>
                      "Desain yang baik bukan hanya tentang estetika visual, melainkan bagaimana ide dan narasi mengalir dengan jernih bagi setiap pembaca."
                    </p>
                  </div>
                </div>
              )}

              {/* 4. About Modal */}
              {activeModal === 'about' && (
                <div>
                  <div className="text-center mb-6">
                    <div className="flex items-baseline justify-center mb-3">
                      <span className="text-3xl font-bold text-[#7B78E5] font-sans">
                        Kuy
                      </span>
                      <span className="text-3xl font-bold">
                        <span className="text-[#FF7A00] font-black">M</span>
                        <span className="text-[#7B78E5]">ase</span>
                      </span>
                      <span className="text-[13px] font-bold text-[#FF7A00] tracking-tight ml-0.5 relative -top-3">
                        .com
                      </span>
                    </div>
                    <h3 className="text-lg font-bold">KuyMase Mobile</h3>
                    <p className="text-xs text-stone-500 mt-0.5">Versi 2.4.0 (Build 2026.08.17)</p>
                    <p className="text-xs text-stone-400 mt-2.5 max-w-sm mx-auto leading-relaxed">
                      Platform publikasi modern untuk berbagi pengetahuan, teknologi, seni desain, dan gagasan inspiratif.
                    </p>
                  </div>

                  <div className="space-y-2 mb-6">
                    <button 
                      onClick={() => setActiveModal('terms')}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between ${isDarkMode ? 'border-stone-800 bg-[#252529] hover:bg-[#2e2e33]' : 'border-stone-200 bg-stone-50 hover:bg-stone-100'} transition-colors`}
                    >
                      <span className="text-xs font-semibold flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-400" />
                        Terms of Service (Ketentuan Layanan)
                      </span>
                      <ExternalLink className="w-4 h-4 text-stone-500" />
                    </button>

                    <button 
                      onClick={() => setActiveModal('privacy-policy')}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between ${isDarkMode ? 'border-stone-800 bg-[#252529] hover:bg-[#2e2e33]' : 'border-stone-200 bg-stone-50 hover:bg-stone-100'} transition-colors`}
                    >
                      <span className="text-xs font-semibold flex items-center gap-2">
                        <Shield className="w-4 h-4 text-[#FF7A00]" />
                        Privacy Policy (Kebijakan Privasi)
                      </span>
                      <ExternalLink className="w-4 h-4 text-stone-500" />
                    </button>
                  </div>

                  <div className="text-center text-[11px] text-stone-500 border-t border-stone-800/60 pt-4">
                    © 2026 KuyMase.com. Semua Hak Cipta Dilindungi.
                  </div>
                </div>
              )}

              {/* 4a. Terms of Service submodal */}
              {activeModal === 'terms' && (
                <div>
                  <button 
                    onClick={() => setActiveModal('about')}
                    className="flex items-center gap-1.5 text-xs text-purple-400 font-medium mb-3 hover:underline"
                  >
                    <ArrowLeft className="w-4 h-4" /> Kembali ke Tentang
                  </button>
                  <h3 className="text-lg font-bold mb-3">Terms of Service</h3>
                  <div className="space-y-3 text-xs text-stone-400 leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
                    <p className="font-semibold text-stone-200">1. Ketentuan Penggunaan</p>
                    <p>Selamat datang di KuyMase.com. Dengan mengakses dan menggunakan platform ini, Anda menyetujui untuk terikat oleh syarat dan ketentuan publikasi konten yang berlaku.</p>
                    <p className="font-semibold text-stone-200">2. Hak Kekayaan Intelektual</p>
                    <p>Penulis mempertahankan kepemilikan hak cipta penuh atas artikel dan materi yang diterbitkan di KuyMase.com.</p>
                    <p className="font-semibold text-stone-200">3. Etika Komunitas</p>
                    <p>Dilarang menyebarkan ujaran kebencian, plagiarisme, spam, atau konten yang melanggar hukum.</p>
                  </div>
                </div>
              )}

              {/* 4b. Privacy Policy submodal */}
              {activeModal === 'privacy-policy' && (
                <div>
                  <button 
                    onClick={() => setActiveModal('about')}
                    className="flex items-center gap-1.5 text-xs text-purple-400 font-medium mb-3 hover:underline"
                  >
                    <ArrowLeft className="w-4 h-4" /> Kembali ke Tentang
                  </button>
                  <h3 className="text-lg font-bold mb-3">Privacy Policy</h3>
                  <div className="space-y-3 text-xs text-stone-400 leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
                    <p className="font-semibold text-stone-200">1. Pengumpulan Data Lokal</p>
                    <p>KuyMase.com mengutamakan privasi pengguna dengan arsitektur Local-First. Preferensi membaca, markah buku, dan draf tulisan disimpan secara aman di perangkat lokal Anda.</p>
                    <p className="font-semibold text-stone-200">2. Bebas Pelacak Pihak Ketiga</p>
                    <p>Kami tidak menjual data pribadi atau riwayat penjelajahan Anda ke jaringan periklanan pihak ketiga mana pun.</p>
                    <p className="font-semibold text-stone-200">3. Kontrol Data Pengguna</p>
                    <p>Anda memiliki hak mutlak untuk mengekspor atau menghapus akun dan data riwayat baca Anda kapan saja.</p>
                  </div>
                </div>
              )}

              {/* 5. Send Feedback Modal */}
              {activeModal === 'feedback' && (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                      <Star className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Send Feedback</h3>
                      <p className="text-xs text-stone-500">Bantu kami meningkatkan kualitas Chronicle</p>
                    </div>
                  </div>

                  <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                    {/* Star Rating */}
                    <div>
                      <label className="text-xs text-stone-400 font-medium block mb-2">Penilaian Pengalaman</label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setFeedbackRating(star)}
                            className="p-1 hover:scale-110 transition-transform"
                          >
                            <Star 
                              className={`w-7 h-7 ${
                                star <= feedbackRating 
                                  ? 'text-amber-400 fill-amber-400' 
                                  : isDarkMode ? 'text-stone-700' : 'text-stone-300'
                              }`} 
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Category Selector */}
                    <div>
                      <label className="text-xs text-stone-400 font-medium block mb-2">Kategori Masukan</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['Tampilan & UI', 'Fitur Baru', 'Laporan Kendala', 'Saran Konten', 'Lainnya'].map((cat) => (
                          <button
                            type="button"
                            key={cat}
                            onClick={() => setFeedbackCategory(cat)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                              feedbackCategory === cat 
                                ? 'bg-purple-600 text-white border-purple-500' 
                                : isDarkMode ? 'bg-[#252529] border-stone-800 text-stone-300' : 'bg-stone-100 border-stone-200 text-stone-700'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Message Textarea */}
                    <div>
                      <label className="text-xs text-stone-400 font-medium block mb-1.5">Pesan Masukan</label>
                      <textarea
                        rows={4}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Tuliskan pendapat, kritik, atau saran Anda di sini..."
                        className={`w-full p-3 text-sm rounded-xl border ${isDarkMode ? 'bg-[#252529] border-stone-800 text-white placeholder:text-stone-600' : 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400'} focus:outline-none focus:border-purple-500 resize-none`}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-[#FF7A00] text-white rounded-xl text-xs font-bold shadow-md hover:opacity-90 transition-opacity"
                    >
                      Kirim Masukan
                    </button>
                  </form>
                </div>
              )}

              {/* 6. Notifications Modal */}
              {activeModal === 'notifications' && (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Pengaturan Notifikasi</h3>
                      <p className="text-xs text-stone-500">Pilih pemberitahuan yang ingin Anda terima</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Push Notifications', desc: 'Pemberitahuan langsung di browser', state: notifPush, set: setNotifPush },
                      { label: 'Artikel dari Penulis Favorit', desc: 'Rilis cerita baru dari kreator yang diikuti', state: notifArticles, set: setNotifArticles },
                      { label: 'Diskusi & Komentar', desc: 'Balasan dan tanggapan di artikel Anda', state: notifComments, set: setNotifComments },
                      { label: 'Weekly Editorial Digest', desc: 'Rangkuman artikel terbaik mingguan via email', state: notifDigest, set: setNotifDigest },
                    ].map((item) => (
                      <div key={item.label} className={`flex items-center justify-between p-3.5 rounded-xl border ${isDarkMode ? 'border-stone-800 bg-[#252529]' : 'border-stone-200 bg-stone-50'}`}>
                        <div>
                          <div className="text-xs font-semibold">{item.label}</div>
                          <div className="text-[11px] text-stone-500">{item.desc}</div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.state}
                          onClick={() => item.set(!item.state)}
                          className={`w-10 h-5 rounded-full ${item.state ? 'bg-purple-600' : 'bg-stone-400/40'} flex items-center p-0.5 transition-colors`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${item.state ? 'translate-x-5' : 'translate-x-0'} shadow-xs`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 7. Privacy & Security Modal */}
              {activeModal === 'privacy' && (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Privacy & Security</h3>
                      <p className="text-xs text-stone-500">Pengaturan keamanan dan visibilitas akun</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Profil Publik', desc: 'Izinkan pembaca lain melihat profil dan karya Anda', state: privacyPublic, set: setPrivacyPublic },
                      { label: 'Tampilkan Riwayat Baca', desc: 'Simpan riwayat baca untuk rekomendasi personal', state: privacyHistory, set: setPrivacyHistory },
                      { label: 'Autentikasi Dua Langkah (2FA)', desc: 'Lapisan keamanan tambahan saat masuk akun', state: privacy2FA, set: setPrivacy2FA },
                    ].map((item) => (
                      <div key={item.label} className={`flex items-center justify-between p-3.5 rounded-xl border ${isDarkMode ? 'border-stone-800 bg-[#252529]' : 'border-stone-200 bg-stone-50'}`}>
                        <div>
                          <div className="text-xs font-semibold">{item.label}</div>
                          <div className="text-[11px] text-stone-500">{item.desc}</div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.state}
                          onClick={() => {
                            item.set(!item.state);
                            showToast(`${item.label} diperbarui`, 'info');
                          }}
                          className={`w-10 h-5 rounded-full ${item.state ? 'bg-purple-600' : 'bg-stone-400/40'} flex items-center p-0.5 transition-colors`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${item.state ? 'translate-x-5' : 'translate-x-0'} shadow-xs`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. Help Center Modal */}
              {activeModal === 'help' && (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                      <HelpCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Help Center</h3>
                      <p className="text-xs text-stone-500">Pusat bantuan dan panduan penggunaan</p>
                    </div>
                  </div>

                  <div className="space-y-3 mb-4 max-h-[50vh] overflow-y-auto pr-1">
                    {[
                      { q: 'Bagaimana cara menulis artikel baru?', a: 'Ketuk tombol pena di pojok kanan kartu profil Anda atau pilih Buat Cerita untuk membuka editor Markdown lengkap.' },
                      { q: 'Apakah draf tersimpan otomatis?', a: 'Ya, draf tulisan dan markah buku Anda disimpan secara lokal dan aman di perangkat browser Anda.' },
                      { q: 'Bagaimana cara mengubah tema baca?', a: 'Aplikasi menggunakan tema gelap permanen untuk kenyamanan membaca. Anda dapat mengatur ukuran font melalui Reading Settings / Pengaturan Tampilan Baca.' },
                      { q: 'Bagaimana cara membagikan artikel?', a: 'Buka artikel yang ingin dibagikan, lalu ketuk tombol Bagikan untuk menyalin tautan atau membagikan ke media sosial.' },
                    ].map((faq, i) => (
                      <div key={i} className={`p-3.5 rounded-xl border ${isDarkMode ? 'border-stone-800 bg-[#252529]' : 'border-stone-200 bg-stone-50'}`}>
                        <div className="text-xs font-bold text-stone-200 mb-1">{faq.q}</div>
                        <div className="text-xs text-stone-400 leading-relaxed">{faq.a}</div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      showToast('Dukungan editorial: support@kuymase.com', 'info');
                    }}
                    className="w-full py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Hubungi Tim Dukungan
                  </button>
                </div>
              )}

              {/* 9. Delete Account Confirmation Dialog */}
              {activeModal === 'delete-account' && (
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-center mb-1 text-rose-500">Hapus Akun Permanen</h3>
                  <p className="text-xs text-stone-400 text-center mb-5 leading-relaxed">
                    Tindakan ini tidak dapat dibatalkan. Semua draf artikel, riwayat membaca, dan data profil Anda akan dihapus secara permanen dari penyimpanan.
                  </p>

                  <div className="mb-4">
                    <label className="text-xs text-stone-400 block mb-1 font-medium">
                      Ketik <span className="font-bold text-rose-400">HAPUS</span> untuk mengonfirmasi:
                    </label>
                    <input 
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="HAPUS"
                      className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${isDarkMode ? 'bg-[#252529] border-stone-800 text-white placeholder:text-stone-600' : 'bg-stone-50 border-stone-300 text-stone-900 placeholder:text-stone-400'} focus:outline-none focus:border-rose-500`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteConfirmText('');
                        setActiveModal(null);
                      }}
                      className={`py-2.5 rounded-xl border text-xs font-semibold ${isDarkMode ? 'border-stone-700 hover:bg-stone-800 text-stone-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700'}`}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md transition-colors"
                    >
                      Hapus Akun
                    </button>
                  </div>
                </div>
              )}

              {/* 10. Log Out Confirmation Dialog */}
              {activeModal === 'logout' && (
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-4">
                    <LogOut className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-center mb-1">Keluar dari Akun?</h3>
                  <p className="text-xs text-stone-400 text-center mb-6">
                    Anda akan keluar dari sesi Chronicle saat ini. Anda dapat masuk kembali kapan saja.
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className={`py-2.5 rounded-xl border text-xs font-semibold ${isDarkMode ? 'border-stone-700 hover:bg-stone-800 text-stone-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700'}`}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModal(null);
                        void signOut().then(() => openLogin());
                      }}
                      className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md transition-colors"
                    >
                      Keluar
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

