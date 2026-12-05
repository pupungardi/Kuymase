import React from 'react';
import { useBlog } from '../context/BlogContext';
import { FileQuestion, ArrowLeft, Home, BookOpen } from 'lucide-react';
import { t } from '../utils/translations';

interface ArticleNotFoundProps {
  requestedId?: string | null;
}

export const ArticleNotFound: React.FC<ArticleNotFoundProps> = ({ requestedId }) => {
  const { navigateToFeed, readingSettings, currentLang } = useBlog();
  const isDark = readingSettings.theme === 'dark';
  const isSepia = readingSettings.theme === 'sepia';

  return (
    <div
      id="article-not-found-container"
      className={`min-h-[75vh] flex items-center justify-center px-4 py-16 transition-colors duration-200 ${
        isDark 
          ? 'bg-[#121214] text-[#F4F4F6]' 
          : isSepia 
            ? 'bg-[#fbf7ee] text-[#433422]' 
            : 'bg-[#F8F9FA] text-stone-900'
      }`}
    >
      <div
        className={`max-w-md w-full p-8 sm:p-10 rounded-3xl border text-center space-y-6 shadow-xl ${
          isDark
            ? 'bg-[#1C1C20] border-[#2C2C2E]'
            : isSepia
              ? 'bg-[#f4ecdf] border-[#dfd5c4]'
              : 'bg-white border-stone-200'
        }`}
      >
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#FF7A00]/15 text-[#FF7A00] flex items-center justify-center mx-auto shadow-xs">
          <FileQuestion className="w-8 h-8 sm:w-10 sm:h-10" />
        </div>

        <div className="space-y-2.5">
          <h2 className="text-2xl sm:text-3xl font-serif-reading font-bold tracking-tight">
            {currentLang === 'id' ? 'Artikel Tidak Ditemukan' : 'Article Not Found'}
          </h2>
          <p className={`text-sm sm:text-base leading-relaxed ${
            isDark ? 'text-[#8E8E93]' : isSepia ? 'text-[#7a6b5e]' : 'text-stone-600'
          }`}>
            {currentLang === 'id'
              ? 'Artikel yang Anda cari tidak tersedia, tautan salah, atau mungkin telah dipindahkan oleh penulis.'
              : 'The article you are looking for is not available, the link may be broken, or it might have been removed by the author.'}
          </p>
          {requestedId && (
            <div className="pt-2">
              <span className={`inline-block px-3 py-1 rounded-lg text-xs font-mono font-medium ${
                isDark ? 'bg-[#2C2C2E] text-stone-400' : 'bg-stone-100 text-stone-600'
              }`}>
                ID: {requestedId}
              </span>
            </div>
          )}
        </div>

        <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => navigateToFeed()}
            id="not-found-back-home-btn"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-[#FF7A00] hover:bg-[#ff8a1a] text-white rounded-full font-bold text-sm transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{currentLang === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
