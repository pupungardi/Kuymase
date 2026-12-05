import React, { useState } from 'react';
import { useBlog } from '../context/BlogContext';
import { ArticleCard } from './ArticleCard';
import { 
  Bookmark, 
  History, 
  FileEdit, 
  BookOpen, 
  Trash2, 
  ArrowRight, 
  PenSquare,
  Clock,
  Heart
} from 'lucide-react';

export const LibraryView: React.FC = () => {
  const { 
    articles, 
    bookmarks, 
    readingHistory, 
    drafts, 
    deleteDraft, 
    openEditor, 
    readArticle, 
    navigateToFeed,
    readingSettings
  } = useBlog();

  const [activeTab, setActiveTab] = useState<'history' | 'drafts' | 'my_posts'>('history');
  const isDarkMode = readingSettings.theme === 'dark';

  // Bookmarked articles list
  const savedArticles = articles.filter((a) => bookmarks.includes(a.id));

  // History articles list (ordered by readAt desc)
  const historyArticles = readingHistory
    .map((h) => {
      const match = articles.find((a) => a.id === h.articleId);
      return match ? { article: match, readAt: h.readAt } : null;
    })
    .filter(Boolean) as { article: any; readAt: string }[];

  // User published stories
  const userPublishedArticles = articles.filter((a) => a.status === 'published');

  // Calculate statistics
  const totalReadMinutes = historyArticles.reduce((acc, curr) => acc + (curr.article.readTimeMinutes || 5), 0);
  const totalClapsGiven = articles.reduce((acc, curr) => acc + (curr.userClaps || 0), 0);

  return (
    <div 
      id="library-view-container" 
      className={`min-h-screen py-10 px-4 sm:px-6 lg:px-8 transition-colors ${
        isDarkMode ? 'bg-[#121214] text-[#F4F4F6]' : 'bg-[#F8F9FA] text-stone-900'
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Title & Quick Stats */}
        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b ${
          isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-200'
        }`}>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              isDarkMode ? 'text-white' : 'text-stone-900'
            }`}>
              Profil & Aktivitas
            </h1>
            <p className={`text-xs sm:text-sm mt-1 ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
              Riwayat penjelajahan, draft tulisan, dan artikel terbit Anda.
            </p>
          </div>

          {/* Quick Stats Banner */}
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl border flex items-center gap-3 ${
              isDarkMode ? 'bg-[#1C1C20] border-[#2C2C2E]' : 'bg-white border-stone-200 shadow-2xs'
            }`}>
              <div className="p-2 rounded-xl bg-[#FF7A00]/15 text-[#FF7A00]">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className={`text-[10px] uppercase font-bold tracking-wider ${
                  isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'
                }`}>
                  Waktu Baca
                </div>
                <div className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-stone-900'}`}>
                  {totalReadMinutes} mnt
                </div>
              </div>
            </div>

            <div className={`p-3 rounded-2xl border flex items-center gap-3 ${
              isDarkMode ? 'bg-[#1C1C20] border-[#2C2C2E]' : 'bg-white border-stone-200 shadow-2xs'
            }`}>
              <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <div className={`text-[10px] uppercase font-bold tracking-wider ${
                  isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'
                }`}>
                  Apresiasi Diberi
                </div>
                <div className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-stone-900'}`}>
                  {totalClapsGiven}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={`flex items-center gap-2 border-b overflow-x-auto pb-px ${
          isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-200'
        }`}>
          <button
            onClick={() => setActiveTab('history')}
            id="tab-history-btn"
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-[#FF7A00] text-[#FF7A00]'
                : isDarkMode ? 'border-transparent text-[#8E8E93] hover:text-white' : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Riwayat Baca</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
              activeTab === 'history' 
                ? 'bg-[#FF7A00]/20 text-[#FF7A00]' 
                : isDarkMode ? 'bg-[#26262A] text-[#8E8E93]' : 'bg-stone-200 text-stone-700'
            }`}>
              {historyArticles.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('drafts')}
            id="tab-drafts-btn"
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'drafts'
                ? 'border-[#FF7A00] text-[#FF7A00]'
                : isDarkMode ? 'border-transparent text-[#8E8E93] hover:text-white' : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <FileEdit className="w-4 h-4" />
            <span>Draft Saya</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
              activeTab === 'drafts' 
                ? 'bg-[#FF7A00]/20 text-[#FF7A00]' 
                : isDarkMode ? 'bg-[#26262A] text-[#8E8E93]' : 'bg-stone-200 text-stone-700'
            }`}>
              {drafts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('my_posts')}
            id="tab-published-btn"
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'my_posts'
                ? 'border-[#FF7A00] text-[#FF7A00]'
                : isDarkMode ? 'border-transparent text-[#8E8E93] hover:text-white' : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Artikel Terbit</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
              activeTab === 'my_posts' 
                ? 'bg-[#FF7A00]/20 text-[#FF7A00]' 
                : isDarkMode ? 'bg-[#26262A] text-[#8E8E93]' : 'bg-stone-200 text-stone-700'
            }`}>
              {userPublishedArticles.length}
            </span>
          </button>
        </div>

        {/* Tab 1: Reading History */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {historyArticles.length === 0 ? (
              <div className={`text-center py-16 rounded-2xl border p-8 space-y-4 ${
                isDarkMode ? 'bg-[#1C1C20] border-[#2C2C2E]' : 'bg-white border-stone-200'
              }`}>
                <History className="w-12 h-12 text-[#8E8E93] mx-auto opacity-50" />
                <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-stone-800'}`}>
                  Belum ada riwayat membaca
                </h3>
                <p className={`text-xs max-w-sm mx-auto ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
                  Artikel yang Anda baca akan otomatis tercatat di sini dengan waktu baca.
                </p>
              </div>
            ) : (
              <div className={`rounded-2xl border divide-y overflow-hidden ${
                isDarkMode 
                  ? 'bg-[#1C1C20] border-[#2C2C2E] divide-[#2C2C2E]' 
                  : 'bg-white border-stone-200 divide-stone-100'
              }`}>
                {historyArticles.map(({ article, readAt }, idx) => (
                  <div
                    key={idx}
                    onClick={() => readArticle(article)}
                    className={`p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isDarkMode ? 'hover:bg-white/5' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <img
                        src={article.coverImage}
                        alt={article.title}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className={`font-semibold ${isDarkMode ? 'text-[#D1D1D6]' : 'text-stone-700'}`}>
                            {article.author.name}
                          </span>
                          <span className={isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}>•</span>
                          <span className="text-[#7B78E5] font-semibold">{article.category}</span>
                        </div>
                        <h4 className={`font-bold text-sm sm:text-base line-clamp-1 ${
                          isDarkMode ? 'text-white' : 'text-stone-900'
                        }`}>
                          {article.title}
                        </h4>
                        <p className={`text-xs ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}`}>
                          Dibaca {new Date(readAt).toLocaleDateString()} pukul {new Date(readAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>

                    <ArrowRight className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}`} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Drafts */}
        {activeTab === 'drafts' && (
          <div className="space-y-6">
            <div className="flex justify-end">
              <button
                onClick={() => openEditor()}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#FF7A00] hover:bg-[#ff8a1a] text-white rounded-xl text-xs font-bold transition-all shadow-xs"
              >
                <PenSquare className="w-3.5 h-3.5" />
                <span>Draft Baru</span>
              </button>
            </div>

            {drafts.length === 0 ? (
              <div className={`text-center py-16 rounded-2xl border p-8 space-y-4 ${
                isDarkMode ? 'bg-[#1C1C20] border-[#2C2C2E]' : 'bg-white border-stone-200'
              }`}>
                <FileEdit className="w-12 h-12 text-[#8E8E93] mx-auto opacity-50" />
                <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-stone-800'}`}>
                  Belum ada draft tersimpan
                </h3>
                <p className={`text-xs max-w-sm mx-auto ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-500'}`}>
                  Saat Anda menulis artikel, perubahan tersimpan otomatis di perangkat Anda.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {drafts.map((draft) => (
                  <div
                    key={draft.id}
                    className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition-all ${
                      isDarkMode ? 'bg-[#1C1C20] border-[#2C2C2E]' : 'bg-white border-stone-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF7A00]">
                        {draft.category || 'Draft'}
                      </span>
                      <h4 className={`font-bold text-base line-clamp-1 ${
                        isDarkMode ? 'text-white' : 'text-stone-900'
                      }`}>
                        {draft.title || 'Draft Tanpa Judul'}
                      </h4>
                      <p className={`text-xs line-clamp-2 ${isDarkMode ? 'text-[#A1A1AA]' : 'text-stone-600'}`}>
                        {draft.subtitle || draft.content.slice(0, 100) || 'Belum ada isi konten...'}
                      </p>
                    </div>

                    <div className={`pt-3 border-t flex items-center justify-between gap-2 ${
                      isDarkMode ? 'border-[#2C2C2E]' : 'border-stone-100'
                    }`}>
                      <span className={`text-[11px] ${isDarkMode ? 'text-[#8E8E93]' : 'text-stone-400'}`}>
                        Disimpan {new Date(draft.updatedAt).toLocaleDateString()}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => deleteDraft(draft.id)}
                          className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                          title="Hapus Draft"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditor(draft)}
                          className="px-3 py-1.5 bg-[#FF7A00] hover:bg-[#ff8a1a] text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                          Lanjutkan
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Published */}
        {activeTab === 'my_posts' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {userPublishedArticles.map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" />
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
