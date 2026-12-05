import React, { useState, useRef } from 'react';
import { useBlog } from '../context/BlogContext';
import { 
  X, 
  Building2, 
  QrCode, 
  CreditCard, 
  Wallet, 
  Save, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Check, 
  AlertCircle, 
  ShieldCheck,
  Edit2,
  Upload,
  Image as ImageIcon,
  ExternalLink
} from 'lucide-react';
import { motion } from 'motion/react';
import { BankAccountItem, QRISConfig, CardGatewayConfig, EWalletConfig } from '../types';

interface AdminPaymentSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminPaymentSettingsModal: React.FC<AdminPaymentSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    adminPaymentConfig,
    updateAdminPaymentConfig,
    resetAdminPaymentConfig,
    readingSettings,
    currentLang,
    userProfile,
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';

  const [activeTab, setActiveTab] = useState<'qris' | 'banks' | 'card' | 'ewallet'>('qris');

  // File input ref for QRIS image upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleQRISFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (PNG/JPG/JPEG/WEBP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        setQrisData((prev) => ({ ...prev, imageUrl: base64 }));
      }
    };
    reader.readAsDataURL(file);
  };
  // Local state initialized with current adminPaymentConfig
  const [qrisData, setQrisData] = useState<QRISConfig>(adminPaymentConfig.qris);
  const [bankAccounts, setBankAccounts] = useState<BankAccountItem[]>(adminPaymentConfig.bankAccounts);
  const [cardGateway, setCardGateway] = useState<CardGatewayConfig>(adminPaymentConfig.cardGateway);
  const [eWallets, setEWallets] = useState<EWalletConfig[]>(adminPaymentConfig.eWallets);

  // New bank form
  const [isAddingBank, setIsAddingBank] = useState(false);
  const [newBank, setNewBank] = useState<Omit<BankAccountItem, 'id'>>({
    bankName: '',
    bankCode: '',
    accountNumber: '',
    accountHolder: '',
    branch: '',
    logoColor: '#6b7280',
    isActive: true,
  });

  // Editing bank id
  const [editingBankId, setEditingBankId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSaveAll = () => {
    updateAdminPaymentConfig({
      qris: qrisData,
      bankAccounts,
      cardGateway,
      eWallets,
    });
    onClose();
  };

  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBank.accountNumber.trim()) return;

    const created: BankAccountItem = {
      ...newBank,
      id: `bank-${Date.now()}`,
    };
    setBankAccounts([...bankAccounts, created]);
    setNewBank({
      bankName: '',
      bankCode: '',
      accountNumber: '',
      accountHolder: '',
      branch: '',
      logoColor: '#6b7280',
      isActive: true,
    });
    setIsAddingBank(false);
  };

  const handleDeleteBank = (id: string) => {
    setBankAccounts(bankAccounts.filter((b) => b.id !== id));
  };

  const handleUpdateBankField = (id: string, field: keyof BankAccountItem, value: any) => {
    setBankAccounts(
      bankAccounts.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className={`w-full max-w-3xl my-auto rounded-3xl overflow-hidden shadow-2xl border ${
          isDarkMode
            ? 'bg-[#18181b] border-stone-800 text-white'
            : 'bg-white border-stone-200 text-stone-900'
        }`}
      >
        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-stone-800/60 bg-gradient-to-r from-purple-900/40 via-stone-900/80 to-transparent relative">
          <button
            onClick={onClose}
            id="close-admin-payment-modal-btn"
            className="absolute top-5 right-5 p-2 rounded-full hover:bg-white/10 text-stone-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{currentLang === 'id' ? 'Admin Payment Configuration' : 'Admin Payment Configuration'}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            {currentLang === 'id' ? 'Kelola Data Rekening & Gateway Pembayaran' : 'Manage Payment Accounts & Gateway'}
          </h2>

          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            {currentLang === 'id'
              ? 'Input dan sesuaikan rekening bank resmi, QRIS merchant, serta kartu debit/kredit yang ditampilkan kepada calon Penulis saat berlangganan.'
              : 'Configure official bank accounts, QRIS merchant details, and card gateway shown to users during subscription checkout.'}
          </p>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('qris')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'qris'
                  ? 'bg-purple-600 text-white shadow-md'
                  : isDarkMode ? 'bg-stone-800/80 text-stone-300 hover:bg-stone-700' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>QRIS Merchant</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('banks')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'banks'
                  ? 'bg-purple-600 text-white shadow-md'
                  : isDarkMode ? 'bg-stone-800/80 text-stone-300 hover:bg-stone-700' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Transfer Bank ({bankAccounts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('card')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'card'
                  ? 'bg-purple-600 text-white shadow-md'
                  : isDarkMode ? 'bg-stone-800/80 text-stone-300 hover:bg-stone-700' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Kartu Debit / Kredit</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ewallet')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'ewallet'
                  ? 'bg-purple-600 text-white shadow-md'
                  : isDarkMode ? 'bg-stone-800/80 text-stone-300 hover:bg-stone-700' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>E-Wallets</span>
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-5">
          {/* TAB 1: QRIS Config */}
          {activeTab === 'qris' && (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-purple-400" />
                    <h3 className="font-bold text-sm">Pengaturan QRIS Merchant Nasional</h3>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={qrisData.isActive}
                      onChange={(e) => setQrisData({ ...qrisData, isActive: e.target.checked })}
                      className="rounded accent-purple-600 w-4 h-4"
                    />
                    <span>Aktifkan QRIS</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Nama Merchant QRIS (Tampil di Scan)
                    </label>
                    <input
                      type="text"
                      value={qrisData.merchantName}
                      onChange={(e) => setQrisData({ ...qrisData, merchantName: e.target.value })}
                      placeholder="PT KuyMase Media Digital"
                      className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Nomor Identifikasi Merchant (NMID)
                    </label>
                    <input
                      type="text"
                      value={qrisData.nmid}
                      onChange={(e) => setQrisData({ ...qrisData, nmid: e.target.value })}
                      placeholder="ID..."
                      className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Lembaga Acquirer / Penyelenggara
                    </label>
                    <input
                      type="text"
                      value={qrisData.acquirerName}
                      onChange={(e) => setQrisData({ ...qrisData, acquirerName: e.target.value })}
                      placeholder="Bank Indonesia / ASPI QRIS Nasional"
                      className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Kota & Kode Pos
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={qrisData.city}
                        onChange={(e) => setQrisData({ ...qrisData, city: e.target.value })}
                        placeholder="Jakarta Pusat"
                        className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                          isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                        } focus:outline-none focus:border-purple-500`}
                      />
                      <input
                        type="text"
                        value={qrisData.postalCode}
                        onChange={(e) => setQrisData({ ...qrisData, postalCode: e.target.value })}
                        placeholder="10110"
                        className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                          isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                        } focus:outline-none focus:border-purple-500`}
                      />
                    </div>
                  </div>
                </div>

                {/* QRIS Image Upload & URL Configuration */}
                <div className={`mt-4 p-4 rounded-xl border ${isDarkMode ? 'bg-stone-950/60 border-stone-800' : 'bg-white border-stone-200'} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-bold">Gambar QRIS Resmi / Barcode Asli</span>
                    </div>
                    {qrisData.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setQrisData((prev) => ({ ...prev, imageUrl: undefined }))}
                        className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus Gambar Kustom</span>
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-stone-400 leading-relaxed">
                    Unggah file gambar QRIS resmi dari bank/merchant Anda (PNG/JPG), atau masukkan URL gambar langsung. Gambar ini akan tampil di layar pembayaran dan bisa langsung diunduh calon penulis untuk di-scan lewat aplikasi perbankan/e-wallet mereka.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                    <div className="space-y-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleQRISFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-2.5 px-3 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{qrisData.imageUrl ? 'Ganti File Gambar QRIS' : 'Pilih File Gambar QRIS (Upload)'}</span>
                      </button>

                      <div className="text-[10px] text-center text-stone-500 font-semibold">ATAU MASUKKAN URL GAMBAR</div>

                      <input
                        type="url"
                        value={qrisData.imageUrl || ''}
                        onChange={(e) => setQrisData({ ...qrisData, imageUrl: e.target.value })}
                        placeholder="https://example.com/qris-kuymase.png"
                        className={`w-full px-3 py-2 rounded-xl text-xs border ${
                          isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                        } focus:outline-none focus:border-purple-500 font-mono`}
                      />
                    </div>

                    {/* QRIS Image Preview */}
                    <div className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center min-h-[140px] ${
                      isDarkMode ? 'bg-stone-900/60 border-stone-800' : 'bg-stone-50 border-stone-200'
                    }`}>
                      {qrisData.imageUrl ? (
                        <div className="relative group max-w-full">
                          <img
                            src={qrisData.imageUrl}
                            alt="QRIS Preview"
                            className="max-h-36 max-w-full object-contain rounded-lg shadow-sm border border-stone-300 bg-white"
                          />
                          <div className="text-[10px] text-emerald-400 font-semibold mt-1 flex items-center justify-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Gambar QRIS Kustom Aktif</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-stone-500 space-y-1">
                          <QrCode className="w-8 h-8 mx-auto text-stone-400 opacity-60" />
                          <div className="text-[11px] font-semibold text-stone-400">Menggunakan Flyer QRIS Standar</div>
                          <div className="text-[10px] text-stone-500">Auto-generate flyer resmi siap scan & download</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                    Catatan / Petunjuk Pembayaran QRIS
                  </label>
                  <textarea
                    rows={2}
                    value={qrisData.notes}
                    onChange={(e) => setQrisData({ ...qrisData, notes: e.target.value })}
                    className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                      isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                    } focus:outline-none focus:border-purple-500`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Transfer Bank Accounts */}
          {activeTab === 'banks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm">Daftar Rekening Bank Resmi</h3>
                  <p className="text-xs text-stone-400">
                    Rekening tujuan transfer manual & virtual account yang diverifikasi otomatis.
                  </p>
                </div>
                {!isAddingBank && (
                  <button
                    type="button"
                    onClick={() => setIsAddingBank(true)}
                    className="py-1.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Rekening</span>
                  </button>
                )}
              </div>

              {/* Add Bank Form */}
              {isAddingBank && (
                <form onSubmit={handleAddBank} className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-stone-900 border-purple-500/30 ring-1 ring-purple-500/20' : 'bg-purple-50/50 border-purple-200'} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                      Tambah Rekening Bank Baru
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingBank(false)}
                      className="text-xs text-stone-400 hover:text-white"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-400 mb-1">Nama Bank</label>
                      <input
                        type="text"
                        required
                        value={newBank.bankName}
                        onChange={(e) => setNewBank({ ...newBank, bankName: e.target.value })}
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border ${
                          isDarkMode ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-400 mb-1">Nomor Rekening</label>
                      <input
                        type="text"
                        required
                        value={newBank.accountNumber}
                        onChange={(e) => setNewBank({ ...newBank, accountNumber: e.target.value })}
                        placeholder="Nomor rekening"
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border ${
                          isDarkMode ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-400 mb-1">Kode Bank</label>
                      <input
                        type="text"
                        value={newBank.bankCode}
                        onChange={(e) => setNewBank({ ...newBank, bankCode: e.target.value })}
                        placeholder="014"
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border ${
                          isDarkMode ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-300'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-400 mb-1">Atas Nama (a/n)</label>
                      <input
                        type="text"
                        required
                        value={newBank.accountHolder}
                        onChange={(e) => setNewBank({ ...newBank, accountHolder: e.target.value })}
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border ${
                          isDarkMode ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-400 mb-1">Kantor Cabang</label>
                      <input
                        type="text"
                        value={newBank.branch}
                        onChange={(e) => setNewBank({ ...newBank, branch: e.target.value })}
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border ${
                          isDarkMode ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-300'
                        }`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Simpan Rekening Baru
                  </button>
                </form>
              )}

              {/* Bank Accounts List */}
              <div className="space-y-2.5">
                {bankAccounts.map((bank) => (
                  <div
                    key={bank.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isDarkMode ? 'bg-stone-900/60 border-stone-800' : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-xs shadow-xs"
                          style={{ backgroundColor: bank.logoColor || '#6366f1' }}
                        >
                          {bank.bankCode || 'BANK'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs">{bank.bankName}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 font-mono">
                              Kode {bank.bankCode}
                            </span>
                          </div>
                          <div className="text-sm font-mono font-bold text-stone-200 mt-0.5">
                            {bank.accountNumber}
                          </div>
                          <div className="text-[11px] text-stone-400">
                            a/n {bank.accountHolder} {bank.branch && `• Cabang ${bank.branch}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingBankId(editingBankId === bank.id ? null : bank.id)}
                          className="p-1.5 rounded-lg hover:bg-stone-800 text-stone-400 hover:text-white transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBank(bank.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-stone-400 hover:text-rose-400 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Edit Form */}
                    {editingBankId === bank.id && (
                      <div className="mt-3 pt-3 border-t border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] text-stone-400 mb-0.5">Nomor Rekening</label>
                          <input
                            type="text"
                            value={bank.accountNumber}
                            onChange={(e) => handleUpdateBankField(bank.id, 'accountNumber', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-stone-400 mb-0.5">Atas Nama (a/n)</label>
                          <input
                            type="text"
                            value={bank.accountHolder}
                            onChange={(e) => handleUpdateBankField(bank.id, 'accountHolder', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-stone-400 mb-0.5">Kantor Cabang</label>
                          <input
                            type="text"
                            value={bank.branch || ''}
                            onChange={(e) => handleUpdateBankField(bank.id, 'branch', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-stone-400 mb-0.5">Kode Bank</label>
                          <input
                            type="text"
                            value={bank.bankCode}
                            onChange={(e) => handleUpdateBankField(bank.id, 'bankCode', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Card Gateway */}
          {activeTab === 'card' && (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-stone-900/50 border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-indigo-400" />
                    <h3 className="font-bold text-sm">Konfigurasi Gateway Kartu Debit / Kredit</h3>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cardGateway.isActive}
                      onChange={(e) => setCardGateway({ ...cardGateway, isActive: e.target.checked })}
                      className="rounded accent-purple-600 w-4 h-4"
                    />
                    <span>Aktifkan Kartu</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Nama Payment Gateway
                    </label>
                    <input
                      type="text"
                      value={cardGateway.gatewayName}
                      onChange={(e) => setCardGateway({ ...cardGateway, gatewayName: e.target.value })}
                      placeholder="KuyMase Secure Payment Gateway"
                      className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Merchant ID Gateway
                    </label>
                    <input
                      type="text"
                      value={cardGateway.merchantId}
                      onChange={(e) => setCardGateway({ ...cardGateway, merchantId: e.target.value })}
                      placeholder="MID..."
                      className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                        isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                      } focus:outline-none focus:border-purple-500`}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer mb-2">
                    <input
                      type="checkbox"
                      checked={cardGateway.is3DSecureEnabled}
                      onChange={(e) => setCardGateway({ ...cardGateway, is3DSecureEnabled: e.target.checked })}
                      className="rounded accent-purple-600 w-4 h-4"
                    />
                    <span>Wajibkan Otentikasi 3D-Secure 2.0 (OTP Bank)</span>
                  </label>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                    Catatan Keamanan Gateway Kartu
                  </label>
                  <textarea
                    rows={2}
                    value={cardGateway.notes}
                    onChange={(e) => setCardGateway({ ...cardGateway, notes: e.target.value })}
                    className={`w-full px-3.5 py-2 rounded-xl text-xs border ${
                      isDarkMode ? 'bg-stone-900 border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                    } focus:outline-none focus:border-purple-500`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: E-Wallets */}
          {activeTab === 'ewallet' && (
            <div className="space-y-4">
              <div className="text-xs text-stone-400">
                Nomor akun resmi e-wallet untuk menerima pembayaran instan via GoPay, OVO, DANA, dan ShopeePay.
              </div>

              <div className="space-y-3">
                {eWallets.map((ew, idx) => (
                  <div
                    key={ew.providerName}
                    className={`p-3.5 rounded-2xl border ${
                      isDarkMode ? 'bg-stone-900/60 border-stone-800' : 'bg-stone-50 border-stone-200'
                    } flex items-center justify-between gap-3`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center font-bold text-xs">
                        {ew.providerName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-xs">{ew.providerName}</div>
                        <div className="text-[11px] text-stone-400">a/n {ew.accountHolder}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ew.phoneNumber}
                        onChange={(e) => {
                          const updated = [...eWallets];
                          updated[idx] = { ...updated[idx], phoneNumber: e.target.value };
                          setEWallets(updated);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs font-mono w-36 sm:w-44 text-right"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-stone-800 flex items-center justify-between gap-3 bg-stone-900/40">
          <button
            type="button"
            onClick={resetAdminPaymentConfig}
            className="py-2.5 px-3.5 rounded-xl border border-stone-700 hover:bg-stone-800 text-stone-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset ke Default</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl border border-stone-700 hover:bg-stone-800 text-stone-300 text-xs font-semibold cursor-pointer"
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              id="save-admin-payment-config-btn"
              className="py-2.5 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
