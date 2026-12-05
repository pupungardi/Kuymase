import React, { useState, useEffect } from 'react';
import { useBlog } from '../context/BlogContext';
import { 
  X, 
  Sparkles, 
  Check, 
  Pin, 
  PenTool, 
  ShieldCheck, 
  CreditCard, 
  QrCode, 
  Wallet, 
  Building2, 
  Zap, 
  ArrowRight, 
  Lock, 
  Clock, 
  Copy, 
  CheckCircle2, 
  Download, 
  Settings2, 
  ChevronRight, 
  Info, 
  RefreshCw,
  Smartphone,
  Image as ImageIcon,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BankAccountItem } from '../types';
import { downloadQRISImage } from '../utils/qrisDownloader';

interface WriterSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialReason?: string;
}

export const WriterSubscriptionModal: React.FC<WriterSubscriptionModalProps> = ({
  isOpen,
  onClose,
  initialReason
}) => {
  const { 
    userProfile, 
    showToast, 
    currentLang, 
    readingSettings,
    adminPaymentConfig,
    openAdminPaymentModal,
    submitPaymentTransaction
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';

  // Step state
  const [step, setStep] = useState<'plan' | 'payment' | 'success'>('plan');

  // Form State
  const [name, setName] = useState(userProfile.name || '');
  const [email, setEmail] = useState(userProfile.email || '');
  const [handle, setHandle] = useState(userProfile.handle || '');
  const [planPeriod, setPlanPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bank' | 'card' | 'ewallet'>('qris');

  // Selected Bank for Transfer Bank
  const [selectedBankId, setSelectedBankId] = useState<string>(
    adminPaymentConfig.bankAccounts[0]?.id || ''
  );

  // Selected E-Wallet
  const [selectedEWallet, setSelectedEWallet] = useState<string>(
    adminPaymentConfig.eWallets[0]?.providerName || ''
  );
  const [ewalletPhone, setEwalletPhone] = useState<string>('');

  // Card Form State
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvv, setCardCvv] = useState<string>('');
  const [cardHolder, setCardHolder] = useState<string>(userProfile.name || '');

  // Copy state feedbacks
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // QRIS Countdown Timer (15 minutes simulation)
  const [timeLeft, setTimeLeft] = useState<number>(900); // 15 mins in seconds
  const [transactionRef, setTransactionRef] = useState<string>('');

  // Processing state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloadingQRIS, setIsDownloadingQRIS] = useState(false);

  const handleDownloadQRIS = async () => {
    setIsDownloadingQRIS(true);
    try {
      await downloadQRISImage({
        merchantName: adminPaymentConfig.qris.merchantName,
        nmid: adminPaymentConfig.qris.nmid,
        amount: currentPrice,
        formattedAmount: formattedPrice,
        transactionRef,
        customImageUrl: adminPaymentConfig.qris.imageUrl,
        periodLabel: planPeriod === 'monthly' ? 'Bulanan' : 'Tahunan',
      });
      showToast(
        currentLang === 'id'
          ? 'Gambar QRIS berhasil diunduh! Buka aplikasi bank/e-wallet Anda dan scan dari Galeri Foto.'
          : 'QRIS image downloaded! Open your banking/e-wallet app and scan from Photo Gallery.',
        'success'
      );
    } catch {
      showToast(
        currentLang === 'id' ? 'Gagal mengunduh gambar QRIS' : 'Failed to download QRIS image',
        'error'
      );
    } finally {
      setIsDownloadingQRIS(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      // Generate unique transaction reference
      const randomRef = `KM-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
      setTransactionRef(randomRef);
      setTimeLeft(900);
    }
  }, [isOpen]);

  // Timer countdown effect
  useEffect(() => {
    if (!isOpen || step !== 'payment' || paymentMethod !== 'qris') return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, step, paymentMethod]);

  if (!isOpen) return null;

  const monthlyPrice = 49000;
  const yearlyPrice = 490000;
  const currentPrice = planPeriod === 'monthly' ? monthlyPrice : yearlyPrice;
  const formattedPrice = `Rp ${currentPrice.toLocaleString('id-ID')}`;

  const selectedBank: BankAccountItem = 
    adminPaymentConfig.bankAccounts.find((b) => b.id === selectedBankId) ||
    adminPaymentConfig.bankAccounts[0] || {
      id: '',
      bankName: '',
      bankCode: '',
      accountNumber: '',
      accountHolder: '',
      branch: '',
      isActive: false,
    };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    showToast(
      currentLang === 'id' ? `${fieldName} berhasil disalin ke clipboard!` : `${fieldName} copied to clipboard!`,
      'success'
    );
    setTimeout(() => setCopiedField(null), 2500);
  };

  const formatMinutes = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCardNumberChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 16);
    const formatted = clean.match(/.{1,4}/g)?.join(' ') || clean;
    setCardNumber(formatted);
  };

  const handleExpiryChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 4);
    if (clean.length >= 3) {
      setCardExpiry(`${clean.slice(0, 2)}/${clean.slice(2, 4)}`);
    } else {
      setCardExpiry(clean);
    }
  };

  const benefits = [
    {
      icon: Pin,
      title: currentLang === 'id' ? 'Sematkan (Pin) Karya Sendiri' : 'Pin Your Own Stories',
      desc: currentLang === 'id' ? 'Tampilkan artikel terbaik di bagian atas feed & profil Anda' : 'Feature your best articles on top of feeds and your profile'
    },
    {
      icon: PenTool,
      title: currentLang === 'id' ? 'Publikasi Cerita Tanpa Batas' : 'Unlimited Story Publishing',
      desc: currentLang === 'id' ? 'Editor Markdown profesional dengan dukungan gambar & pratinjau instan' : 'Pro Markdown editor with image embedding and instant live preview'
    },
    {
      icon: ShieldCheck,
      title: currentLang === 'id' ? 'Lencana Penulis Terverifikasi' : 'Verified Author Badge',
      desc: currentLang === 'id' ? 'Tingkatkan reputasi dan kredibilitas tulisan di mata pembaca' : 'Boost your credibility with an official verified writer checkmark'
    },
    {
      icon: Clock,
      title: currentLang === 'id' ? 'Penyimpanan Draf Aman' : 'Secure Draft Storage',
      desc: currentLang === 'id' ? 'Kelola draf tulisan dengan auto-save lokal dan sinkronisasi berkala' : 'Manage your drafts with safe auto-save and continuous caching'
    }
  ];

  const handleConfirmPayment = () => {
    if (!name.trim()) {
      showToast(currentLang === 'id' ? 'Silakan masukkan nama lengkap' : 'Please enter your name', 'error');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      showToast(currentLang === 'id' ? 'Silakan masukkan email yang valid' : 'Please enter a valid email', 'error');
      return;
    }

    setIsSubmitting(true);

    let methodLabel = 'QRIS Instant';
    let senderBankOrWalletLabel = undefined;
    
    if (paymentMethod === 'bank') {
      methodLabel = `Transfer Bank (${selectedBank.bankName})`;
      senderBankOrWalletLabel = selectedBank.bankName;
    } else if (paymentMethod === 'card') {
      methodLabel = 'Kartu Debit/Kredit (Visa/Mastercard)';
      senderBankOrWalletLabel = 'Credit/Debit Card';
    } else if (paymentMethod === 'ewallet') {
      methodLabel = `E-Wallet (${selectedEWallet})`;
      senderBankOrWalletLabel = selectedEWallet;
    }

    setTimeout(() => {
      // In production, cards go through payment gateway auto-verification
      // Manual transfers (QRIS, Bank, E-Wallet) go to manual verification queue
      const isAutoVerify = paymentMethod === 'card';
      
      submitPaymentTransaction({
        userName: name.trim(),
        userEmail: email.trim(),
        userHandle: handle.trim().startsWith('@') ? handle.trim() : `@${handle.trim()}`,
        plan: planPeriod,
        amount: currentPrice,
        formattedAmount: formattedPrice,
        paymentMethod: methodLabel,
        paymentReference: transactionRef,
        senderAccountName: isAutoVerify ? cardHolder : name.trim(),
        senderBankOrWallet: senderBankOrWalletLabel,
        notes: `Pembayaran akun penulis ${planPeriod === 'monthly' ? 'Bulanan' : 'Tahunan'}`,
        autoVerify: isAutoVerify
      });
      
      setIsSubmitting(false);
      setStep('success');
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 15 }}
        className={`w-full max-w-2xl my-auto rounded-3xl overflow-hidden shadow-2xl border ${
          isDarkMode 
            ? 'bg-[#18181b] border-stone-800 text-white' 
            : 'bg-white border-stone-200 text-stone-900'
        }`}
      >
        {/* Header Bar */}
        <div className="relative p-6 pb-4 border-b border-stone-800/40 bg-gradient-to-br from-purple-900/40 via-[#FF7A00]/10 to-transparent">
          <button
            onClick={onClose}
            id="close-writer-sub-modal"
            className="absolute top-5 right-5 p-2 rounded-full hover:bg-white/10 text-stone-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FF7A00]/20 text-[#FF7A00] border border-[#FF7A00]/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{currentLang === 'id' ? 'KuyMase Writer Membership' : 'KuyMase Writer Membership'}</span>
            </div>

            {userProfile.accountType === 'admin' && (
              <button
                type="button"
                onClick={() => openAdminPaymentModal()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 cursor-pointer transition-colors"
                title="Kelola Data Rekening Admin"
              >
                <Settings2 className="w-3 h-3" />
                <span>Data Pembayaran Admin</span>
              </button>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            {step === 'success' 
              ? (currentLang === 'id' ? 'Pendaftaran Penulis Berhasil!' : 'Writer Registration Successful!')
              : (currentLang === 'id' ? 'Daftar Akun & Langganan Penulis' : 'Register & Subscribe as a Writer')}
          </h2>

          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            {initialReason || (
              currentLang === 'id'
                ? 'Hanya Penulis Terdaftar & Admin yang berhak mempublikasikan tulisan dan menggunakan fitur Pin postingan.'
                : 'Only Registered Writers & Admins can publish stories and use the Pin post feature.'
            )}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {/* STEP 1: PLAN SELECTION */}
          {step === 'plan' && (
            <>
              {/* Pricing Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPlanPeriod('monthly')}
                  className={`p-4 rounded-2xl border text-left transition-all relative cursor-pointer ${
                    planPeriod === 'monthly'
                      ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 ring-2 ring-[#8B5CF6]/50'
                      : isDarkMode ? 'border-stone-800 bg-stone-900/60 hover:border-stone-700' : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                  }`}
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-1">
                    {currentLang === 'id' ? 'Langganan Bulanan' : 'Monthly Plan'}
                  </div>
                  <div className="text-2xl font-black text-white">
                    Rp 49.000
                    <span className="text-xs font-normal text-stone-400"> / bulan</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1.5 leading-relaxed">
                    {currentLang === 'id' ? 'Akses penuh fitur penulis, bayar fleksibel setiap bulan.' : 'Full writer access, billed flexibly every month.'}
                  </p>
                  {planPeriod === 'monthly' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#8B5CF6] flex items-center justify-center text-white">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPlanPeriod('yearly')}
                  className={`p-4 rounded-2xl border text-left transition-all relative cursor-pointer ${
                    planPeriod === 'yearly'
                      ? 'border-[#FF7A00] bg-[#FF7A00]/15 ring-2 ring-[#FF7A00]/50'
                      : isDarkMode ? 'border-stone-800 bg-stone-900/60 hover:border-stone-700' : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#FF7A00]">
                      {currentLang === 'id' ? 'Langganan Tahunan' : 'Yearly Plan'}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF7A00] text-white">
                      {currentLang === 'id' ? 'Hemat 2 Bulan' : 'Save 17%'}
                    </span>
                  </div>
                  <div className="text-2xl font-black text-white">
                    Rp 490.000
                    <span className="text-xs font-normal text-stone-400"> / tahun</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1.5 leading-relaxed">
                    {currentLang === 'id' ? 'Setara Rp 40.800/bln dengan akses prioritas 1 tahun.' : 'Equivalent to Rp 40,800/mo with 1 full year priority.'}
                  </p>
                  {planPeriod === 'yearly' && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#FF7A00] flex items-center justify-center text-white">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                </button>
              </div>

              {/* Benefits Checklist */}
              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-stone-900/40 border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-3 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>{currentLang === 'id' ? 'Keuntungan Menjadi Penulis' : 'Writer Membership Benefits'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {benefits.map((b, i) => {
                    const Icon = b.icon;
                    return (
                      <div key={i} className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center flex-shrink-0 mt-0.5 border border-purple-500/20">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-stone-200">{b.title}</div>
                          <div className="text-[11px] text-stone-400 leading-tight mt-0.5">{b.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => setStep('payment')}
                id="proceed-to-writer-register-payment"
                className="w-full py-3.5 px-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-[#FF7A00] hover:brightness-110 text-white rounded-2xl text-sm font-bold shadow-lg shadow-purple-900/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>{currentLang === 'id' ? `Lanjut ke Pembayaran (${formattedPrice})` : `Proceed to Payment (${formattedPrice})`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* STEP 2: PAYMENT & REAL DATA EXECUTION */}
          {step === 'payment' && (
            <div className="space-y-5">
              {/* Account Data Fields */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  {currentLang === 'id' ? '1. Informasi Akun Penulis' : '1. Writer Account Information'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      {currentLang === 'id' ? 'Nama Penulis' : 'Author Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="misal: Nama Anda"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      {currentLang === 'id' ? 'Username / Handle' : 'Username / Handle'}
                    </label>
                    <input
                      type="text"
                      required
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@penulis"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                    {currentLang === 'id' ? 'Email Akun' : 'Account Email'}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@kuymase.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border ${
                      isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                    } focus:outline-none focus:border-purple-500`}
                  />
                </div>
              </div>

              {/* Payment Methods Tabs */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    {currentLang === 'id' ? '2. Pilih Metode Pembayaran Resmi' : '2. Select Payment Method'}
                  </span>
                  <span className="text-xs font-bold text-purple-400">
                    Total: {formattedPrice}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qris')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'qris'
                        ? 'border-purple-500 bg-purple-500/15 text-white ring-1 ring-purple-500'
                        : isDarkMode ? 'border-stone-800 bg-stone-900/60 text-stone-400 hover:text-white' : 'border-stone-200 bg-stone-50 text-stone-600'
                    }`}
                  >
                    <QrCode className="w-5 h-5 mx-auto mb-1 text-purple-400" />
                    <div className="text-xs font-bold">QRIS Instant</div>
                    <div className="text-[10px] text-emerald-400 font-semibold">Bebas Biaya</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bank')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'bank'
                        ? 'border-purple-500 bg-purple-500/15 text-white ring-1 ring-purple-500'
                        : isDarkMode ? 'border-stone-800 bg-stone-900/60 text-stone-400 hover:text-white' : 'border-stone-200 bg-stone-50 text-stone-600'
                    }`}
                  >
                    <Building2 className="w-5 h-5 mx-auto mb-1 text-indigo-400" />
                    <div className="text-xs font-bold">Transfer Bank</div>
                    <div className="text-[10px] text-stone-400">BCA, Mandiri, BRI</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-purple-500 bg-purple-500/15 text-white ring-1 ring-purple-500'
                        : isDarkMode ? 'border-stone-800 bg-stone-900/60 text-stone-400 hover:text-white' : 'border-stone-200 bg-stone-50 text-stone-600'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 mx-auto mb-1 text-amber-400" />
                    <div className="text-xs font-bold">Kartu Debit/Kredit</div>
                    <div className="text-[10px] text-stone-400">Visa / Mastercard</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ewallet')}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'ewallet'
                        ? 'border-purple-500 bg-purple-500/15 text-white ring-1 ring-purple-500'
                        : isDarkMode ? 'border-stone-800 bg-stone-900/60 text-stone-400 hover:text-white' : 'border-stone-200 bg-stone-50 text-stone-600'
                    }`}
                  >
                    <Wallet className="w-5 h-5 mx-auto mb-1 text-teal-400" />
                    <div className="text-xs font-bold">E-Wallet</div>
                    <div className="text-[10px] text-stone-400">GoPay, OVO, DANA</div>
                  </button>
                </div>
              </div>

              {/* PAYMENT DETAILS ACCORDING TO ADMIN DATA */}

              {/* 1. QRIS VIEW */}
              {paymentMethod === 'qris' && (
                <div className={`p-4 sm:p-5 rounded-2xl border ${isDarkMode ? 'bg-stone-900/80 border-stone-800' : 'bg-stone-50 border-stone-200'} space-y-4`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-stone-200 flex items-center gap-1.5">
                        <span>{adminPaymentConfig.qris.merchantName}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold uppercase">Verified</span>
                      </div>
                      <div className="text-[11px] text-stone-500 font-mono">
                        NMID: {adminPaymentConfig.qris.nmid}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-mono font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatMinutes(timeLeft)}</span>
                    </div>
                  </div>

                  {/* QRIS Download Call-To-Action Banner (Crucial for mobile users) */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-purple-900/40 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-center sm:text-left">
                      <div className="w-9 h-9 rounded-xl bg-purple-600/30 text-purple-300 flex items-center justify-center shrink-0">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5 justify-center sm:justify-start">
                          <span>Bayar Lewat HP / Mobile Banking?</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold">Rekomendasi</span>
                        </div>
                        <div className="text-[11px] text-purple-200/80">
                          Unduh gambar QRIS, lalu scan via menu Galeri Foto di aplikasi bank Anda
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadQRIS}
                      disabled={isDownloadingQRIS}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 cursor-pointer active:scale-95 transition-all shrink-0"
                    >
                      {isDownloadingQRIS ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>{isDownloadingQRIS ? 'Mengunduh...' : 'Unduh Gambar QRIS (PNG)'}</span>
                    </button>
                  </div>

                  {/* QR Box Graphic / Official Flyer */}
                  <div className="bg-white p-4 sm:p-5 rounded-2xl max-w-sm mx-auto text-black text-center shadow-xl border border-stone-200">
                    <div className="flex items-center justify-between pb-2.5 border-b border-stone-200 mb-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-red-600">
                          QRIS
                        </span>
                        <span className="text-[9px] text-stone-500 font-semibold">
                          Standar Pembayaran Nasional
                        </span>
                      </div>
                      <div className="text-[9px] text-stone-500 font-bold tracking-tight">
                        ASPI • BI • GPN
                      </div>
                    </div>

                    {/* Merchant Details on Flyer */}
                    <div className="mb-3">
                      <div className="text-xs font-black text-stone-900 tracking-wide uppercase">
                        {adminPaymentConfig.qris.merchantName}
                      </div>
                      <div className="text-[10px] text-stone-500 font-mono">
                        NMID: {adminPaymentConfig.qris.nmid}
                      </div>
                    </div>

                    {/* QR Code Graphic (Custom uploaded image or SVG Matrix) */}
                    <div className="relative mx-auto w-48 h-48 bg-stone-50 p-2 rounded-xl border border-stone-200 flex items-center justify-center overflow-hidden">
                      {adminPaymentConfig.qris.imageUrl ? (
                        <img
                          src={adminPaymentConfig.qris.imageUrl}
                          alt={`QRIS ${adminPaymentConfig.qris.merchantName}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <svg className="w-full h-full" viewBox="0 0 100 100" fill="currentColor">
                          {/* Corner Finder 1 (Top Left) */}
                          <rect x="5" y="5" width="25" height="25" fill="#000" rx="3" />
                          <rect x="9" y="9" width="17" height="17" fill="#fff" rx="1.5" />
                          <rect x="13" y="13" width="9" height="9" fill="#000" rx="1" />

                          {/* Corner Finder 2 (Top Right) */}
                          <rect x="70" y="5" width="25" height="25" fill="#000" rx="3" />
                          <rect x="74" y="9" width="17" height="17" fill="#fff" rx="1.5" />
                          <rect x="78" y="13" width="9" height="9" fill="#000" rx="1" />

                          {/* Corner Finder 3 (Bottom Left) */}
                          <rect x="5" y="70" width="25" height="25" fill="#000" rx="3" />
                          <rect x="9" y="74" width="17" height="17" fill="#fff" rx="1.5" />
                          <rect x="13" y="78" width="9" height="9" fill="#000" rx="1" />

                          {/* Data Matrix Blocks */}
                          <rect x="35" y="6" width="6" height="6" fill="#000" />
                          <rect x="45" y="6" width="8" height="6" fill="#000" />
                          <rect x="57" y="6" width="6" height="6" fill="#000" />

                          <rect x="35" y="16" width="10" height="6" fill="#000" />
                          <rect x="50" y="16" width="6" height="6" fill="#000" />
                          <rect x="60" y="16" width="6" height="6" fill="#000" />

                          <rect x="35" y="26" width="6" height="8" fill="#000" />
                          <rect x="45" y="26" width="6" height="8" fill="#000" />
                          <rect x="55" y="26" width="10" height="8" fill="#000" />

                          <rect x="6" y="35" width="10" height="6" fill="#000" />
                          <rect x="20" y="35" width="8" height="6" fill="#000" />
                          <rect x="32" y="35" width="6" height="6" fill="#000" />
                          <rect x="42" y="35" width="8" height="6" fill="#000" />
                          <rect x="54" y="35" width="10" height="6" fill="#000" />
                          <rect x="68" y="35" width="8" height="6" fill="#000" />
                          <rect x="80" y="35" width="14" height="6" fill="#000" />

                          <rect x="6" y="45" width="8" height="8" fill="#000" />
                          <rect x="18" y="45" width="8" height="8" fill="#000" />
                          <rect x="30" y="45" width="6" height="8" fill="#000" />
                          <rect x="68" y="45" width="12" height="8" fill="#000" />
                          <rect x="84" y="45" width="10" height="8" fill="#000" />

                          <rect x="6" y="57" width="10" height="6" fill="#000" />
                          <rect x="20" y="57" width="8" height="6" fill="#000" />
                          <rect x="32" y="57" width="6" height="6" fill="#000" />
                          <rect x="42" y="57" width="8" height="6" fill="#000" />
                          <rect x="54" y="57" width="10" height="6" fill="#000" />
                          <rect x="68" y="57" width="8" height="6" fill="#000" />
                          <rect x="80" y="57" width="14" height="6" fill="#000" />

                          <rect x="35" y="68" width="6" height="10" fill="#000" />
                          <rect x="45" y="68" width="10" height="10" fill="#000" />
                          <rect x="60" y="68" width="6" height="10" fill="#000" />
                          <rect x="70" y="68" width="8" height="10" fill="#000" />
                          <rect x="82" y="68" width="12" height="10" fill="#000" />

                          <rect x="35" y="82" width="12" height="12" fill="#000" />
                          <rect x="51" y="82" width="8" height="12" fill="#000" />
                          <rect x="63" y="82" width="14" height="12" fill="#000" />
                          <rect x="81" y="82" width="13" height="12" fill="#000" />

                          {/* Center Logo Shield */}
                          <circle cx="50" cy="50" r="10" fill="#fff" />
                          <rect x="44" y="44" width="12" height="12" fill="#8B5CF6" rx="3" />
                          <path d="M47 50 L49 53 L54 47" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                        </svg>
                      )}
                    </div>

                    {/* Nominal Box */}
                    <div className="pt-2.5 pb-1 border-t border-stone-200 mt-3 flex items-center justify-between">
                      <div className="text-left">
                        <div className="text-[10px] text-stone-500 font-semibold">Total Pembayaran</div>
                        <div className="text-sm font-black text-emerald-700">
                          {formattedPrice}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleDownloadQRIS}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </button>
                    </div>
                  </div>

                  {/* 4-Step Mobile Guide */}
                  <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-stone-950/70 border-stone-800' : 'bg-white border-stone-200'} space-y-2.5`}>
                    <div className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-purple-400" />
                      <span>Langkah Bayar Lewat HP (Download QRIS):</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-400">
                      <div className="flex items-start gap-2 p-2 rounded-lg bg-stone-900/40">
                        <span className="w-4 h-4 rounded-full bg-purple-600/30 text-purple-300 font-bold flex items-center justify-center shrink-0 text-[10px]">1</span>
                        <span>Klik tombol <strong>"Unduh Gambar QRIS"</strong> di atas untuk menyimpan ke Galeri HP.</span>
                      </div>
                      <div className="flex items-start gap-2 p-2 rounded-lg bg-stone-900/40">
                        <span className="w-4 h-4 rounded-full bg-purple-600/30 text-purple-300 font-bold flex items-center justify-center shrink-0 text-[10px]">2</span>
                        <span>Buka aplikasi m-Banking (BCA, Livin, BRImo, BNI) atau e-Wallet (GoPay, OVO, DANA).</span>
                      </div>
                      <div className="flex items-start gap-2 p-2 rounded-lg bg-stone-900/40">
                        <span className="w-4 h-4 rounded-full bg-purple-600/30 text-purple-300 font-bold flex items-center justify-center shrink-0 text-[10px]">3</span>
                        <span>Pilih menu <strong>QRIS</strong>, lalu ketuk ikon <strong>Galeri Foto / Upload Gambar</strong>.</span>
                      </div>
                      <div className="flex items-start gap-2 p-2 rounded-lg bg-stone-900/40">
                        <span className="w-4 h-4 rounded-full bg-purple-600/30 text-purple-300 font-bold flex items-center justify-center shrink-0 text-[10px]">4</span>
                        <span>Pilih foto QRIS, periksa nama merchant & masukkan PIN Anda untuk membayar.</span>
                      </div>
                    </div>
                  </div>

                  {/* Ref Copy bar */}
                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-stone-950/40 border border-stone-800">
                    <span className="text-stone-400 font-mono text-[11px]">Ref: {transactionRef}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(transactionRef, 'Kode Transaksi')}
                      className="text-purple-400 hover:text-purple-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'Kode Transaksi' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>Salin Ref</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-center text-stone-400 max-w-sm mx-auto">
                    {adminPaymentConfig.qris.notes}
                  </p>
                </div>
              )}

              {/* 2. TRANSFER BANK VIEW */}
              {paymentMethod === 'bank' && (
                <div className="space-y-3">
                  {/* Bank Selector List */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {adminPaymentConfig.bankAccounts.map((bank) => (
                      <button
                        type="button"
                        key={bank.id}
                        onClick={() => setSelectedBankId(bank.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                          selectedBankId === bank.id
                            ? 'bg-purple-600 text-white shadow-md'
                            : isDarkMode ? 'bg-stone-900 border border-stone-800 text-stone-300 hover:bg-stone-800' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {bank.bankName.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  {/* Bank Account Details Card */}
                  <div className={`p-4 sm:p-5 rounded-2xl border ${isDarkMode ? 'bg-gradient-to-br from-stone-900 to-stone-950 border-purple-500/30 ring-1 ring-purple-500/20' : 'bg-gradient-to-br from-purple-50/50 to-white border-purple-200 shadow-sm'} space-y-3.5`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-xs shadow-xs"
                          style={{ backgroundColor: selectedBank.logoColor || '#005baa' }}
                        >
                          {selectedBank.bankCode}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-stone-100">{selectedBank.bankName}</div>
                          <div className="text-[11px] text-stone-400">Kode Bank: {selectedBank.bankCode}</div>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Verifikasi Cepat
                      </span>
                    </div>

                    {/* Account Number Box with Salin Button */}
                    <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${isDarkMode ? 'bg-stone-900/90 border-stone-800' : 'bg-white border-stone-200'}`}>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-stone-400">
                          Nomor Rekening Tujuan
                        </div>
                        <div className="text-base sm:text-lg font-mono font-black text-purple-300 tracking-wider">
                          {selectedBank.accountNumber}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyToClipboard(selectedBank.accountNumber.replace(/\D/g, ''), 'Nomor Rekening')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                          copiedField === 'Nomor Rekening'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-purple-600 hover:bg-purple-500 text-white'
                        }`}
                      >
                        {copiedField === 'Nomor Rekening' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Account Holder & Amount */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                        <div className="text-[10px] text-stone-400">Atas Nama (a/n):</div>
                        <div className="font-bold text-stone-200">{selectedBank.accountHolder}</div>
                        {selectedBank.branch && (
                          <div className="text-[10px] text-stone-500">Cabang: {selectedBank.branch}</div>
                        )}
                      </div>

                      <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-200'} flex items-center justify-between`}>
                        <div>
                          <div className="text-[10px] text-stone-400">Nominal Transfer:</div>
                          <div className="font-bold text-emerald-400 text-sm">{formattedPrice}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(currentPrice.toString(), 'Nominal Transfer')}
                          className="text-[11px] text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Salin</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. KARTU DEBIT / KREDIT VIEW */}
              {paymentMethod === 'card' && (
                <div className="space-y-4">
                  {/* Virtual Card Preview */}
                  <div className="relative w-full max-w-sm mx-auto h-44 rounded-2xl p-5 bg-gradient-to-tr from-[#1e1b4b] via-[#312e81] to-[#4338ca] text-white shadow-xl flex flex-col justify-between overflow-hidden border border-indigo-500/30">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <div className="w-7 h-5 rounded bg-amber-400/80 border border-amber-300 flex items-center justify-center">
                          <div className="w-4 h-3 border border-amber-800/40 rounded-xs" />
                        </div>
                        <span className="text-[10px] font-mono text-indigo-200">DEBIT / CREDIT</span>
                      </div>
                      <span className="text-xs font-black tracking-wider text-white">VISA / MC</span>
                    </div>

                    <div className="font-mono text-base tracking-widest font-bold my-auto">
                      {cardNumber || '•••• •••• •••• ••••'}
                    </div>

                    <div className="flex items-center justify-between text-[10px]">
                      <div>
                        <div className="text-indigo-300 uppercase">Cardholder</div>
                        <div className="font-bold font-mono uppercase">{cardHolder || name || 'PEMEGANG KARTU'}</div>
                      </div>
                      <div>
                        <div className="text-indigo-300 uppercase">Expires</div>
                        <div className="font-bold font-mono">{cardExpiry || 'MM/YY'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Card Form Inputs */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                        Nomor Kartu Debit / Kredit (16 Digit)
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => handleCardNumberChange(e.target.value)}
                        placeholder="4532 0000 0000 0000"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                          isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                        } focus:outline-none focus:border-purple-500`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                          Masa Berlaku (MM/YY)
                        </label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => handleExpiryChange(e.target.value)}
                          placeholder="08/29"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                            isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                          } focus:outline-none focus:border-purple-500`}
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                          CVV / CVC (3 Digit)
                        </label>
                        <input
                          type="password"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="•••"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                            isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                          } focus:outline-none focus:border-purple-500`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                        Nama Pemegang Kartu
                      </label>
                      <input
                        type="text"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Nama Sesuai di Kartu"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs border ${
                          isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                        } focus:outline-none focus:border-purple-500`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-stone-400">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{adminPaymentConfig.cardGateway.notes}</span>
                  </div>
                </div>
              )}

              {/* 4. E-WALLET VIEW */}
              {paymentMethod === 'ewallet' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {adminPaymentConfig.eWallets.map((ew) => (
                      <button
                        type="button"
                        key={ew.providerName}
                        onClick={() => setSelectedEWallet(ew.providerName)}
                        className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                          selectedEWallet === ew.providerName
                            ? 'border-teal-500 bg-teal-500/15 text-white ring-1 ring-teal-500'
                            : isDarkMode ? 'bg-stone-900 border-stone-800 text-stone-400' : 'bg-stone-50 border-stone-200 text-stone-700'
                        }`}
                      >
                        <div className="text-xs font-bold">{ew.providerName}</div>
                        <div className="text-[10px] text-stone-500 font-mono mt-0.5">a/n {ew.accountHolder}</div>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Nomor HP Terdaftar {selectedEWallet}
                    </label>
                    <input
                      type="text"
                      value={ewalletPhone}
                      onChange={(e) => setEwalletPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-stone-50 border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>
                </div>
              )}

              {/* Bottom Action Controls */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('plan')}
                  className={`py-3 px-4 rounded-xl border text-xs font-semibold ${
                    isDarkMode ? 'border-stone-700 hover:bg-stone-800 text-stone-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  {currentLang === 'id' ? 'Kembali' : 'Back'}
                </button>

                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={isSubmitting}
                  id="confirm-writer-payment-btn"
                  className="flex-1 py-3 px-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-[#FF7A00] hover:brightness-110 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{currentLang === 'id' ? 'Memverifikasi Pembayaran...' : 'Verifying Payment...'}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{currentLang === 'id' ? `Konfirmasi & Bayar ${formattedPrice}` : `Confirm & Pay ${formattedPrice}`}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS OR PENDING CONFIRMATION & RECEIPT */}
          {step === 'success' && (
            <div className="text-center py-6 space-y-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-lg ${
                paymentMethod === 'card' 
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 shadow-emerald-900/20' 
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30 shadow-amber-900/20'
              }`}>
                {paymentMethod === 'card' ? <ShieldCheck className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">
                  {paymentMethod === 'card' 
                    ? (currentLang === 'id' ? 'Pembayaran Berhasil! Status Penulis Aktif' : 'Payment Successful! Writer Status Active')
                    : (currentLang === 'id' ? 'Menunggu Verifikasi Admin' : 'Pending Admin Verification')}
                </h3>
                <p className="text-xs text-stone-400 max-w-sm mx-auto mt-1 leading-relaxed">
                  {paymentMethod === 'card'
                    ? (currentLang === 'id'
                      ? `Selamat datang ${name}! Pembayaran Anda telah terverifikasi otomatis. Anda sekarang memiliki hak istimewa untuk mempublikasikan artikel dan menyematkan (Pin) postingan karya Anda.`
                      : `Welcome ${name}! Your payment is auto-verified. You now have writer privileges to publish stories and pin your own posts.`)
                    : (currentLang === 'id'
                      ? `Halo ${name}, bukti transaksi Anda telah diteruskan ke Admin. Harap tunggu proses verifikasi manual (1x24 jam). Akun Anda akan segera aktif sebagai Penulis.`
                      : `Hello ${name}, your transaction proof has been forwarded to Admin. Please wait for manual verification (1x24 hours). Your account will be activated soon.`)}
                </p>
              </div>

              {/* Transaction Receipt Card */}
              <div className={`p-4 rounded-2xl border text-left max-w-sm mx-auto space-y-2 text-xs ${isDarkMode ? 'bg-stone-900/70 border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">No. Transaksi</span>
                  <span className="font-mono font-bold text-stone-200">{transactionRef}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">{currentLang === 'id' ? 'Status' : 'Status'}</span>
                  {paymentMethod === 'card' ? (
                    <span className="font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Lunas / Verified
                    </span>
                  ) : (
                    <span className="font-bold text-amber-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Menunggu Pengecekan
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">{currentLang === 'id' ? 'Paket' : 'Plan'}</span>
                  <span className="font-bold text-purple-400">
                    {planPeriod === 'monthly' ? 'Langganan Penulis Bulanan' : 'Langganan Penulis Tahunan'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">{currentLang === 'id' ? 'Total' : 'Total'}</span>
                  <span className="font-semibold text-emerald-400">{formattedPrice}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">{currentLang === 'id' ? 'Metode' : 'Method'}</span>
                  <span className="font-semibold text-stone-300 truncate max-w-[150px] text-right">
                    {paymentMethod === 'qris' ? 'QRIS Instant' : paymentMethod === 'bank' ? `Transfer ${selectedBank.bankName}` : paymentMethod === 'card' ? 'Kartu Debit/Kredit' : `E-Wallet (${selectedEWallet})`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full max-w-sm py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer mx-auto block"
              >
                {currentLang === 'id' ? 'Tutup & Kembali ke Aplikasi' : 'Close & Return to App'}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
