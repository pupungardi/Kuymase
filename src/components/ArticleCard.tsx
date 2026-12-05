import React from 'react';
import { Article } from '../types';
import { useBlog } from '../context/BlogContext';
import { getLocalizedArticle, t } from '../utils/translations';
import { 
  Bookmark,
  BookmarkPlus, 
  Clock, 
  Heart, 
  Sparkles, 
  MessageSquare,
  ArrowUpRight,
  CircleDot,
  BadgeCheck,
  Share2,
  Pin
} from 'lucide-react';

interface ArticleCardProps {
  article: Article;
  variant?: 'featured' | 'standard' | 'list';
}

export const ArticleCard: React.FC<ArticleCardProps> = ({ article: rawArticle, variant = 'standard' }) => {
  const { 
    readArticle, 
    toggleBookmark, 
    isBookmarked, 
    togglePinArticle,
    isPinnedArticle,
    viewAuthor,
    readingSettings,
    currentLang,
    handleShareArticle
  } = useBlog();

  const article = getLocalizedArticle(rawArticle, currentLang);
  const isDarkMode = readingSettings.theme === 'dark';
  const bookmarked = isBookmarked(article.id);
  const pinned = isPinnedArticle(article.id) || !!rawArticle.isPinned;

  // Format date
  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const locale = currentLang === 'id' ? 'id-ID' : 'en-US';
      return date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return currentLang === 'id' ? 'Baru saja' : 'Just now';
    }
  };

  // --- 1. Featured Hero Variant ---
  if (variant === 'featured') {
    return (
      <article
        id={`featured-article-${article.id}`}
        className={`group relative rounded-2xl overflow-hidden border transition-all duration-300 mb-8 ${
          isDarkMode 
            ? 'bg-[#1C1C20] border-[#2C2C2E] hover:border-[#3D3D44] shadow-md' 
            : 'bg-white border-stone-200 hover:border-stone-300 shadow-xs hover:shadow-md'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          
          {/* Featured Content Left */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between order-2 lg:order-1">
            <div className="space-y-4">
              
              {/* Category & Badges */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#FF7A00]/15 text-[#FF7A00]">
                  {article.category}
                </span>
                {pinned && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#8B5CF6] text-white shadow-sm">
                    <Pin className="w-3 h-3 fill-current rotate-45" />
                    <span>{currentLang === 'id' ? 'Disematkan' : 'Pinned'}</span>
                  </span>
                )}
                {article.isFeatured && !pinned && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#7B78E5] text-white">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    {t(currentLang, 'featuredStory')}
                  </span>
                )}
                <span className={`flex items-center gap-1 text-xs font-medium ${
                  isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'
                }`}>
                  <Clock className="w-3.5 h-3.5" />
                  {article.readTimeMinutes} {t(currentLang, 'minRead')}
                </span>
              </div>

              {/* Title */}
              <h2
                onClick={() => readArticle(article)}
                className={`text-2xl sm:text-3xl font-bold tracking-tight group-hover:text-[#FF7A00] transition-colors cursor-pointer leading-tight ${
                  isDarkMode ? 'text-white' : 'text-stone-900'
                }`}
              >
                {article.title}
              </h2>

              {/* Subtitle */}
              <p className={`text-sm sm:text-base leading-relaxed line-clamp-3 ${
                isDarkMode ? 'text-[#A1A1AA]' : 'text-stone-600'
              }`}>
                {article.subtitle || article.summary}
              </p>
            </div>

            {/* Author & Footer Actions */}
            <div className={`pt-6 mt-6 border-t flex items-center justify-between gap-4 ${
              isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-100'
            }`}>
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  viewAuthor(article.author);
                }}
                className="flex items-center gap-3 cursor-pointer group/author"
              >
                <img
                  src={article.author.avatar}
                  alt={article.author.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-[#2C2C2E] group-hover/author:ring-[#FF7A00] transition-all"
                />
                <div>
                  <h4 className={`text-sm font-semibold group-hover/author:text-[#FF7A00] transition-colors ${
                    isDarkMode ? 'text-white' : 'text-stone-900'
                  }`}>
                    {article.author.name}
                  </h4>
                  <p className={`text-xs ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
                    {formatDate(article.publishedAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Pin Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePinArticle(article.id);
                  }}
                  className={`p-2 rounded-full transition-all cursor-pointer ${
                    pinned 
                      ? 'text-[#8B5CF6] bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25' 
                      : isDarkMode 
                        ? 'text-[#8E8E93] hover:text-white hover:bg-white/10' 
                        : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                  }`}
                  aria-label={pinned ? (currentLang === 'id' ? 'Lepas Sematan' : 'Unpin') : (currentLang === 'id' ? 'Sematkan Postingan' : 'Pin Post')}
                  title={pinned ? (currentLang === 'id' ? 'Lepas Sematan' : 'Unpin') : (currentLang === 'id' ? 'Sematkan Postingan' : 'Pin Post')}
                >
                  <Pin className={`w-5 h-5 ${pinned ? 'fill-current rotate-45' : ''}`} />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShareArticle(article);
                  }}
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    isDarkMode 
                      ? 'text-[#8E8E93] hover:text-white hover:bg-white/10' 
                      : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                  }`}
                  aria-label="Share"
                  title={currentLang === 'id' ? 'Bagikan' : 'Share'}
                >
                  <Share2 className="w-5 h-5" />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBookmark(article.id);
                  }}
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    bookmarked 
                      ? 'text-[#FF7A00] bg-[#FF7A00]/10' 
                      : isDarkMode 
                        ? 'text-[#8E8E93] hover:text-white hover:bg-white/10' 
                        : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                  }`}
                  aria-label="Bookmark"
                  title={currentLang === 'id' ? 'Simpan' : 'Bookmark'}
                >
                  <Bookmark className={`w-5 h-5 ${bookmarked ? 'fill-current' : ''}`} />
                </button>

                <button
                  onClick={() => readArticle(article)}
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 bg-[#FF7A00] hover:bg-[#ff8a1a] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <span>{currentLang === 'id' ? 'Baca Selengkapnya' : 'Read Full Story'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

            </div>

          </div>

          {/* Featured Image Right */}
          <div 
            onClick={() => readArticle(article)}
            className="lg:col-span-5 relative h-64 sm:h-80 lg:h-auto min-h-[260px] cursor-pointer overflow-hidden order-1 lg:order-2"
          >
            <img
              src={article.coverImage}
              alt={article.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent lg:hidden" />
          </div>

        </div>
      </article>
    );
  }

  // --- 2. Editorial List View Variant ---
  if (variant === 'list') {
    return (
      <article
        id={`list-article-${article.id}`}
        className={`group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 p-4 sm:p-5 rounded-2xl border transition-all ${
          isDarkMode 
            ? 'bg-[#1C1C20] border-[#2C2C2E] hover:border-[#3D3D44]' 
            : 'bg-white border-stone-200 hover:border-stone-300'
        }`}
      >
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="font-bold text-[#7B78E5] uppercase tracking-wider text-[10px]">
              {article.category}
            </span>
            {pinned && (
              <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#8B5CF6]/20 text-[#cbbeff]">
                <Pin className="w-2.5 h-2.5 fill-current rotate-45" />
                <span>{currentLang === 'id' ? 'Disematkan' : 'Pinned'}</span>
              </span>
            )}
            <span className={isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}>•</span>
            <span className={`text-[11px] ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
              {article.readTimeMinutes} min read
            </span>
          </div>

          <h3
            onClick={() => readArticle(article)}
            className={`font-bold text-base sm:text-lg group-hover:text-[#FF7A00] transition-colors cursor-pointer line-clamp-2 leading-snug ${
              isDarkMode ? 'text-white' : 'text-stone-900'
            }`}
          >
            {article.title}
          </h3>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <span 
                onClick={() => viewAuthor(article.author)}
                className={`text-xs font-semibold cursor-pointer ${
                  isDarkMode ? 'text-[#D1D1D6] hover:text-[#FF7A00]' : 'text-stone-700 hover:text-amber-800'
                }`}
              >
                {article.author.name}
              </span>
              <span className={isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}>•</span>
              <span className={`text-xs ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
                {formatDate(article.publishedAt)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  togglePinArticle(article.id);
                }}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  pinned ? 'text-[#8B5CF6] bg-[#8B5CF6]/15' : isDarkMode ? 'text-stone-400 hover:text-white hover:bg-white/10' : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                }`}
                aria-label="Pin"
                title={pinned ? (currentLang === 'id' ? 'Lepas Sematan' : 'Unpin') : (currentLang === 'id' ? 'Sematkan' : 'Pin')}
              >
                <Pin className={`w-4 h-4 ${pinned ? 'fill-current rotate-45' : ''}`} />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleShareArticle(article);
                }}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  isDarkMode ? 'text-stone-400 hover:text-white hover:bg-white/10' : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                }`}
                aria-label="Share"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {article.coverImage && (
          <div 
            onClick={() => readArticle(article)}
            className="w-full sm:w-28 sm:h-20 h-40 rounded-xl overflow-hidden shrink-0 cursor-pointer"
          >
            <img
              src={article.coverImage}
              alt={article.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        )}
      </article>
    );
  }

  // --- 3. Standard Grid Card Variant ---
  return (
    <article
      id={`standard-article-${article.id}`}
      className={`group flex flex-col justify-between rounded-2xl border overflow-hidden transition-all duration-300 ${
        isDarkMode 
          ? 'bg-[#1C1C20] border-[#2C2C2E] hover:border-[#3D3D44] hover:shadow-lg' 
          : 'bg-white border-stone-200 hover:border-stone-300 hover:shadow-md'
      }`}
    >
      <div>
        {/* Cover Image */}
        <div 
          onClick={() => readArticle(article)}
          className="relative aspect-video w-full overflow-hidden cursor-pointer bg-stone-900"
        >
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          
          {/* Top Left: Category & Pinned Badges */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap max-w-[70%]">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#1C1C20]/95 backdrop-blur-md text-white border border-white/10 shadow-sm">
              <CircleDot className="w-3.5 h-3.5 text-gray-300" />
              {article.category}
            </span>
            {pinned && (
              <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-[#8B5CF6] text-white shadow-sm">
                <Pin className="w-3 h-3 fill-current rotate-45" />
                <span>{currentLang === 'id' ? 'Disematkan' : 'Pinned'}</span>
              </span>
            )}
          </div>

          {/* Top Right: Pin, Share, & Bookmark Buttons */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePinArticle(article.id);
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border shadow-sm transition-all cursor-pointer ${
                pinned
                  ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                  : 'bg-[#1C1C20]/95 border-white/10 text-white hover:bg-black'
              }`}
              aria-label={pinned ? (currentLang === 'id' ? 'Lepas Sematan' : 'Unpin') : (currentLang === 'id' ? 'Sematkan' : 'Pin')}
              title={pinned ? (currentLang === 'id' ? 'Lepas Sematan' : 'Unpin') : (currentLang === 'id' ? 'Sematkan' : 'Pin')}
            >
              <Pin className={`w-4 h-4 ${pinned ? 'fill-current rotate-45' : ''}`} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleShareArticle(article);
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border shadow-sm transition-colors bg-[#1C1C20]/95 border-white/10 text-white hover:bg-black cursor-pointer"
              aria-label="Share"
              title={currentLang === 'id' ? 'Bagikan' : 'Share'}
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleBookmark(article.id);
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border shadow-sm transition-colors cursor-pointer ${
                bookmarked 
                  ? 'bg-[#FF7A00] border-[#FF7A00] text-white' 
                  : 'bg-[#1C1C20]/95 border-white/10 text-white hover:bg-black'
              }`}
              aria-label="Bookmark"
              title={currentLang === 'id' ? 'Simpan' : 'Bookmark'}
            >
              {bookmarked ? (
                <Bookmark className="w-4 h-4 fill-current" />
              ) : (
                <BookmarkPlus className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Bottom Left: Author Badge */}
          <div className="absolute bottom-3 left-3">
            <div 
              onClick={(e) => {
                e.stopPropagation();
                viewAuthor(article.author);
              }}
              className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-[#1C1C20]/95 backdrop-blur-md text-white text-xs font-medium border border-white/10 shadow-sm hover:bg-black transition-colors"
            >
              <img
                src={article.author.avatar}
                alt={article.author.name}
                className="w-6 h-6 rounded-full object-cover"
              />
              <span>{article.author.name}</span>
              <BadgeCheck className="w-4 h-4 text-blue-500 fill-white" />
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-2.5 flex-1 flex flex-col">
          <div className={`flex items-center justify-between text-xs ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
            <div className="flex items-center gap-2">
              <Clock className="w-3 h-3" />
              <span>{article.readTimeMinutes} {t(currentLang, 'minRead')}</span>
              <span>•</span>
              <span>{formatDate(article.publishedAt)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              <span>{article.claps}</span>
            </div>
          </div>

          <h3
            onClick={() => readArticle(article)}
            className={`font-bold text-base sm:text-lg group-hover:text-[#FF7A00] transition-colors cursor-pointer line-clamp-2 leading-snug ${
              isDarkMode ? 'text-white' : 'text-stone-900'
            }`}
          >
            {article.title}
          </h3>

          <p className={`text-xs sm:text-sm line-clamp-2 leading-relaxed ${
            isDarkMode ? 'text-[#A1A1AA]' : 'text-stone-600'
          }`}>
            {article.subtitle || article.summary}
          </p>
        </div>
      </div>
    </article>
  );
};
