import React, { useState } from 'react';
import { useBlog } from '../context/BlogContext';
import { ArticleCard } from './ArticleCard';
import { 
  Bookmark, 
  Trash2, 
  BookOpen, 
  ArrowLeft, 
  Compass,
  Search,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';

export const BookmarkView: React.FC = () => {
  const { 
    articles, 
    bookmarks, 
    readingSettings,
    navigateToFeed,
    toggleBookmark,
    currentLang
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  // Filtered bookmarked articles
  const allSavedArticles = articles.filter((a) => bookmarks.includes(a.id));
  
  // Get unique categories from bookmarks
  const categories = ['all', ...Array.from(new Set(allSavedArticles.map(a => a.category)))];

  const filteredArticles = allSavedArticles.filter(art => {
    const matchCat = filterCategory === 'all' || art.category === filterCategory;
    const matchSearch = searchFilter.trim() === '' || 
      art.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      art.summary.toLowerCase().includes(searchFilter.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleClearAllBookmarks = () => {
    // Remove all bookmarks
    bookmarks.forEach(id => toggleBookmark(id));
    setConfirmClear(false);
  };

  return (
    <div className={`pt-4 sm:pt-6 pb-20 ${isDarkMode ? 'bg-[#121214]' : 'bg-[#F8F9FA]'}`}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8">
        
        {/* Top Header & Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-800/40">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 bg-[#FF7A00]/15 text-[#FF7A00] rounded-lg">
                <Bookmark className="w-5 h-5 fill-current" />
              </div>
              <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${
                isDarkMode ? 'text-white' : 'text-stone-900'
              }`}>
                {currentLang === 'id' ? 'Bookmark Saya' : 'My Bookmarks'}
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-[#FF7A00] text-white rounded-full ml-1">
                {allSavedArticles.length}
              </span>
            </div>
            <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
              {currentLang === 'id'
                ? 'Koleksi cerita dan artikel favorit yang Anda simpan untuk dibaca kembali.'
                : 'Collection of your favorite stories and articles saved for reading later.'}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {allSavedArticles.length > 0 && (
              confirmClear ? (
                <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 p-1 rounded-xl">
                  <span className="text-xs text-red-400 font-medium px-2">
                    {currentLang === 'id' ? 'Hapus semua?' : 'Delete all?'}
                  </span>
                  <button
                    onClick={handleClearAllBookmarks}
                    className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors"
                  >
                    {currentLang === 'id' ? 'Ya' : 'Yes'}
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1 bg-stone-700 hover:bg-stone-600 text-white text-xs rounded-lg transition-colors"
                  >
                    {currentLang === 'id' ? 'Batal' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClear(true)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                    isDarkMode 
                      ? 'border-stone-800 text-stone-400 hover:text-red-400 hover:border-red-900/50 hover:bg-red-500/5' 
                      : 'border-stone-200 text-stone-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{currentLang === 'id' ? 'Kosongkan' : 'Clear All'}</span>
                </button>
              )
            )}
            
            <button
              onClick={() => navigateToFeed()}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all ${
                isDarkMode 
                  ? 'border-[#2C2C2E] bg-[#1C1C20] text-stone-300 hover:text-white hover:bg-[#26262A]' 
                  : 'border-stone-200 bg-white text-stone-700 hover:text-stone-900 shadow-xs'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#FF7A00]" />
              <span>{currentLang === 'id' ? 'Jelajah' : 'Explore'}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar if bookmarks exist */}
        {allSavedArticles.length > 0 && (
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Categories filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full capitalize whitespace-nowrap transition-all ${
                    filterCategory === cat
                      ? 'bg-[#FF7A00] text-white shadow-xs'
                      : isDarkMode
                        ? 'bg-[#1C1C20] text-stone-400 hover:text-white border border-[#2C2C2E]'
                        : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {cat === 'all' ? (currentLang === 'id' ? 'Semua Kategori' : 'All Categories') : cat}
                </button>
              ))}
            </div>

            {/* Quick search input */}
            <div className="relative w-full sm:w-64">
              <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                isDarkMode ? 'text-stone-500' : 'text-stone-400'
              }`} />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={currentLang === 'id' ? "Cari dalam bookmark..." : "Search in bookmarks..."}
                className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#FF7A00] transition-all ${
                  isDarkMode
                    ? 'bg-[#1C1C20] border-[#2C2C2E] text-white placeholder-stone-600'
                    : 'bg-white border-stone-200 text-stone-900 placeholder-stone-400'
                }`}
              />
            </div>
          </div>
        )}

        {/* Articles Grid or Empty State */}
        <div className="mt-6">
          {allSavedArticles.length === 0 ? (
            <div className={`text-center py-20 px-6 rounded-3xl border flex flex-col items-center justify-center ${
              isDarkMode ? 'bg-[#18181B] border-[#27272A]' : 'bg-white border-stone-200'
            }`}>
              <div className="w-16 h-16 bg-[#FF7A00]/10 text-[#FF7A00] rounded-2xl flex items-center justify-center mb-4">
                <Bookmark className="w-8 h-8 opacity-80" />
              </div>
              <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-stone-900'}`}>
                {currentLang === 'id' ? 'Belum ada bookmark tersimpan' : 'No saved bookmarks yet'}
              </h3>
              <p className={`text-xs max-w-sm mx-auto mt-1.5 mb-6 ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
                {currentLang === 'id' 
                  ? 'Jelajahi berbagai artikel menarik di KuyMase dan simpan cerita yang ingin Anda baca lagi dengan menekan tombol bookmark.'
                  : 'Explore interesting articles on KuyMase and save stories you want to re-read by tapping the bookmark button.'}
              </p>
              <button
                onClick={() => navigateToFeed()}
                className="px-6 py-2.5 bg-[#FF7A00] hover:bg-[#ff8a1a] text-white text-xs font-bold rounded-xl transition-all shadow-md"
              >
                {currentLang === 'id' ? 'Jelajahi Cerita Sekarang' : 'Explore Stories Now'}
              </button>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className={`text-center py-16 px-6 rounded-2xl border ${
              isDarkMode ? 'bg-[#18181B] border-[#27272A]' : 'bg-white border-stone-200'
            }`}>
              <p className={`text-xs ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                {currentLang === 'id'
                  ? `Tidak ada bookmark yang cocok dengan filter atau kata kunci "${searchFilter}".`
                  : `No bookmarks matching filter or keyword "${searchFilter}".`}
              </p>
              <button
                onClick={() => { setFilterCategory('all'); setSearchFilter(''); }}
                className="mt-3 text-xs font-bold text-[#FF7A00] hover:underline"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {filteredArticles.map((article) => (
                <div key={article.id} className="relative">
                  <ArticleCard article={article} variant="standard" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
