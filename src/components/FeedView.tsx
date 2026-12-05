import React, { useState } from 'react';
import { useBlog } from '../context/BlogContext';
import { ArticleCard } from './ArticleCard';
import { FeaturedCarousel } from './FeaturedCarousel';
import { Author } from '../types';
import { t, getLocalizedArticle } from '../utils/translations';
import { 
  Sparkles, 
  Search, 
  Mail, 
  Check, 
  BookOpen, 
  Flame
} from 'lucide-react';

export const FeedView: React.FC = () => {
  const { 
    articles, 
    selectedCategory, 
    selectedTag, 
    searchQuery, 
    sortBy, 
    setSearchQuery, 
    setSelectedCategory, 
    setSelectedTag,
    viewAuthor,
    readArticle,
    readingSettings,
    currentLang,
    showToast,
    userProfile
  } = useBlog();

  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const isDarkMode = readingSettings.theme === 'dark';

  // Derive author list from articles (no seeded authors)
  const recommendedAuthors = React.useMemo(() => {
    const unique = new Map<string, Author>();
    articles.forEach((article) => {
      const author = article.author;
      if (author?.id && !unique.has(author.id)) {
        unique.set(author.id, author);
      }
    });
    return Array.from(unique.values());
  }, [articles]);

  // Filter articles based on Category, Tag, and Search Query
  const filteredArticles = articles.filter((article) => {
    // Category filter
    if (selectedCategory !== 'all') {
      if (selectedCategory === 'more') {
        const excludedCategories = ['technology', 'lifestyle', 'culinary'];
        if (excludedCategories.includes(article.category.toLowerCase())) {
          return false;
        }
      } else if (article.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
    }
    // Tag filter
    if (selectedTag && !article.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())) {
      return false;
    }
    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const loc = getLocalizedArticle(article, currentLang);
      const matchTitle = loc.title.toLowerCase().includes(q);
      const matchSubtitle = loc.subtitle?.toLowerCase().includes(q);
      const matchContent = loc.content.toLowerCase().includes(q);
      const matchAuthor = article.author.name.toLowerCase().includes(q);
      const matchTags = article.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchSubtitle && !matchContent && !matchAuthor && !matchTags) {
        return false;
      }
    }
    return true;
  });

  // Sort articles
  const sortedArticles = [...filteredArticles].sort((a, b) => {
    if (sortBy === 'latest') {
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    }
    if (sortBy === 'popular') {
      return b.claps - a.claps;
    }
    if (sortBy === 'short_reads') {
      return a.readTimeMinutes - b.readTimeMinutes;
    }
    if (sortBy === 'deep_dives') {
      return b.readTimeMinutes - a.readTimeMinutes;
    }
    // 'trending' default
    return (b.claps * 2 + b.views) - (a.claps * 2 + a.views);
  });

  // Featured Carousel Articles
  const carouselArticles = selectedCategory === 'all' && !selectedTag && !searchQuery.trim()
    ? (() => {
        const featured = sortedArticles.filter((a) => a.isFeatured);
        if (featured.length >= 2) return featured;
        return sortedArticles.slice(0, 4);
      })()
    : [];

  const mainArticles = sortedArticles;
  const staffPicks = articles.filter((a) => a.isStaffPick).slice(0, 3);

  // Newsletter handler
  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setIsSubscribed(true);
    showToast(currentLang === 'id' ? 'Berhasil berlangganan KuyMase Digest!' : 'Successfully subscribed to KuyMase Digest!', 'success');
  };

  return (
    <div 
      id="feed-view-container" 
      className={`pt-4 sm:pt-6 pb-20 px-4 sm:px-6 lg:px-8 transition-colors ${
        isDarkMode ? 'bg-[#121214] text-[#F4F4F6]' : 'bg-[#F8F9FA] text-stone-900'
      }`}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Search Active Notification Banner */}
        {searchQuery.trim() && (
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
            isDarkMode 
              ? 'bg-[#1C1C20] border-[#2C2C2E] text-[#E4E4E7]' 
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Search className="w-4 h-4 text-[#FF7A00]" />
              <span>{t(currentLang, 'searchResultsFor')} &ldquo;{searchQuery}&rdquo; ({filteredArticles.length})</span>
            </div>
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-[#FF7A00] hover:underline"
            >
              {t(currentLang, 'clearSearch')}
            </button>
          </div>
        )}

        {/* Automatic Featured Carousel */}
        {carouselArticles.length > 0 && (
          <section aria-label="Featured Stories Carousel">
            <FeaturedCarousel articles={carouselArticles} autoPlayInterval={5000} />
          </section>
        )}

        {/* Main Feed Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left / Main Stories Stream */}
          <div className="lg:col-span-8 space-y-6">
            
            {sortedArticles.length === 0 ? (
              <div className={`text-center py-20 rounded-2xl border p-8 space-y-4 ${
                isDarkMode 
                  ? 'bg-[#1C1C20] border-[#2C2C2E] text-[#A1A1AA]' 
                  : 'bg-white border-stone-200 text-stone-500'
              }`}>
                <BookOpen className="w-12 h-12 text-[#8E8E93] mx-auto opacity-50" />
                <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-stone-800'}`}>
                  {t(currentLang, 'noArticlesFound')}
                </h3>
                <p className="text-xs max-w-sm mx-auto">
                  {t(currentLang, 'tryAnotherKeyword')}
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setSelectedTag(null);
                  }}
                  className="px-5 py-2.5 bg-[#FF7A00] text-white text-xs font-bold rounded-xl hover:bg-[#ff8a1a] transition-all shadow-xs"
                >
                  {t(currentLang, 'clearSearch')}
                </button>
              </div>
            ) : (
              <div className={viewLayout === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'space-y-4'}>
                {mainArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    variant={viewLayout === 'grid' ? 'standard' : 'list'}
                  />
                ))}
              </div>
            )}

          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            
            {/* Staff Picks Box */}
            <div className={`rounded-2xl border p-5 sm:p-6 shadow-xs space-y-4 ${
              isDarkMode 
                ? 'bg-[#1C1C20] border-[#2C2C2E]' 
                : 'bg-white border-stone-200/90'
            }`}>
              <div className={`flex items-center gap-2 pb-3 border-b ${
                isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-100'
              }`}>
                <Flame className="w-4 h-4 text-[#FF7A00]" />
                <h3 className={`font-bold text-xs uppercase tracking-wider ${
                  isDarkMode ? 'text-[#F4F4F6]' : 'text-stone-900'
                }`}>
                  {t(currentLang, 'staffPick')}
                </h3>
              </div>

              <div className="space-y-4">
                {staffPicks.map((pick, idx) => {
                  const locPick = getLocalizedArticle(pick, currentLang);
                  return (
                    <div
                      key={pick.id}
                      className={`group flex items-start gap-3 pb-3.5 border-b last:border-0 last:pb-0 ${
                        isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-100'
                      }`}
                    >
                      <span className="text-xl font-extrabold text-[#7B78E5] group-hover:text-[#FF7A00] transition-colors">
                        0{idx + 1}
                      </span>
                      <div className="space-y-1 flex-1">
                        <div className={`flex items-center gap-1.5 text-[11px] ${
                          isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'
                        }`}>
                          <span 
                            onClick={() => viewAuthor(pick.author)}
                            className={`font-semibold cursor-pointer ${
                              isDarkMode ? 'text-[#D1D1D6] hover:text-[#FF7A00]' : 'text-stone-700 hover:text-amber-800'
                            }`}
                          >
                            {pick.author.name}
                          </span>
                          <span>•</span>
                          <span className="uppercase tracking-wider text-[10px] text-[#7B78E5]">{pick.category}</span>
                        </div>
                        <h4 
                          onClick={() => readArticle(pick)}
                          className={`font-bold text-xs sm:text-sm group-hover:text-[#FF7A00] transition-colors cursor-pointer line-clamp-2 leading-snug ${
                            isDarkMode ? 'text-[#EDEAF5]' : 'text-stone-900'
                          }`}
                        >
                          {locPick.title}
                        </h4>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Featured Writers Rail */}
            <div className={`rounded-2xl border p-5 sm:p-6 shadow-xs space-y-4 ${
              isDarkMode 
                ? 'bg-[#1C1C20] border-[#2C2C2E]' 
                : 'bg-white border-stone-200/90'
            }`}>
              <div className={`flex items-center justify-between pb-3 border-b ${
                isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-100'
              }`}>
                <h3 className={`font-bold text-xs uppercase tracking-wider ${
                  isDarkMode ? 'text-[#F4F4F6]' : 'text-stone-900'
                }`}>
                  {t(currentLang, 'recommendedAuthors')}
                </h3>
                <Sparkles className="w-4 h-4 text-[#7B78E5]" />
              </div>

              <div className="space-y-3">
                {recommendedAuthors.length === 0 ? (
                  <p className="text-[11px] text-[#8E8E93] leading-relaxed py-1">
                    {currentLang === 'id'
                      ? 'Belum ada penulis. Profil penulis muncul otomatis setelah artikel dipublikasikan.'
                      : 'No authors yet. Author profiles appear automatically after an article is published.'}
                  </p>
                ) : (
                  recommendedAuthors.map((author) => (
                  <div
                    key={author.id}
                    onClick={() => viewAuthor(author)}
                    className={`flex items-center justify-between gap-3 p-2 rounded-xl cursor-pointer transition-colors group ${
                      isDarkMode ? 'hover:bg-white/5' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={author.avatar}
                        alt={author.name}
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-[#2C2C2E] group-hover:ring-[#FF7A00] transition-all"
                      />
                      <div>
                        <h4 className={`text-xs font-bold group-hover:text-[#FF7A00] transition-colors ${
                          isDarkMode ? 'text-white' : 'text-stone-900'
                        }`}>
                          {author.name}
                        </h4>
                        <p className="text-[10px] text-[#8E8E93] line-clamp-1">{author.role}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#7B78E5] group-hover:text-[#FF7A00]">
                      →
                    </span>
                  </div>
                  ))
                )}
              </div>
            </div>

            {/* Newsletter Subscription Box */}
            <div className="bg-[#1C1C1E] border border-[#2C2C2E] text-white rounded-2xl p-5 sm:p-6 shadow-md space-y-4">
              <div className="p-2 rounded-xl bg-[#FF7A00]/15 text-[#FF7A00] w-fit">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">KuyMase Digest</h3>
                <p className="text-xs text-[#8E8E93] leading-relaxed">
                  {t(currentLang, 'subscribeDigestDesc')}
                </p>
              </div>

              {isSubscribed ? (
                <div className="p-3 bg-emerald-950/80 border border-emerald-700/60 rounded-xl flex items-center gap-2 text-xs text-emerald-300 font-semibold">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{t(currentLang, 'subscribed')}</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="space-y-2.5">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder={t(currentLang, 'enterEmail')}
                    className="w-full px-3 py-2 text-xs bg-[#26262A] border border-[#333338] rounded-xl text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#FF7A00]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#FF7A00] hover:bg-[#ff8a1a] text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                  >
                    {t(currentLang, 'subscribe')}
                  </button>
                </form>
              )}
            </div>

          </aside>

        </div>

      </div>
    </div>
  );
};
