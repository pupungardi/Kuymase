import React, { useState, useRef } from 'react';
import { useBlog } from '../context/BlogContext';
import { 
  X, 
  Languages, 
  Bookmark, 
  Home, 
  Search, 
  User, 
  PenSquare, 
  Check, 
  Compass, 
  BookOpen, 
  ChevronRight,
  Code,
  Palette,
  Cpu,
  LayoutGrid,
  Leaf,
  Utensils
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { t } from '../utils/translations';

export const Header: React.FC = () => {
  const { 
    activeView, 
    navigateToFeed, 
    openEditor, 
    openProfile, 
    openMenu,
    bookmarks, 
    readingSettings, 
    searchQuery, 
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    showToast,
    openBookmark,
    currentLang,
    setCurrentLang
  } = useBlog();

  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDarkMode = readingSettings.theme === 'dark';

  const handleSelectLanguage = (lang: 'id' | 'en') => {
    setCurrentLang(lang);
    setIsLangDropdownOpen(false);
    showToast(lang === 'id' ? 'Bahasa Indonesia aktif' : 'English language active', 'success');
  };

  const handleOpenSearch = () => {
    setIsSearchModalOpen(true);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  // Categories list
  const categories = [
    { id: 'all', name: t(currentLang, 'allStories'), icon: Compass, color: 'text-[#FF7A00]' },
    { id: 'design', name: t(currentLang, 'designCraft'), icon: Palette, color: 'text-[#7B78E5]' },
    { id: 'technology', name: t(currentLang, 'engineeringWeb'), icon: Code, color: 'text-sky-400' },
    { id: 'ai', name: t(currentLang, 'aiFuture'), icon: Cpu, color: 'text-purple-400' },
    { id: 'productivity', name: t(currentLang, 'productivity'), icon: BookOpen, color: 'text-emerald-400' },
  ];

  return (
    <>
      {/* ======================================================== */}
      {/* 1. TOP NAVBAR (KUYMASE SIGNATURE DARK SLATE) */}
      {/* ======================================================== */}
      {activeView !== 'menu' && (
        <header 
          id="kuymase-navbar" 
          className={`sticky top-0 z-40 border-b shadow-sm select-none transition-colors duration-200 ${
            isDarkMode 
              ? 'bg-[#1C1C1E] border-[#2C2C2E] text-white' 
              : 'bg-white border-stone-200 text-stone-900'
          }`}
        >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            
            {/* Left Side: KuyMase.com Logo */}
            <div className="flex items-center gap-2.5 sm:gap-4">
              {/* KuyMase.com Brand Logo */}
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  navigateToFeed('all');
                }}
                id="kuymase-brand-logo-btn"
                className="flex items-baseline group focus:outline-none tracking-tight"
              >
                <span className="text-2xl sm:text-[25px] font-bold text-[#7B78E5] group-hover:brightness-110 transition-all font-sans">
                  Kuy
                </span>
                <span className="text-2xl sm:text-[25px] font-bold">
                  <span className="text-[#FF7A00] font-black">M</span>
                  <span className="text-[#7B78E5] group-hover:brightness-110 transition-all">ase</span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-[#FF7A00] tracking-tight ml-0.5 relative -top-2">
                  .com
                </span>
              </button>

              {/* Desktop Category Quick Links */}
              <nav className="hidden lg:flex items-center gap-1.5 ml-6">
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    navigateToFeed('all');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    activeView === 'feed' && selectedCategory === 'all'
                      ? 'bg-[#FF7A00] text-white shadow-xs'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t(currentLang, 'allStories')}
                </button>
                <button
                  onClick={() => {
                    setSelectedCategory('design');
                    navigateToFeed('design');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    activeView === 'feed' && selectedCategory === 'design'
                      ? 'bg-[#7B78E5] text-white shadow-xs'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t(currentLang, 'designCraft')}
                </button>
                <button
                  onClick={() => {
                    setSelectedCategory('technology');
                    navigateToFeed('technology');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    activeView === 'feed' && selectedCategory === 'technology'
                      ? 'bg-[#7B78E5] text-white shadow-xs'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t(currentLang, 'engineeringWeb')}
                </button>
                <button
                  onClick={() => {
                    setSelectedCategory('ai');
                    navigateToFeed('ai');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    activeView === 'feed' && selectedCategory === 'ai'
                      ? 'bg-[#7B78E5] text-white shadow-xs'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t(currentLang, 'aiFuture')}
                </button>
              </nav>

            </div>

            {/* Right Side: Search, Dark Mode, Language, Bookmark, Write */}
            <div className="flex items-center gap-1 sm:gap-2">
              
              {/* Search Button */}
              <button
                onClick={handleOpenSearch}
                id="kuymase-top-search-btn"
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode 
                    ? 'text-[#D1D1D6] hover:text-white hover:bg-white/10' 
                    : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
                }`}
                aria-label="Cari Artikel"
                title="Cari Artikel"
              >
                <Search className="w-5 h-5" strokeWidth={1.75} />
              </button>

              {/* Language / Translation Switcher */}
              <div className="relative">
                <button
                  onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                  id="kuymase-top-language-btn"
                  className={`p-2 rounded-lg transition-colors flex items-center gap-1 ${
                    isDarkMode 
                      ? 'text-[#D1D1D6] hover:text-white hover:bg-white/10' 
                      : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                  aria-label="Ganti Bahasa"
                  title="Ganti Bahasa"
                >
                  <Languages className="w-5 h-5" strokeWidth={1.75} />
                  <span className="text-[10px] font-bold uppercase text-[#FF7A00] hidden sm:inline-block">
                    {currentLang}
                  </span>
                </button>

                {/* Language Dropdown Menu */}
                {isLangDropdownOpen && (
                  <div 
                    id="kuymase-lang-dropdown"
                    className={`absolute right-0 mt-2 w-48 border rounded-xl shadow-2xl py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100 ${
                      isDarkMode 
                        ? 'bg-[#232326] border-[#333338]' 
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    <div className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider border-b ${
                      isDarkMode ? 'text-[#8E8E93] border-[#333338]' : 'text-stone-500 border-stone-200'
                    }`}>
                      {currentLang === 'id' ? 'Bahasa' : 'Language'}
                    </div>
                    <button
                      onClick={() => handleSelectLanguage('id')}
                      className={`w-full flex items-center justify-between px-3 py-2 transition-colors text-left ${
                        isDarkMode 
                          ? 'text-[#E4E4E7] hover:text-white hover:bg-white/10' 
                          : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>🇮🇩</span>
                        <span>Bahasa Indonesia</span>
                      </span>
                      {currentLang === 'id' && <Check className="w-4 h-4 text-[#FF7A00]" strokeWidth={2.5} />}
                    </button>
                    <button
                      onClick={() => handleSelectLanguage('en')}
                      className={`w-full flex items-center justify-between px-3 py-2 transition-colors text-left ${
                        isDarkMode 
                          ? 'text-[#E4E4E7] hover:text-white hover:bg-white/10' 
                          : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>🇬🇧</span>
                        <span>English</span>
                      </span>
                      {currentLang === 'en' && <Check className="w-4 h-4 text-[#FF7A00]" strokeWidth={2.5} />}
                    </button>
                  </div>
                )}
              </div>

              {/* Write Story Button */}
              <button
                onClick={() => openEditor()}
                id="kuymase-top-write-btn"
                className="hidden sm:flex items-center gap-1.5 ml-1 px-3.5 py-1.5 bg-[#FF7A00] hover:bg-[#ff8a1a] active:scale-95 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
              >
                <PenSquare className="w-3.5 h-3.5" />
                <span>{t(currentLang, 'write')}</span>
              </button>

            </div>

          </div>
        </div>
      </header>
      )}

      {/* ======================================================== */}
      {/* 2. BOTTOM NAVBAR (MATCHING SCREENSHOT WITH PRECISION) */}
      {/* ======================================================== */}
      <nav 
        id="kuymase-bottom-navbar" 
        className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-lg border-t shadow-2xl py-1 px-3 select-none transition-colors duration-200 ${
          isDarkMode 
            ? 'bg-[#1C1C1E]/95 border-[#2C2C2E]' 
            : 'bg-white/95 border-stone-200'
        }`}
      >
        <div className="max-w-md mx-auto grid grid-cols-5 gap-1 text-center">
          
          {/* 1. Home */}
          <button
            onClick={() => {
              setSelectedCategory('all');
              navigateToFeed('all');
            }}
            id="bottom-nav-home"
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activeView === 'feed'
                ? 'text-[#FF7A00] font-semibold'
                : isDarkMode ? 'text-[#8E8E93] hover:text-[#D1D1D6]' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <Home className="w-5 h-5 mb-0.5" strokeWidth={1.8} />
            <span className="text-[10px] tracking-tight">{t(currentLang, 'home')}</span>
          </button>

          {/* 2. Search */}
          <button
            onClick={handleOpenSearch}
            id="bottom-nav-search"
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              isSearchModalOpen
                ? 'text-[#FF7A00] font-semibold'
                : isDarkMode ? 'text-[#8E8E93] hover:text-[#D1D1D6]' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <Search className="w-5 h-5 mb-0.5" strokeWidth={1.8} />
            <span className="text-[10px] tracking-tight">{t(currentLang, 'search')}</span>
          </button>

          {/* 3. Menu (Grid 4-dots) */}
          <button
            onClick={() => openMenu()}
            id="bottom-nav-menu"
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activeView === 'menu'
                ? 'text-[#7B78E5] font-semibold'
                : isDarkMode ? 'text-[#8E8E93] hover:text-[#D1D1D6]' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-5 h-5 mb-0.5" strokeWidth={1.8} />
            <span className="text-[10px] tracking-tight">{t(currentLang, 'menu')}</span>
          </button>

          {/* 4. Bookmark */}
          <button
            onClick={() => openBookmark()}
            id="bottom-nav-bookmark"
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all relative ${
              activeView === 'bookmark'
                ? 'text-[#FF7A00] font-semibold'
                : isDarkMode ? 'text-[#8E8E93] hover:text-[#D1D1D6]' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <div className="relative">
              <Bookmark className="w-5 h-5 mb-0.5" strokeWidth={1.8} />
              {bookmarks.length > 0 && (
                <span className="absolute -top-1 -right-2 min-w-3.5 h-3.5 px-0.5 flex items-center justify-center text-[8px] font-bold bg-[#FF7A00] text-white rounded-full">
                  {bookmarks.length}
                </span>
              )}
            </div>
            <span className="text-[10px] tracking-tight">{t(currentLang, 'bookmark')}</span>
          </button>

          {/* 5. Profile / Library */}
          <button
            onClick={() => openProfile()}
            id="bottom-nav-profile"
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
              activeView === 'profile' || activeView === 'edit-profile'
                ? 'text-[#FF7A00] font-semibold'
                : isDarkMode ? 'text-[#8E8E93] hover:text-[#D1D1D6]' : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <User className="w-5 h-5 mb-0.5" strokeWidth={1.8} />
            <span className="text-[10px] tracking-tight">{t(currentLang, 'library')}</span>
          </button>

        </div>
      </nav>

      {/* ======================================================== */}
      {/* 3. SEARCH MODAL OVERLAY */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isSearchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSearchModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              className="relative w-full max-w-lg bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl shadow-2xl overflow-hidden z-50 text-white"
            >
              {/* Search Bar */}
              <div className="p-4 border-b border-[#2C2C2E] flex items-center gap-3">
                <Search className="w-5 h-5 text-[#7B78E5]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (activeView !== 'feed') navigateToFeed();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setIsSearchModalOpen(false);
                      navigateToFeed();
                    }
                  }}
                  placeholder={currentLang === 'id' ? "Ketik kata kunci, judul artikel, atau topik..." : "Type keywords, article title, or topic..."}
                  className="flex-1 bg-transparent text-white placeholder-[#8E8E93] text-sm focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-[#8E8E93] hover:text-white rounded-full hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setIsSearchModalOpen(false)}
                  className="text-xs font-semibold px-2.5 py-1 bg-white/10 hover:bg-white/20 text-[#D1D1D6] rounded-lg"
                >
                  {t(currentLang, 'close')}
                </button>
              </div>

              {/* Quick Tags / Suggestions */}
              <div className="p-4 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8E8E93]">
                  {currentLang === 'id' ? 'Topik Populer' : 'Popular Topics'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {['AI', 'Design', 'Typography', 'Engineering', 'Architecture', 'Tutorial'].map((tag) => (
                    <button
                      key={tag}
                      onClick={() => {
                        setSearchQuery(tag);
                        navigateToFeed();
                        setIsSearchModalOpen(false);
                      }}
                      className="px-3 py-1 bg-[#26262A] hover:bg-[#FF7A00] text-[#D1D1D6] hover:text-white text-xs font-medium rounded-full transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
