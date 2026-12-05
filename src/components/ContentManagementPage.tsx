import React, { useState, useMemo } from 'react';
import { useBlog } from '../context/BlogContext';
import { Article } from '../types';
import { 
  ArrowLeft, 
  Folder, 
  FolderOpen, 
  ChevronDown, 
  ChevronRight, 
  Edit3, 
  Trash2, 
  Send, 
  Pin, 
  PinOff, 
  Bookmark, 
  BookmarkX, 
  PenSquare, 
  Sparkles,
  Calendar,
  Layers,
  AlertTriangle,
  Heart,
  MessageSquare,
  Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ContentManagementPageProps {
  pageType: 'all-stories' | 'drafts' | 'pinned' | 'saved';
}

export const ContentManagementPage: React.FC<ContentManagementPageProps> = ({ pageType }) => {
  const { 
    articles, 
    drafts, 
    bookmarks, 
    pinnedArticles,
    togglePinArticle,
    isPinnedArticle,
    openProfile, 
    openEditor, 
    readArticle, 
    deleteArticle, 
    deleteDraft, 
    publishDraft, 
    unpinArticle, 
    toggleBookmark,
    readingSettings 
  } = useBlog();

  const isDarkMode = readingSettings.theme === 'dark';

  // State for collapsible folders (map category -> boolean: true = collapsed, false/undefined = open)
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  // State for delete confirmation modal
  const [itemToDelete, setItemToDelete] = useState<{ id: string; title: string; isDraft: boolean } | null>(null);

  const toggleFolder = (category: string) => {
    setCollapsedFolders((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  // Determine metadata based on pageType
  const pageMeta = useMemo(() => {
    switch (pageType) {
      case 'all-stories':
        return {
          title: 'All Stories',
          subtitle: 'Manage work',
          badgeText: 'Published',
          badgeStyle: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          badgeIcon: Sparkles,
          emptyTitle: 'Belum ada cerita',
          emptySubtitle: 'Semua artikel yang Anda publikasikan akan muncul di sini dan dikelompokkan dalam folder kategori.',
          emptyIcon: Folder,
          actionText: 'Tulis Cerita Baru',
        };
      case 'drafts':
        return {
          title: 'Drafts',
          subtitle: 'Manage work',
          badgeText: 'Draft',
          badgeStyle: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          badgeIcon: Layers,
          emptyTitle: 'Belum ada draf',
          emptySubtitle: 'Ide tulisan yang disimpan sebagai draf akan tersusun rapi di sini sebelum siap dipublikasikan.',
          emptyIcon: Edit3,
          actionText: 'Mulai Menulis Draf',
        };
      case 'pinned':
        return {
          title: 'Pinned Posts',
          subtitle: 'Featured',
          badgeText: 'Pinned',
          badgeStyle: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
          badgeIcon: Pin,
          emptyTitle: 'Belum ada postingan disematkan',
          emptySubtitle: 'Artikel unggulan atau postingan yang Anda sematkan akan ditampilkan dalam folder kurasi ini.',
          emptyIcon: PinOff,
          actionText: null,
        };
      case 'saved':
        return {
          title: 'Saved',
          subtitle: 'Reading list',
          badgeText: 'Saved',
          badgeStyle: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
          badgeIcon: Bookmark,
          emptyTitle: 'Belum ada artikel disimpan',
          emptySubtitle: 'Tandai artikel favorit Anda saat membaca agar tersimpan di sini untuk dibaca kembali nanti.',
          emptyIcon: BookmarkX,
          actionText: null,
        };
    }
  }, [pageType]);

  // Extract items based on pageType
  const rawItems = useMemo(() => {
    switch (pageType) {
      case 'all-stories':
        return articles.filter((a) => a.status === 'published' || !a.status);
      case 'drafts':
        return drafts.map((d) => ({
          id: d.id || 'draft-tmp',
          title: d.title || 'Draf Tanpa Judul',
          subtitle: d.subtitle || '',
          category: d.category || 'design',
          coverImage: d.coverImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80',
          publishedAt: d.updatedAt || d.publishedAt || new Date().toISOString(),
          status: 'draft' as const,
          content: d.content || '',
          tags: d.tags || [],
        }));
      case 'pinned':
        return articles.filter((a) => a.isPinned || (pinnedArticles && pinnedArticles.includes(a.id)) || a.isFeatured || a.isStaffPick);
      case 'saved':
        return articles.filter((a) => bookmarks.includes(a.id));
    }
  }, [pageType, articles, drafts, bookmarks, pinnedArticles]);

  // Group items by category
  const groupedCategories = useMemo(() => {
    const map: Record<string, typeof rawItems> = {};
    rawItems.forEach((item) => {
      const rawCat = (item.category || 'design').trim();
      if (!map[rawCat]) {
        map[rawCat] = [];
      }
      map[rawCat].push(item);
    });
    return map;
  }, [rawItems]);

  const categoryKeys = Object.keys(groupedCategories);
  const totalCount = rawItems.length;

  const formatCategoryName = (cat: string) => {
    const lower = cat.toLowerCase();
    if (lower === 'artikel') return 'Artikel';
    if (lower === 'tutorial') return 'Tutorial';
    if (lower === 'cyber-security' || lower === 'cybersecurity' || lower === 'security') return 'Cyber Security';
    if (lower === 'gadget') return 'Gadget';
    if (lower === 'design') return 'Design UI/UX';
    if (lower === 'technology' || lower === 'tech' || lower === 'engineering') return 'Teknologi';
    if (lower === 'ai') return 'AI & Future';
    if (lower === 'productivity') return 'Produktivitas';
    if (lower === 'culture') return 'Culture';
    if (['kuliner', 'culinary', 'food'].includes(lower)) return 'Kuliner';
    return cat.charAt(0).toUpperCase() + cat.slice(1);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Terbaru';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Terbaru';
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Terbaru';
    }
  };

  const confirmDelete = () => {
    if (!itemToDelete) return;
    if (itemToDelete.isDraft) {
      deleteDraft(itemToDelete.id);
    } else {
      deleteArticle(itemToDelete.id);
    }
    setItemToDelete(null);
  };

  const BadgeIcon = pageMeta.badgeIcon;

  return (
    <div className={`${isDarkMode ? 'bg-[#121214] text-white' : 'bg-[#F8F9FA] text-stone-900'} flex flex-col`}>
      {/* CategoryPage-Style Clean Header (NO TopNavbar, NO bottom Navbar) */}
      <header className={`sticky top-0 z-20 px-4 py-3.5 border-b ${
        isDarkMode ? 'border-stone-800 bg-[#121214]/90' : 'border-stone-200 bg-[#F8F9FA]/90'
      } backdrop-blur-md flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={openProfile} 
            className={`p-2 -ml-2 rounded-full ${
              isDarkMode ? 'hover:bg-stone-800 text-stone-300 hover:text-white' : 'hover:bg-stone-200 text-stone-700 hover:text-stone-900'
            } transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500`}
            aria-label="Kembali ke Profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold leading-tight flex items-center gap-2">
              {pageMeta.title}
            </h1>
            <p className="text-xs text-[#FF7A00] font-medium leading-none mt-0.5">
              {pageMeta.subtitle}
            </p>
          </div>
        </div>

        {totalCount > 0 && (
          <div className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
            isDarkMode ? 'bg-stone-800/90 text-stone-300 border border-stone-700/60' : 'bg-stone-100 text-stone-700 border border-stone-200'
          }`}>
            {totalCount} {totalCount === 1 ? 'artikel' : 'artikel'}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 pb-6">
        {totalCount === 0 ? (
          /* Empty State */
          <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 px-4 text-center max-w-md mx-auto"
          >
            <div className={`w-16 h-16 rounded-2xl ${
              isDarkMode ? 'bg-[#1c1c1f] border border-stone-800 text-stone-400' : 'bg-white border border-stone-200 text-stone-500 shadow-xs'
            } flex items-center justify-center mb-4`}>
              <pageMeta.emptyIcon className="w-8 h-8 text-purple-400" />
            </div>
            
            <h3 className="text-lg font-bold mb-1.5">
              {pageMeta.emptyTitle}
            </h3>
            <p className="text-xs text-stone-400 leading-relaxed mb-6 max-w-xs">
              {pageMeta.emptySubtitle}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
              <button
                type="button"
                onClick={openProfile}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold ${
                  isDarkMode 
                    ? 'bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700/80' 
                    : 'bg-stone-200 hover:bg-stone-300 text-stone-800'
                } transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Profile</span>
              </button>

              {pageMeta.actionText && (
                <button
                  type="button"
                  onClick={() => openEditor()}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <PenSquare className="w-4 h-4" />
                  <span>{pageMeta.actionText}</span>
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          /* Folder-based Category Container List */
          <div className="space-y-4">
            {categoryKeys.map((catKey) => {
              const itemsInFolder = groupedCategories[catKey] || [];
              const isCollapsed = !!collapsedFolders[catKey];
              const categoryTitle = formatCategoryName(catKey);

              return (
                <div 
                  key={catKey}
                  className={`rounded-2xl ${
                    isDarkMode ? 'bg-[#1c1c1f] border border-stone-800/80' : 'bg-white border border-stone-200 shadow-xs'
                  } overflow-hidden transition-all`}
                >
                  {/* Folder Header */}
                  <button
                    type="button"
                    onClick={() => toggleFolder(catKey)}
                    className={`w-full p-4 flex items-center justify-between text-left transition-colors cursor-pointer ${
                      isDarkMode ? 'hover:bg-[#252529]' : 'hover:bg-stone-50'
                    } select-none focus:outline-none focus:ring-1 focus:ring-purple-500/50`}
                    aria-expanded={!isCollapsed}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex-shrink-0">
                        {isCollapsed ? (
                          <Folder className="w-5 h-5" />
                        ) : (
                          <FolderOpen className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm sm:text-base font-bold">
                            Folder {categoryTitle}
                          </h2>
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isDarkMode ? 'bg-stone-800 text-stone-400 border border-stone-700/60' : 'bg-stone-100 text-stone-600 border border-stone-200'
                          }`}>
                            {itemsInFolder.length} artikel
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          {isCollapsed ? 'Ketuk untuk membuka daftar artikel' : 'Daftar artikel dalam kategori ini'}
                        </p>
                      </div>
                    </div>

                    <div className={`p-1.5 rounded-lg ${isDarkMode ? 'text-stone-400' : 'text-stone-500'} transition-transform duration-200 ${
                      isCollapsed ? '' : 'rotate-180'
                    }`}>
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </button>

                  {/* Folder Item Rows (Collapsible) */}
                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeInOut' }}
                        className={`border-t ${isDarkMode ? 'border-stone-800/80 divide-y divide-stone-800/60' : 'border-stone-100 divide-y divide-stone-100'}`}
                      >
                        {itemsInFolder.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              if (pageType === 'drafts') {
                                openEditor(item as Partial<Article>);
                              } else {
                                readArticle(item as Article);
                              }
                            }}
                            className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 ${
                              isDarkMode ? 'hover:bg-[#232327]' : 'hover:bg-stone-50/80'
                            } transition-colors cursor-pointer group`}
                          >
                            {/* Left: Thumbnail & Info */}
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-stone-800 border border-stone-700/50 flex-shrink-0">
                                <img
                                  src={item.coverImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=400&q=80'}
                                  alt={item.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=400&q=80';
                                  }}
                                />
                              </div>

                              <div className="min-w-0 flex-1 pr-1">
                                <h3 className="text-xs sm:text-sm font-semibold truncate group-hover:text-purple-400 transition-colors">
                                  {item.title}
                                </h3>
                                
                                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                  {/* Status Badge */}
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${pageMeta.badgeStyle}`}>
                                    <BadgeIcon className="w-3 h-3" />
                                    {pageMeta.badgeText}
                                  </span>

                                  {/* Date */}
                                  <span className="text-[11px] text-stone-500 flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {formatDate(item.publishedAt)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Right: Action Buttons */}
                            <div 
                              className="flex items-center gap-1.5 flex-shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {/* PAGE 1: All Stories -> Pin, Edit & Delete */}
                              {pageType === 'all-stories' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => togglePinArticle(item.id)}
                                    className={`p-2 rounded-xl text-xs font-semibold ${
                                      isPinnedArticle(item.id) || (item as Article).isPinned
                                        ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                                        : isDarkMode ? 'bg-stone-800 hover:bg-purple-600/20 text-stone-400 hover:text-purple-300' : 'bg-stone-100 hover:bg-purple-50 text-stone-500 hover:text-purple-700'
                                    } transition-colors cursor-pointer`}
                                    title={isPinnedArticle(item.id) || (item as Article).isPinned ? 'Lepas Sematan' : 'Sematkan ke Pinned Posts'}
                                    aria-label="Toggle Pin"
                                  >
                                    <Pin className={`w-4 h-4 ${(isPinnedArticle(item.id) || (item as Article).isPinned) ? 'fill-current rotate-45' : ''}`} />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditor(item as Article)}
                                    className={`p-2 rounded-xl text-xs font-semibold ${
                                      isDarkMode ? 'bg-stone-800 hover:bg-purple-600/20 text-stone-300 hover:text-purple-300' : 'bg-stone-100 hover:bg-purple-50 text-stone-700 hover:text-purple-700'
                                    } transition-colors cursor-pointer`}
                                    title="Edit Artikel"
                                    aria-label="Edit Artikel"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setItemToDelete({ id: item.id, title: item.title, isDraft: false })}
                                    className={`p-2 rounded-xl text-xs font-semibold ${
                                      isDarkMode ? 'bg-stone-800 hover:bg-rose-600/20 text-stone-400 hover:text-rose-400' : 'bg-stone-100 hover:bg-rose-50 text-stone-500 hover:text-rose-600'
                                    } transition-colors cursor-pointer`}
                                    title="Hapus Artikel"
                                    aria-label="Hapus Artikel"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}

                              {/* PAGE 2: Drafts -> Edit, Publish, Delete */}
                              {pageType === 'drafts' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditor(item as Partial<Article>)}
                                    className={`p-2 rounded-xl text-xs font-semibold ${
                                      isDarkMode ? 'bg-stone-800 hover:bg-purple-600/20 text-stone-300 hover:text-purple-300' : 'bg-stone-100 hover:bg-purple-50 text-stone-700 hover:text-purple-700'
                                    } transition-colors cursor-pointer`}
                                    title="Edit Draf"
                                    aria-label="Edit Draf"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => publishDraft(item.id)}
                                    className="px-2.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer"
                                    title="Publikasikan Draf"
                                    aria-label="Publikasikan Draf"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span className="hidden sm:inline">Publish</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setItemToDelete({ id: item.id, title: item.title, isDraft: true })}
                                    className={`p-2 rounded-xl text-xs font-semibold ${
                                      isDarkMode ? 'bg-stone-800 hover:bg-rose-600/20 text-stone-400 hover:text-rose-400' : 'bg-stone-100 hover:bg-rose-50 text-stone-500 hover:text-rose-600'
                                    } transition-colors cursor-pointer`}
                                    title="Hapus Draf"
                                    aria-label="Hapus Draf"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}

                              {/* PAGE 3: Pinned Posts -> Unpin */}
                              {pageType === 'pinned' && (
                                <button
                                  type="button"
                                  onClick={() => unpinArticle(item.id)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                                    isDarkMode 
                                      ? 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30' 
                                      : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
                                  } transition-colors cursor-pointer active:scale-95`}
                                  title="Lepas Sematan"
                                  aria-label="Lepas Sematan"
                                >
                                  <PinOff className="w-3.5 h-3.5" />
                                  <span>Unpin</span>
                                </button>
                              )}

                              {/* PAGE 4: Saved -> Remove */}
                              {pageType === 'saved' && (
                                <button
                                  type="button"
                                  onClick={() => toggleBookmark(item.id)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                                    isDarkMode 
                                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                                      : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                  } transition-colors cursor-pointer active:scale-95`}
                                  title="Hapus dari Tersimpan"
                                  aria-label="Hapus dari Tersimpan"
                                >
                                  <BookmarkX className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Confirmation Modal for Delete */}
      <AnimatePresence>
        {itemToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`max-w-sm w-full p-5 rounded-2xl ${
                isDarkMode ? 'bg-[#1c1c1f] border border-stone-800 text-white' : 'bg-white border border-stone-200 text-stone-900 shadow-xl'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold mb-1">
                {itemToDelete.isDraft ? 'Hapus Draf?' : 'Hapus Artikel?'}
              </h3>
              <p className="text-xs text-stone-400 leading-relaxed mb-5">
                Apakah Anda yakin ingin menghapus &ldquo;<span className="font-semibold text-stone-200">{itemToDelete.title}</span>&rdquo;? Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setItemToDelete(null)}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold ${
                    isDarkMode ? 'bg-stone-800 hover:bg-stone-700 text-stone-300' : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  } transition-colors cursor-pointer`}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-md shadow-rose-600/20"
                >
                  Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
