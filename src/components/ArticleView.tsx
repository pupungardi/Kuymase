import React, { useState, useEffect, useRef } from 'react';
import { Article } from '../types';
import { useBlog } from '../context/BlogContext';
import { t, getLocalizedArticle } from '../utils/translations';
import { isEditableElement } from '../utils/security';
import ReactMarkdown from 'react-markdown';
import confetti from 'canvas-confetti';
import { 
  ArrowLeft, 
  Bookmark, 
  Heart, 
  Share2, 
  Volume2, 
  VolumeX, 
  Pause, 
  Play, 
  Type, 
  Sun, 
  Moon, 
  Coffee, 
  ListTree, 
  Check, 
  Copy, 
  MessageSquare, 
  Send, 
  Sparkles,
  ChevronRight,
  Clock,
  ThumbsUp,
  RotateCcw,
  Pin
} from 'lucide-react';
import { ShareModal } from './ShareModal';
import { updateArticleMetadata, resetDefaultMetadata } from '../utils/meta';

interface ArticleViewProps {
  article: Article;
}

interface TocItem {
  id: string;
  text: string;
  level: number;
}

export const ArticleView: React.FC<ArticleViewProps> = ({ article: rawArticle }) => {
  const { 
    navigateToFeed, 
    readArticle, 
    articles, 
    addClap,
    toggleLike,
    isLiked,
    isWriterOwnArticle,
    writerFollowerCount,
    toggleBookmark, 
    isBookmarked, 
    togglePinArticle,
    isPinnedArticle,
    addComment, 
    likeComment, 
    readingSettings, 
    updateReadingSettings,
    viewAuthor,
    currentLang,
    showToast,
    toggleFollowAuthor,
    isFollowingAuthor,
    handleShareArticle
  } = useBlog();

  const article = getLocalizedArticle(rawArticle, currentLang);
  const isFollowing = isFollowingAuthor(article.author.name || article.author.handle);
  const isWriterOwn = isWriterOwnArticle(rawArticle);
  const isArticleLiked = isLiked(article.id);
  const isPinned = isPinnedArticle(article.id) || !!rawArticle.isPinned;

  // Local state
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Audio Speech Synthesis state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSpeechPaused, setIsSpeechPaused] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);

  const bookmarked = isBookmarked(article.id);
  const articleRef = useRef<HTMLDivElement>(null);

  // Synchronize dynamic Open Graph, Twitter Cards, and Document Title
  useEffect(() => {
    updateArticleMetadata(rawArticle, currentLang);

    return () => {
      resetDefaultMetadata();
    };
  }, [rawArticle, currentLang]);

  // Calculate Table of Contents from markdown content
  const toc: TocItem[] = React.useMemo(() => {
    const lines = article.content.split('\n');
    const items: TocItem[] = [];
    lines.forEach((line) => {
      const h2Match = line.match(/^##\s+(.+)$/);
      const h3Match = line.match(/^###\s+(.+)$/);
      if (h2Match) {
        const text = h2Match[1].replace(/[*_`]/g, '');
        const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        items.push({ id, text, level: 2 });
      } else if (h3Match) {
        const text = h3Match[1].replace(/[*_`]/g, '');
        const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        items.push({ id, text, level: 3 });
      }
    });
    return items;
  }, [article.content]);

  // Track scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const currentProgress = (window.scrollY / (totalScroll || 1)) * 100;
      setScrollProgress(Math.min(100, Math.max(0, currentProgress)));
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Stop speech when unmounting or changing article
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [article.id]);

  // Global Content Protection (Keydown Events)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow normally if interacting with an input/textarea
      if (isEditableElement(e.target as EventTarget)) return;

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      // Block Ctrl+C, Ctrl+X, Ctrl+A, Ctrl+U, Ctrl+S
      if (cmdOrCtrl && ['c', 'x', 'a', 'u', 's'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        showToast('Konten dilindungi', 'error');
      }

      // Block Ctrl+Shift+I / Cmd+Option+I (DevTools)
      if (cmdOrCtrl && (e.shiftKey || (isMac && e.altKey)) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
      }

      // Block F12
      if (e.key === 'F12') {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showToast]);

  // Speech synthesis controls
  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window)) {
      showToast('Text-to-speech is not supported on this browser', 'error');
      return;
    }

    if (isSpeaking) {
      if (isSpeechPaused) {
        window.speechSynthesis.resume();
        setIsSpeechPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsSpeechPaused(true);
      }
    } else {
      window.speechSynthesis.cancel();
      // Clean plain text representation
      const plainText = `${article.title}. ${article.subtitle || ''}. By ${article.author.name}. ${article.content.replace(/[#*`_\[\]()>-]/g, ' ')}`;
      const utterance = new SpeechSynthesisUtterance(plainText);
      utterance.rate = speechRate;
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsSpeechPaused(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setIsSpeechPaused(false);
      };
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
      setIsSpeechPaused(false);
    }
  };

  const handleStopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsSpeechPaused(false);
    }
  };

  // Claps celebration with confetti
  const handleClap = (e: React.MouseEvent<HTMLButtonElement>) => {
    addClap(article.id);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    confetti({
      particleCount: 28,
      spread: 60,
      origin: { x, y },
      colors: ['#f59e0b', '#d97706', '#b45309', '#fbbf24'],
      ticks: 120,
      disableForReducedMotion: true,
    });
  };

  // Handle Comment Submission
  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(article.id, commentText, commentAuthor || undefined);
    setCommentText('');
  };

  // Copy code helper
  const handleCopyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2500);
  };

  // Scroll to heading
  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const yOffset = -90;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Related articles (same category or others)
  const relatedArticles = articles
    .filter((a) => a.id !== article.id)
    .slice(0, 3);

  // Dynamic Theme & Typography Classes
  const getThemeClass = () => {
    switch (readingSettings.theme) {
      case 'sepia':
        return 'theme-sepia bg-[#f7f1e5] text-[#3d312a]';
      case 'dark':
        return 'theme-dark bg-[#141413] text-[#e8e4dc]';
      default:
        return 'theme-light bg-[#fcfbf9] text-[#1c1917]';
    }
  };

  const getFontClass = () => {
    return readingSettings.font === 'serif' ? 'font-serif-reading' : 'font-sans-reading';
  };

  const getFontSizeClass = () => {
    switch (readingSettings.fontSize) {
      case 'sm':
        return 'text-base leading-relaxed';
      case 'lg':
        return 'text-xl leading-relaxed';
      case 'xl':
        return 'text-2xl leading-relaxed';
      default:
        return 'text-lg leading-relaxed';
    }
  };

  const getLineWidthClass = () => {
    switch (readingSettings.lineWidth) {
      case 'narrow':
        return 'max-w-[58ch]';
      case 'wide':
        return 'max-w-[82ch]';
      default:
        return 'max-w-[68ch]';
    }
  };

  const isDark = readingSettings.theme === 'dark';
  const isSepia = readingSettings.theme === 'sepia';

  return (
    <div className={`transition-colors duration-300 ${getThemeClass()} pb-8 relative`}>
      
      {/* Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 z-50 bg-black/5 dark:bg-white/5">
        <div
          className="h-full bg-[#FF7A00] transition-all duration-75 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Cover Image Header */}
      {article.coverImage && (
        <div className="relative w-full max-w-6xl mx-auto">
          <div className="relative w-full h-[300px] sm:h-[400px] lg:h-[480px]">
            <img
              src={article.coverImage}
              alt={article.title}
              className="w-full h-full object-cover sm:rounded-b-3xl"
            />
            {/* Top Controls: Back Button */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-10">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back();
                  } else {
                    navigateToFeed();
                  }
                }}
                className="w-11 h-11 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 text-white transition-all shadow-md focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/50"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom Left Breadcrumb Tab */}
            <div className={`absolute bottom-0 left-0 px-6 sm:px-8 py-3 rounded-tr-3xl font-medium text-xs sm:text-sm flex items-center gap-2 ${
              isDark ? 'bg-[#141413] text-[#A1A1AA]' : isSepia ? 'bg-[#f7f1e5] text-[#8c7a6b]' : 'bg-[#fcfbf9] text-stone-500'
            }`}>
              <button onClick={() => navigateToFeed()} className="hover:opacity-70 transition-opacity">{t(currentLang, 'home')}</button>
              <span className="opacity-40">/</span>
              <span className={isDark ? 'text-stone-200' : 'text-stone-900'}>{article.category}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Table of Contents Floating/Collapsible Drawer */}
        {showToc && toc.length > 0 && (
          <div className={`mb-8 p-6 rounded-2xl border shadow-sm max-w-2xl mx-auto ${
            isDark ? 'bg-[#1c1c1a] border-stone-800' : isSepia ? 'bg-[#ede3d1] border-[#dfd5c4]' : 'bg-stone-100/80 border-stone-200'
          }`}>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/10 dark:border-white/10">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <ListTree className="w-4 h-4 text-[#FF7A00]" />
                {t(currentLang, 'tableOfContents')}
              </h4>
              <button
                onClick={() => setShowToc(false)}
                className="text-xs opacity-60 hover:opacity-100"
              >
                {t(currentLang, 'close')}
              </button>
            </div>
            <ul className="space-y-2 text-sm">
              {toc.map((item) => (
                <li
                  key={item.id}
                  style={{ paddingLeft: `${(item.level - 2) * 16}px` }}
                >
                  <button
                    onClick={() => scrollToHeading(item.id)}
                    className="text-left font-medium opacity-80 hover:opacity-100 hover:text-[#FF7A00] transition-colors flex items-center gap-1.5"
                  >
                    <ChevronRight className="w-3 h-3 shrink-0 text-[#FF7A00]" />
                    <span>{item.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Article Header */}
        <header className={`mx-auto ${getLineWidthClass()} mt-4 mb-10`}>
          
          {/* Main Title */}
          <h1 className={`font-serif-reading text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.25] mb-4`}>
            {article.title}
          </h1>

          {/* Subtitle */}
          {article.subtitle && (
            <p className="text-base sm:text-lg opacity-70 leading-relaxed mb-8">
              {article.subtitle}
            </p>
          )}

          {/* Author Card & Actions Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-black/10 dark:border-white/10">
            
            {/* Top Author Row */}
            <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={article.author.avatar}
                  alt={article.author.name}
                  onClick={() => viewAuthor(article.author)}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover cursor-pointer shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span 
                      className="font-bold text-sm sm:text-base cursor-pointer hover:underline opacity-100 truncate" 
                      onClick={() => viewAuthor(article.author)}
                    >
                      {article.author.name}
                    </span>
                    {/* Compact Follow Button (Desktop / Larger screens) */}
                    <button
                      onClick={() => toggleFollowAuthor(article.author.name || article.author.handle, article.author.name)}
                      id="top-follow-author-btn"
                      className={`hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all shrink-0 ${
                        isFollowing
                          ? 'bg-transparent border border-stone-600 text-stone-300 dark:text-stone-300 hover:border-stone-400 hover:text-white'
                          : 'bg-[#7B78E5] text-white hover:bg-[#6c69d6] active:scale-95 shadow-xs'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#7B78E5]" />
                          <span>{currentLang === 'id' ? 'Mengikuti' : 'Following'}</span>
                        </>
                      ) : (
                        <span>{currentLang === 'id' ? 'Ikuti' : 'Follow'}</span>
                      )}
                    </button>
                  </div>
                  <div className="text-xs opacity-60 leading-snug mt-0.5">
                    {new Date(article.publishedAt).toLocaleDateString(currentLang === 'id' ? 'id-ID' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {article.readTimeMinutes} {t(currentLang, 'minRead')}
                  </div>
                </div>
              </div>

              {/* Compact Follow Button (Mobile screens) */}
              <button
                onClick={() => toggleFollowAuthor(article.author.name || article.author.handle, article.author.name)}
                id="top-follow-author-mobile-btn"
                className={`sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all shrink-0 ${
                  isFollowing
                    ? 'bg-transparent border border-stone-600 text-stone-300 dark:text-stone-300 hover:border-stone-400 hover:text-white'
                    : 'bg-[#7B78E5] text-white hover:bg-[#6c69d6] active:scale-95 shadow-xs'
                }`}
              >
                {isFollowing ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#7B78E5]" />
                    <span>{currentLang === 'id' ? 'Mengikuti' : 'Following'}</span>
                  </>
                ) : (
                  <span>{currentLang === 'id' ? 'Ikuti' : 'Follow'}</span>
                )}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 relative self-end sm:self-auto">
              {/* Like / Clap Quick Heart Button */}
              <button 
                onClick={() => toggleLike(article.id)}
                id="article-header-like-btn"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full transition-all text-xs font-semibold ${
                  isArticleLiked 
                    ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30' 
                    : 'bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 opacity-80 hover:opacity-100'
                }`}
                title={isArticleLiked ? 'Batal menyukai' : 'Sukai'}
              >
                <Heart className={`w-4 h-4 ${isArticleLiked ? 'fill-current text-rose-500' : 'opacity-70'}`} />
                <span>{article.likes ?? article.claps ?? 0}</span>
              </button>

              <button 
                onClick={() => {
                  const el = document.getElementById('comments-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="relative w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
              >
                <MessageSquare className="w-4 h-4 opacity-70" />
                {(article.comments?.length || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500/90 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {article.comments?.length}
                  </span>
                )}
              </button>

              <button 
                onClick={() => setShowSettings(!showSettings)}
                className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors font-serif italic font-bold text-sm opacity-80"
              >
                AA
              </button>

              <button 
                onClick={() => toggleBookmark(article.id)}
                className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                title={bookmarked ? (currentLang === 'id' ? 'Tersimpan' : 'Saved') : (currentLang === 'id' ? 'Simpan' : 'Save')}
              >
                <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current text-[#FF7A00]' : 'opacity-70'}`} />
              </button>

              <button 
                onClick={() => togglePinArticle(article.id)}
                id="article-header-pin-btn"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isPinned 
                    ? 'bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40' 
                    : 'bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100'
                }`}
                title={isPinned ? (currentLang === 'id' ? 'Lepas Sematan dari Pinned Posts' : 'Unpin from Pinned Posts') : (currentLang === 'id' ? 'Sematkan ke Pinned Posts' : 'Pin to Pinned Posts')}
              >
                <Pin className={`w-4 h-4 ${isPinned ? 'fill-current rotate-45' : ''}`} />
              </button>

              <button 
                onClick={() => handleShareArticle(article)}
                className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                title={currentLang === 'id' ? 'Bagikan' : 'Share'}
              >
                <Share2 className="w-4 h-4 opacity-70" />
              </button>

              {/* Preferences Dropdown Menu (Anchored to AA button) */}
              {showSettings && (
                <div className={`absolute right-12 top-12 w-72 p-4 rounded-2xl shadow-xl border z-50 text-xs space-y-4 ${
                  isDark ? 'bg-[#1e1e1c] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                }`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-sm">Appearance</span>
                    <button onClick={() => setShowSettings(false)} className="opacity-50 hover:opacity-100">Close</button>
                  </div>
                  {/* Theme Select */}
                  <div className="space-y-1.5">
                    <label className="font-semibold opacity-70">Theme</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => updateReadingSettings({ theme: 'light' })}
                        className={`p-2 rounded-lg border text-center font-medium flex items-center justify-center gap-1.5 ${
                          readingSettings.theme === 'light' ? 'bg-[#FF7A00]/10 border-[#FF7A00] text-[#FF7A00] font-bold' : 'border-stone-200 bg-stone-50 text-stone-800'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" /> Light
                      </button>
                      <button
                        onClick={() => updateReadingSettings({ theme: 'sepia' })}
                        className={`p-2 rounded-lg border text-center font-medium flex items-center justify-center gap-1.5 ${
                          readingSettings.theme === 'sepia' ? 'bg-[#ebd9bd] border-[#b08b59] text-[#3d312a] font-bold' : 'border-[#e0d6c5] bg-[#f4ecdf] text-[#3d312a]'
                        }`}
                      >
                        <Coffee className="w-3.5 h-3.5" /> Sepia
                      </button>
                      <button
                        onClick={() => updateReadingSettings({ theme: 'dark' })}
                        className={`p-2 rounded-lg border text-center font-medium flex items-center justify-center gap-1.5 ${
                          readingSettings.theme === 'dark' ? 'bg-stone-800 border-[#FF7A00] text-[#FF7A00] font-bold' : 'border-stone-700 bg-stone-900 text-stone-200'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5" /> Dark
                      </button>
                    </div>
                  </div>

                  {/* Font Type Select */}
                  <div className="space-y-1.5">
                    <label className="font-semibold opacity-70">Font Family</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => updateReadingSettings({ font: 'serif' })}
                        className={`p-2 rounded-lg border text-center font-serif-reading text-sm ${
                          readingSettings.font === 'serif' ? 'border-[#FF7A00] bg-[#FF7A00]/10 font-bold' : 'border-stone-200/50'
                        }`}
                      >
                        Editorial Serif
                      </button>
                      <button
                        onClick={() => updateReadingSettings({ font: 'sans' })}
                        className={`p-2 rounded-lg border text-center font-sans-reading text-sm ${
                          readingSettings.font === 'sans' ? 'border-[#FF7A00] bg-[#FF7A00]/10 font-bold' : 'border-stone-200/50'
                        }`}
                      >
                        Modern Sans
                      </button>
                    </div>
                  </div>

                  {/* Font Size Select */}
                  <div className="space-y-1.5">
                    <label className="font-semibold opacity-70">Font Size</label>
                    <div className="flex items-center justify-between gap-1 p-1 bg-black/5 dark:bg-white/5 rounded-lg">
                      {(['sm', 'base', 'lg', 'xl'] as const).map((size) => (
                        <button
                          key={size}
                          onClick={() => updateReadingSettings({ fontSize: size })}
                          className={`flex-1 py-1.5 rounded-md font-semibold text-center transition-all ${
                            readingSettings.fontSize === size ? 'bg-white dark:bg-stone-700 shadow-xs' : 'opacity-60 hover:opacity-100'
                          }`}
                        >
                          {size === 'sm' ? 'S' : size === 'base' ? 'M' : size === 'lg' ? 'L' : 'XL'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Markdown Content Body */}
        <article
          ref={articleRef}
          onCopy={(e) => {
            e.preventDefault();
            showToast('Konten dilindungi', 'error');
          }}
          onCut={(e) => {
            e.preventDefault();
            showToast('Konten dilindungi', 'error');
          }}
          onContextMenu={(e) => {
            e.preventDefault();
          }}
          className={`relative select-none mx-auto ${getLineWidthClass()} ${getFontClass()} ${getFontSizeClass()} space-y-6 prose-custom
            before:content-['KuyMase.com'] before:fixed before:inset-0 before:flex before:items-center before:justify-center before:-z-10 before:text-[15vw] before:font-bold before:opacity-[0.02] before:-rotate-12 before:pointer-events-none before:whitespace-nowrap`}
        >
          <ReactMarkdown
            components={{
              h2: ({ node, children, ...props }) => {
                const text = String(children);
                const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                return (
                  <h2
                    id={id}
                    className="font-serif-reading text-2xl sm:text-3xl font-bold tracking-tight mt-10 mb-4 pt-4 border-t border-black/5 dark:border-white/5 scroll-mt-20 select-none"
                    {...props}
                  >
                    {children}
                  </h2>
                );
              },
              h3: ({ node, children, ...props }) => {
                const text = String(children);
                const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                return (
                  <h3
                    id={id}
                    className="font-serif-reading text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 scroll-mt-20 text-amber-900 dark:text-amber-300 select-none"
                    {...props}
                  >
                    {children}
                  </h3>
                );
              },
              p: ({ node, children, ...props }) => (
                <p className="my-4 leading-[1.78] font-normal select-none" {...props}>
                  {children}
                </p>
              ),
              blockquote: ({ node, children, ...props }) => (
                <blockquote
                  className="my-6 pl-5 border-l-4 border-amber-600 italic opacity-90 text-lg leading-relaxed select-none"
                  {...props}
                >
                  {children}
                </blockquote>
              ),
              ul: ({ node, children, ...props }) => (
                <ul className="my-4 space-y-2 list-disc list-outside pl-6 select-none" {...props}>
                  {children}
                </ul>
              ),
              ol: ({ node, children, ...props }) => (
                <ol className="my-4 space-y-2 list-decimal list-outside pl-6 select-none" {...props}>
                  {children}
                </ol>
              ),
              li: ({ node, children, ...props }) => (
                <li className="leading-relaxed select-none" {...props}>
                  {children}
                </li>
              ),
              code: ({ node, className, children, ...props }) => {
                const isInline = !String(children).includes('\n');
                if (isInline) {
                  return (
                    <code className="font-mono-code px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[0.88em] font-medium text-amber-800 dark:text-amber-300 select-auto" {...props}>
                      {children}
                    </code>
                  );
                }
                const codeString = String(children).replace(/\n$/, '');
                const snippetId = 'code-' + Math.random().toString(36).substring(2, 7);
                return (
                  <div className="relative my-6 rounded-xl overflow-hidden bg-stone-950 text-stone-100 shadow-md border border-stone-800 not-prose select-auto">
                    <div className="flex items-center justify-between px-4 py-2 bg-stone-900/90 border-b border-stone-800 text-xs text-stone-400">
                      <span className="font-mono-code">Code Block</span>
                      <button
                        onClick={() => handleCopyCode(codeString, snippetId)}
                        className="flex items-center gap-1.5 hover:text-stone-200 transition-colors p-1"
                      >
                        {copiedCodeId === snippetId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400 font-semibold">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 overflow-x-auto text-xs sm:text-sm font-mono-code leading-relaxed text-stone-200">
                      <code>{children}</code>
                    </pre>
                  </div>
                );
              },
              hr: () => (
                <hr className="my-8 border-black/10 dark:border-white/10" />
              ),
              img: ({ src, alt }) => (
                <div className="my-6 rounded-xl overflow-hidden shadow-xs relative select-none">
                  <img 
                    src={src} 
                    alt={alt} 
                    className="w-full object-cover pointer-events-none" 
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  {alt && <p className="text-xs text-center opacity-60 mt-2 italic">{alt}</p>}
                </div>
              ),
            }}
          >
            {article.content}
          </ReactMarkdown>
        </article>

        {/* Big Interactive Clap & Share Footer */}
        <div className={`mx-auto ${getLineWidthClass()} my-12 p-6 sm:p-8 rounded-2xl border text-center space-y-4 ${
          isDark ? 'bg-[#1a1917] border-stone-800' : isSepia ? 'bg-[#ede3d1] border-[#dfd5c4]' : 'bg-white border-stone-200 shadow-sm'
        }`}>
          <h3 className="font-serif-reading text-xl sm:text-2xl font-bold">
            {currentLang === 'id' ? 'Menyukai tulisan ini?' : 'Enjoyed this perspective?'}
          </h3>
          <p className="text-xs sm:text-sm opacity-70 max-w-md mx-auto leading-relaxed">
            {currentLang === 'id' 
              ? `Tunjukkan apresiasi Anda kepada ${article.author.name} dengan bertepuk tangan atau membagikan cerita ini.` 
              : `Show your appreciation to ${article.author.name} by clapping or sharing with your network.`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 pt-2 max-w-lg mx-auto w-full">
            <button
              onClick={handleClap}
              id="article-big-clap-btn"
              className={`flex-1 min-w-[115px] sm:min-w-[130px] flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm active:scale-95 transition-all shadow-md shrink-0 cursor-pointer ${
                isArticleLiked
                  ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-900/20'
                  : 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/30'
              }`}
            >
              <Heart className={`w-4 h-4 sm:w-5 sm:h-5 ${isArticleLiked ? 'fill-current' : ''} shrink-0`} />
              <span className="whitespace-nowrap">{article.likes ?? article.claps ?? 0} {currentLang === 'id' ? 'Suka' : 'Likes'}</span>
            </button>

            <button
              onClick={() => toggleBookmark(article.id)}
              id="article-big-bookmark-btn"
              className={`flex-1 min-w-[95px] sm:min-w-[110px] flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm transition-all border shrink-0 ${
                bookmarked
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'border-black/20 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''} shrink-0`} />
              <span className="whitespace-nowrap">{bookmarked ? t(currentLang, 'saved') : t(currentLang, 'save')}</span>
            </button>

            <button
              onClick={() => togglePinArticle(article.id)}
              id="article-big-pin-btn"
              className={`flex-1 min-w-[95px] sm:min-w-[110px] flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm transition-all border shrink-0 cursor-pointer ${
                isPinned
                  ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                  : 'border-black/20 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10 text-[#cbc3d7]'
              }`}
              title={isPinned ? (currentLang === 'id' ? 'Lepas Sematan' : 'Unpin') : (currentLang === 'id' ? 'Sematkan ke Pinned Posts' : 'Pin to Pinned Posts')}
            >
              <Pin className={`w-4 h-4 ${isPinned ? 'fill-current rotate-45' : ''} shrink-0`} />
              <span className="whitespace-nowrap">{isPinned ? (currentLang === 'id' ? 'Disematkan' : 'Pinned') : (currentLang === 'id' ? 'Sematkan' : 'Pin')}</span>
            </button>

            <button
              onClick={() => handleShareArticle(article)}
              id="article-big-share-btn"
              className="flex-1 min-w-[95px] sm:min-w-[110px] flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm border border-black/20 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10 transition-all shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{t(currentLang, 'share')}</span>
            </button>
          </div>
        </div>

        {/* Author Bio Footer Card */}
        <div className={`mx-auto ${getLineWidthClass()} my-12 p-6 sm:p-8 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-start gap-6 ${
          isDark ? 'bg-[#181816] border-stone-800' : isSepia ? 'bg-[#f4ecdf] border-[#dfd5c4]' : 'bg-stone-50 border-stone-200'
        }`}>
          <img
            src={article.author.avatar}
            alt={article.author.name}
            onClick={() => viewAuthor(article.author)}
            className="w-20 h-20 rounded-full object-cover ring-4 ring-amber-600/20 cursor-pointer shrink-0"
          />
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div>
              <h3 
                onClick={() => viewAuthor(article.author)}
                className="font-bold text-lg hover:text-amber-600 cursor-pointer transition-colors"
              >
                {currentLang === 'id' ? `Ditulis oleh ${article.author.name}` : `Written by ${article.author.name}`}
              </h3>
              <p className="text-xs opacity-60 font-medium">{article.author.handle} • {article.author.role}</p>
            </div>
            <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
              {article.author.bio}
            </p>
          </div>
        </div>

        {/* Reader Comments Section */}
        <section className={`mx-auto ${getLineWidthClass()} my-14 space-y-8`} id="comments-section">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 sm:gap-4 pb-4 border-b border-black/10 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-amber-600 shrink-0" />
              <h3 className="font-serif-reading text-2xl font-bold whitespace-nowrap">
                {t(currentLang, 'comments')} <span className="font-sans text-xl font-normal opacity-80">({article.comments?.length || 0})</span>
              </h3>
            </div>
            <span className="text-xs opacity-60 font-medium sm:text-right">
              {currentLang === 'id' ? 'Perspektif bermakna sangat disambut' : 'Thoughtful perspectives welcome'}
            </span>
          </div>

          {/* New Comment Box */}
          <form onSubmit={handlePostComment} className={`p-5 rounded-2xl border shadow-xs space-y-3 ${
            isDark ? 'bg-[#181816] border-stone-800' : isSepia ? 'bg-[#f4ecdf] border-[#dfd5c4]' : 'bg-white border-stone-200'
          }`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
                placeholder={currentLang === 'id' ? 'Nama Anda (opsional)' : 'Your name (optional)'}
                className="w-full px-3 py-2 text-xs rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
            <textarea
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t(currentLang, 'writeComment')}
              className="w-full p-3 text-sm rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none"
              required
            />
            <div className="flex justify-end">
              <button
                type="submit"
                id="post-comment-btn"
                disabled={!commentText.trim()}
                className="flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white dark:bg-white dark:text-stone-900 rounded-full text-xs font-bold disabled:opacity-40 hover:opacity-90 transition-all shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t(currentLang, 'postComment')}</span>
              </button>
            </div>
          </form>

          {/* Comment List */}
          <div className="space-y-4">
            {(!article.comments || article.comments.length === 0) && (
              <p className="text-center py-8 text-xs opacity-50 italic">
                {currentLang === 'id' ? 'Jadilah yang pertama membagikan pendapat Anda tentang cerita ini.' : 'Be the first to share your thoughts on this story.'}
              </p>
            )}

            {article.comments?.map((comment) => (
              <div
                key={comment.id}
                id={`comment-${comment.id}`}
                className={`p-4 rounded-xl border space-y-2 ${
                  isDark ? 'bg-[#181816] border-stone-800' : isSepia ? 'bg-[#ede3d1]/60 border-[#dfd5c4]' : 'bg-stone-50/80 border-stone-200/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={comment.authorAvatar}
                      alt={comment.authorName}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                    <div>
                      <h5 className="text-xs font-bold">{comment.authorName}</h5>
                      <p className="text-[10px] opacity-50">
                        {new Date(comment.createdAt).toLocaleDateString(currentLang === 'id' ? 'id-ID' : 'en-US')}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => likeComment(article.id, comment.id)}
                    id={`like-comment-${comment.id}`}
                    className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-all ${
                      comment.isLikedByUser
                        ? 'bg-rose-100 text-rose-700 font-bold'
                        : 'opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>{comment.likes}</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm opacity-90 pl-9.5 leading-relaxed">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Stories Grid */}
        {relatedArticles.length > 0 && (
          <section className="mt-10 mb-4 pt-6 border-t border-black/10 dark:border-white/10">
            <h3 className="font-serif-reading text-2xl font-bold mb-6">
              {t(currentLang, 'relatedArticles')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((relRaw) => {
                const rel = getLocalizedArticle(relRaw, currentLang);
                return (
                  <div
                    key={rel.id}
                    onClick={() => readArticle(relRaw)}
                    className={`group rounded-2xl overflow-hidden border p-4 cursor-pointer transition-all hover:shadow-md ${
                      isDark ? 'bg-[#1a1917] border-stone-800' : isSepia ? 'bg-[#f4ecdf] border-[#dfd5c4]' : 'bg-white border-stone-200'
                    }`}
                  >
                    <img
                      src={rel.coverImage}
                      alt={rel.title}
                      className="w-full h-36 object-cover rounded-xl mb-3 group-hover:scale-102 transition-transform"
                    />
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-amber-600">
                        {rel.category}
                      </span>
                      <h4 className="font-serif-reading text-base font-bold line-clamp-2 group-hover:text-amber-600 transition-colors">
                        {rel.title}
                      </h4>
                      <p className="text-xs opacity-60 line-clamp-2">
                        {rel.subtitle || rel.summary}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </main>

      {/* Share Modal Dialog */}
      {isShareModalOpen && (
        <ShareModal article={article} onClose={() => setIsShareModalOpen(false)} />
      )}

    </div>
  );
};
