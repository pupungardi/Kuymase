import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useBlog } from '../context/BlogContext';
import { sanitizeContent, sanitizePlainText } from '../utils/security';
import confetti from 'canvas-confetti';
import { 
  ArrowLeft, 
  ImagePlus, 
  FolderOpen, 
  Bold, 
  Italic, 
  Heading1, 
  Heading2, 
  List, 
  ListOrdered, 
  Link as LinkIcon, 
  Image as ImageIcon,
  Code,
  Upload,
  Trash2,
  Camera,
  X,
  Check,
  Globe,
  Bookmark,
  Save,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const ArticleEditor: React.FC = () => {
  const { 
    currentArticle, 
    saveArticle, 
    saveDraft,
    navigateToFeed, 
    readArticle, 
    showToast,
    currentLang
  } = useBlog();

  // Form Fields
  const [title, setTitle] = useState(currentArticle?.title || '');
  const [content, setContent] = useState(currentArticle?.content || '');
  const [category, setCategory] = useState(currentArticle?.category || '');
  const [coverImage, setCoverImage] = useState(currentArticle?.coverImage || '');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  
  // Track if current article was published to prevent auto-drafting after publish
  const isPublishedRef = useRef(false);
  const draftIdRef = useRef<string>(currentArticle?.id || 'draft-' + Date.now());
  const titleRef = useRef(title);
  const contentRef = useRef(content);
  const categoryRef = useRef(category);
  const coverImageRef = useRef(coverImage);

  // Keep refs in sync for unmount/exit auto-saving
  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    categoryRef.current = category;
  }, [category]);

  useEffect(() => {
    coverImageRef.current = coverImage;
  }, [coverImage]);
  
  // Modals & UI States
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlTarget, setUrlTarget] = useState<'cover' | 'inline'>('cover');
  const [isDraggingOverCover, setIsDraggingOverCover] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const inlineFileInputRef = useRef<HTMLInputElement>(null);

  // Markdown Formatting Insert Helper
  const insertFormatting = (prefix: string, suffix = '', placeholder = 'text') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end) || placeholder;

    const replacement = `${prefix}${selected}${suffix}`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 50);
  };

  // Process File to Base64
  const processImageFile = (file: File, target: 'cover' | 'inline') => {
    if (!file.type.startsWith('image/')) {
      showToast('Harap pilih file gambar yang valid (JPG, PNG, GIF, WebP)', 'error');
      return;
    }

    // 8MB limit
    if (file.size > 8 * 1024 * 1024) {
      showToast('Ukuran file gambar maksimal 8MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        if (target === 'cover') {
          setCoverImage(result);
          showToast('Gambar sampul berhasil diunggah!', 'success');
        } else {
          // Insert into markdown at cursor
          const textarea = textareaRef.current;
          const start = textarea?.selectionStart ?? content.length;
          const end = textarea?.selectionEnd ?? content.length;
          const markdownImage = `\n\n![${file.name.replace(/\.[^/.]+$/, '')}](${result})\n\n`;
          const newContent = content.substring(0, start) + markdownImage + content.substring(end);
          setContent(newContent);
          showToast('Gambar berhasil disisipkan ke artikel!', 'success');
        }
      }
    };
    reader.onerror = () => {
      showToast('Gagal membaca file gambar', 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file, 'cover');
    }
    // reset input so the same file can be selected again
    e.target.value = '';
  };

  const handleInlineFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file, 'inline');
    }
    e.target.value = '';
  };

  // Drag and Drop for Cover Image
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOverCover(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOverCover(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOverCover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file, 'cover');
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      showToast('Masukkan URL gambar yang valid', 'error');
      return;
    }

    if (urlTarget === 'cover') {
      setCoverImage(cleanUrl);
      showToast('Gambar sampul diperbarui dari URL', 'success');
    } else {
      const textarea = textareaRef.current;
      const start = textarea?.selectionStart ?? content.length;
      const end = textarea?.selectionEnd ?? content.length;
      const markdownImage = `\n\n![Gambar](${cleanUrl})\n\n`;
      const newContent = content.substring(0, start) + markdownImage + content.substring(end);
      setContent(newContent);
      showToast('Gambar URL disisipkan ke artikel', 'success');
    }

    setUrlInput('');
    setIsUrlModalOpen(false);
  };

  const handleSaveDraft = useCallback((isSilent = false) => {
    const currentT = titleRef.current.trim();
    const currentC = contentRef.current.trim();

    if (!currentT && !currentC) {
      if (!isSilent) {
        showToast(currentLang === 'id' ? 'Tuliskan judul atau isi artikel sebelum menyimpan draf' : 'Write a title or content before saving draft', 'error');
      }
      return false;
    }

    const cleanTitle = currentT ? sanitizePlainText(currentT, 150) : (currentLang === 'id' ? 'Draf Tanpa Judul' : 'Untitled Draft');
    const cleanContent = currentC ? sanitizeContent(currentC) : '';
    const normalizedCategory = categoryRef.current.trim() 
      ? sanitizePlainText(categoryRef.current.trim(), 40).toLowerCase().replace(/[^a-z0-9]+/g, '-') 
      : 'tutorial';

    saveDraft({
      id: draftIdRef.current,
      title: cleanTitle,
      subtitle: cleanTitle.length > 60 ? cleanTitle.substring(0, 60) + '...' : '',
      content: cleanContent,
      category: normalizedCategory,
      coverImage: coverImageRef.current || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1600&q=80',
      tags: currentArticle?.tags && currentArticle.tags.length > 0 ? currentArticle.tags : ['Draf', 'Catatan'],
      status: 'draft',
    });

    const now = new Date().toLocaleTimeString(currentLang === 'id' ? 'id-ID' : 'en-US', { hour: '2-digit', minute: '2-digit' });
    setLastSavedTime(now);
    return true;
  }, [saveDraft, currentArticle, showToast, currentLang]);

  // Auto save on exit or back navigation
  const handleBack = () => {
    if (!isPublishedRef.current && (title.trim() || content.trim())) {
      handleSaveDraft(true);
      showToast(currentLang === 'id' ? 'Perubahan disimpan ke Drafts' : 'Changes saved to Drafts', 'info');
    }
    navigateToFeed();
  };

  // Browser window unload listener
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isPublishedRef.current && (titleRef.current.trim() || contentRef.current.trim())) {
        handleSaveDraft(true);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // Also save on component unmount
      if (!isPublishedRef.current && (titleRef.current.trim() || contentRef.current.trim())) {
        handleSaveDraft(true);
      }
    };
  }, [handleSaveDraft]);

  const handlePublish = () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      showToast(currentLang === 'id' ? 'Judul cerita tidak boleh kosong' : 'Article title cannot be empty', 'error');
      return;
    }
    if (trimmedTitle.length > 150) {
      showToast(currentLang === 'id' ? 'Judul cerita maksimal 150 karakter' : 'Article title max 150 characters', 'error');
      return;
    }
    if (!trimmedContent) {
      showToast(currentLang === 'id' ? 'Konten tidak boleh kosong' : 'Article content cannot be empty', 'error');
      return;
    }
    if (trimmedContent.length > 50000) {
      showToast(currentLang === 'id' ? 'Konten cerita melebihi batas maksimal (50.000 karakter)' : 'Article content exceeds maximum limit', 'error');
      return;
    }

    const cleanTitle = sanitizePlainText(trimmedTitle, 150);
    const cleanContent = sanitizeContent(trimmedContent);
    const normalizedCategory = category.trim() 
      ? sanitizePlainText(category.trim(), 40).toLowerCase().replace(/[^a-z0-9]+/g, '-') 
      : 'tutorial';

    // Auto-derive smart tags
    const categoryTagMap: Record<string, string[]> = {
      artikel: ['Artikel', 'Editorial', 'Opini', 'Wawasan'],
      tutorial: ['Tutorial', 'Coding', 'Panduan', 'Web Dev'],
      'cyber-security': ['Cyber Security', 'Keamanan', 'Proteksi Data', 'Privacy'],
      technology: ['Teknologi', 'Engineering', 'Software', 'Cloud'],
      ai: ['AI', 'Machine Learning', 'Artificial Intelligence', 'Future'],
      design: ['Desain UI/UX', 'Tipografi', 'Visual Design', 'Interface'],
      gadget: ['Gadget', 'Hardware', 'Smartphone', 'Review'],
      culinary: ['Kuliner', 'Food', 'Gastronomi', 'Resep'],
    };

    const smartTags = categoryTagMap[normalizedCategory] || ['Artikel', 'Wawasan'];

    isPublishedRef.current = true;

    const published = saveArticle({
      id: currentArticle?.id || draftIdRef.current,
      title: cleanTitle,
      subtitle: cleanTitle.length > 60 ? cleanTitle.substring(0, 60) + '...' : '',
      content: cleanContent,
      category: normalizedCategory || 'tutorial',
      coverImage: coverImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1600&q=80',
      tags: currentArticle?.tags && currentArticle.tags.length > 0 ? currentArticle.tags : smartTags,
      summary: cleanTitle,
      keyTakeaways: [],
    });

    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.6 },
    });

    readArticle(published);
  };

  return (
    <div className="bg-[#131313] text-[#e5e2e1] font-sans antialiased min-h-screen flex flex-col pb-4">
      {/* Hidden File Inputs for real file uploads */}
      <input 
        ref={coverFileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/webp, image/gif"
        onChange={handleCoverFileChange}
        className="hidden"
        aria-hidden="true"
      />
      <input 
        ref={inlineFileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/webp, image/gif"
        onChange={handleInlineFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* TopAppBar */}
      <header className="bg-[#131313] w-full top-0 z-50 sticky border-b border-[#494454]/30">
        <div className="flex justify-between items-center w-full px-4 py-2 h-14 max-w-5xl mx-auto">
          <div className="flex items-center gap-3">
            <button 
              onClick={handleBack}
              className="text-[#cbc3d7] hover:opacity-80 transition-opacity flex items-center justify-center p-2 -ml-2 rounded-full hover:bg-[#201f22]"
              aria-label={currentLang === 'id' ? 'Kembali' : 'Back'}
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-[17px] sm:text-[19px] leading-tight font-semibold text-[#e5e2e1]">
                {currentLang === 'id' ? 'Tulis Cerita Baru' : 'Write New Story'}
              </h1>
              {lastSavedTime && (
                <div className="flex items-center gap-1 text-[11px] text-[#a49db2]">
                  <Clock className="w-3 h-3 text-emerald-400" />
                  <span>{currentLang === 'id' ? `Draf tersimpan ${lastSavedTime}` : `Draft saved at ${lastSavedTime}`}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button 
              onClick={() => handleSaveDraft(false)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium text-[#cbc3d7] bg-[#201f22] hover:bg-[#2a292d] hover:text-white border border-[#494454]/40 transition-all active:scale-95 shadow-sm"
              title={currentLang === 'id' ? 'Simpan ke Drafts' : 'Save to Drafts'}
            >
              <Save className="w-3.5 h-3.5 text-[#cbbeff]" />
              <span>{currentLang === 'id' ? 'Simpan Draf' : 'Save Draft'}</span>
            </button>

            <button 
              onClick={handlePublish}
              className="bg-[#8B5CF6] hover:bg-[#7C3AED] active:scale-95 text-white px-4 py-1.5 rounded-full text-[12px] font-semibold tracking-wide transition-all shadow-md flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{currentLang === 'id' ? 'Terbitkan' : 'Publish'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col w-full max-w-3xl mx-auto pb-[calc(90px+env(safe-area-inset-bottom))]">
        {/* Feature Image Upload Area */}
        <section className="px-4 py-6">
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`w-full min-h-48 rounded-2xl border-2 border-dashed transition-all relative overflow-hidden flex flex-col items-center justify-center ${
              isDraggingOverCover 
                ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 scale-[1.01]' 
                : coverImage 
                  ? 'border-transparent bg-[#1f1f23]' 
                  : 'border-[#494454] bg-[#222226] hover:border-[#8B5CF6]/60 hover:bg-[#28282d]'
            }`}
          >
            {coverImage ? (
              <div className="w-full relative group">
                <img 
                  src={coverImage} 
                  alt="Cover Preview" 
                  className="w-full h-56 object-cover rounded-2xl shadow-inner" 
                />
                
                {/* Overlay Action Buttons */}
                <div className="absolute inset-0 bg-black/50 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => coverFileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs font-semibold shadow-lg transition-all active:scale-95"
                  >
                    <Camera className="w-4 h-4 text-[#8B5CF6]" />
                    <span>Ganti Foto</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUrlTarget('cover');
                      setUrlInput(coverImage.startsWith('http') ? coverImage : '');
                      setIsUrlModalOpen(true);
                    }}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs font-semibold shadow-lg transition-all active:scale-95"
                  >
                    <Globe className="w-4 h-4 text-sky-400" />
                    <span>Ganti URL</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/80 hover:bg-rose-500 backdrop-blur-md text-white text-xs font-semibold shadow-lg transition-all active:scale-95"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center flex flex-col items-center justify-center">
                <button
                  type="button"
                  onClick={() => coverFileInputRef.current?.click()}
                  className="w-14 h-14 bg-[#2a2a30] hover:bg-[#8B5CF6]/20 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-105 transition-all text-[#cbc3d7] hover:text-[#8B5CF6] shadow-md border border-white/5 active:scale-95 cursor-pointer"
                >
                  <ImagePlus className="w-7 h-7" />
                </button>

                <h3 className="text-[15px] font-semibold text-[#e5e2e1] mb-1">
                  Pilih Gambar Utama (Cover)
                </h3>
                <p className="text-xs text-[#cbc3d7]/70 mb-4 max-w-xs">
                  Klik untuk unggah dari perangkat atau seret (drag & drop) gambar ke sini
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => coverFileInputRef.current?.click()}
                    className="px-4 py-2 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl text-xs font-semibold shadow-md active:scale-95 transition-all flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah dari File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUrlTarget('cover');
                      setUrlInput('');
                      setIsUrlModalOpen(true);
                    }}
                    className="px-4 py-2 bg-[#2a2a30] hover:bg-[#35353d] text-[#cbc3d7] rounded-xl text-xs font-medium border border-[#494454]/40 active:scale-95 transition-all flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Tempel URL</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Title Input */}
        <section className="px-4 pb-2">
          <input 
            type="text" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-transparent text-[28px] leading-[36px] font-bold text-[#e5e2e1] placeholder:text-[#cbc3d7]/40 border-none focus:ring-0 px-0 py-2 outline-none" 
            placeholder="Judul Cerita..." 
          />
        </section>

        {/* Category Selector */}
        <section className="px-4 py-2 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'artikel', label: 'Artikel' },
              { id: 'tutorial', label: 'Tutorial' },
              { id: 'cyber-security', label: 'Cyber Security' },
              { id: 'technology', label: 'Teknologi' },
              { id: 'ai', label: 'AI & Future' },
              { id: 'design', label: 'Desain UI/UX' },
              { id: 'gadget', label: 'Gadget' },
              { id: 'culinary', label: 'Kuliner' },
            ].map((cat) => {
              const isSelected = category.toLowerCase().trim() === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FF7A00] text-white shadow-xs'
                      : 'bg-[#222226] text-[#cbc3d7] border border-[#494454]/40 hover:bg-[#2e2e34]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="bg-[#222226] rounded-xl p-1.5 flex items-center border border-[#494454]/30 focus-within:border-[#8B5CF6] transition-colors">
            <FolderOpen className="w-5 h-5 text-[#cbc3d7] ml-2 mr-1.5 shrink-0" />
            <input 
              type="text" 
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="flex-1 bg-transparent border-none focus:ring-0 text-[14px] text-[#e5e2e1] py-1.5 px-1 outline-none placeholder:text-[#cbc3d7]/40" 
              placeholder="Pilih kategori di atas atau ketik kategori kustom..." 
            />
          </div>
        </section>

        {/* Editor Area */}
        <section className="px-4 py-4 flex-1 flex flex-col">
          <textarea 
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full flex-1 bg-transparent text-[16px] leading-[26px] text-[#e5e2e1] placeholder:text-[#cbc3d7]/40 border-none focus:ring-0 px-0 py-2 outline-none resize-none min-h-[340px]" 
            placeholder="Mulai menulis ceritamu di sini (dukung format Markdown & gambar)..." 
          />
        </section>
      </main>

      {/* Formatting Toolbar - Fixed at Bottom */}
      <section className="fixed bottom-0 left-0 right-0 bg-[#131313]/95 border-t border-[#494454]/20 z-50 backdrop-blur-md shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] pb-[env(safe-area-inset-bottom)]">
        <div className="px-2 py-2">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none mask-fade-right">
            {[
              { icon: Bold, action: () => insertFormatting('**', '**'), title: 'Tebal' },
              { icon: Italic, action: () => insertFormatting('*', '*'), title: 'Miring' },
              { icon: Heading1, action: () => insertFormatting('# ', ''), title: 'Heading 1' },
              { icon: Heading2, action: () => insertFormatting('## ', ''), title: 'Heading 2' },
              { icon: List, action: () => insertFormatting('- ', ''), title: 'Daftar' },
              { icon: ListOrdered, action: () => insertFormatting('1. ', ''), title: 'Daftar Angka' },
              { icon: LinkIcon, action: () => insertFormatting('[', '](url)', 'Teks Tautan'), title: 'Tautan' },
              { 
                icon: ImageIcon, 
                action: () => {
                  // Prompt user with choice: upload file or paste URL
                  inlineFileInputRef.current?.click();
                }, 
                title: 'Unggah Gambar ke Konten' 
              },
              { 
                icon: Globe, 
                action: () => {
                  setUrlTarget('inline');
                  setUrlInput('');
                  setIsUrlModalOpen(true);
                }, 
                title: 'Sisipkan Gambar via URL' 
              },
              { icon: Code, action: () => insertFormatting('\n```\n', '\n```\n', '// kode di sini'), title: 'Blok Kode' },
            ].map((btn, i) => (
              <button
                key={i}
                type="button"
                onClick={btn.action}
                aria-label={btn.title}
                title={btn.title}
                className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl text-[#cbc3d7] hover:bg-[#8B5CF6]/20 hover:text-[#8B5CF6] active:bg-[#8B5CF6]/30 transition-all duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/50 cursor-pointer"
              >
                <btn.icon className="w-5 h-5" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* URL Input Modal (No window.prompt for rock-solid mobile & iframe support) */}
      <AnimatePresence>
        {isUrlModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUrlModalOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-[#1e1e23] border border-[#383842] rounded-2xl p-6 shadow-2xl z-10 text-white"
            >
              <button 
                type="button"
                onClick={() => setIsUrlModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-stone-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/20 text-[#8B5CF6] flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    {urlTarget === 'cover' ? 'URL Gambar Sampul' : 'Sisipkan Gambar dari URL'}
                  </h3>
                  <p className="text-xs text-[#cbc3d7]/70">
                    Masukkan tautan langsung gambar (https://...)
                  </p>
                </div>
              </div>

              <form onSubmit={handleUrlSubmit} className="space-y-4">
                <div>
                  <input 
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    autoFocus
                    required
                    className="w-full px-3.5 py-3 text-sm rounded-xl bg-[#282830] border border-[#3e3e4a] text-white placeholder:text-stone-500 focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                {/* Preset suggestions */}
                <div>
                  <div className="text-[11px] uppercase font-bold text-stone-400 mb-2">Pilihan Gambar Sampel:</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { name: 'Teknologi', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80' },
                      { name: 'Desain', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=800&q=80' },
                      { name: 'Cyber', url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80' },
                    ].map((preset, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setUrlInput(preset.url)}
                        className="p-2 rounded-lg bg-[#282830] hover:bg-[#8B5CF6]/20 border border-white/5 text-[11px] text-left truncate transition-colors text-stone-300 hover:text-white"
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsUrlModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 text-xs font-semibold transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Terapkan</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
