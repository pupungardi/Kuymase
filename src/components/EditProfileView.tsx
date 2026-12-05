import React, { useState, useRef } from 'react';
import { useBlog } from '../context/BlogContext';
import { 
  ArrowLeft, 
  Camera, 
  User, 
  Briefcase, 
  Mail, 
  Loader2, 
  Check, 
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { motion } from 'motion/react';
import { DEFAULT_AVATAR } from '../utils/placeholder';

export const EditProfileView: React.FC = () => {
  const { openProfile, userProfile, updateUserProfile, showToast, readingSettings } = useBlog();
  const isDarkMode = readingSettings.theme === 'dark';

  // Form states
  const [name, setName] = useState(userProfile.name || '');
  const [role, setRole] = useState(userProfile.role || '');
  const [email, setEmail] = useState(userProfile.email || '');
  const [avatar, setAvatar] = useState(userProfile.avatar || DEFAULT_AVATAR);
  
  const [isSaving, setIsSaving] = useState(false);
  const [touched, setTouched] = useState<{ name?: boolean; email?: boolean }>({});
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Email format validation
  const isEmailValid = (val: string) => {
    if (!val.trim()) return true; // Optional
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  };

  const nameError = !name.trim() ? 'Nama tidak boleh kosong' : name.length > 40 ? 'Maksimal 40 karakter' : '';
  const emailError = !isEmailValid(email) ? 'Format email tidak valid' : '';

  // Check if anything has changed
  const hasChanges = 
    name.trim() !== (userProfile.name || '').trim() ||
    role.trim() !== (userProfile.role || '').trim() ||
    email.trim() !== (userProfile.email || '').trim() ||
    avatar !== userProfile.avatar;

  const canSave = hasChanges && !nameError && !emailError && !isSaving;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Harap pilih file gambar (JPG, PNG, WebP)', 'error');
      return;
    }

    // Limit size to ~5MB
    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setAvatar(result);
        showToast('Foto profil dipilih', 'info');
      }
    };
    reader.onerror = () => {
      showToast('Gagal memuat gambar', 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true });

    if (!name.trim()) {
      showToast('Nama wajib diisi', 'error');
      return;
    }

    if (emailError) {
      showToast('Periksa kembali format email', 'error');
      return;
    }

    if (!canSave) return;

    setIsSaving(true);

    // Brief simulation for smooth UX
    setTimeout(() => {
      updateUserProfile({
        name: name.trim(),
        role: role.trim(),
        email: email.trim(),
        avatar,
      });

      setIsSaving(false);
      showToast('Profil berhasil diperbarui', 'success');
      openProfile();
    }, 450);
  };

  const handleCancel = () => {
    openProfile();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className={`${isDarkMode ? 'bg-[#121214] text-white' : 'bg-[#F8F9FA] text-stone-900'} pt-4 px-4 pb-20 max-w-2xl mx-auto`}
    >
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button 
            type="button"
            onClick={handleCancel}
            className={`p-2 -ml-2 rounded-full ${isDarkMode ? 'hover:bg-stone-800 text-stone-300' : 'hover:bg-stone-200 text-stone-700'} transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500`}
            aria-label="Kembali ke Profil"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold">Edit Profile</h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Avatar Section */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-purple-500 shadow-lg shadow-purple-500/20 bg-stone-800 flex-shrink-0">
              <img 
                src={avatar} 
                alt="Avatar Preview" 
                className="w-full h-full object-cover" 
              />
            </div>
            
            {/* Quick Camera overlay button on avatar */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 p-2 rounded-full bg-purple-600 text-white shadow-md hover:bg-purple-500 active:scale-95 transition-all border-2 border-[#121214] cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-400"
              title="Ganti Foto"
              aria-label="Ganti Foto"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <input 
            ref={fileInputRef}
            type="file" 
            accept="image/*" 
            onChange={handleAvatarChange}
            className="hidden" 
          />

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs font-semibold text-purple-400 hover:text-purple-300 py-1.5 px-3 rounded-lg hover:bg-purple-500/10 transition-colors flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500/40"
            >
              <Camera className="w-3.5 h-3.5" />
              Ganti Foto
            </button>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">Format JPG, PNG, atau WebP (Maks. 5MB)</p>
        </div>

        {/* Form Fields Card */}
        <div className={`p-5 rounded-2xl ${isDarkMode ? 'bg-[#1c1c1f] border border-stone-800/80' : 'bg-white border border-stone-200 shadow-xs'} space-y-5`}>
          {/* 1. Nama Input */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="profile-name" className="text-xs font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-purple-400" />
                Nama <span className="text-purple-400">*</span>
              </label>
              <span className={`text-[11px] ${name.length > 40 ? 'text-rose-400 font-bold' : 'text-stone-500'}`}>
                {name.length}/40
              </span>
            </div>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={40}
              value={name}
              onBlur={() => setTouched(prev => ({ ...prev, name: true }))}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nama Anda"
              className={`w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 ${
                isDarkMode 
                  ? 'bg-[#252529] text-white border-stone-700 placeholder-stone-500' 
                  : 'bg-stone-50 text-stone-900 border-stone-200 placeholder-stone-400'
              } border ${
                touched.name && nameError 
                  ? 'border-rose-500 focus:ring-rose-500/40' 
                  : 'focus:ring-purple-500/40 focus:border-purple-500'
              }`}
            />
            {touched.name && nameError && (
              <p className="text-xs text-rose-400 mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {nameError}
              </p>
            )}
          </div>

          {/* 2. Role / Bio Input */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="profile-role" className="text-xs font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#FF7A00]" />
                Role / Bio
              </label>
              <span className={`text-[11px] ${role.length > 60 ? 'text-rose-400 font-bold' : 'text-stone-500'}`}>
                {role.length}/60
              </span>
            </div>
            <input
              id="profile-role"
              type="text"
              maxLength={60}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Storyteller & Designer"
              className={`w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 ${
                isDarkMode 
                  ? 'bg-[#252529] text-white border-stone-700 placeholder-stone-500' 
                  : 'bg-stone-50 text-stone-900 border-stone-200 placeholder-stone-400'
              } border focus:ring-purple-500/40 focus:border-purple-500`}
            />
            <p className="text-[11px] text-stone-500 mt-1">Deskripsi singkat peran atau bidang keahlian Anda</p>
          </div>

          {/* 3. Email Input */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="profile-email" className="text-xs font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-purple-400" />
                Email
              </label>
              <span className="text-[11px] text-stone-500">Opsional</span>
            </div>
            <input
              id="profile-email"
              type="email"
              value={email}
              onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. nama@email.com"
              className={`w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 ${
                isDarkMode 
                  ? 'bg-[#252529] text-white border-stone-700 placeholder-stone-500' 
                  : 'bg-stone-50 text-stone-900 border-stone-200 placeholder-stone-400'
              } border ${
                touched.email && emailError 
                  ? 'border-rose-500 focus:ring-rose-500/40' 
                  : 'focus:ring-purple-500/40 focus:border-purple-500'
              }`}
            />
            {touched.email && emailError ? (
              <p className="text-xs text-rose-400 mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {emailError}
              </p>
            ) : (
              <p className="text-[11px] text-stone-500 mt-1">Digunakan untuk notifikasi akun dan korespondensi</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          <button
            type="submit"
            disabled={!canSave}
            className="w-full py-3.5 px-6 rounded-xl font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-lg shadow-purple-600/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan Perubahan...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCancel}
            disabled={isSaving}
            className={`w-full py-3 px-6 rounded-xl font-medium ${
              isDarkMode 
                ? 'text-stone-400 hover:text-white hover:bg-[#1c1c1f]' 
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
            } transition-colors text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-stone-500`}
          >
            Batal
          </button>
        </div>
      </form>
    </motion.div>
  );
};
