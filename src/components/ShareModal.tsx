import React, { useState } from 'react';
import { Article } from '../types';
import { useBlog } from '../context/BlogContext';
import { getArticleShareUrl, copyToClipboard } from '../utils/share';
import { X, Copy, Check, Share2, Twitter, Linkedin, Mail } from 'lucide-react';

interface ShareModalProps {
  article: Article;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ article, onClose }) => {
  const { showToast, currentLang, readingSettings } = useBlog();
  const [copied, setCopied] = useState(false);
  const shareUrl = getArticleShareUrl(article);
  const isDark = readingSettings.theme === 'dark';

  const handleCopy = async () => {
    const success = await copyToClipboard(shareUrl, showToast, currentLang);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleTwitter = () => {
    const text = encodeURIComponent(`"${article.title}" by ${article.author.name}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const handleLinkedin = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const handleEmail = () => {
    const subject = encodeURIComponent(`Read: ${article.title}`);
    const body = encodeURIComponent(`Thought you might enjoy reading this article:\n\n${article.title}\n${article.subtitle || article.summary}\n\nLink: ${shareUrl}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div 
      id="share-modal-overlay" 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className={`rounded-2xl max-w-md w-full p-6 shadow-2xl border animate-in fade-in zoom-in-95 duration-200 ${
          isDark 
            ? 'bg-[#1C1C20] border-[#2C2C2E] text-white' 
            : 'bg-white border-stone-200 text-stone-900'
        }`}
      >
        <div className={`flex items-center justify-between pb-4 border-b ${
          isDark ? 'border-[#2C2C2E]' : 'border-stone-100'
        }`}>
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-[#FF7A00]" />
            <h3 className="text-lg font-bold">
              {currentLang === 'id' ? 'Bagikan Cerita' : 'Share Story'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'text-stone-400 hover:text-white hover:bg-white/10' : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          <div className={`p-3 rounded-xl border ${
            isDark ? 'bg-[#252529] border-[#343438]' : 'bg-stone-50 border-stone-200'
          }`}>
            <h4 className="font-serif-reading font-bold text-sm line-clamp-1">{article.title}</h4>
            <p className={`text-xs line-clamp-1 mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>{article.author.name}</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={handleTwitter}
              id="share-twitter-btn"
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-2 cursor-pointer ${
                isDark 
                  ? 'border-[#2C2C2E] bg-[#252529] hover:border-[#FF7A00] hover:bg-[#2c2c32]' 
                  : 'border-stone-200 hover:bg-stone-50 hover:border-stone-400'
              }`}
            >
              <Twitter className="w-5 h-5 text-[#FF7A00]" />
              <span className={`text-xs font-semibold ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>X / Twitter</span>
            </button>

            <button
              onClick={handleLinkedin}
              id="share-linkedin-btn"
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-2 cursor-pointer ${
                isDark 
                  ? 'border-[#2C2C2E] bg-[#252529] hover:border-[#38bdf8] hover:bg-[#2c2c32]' 
                  : 'border-stone-200 hover:bg-stone-50 hover:border-stone-400'
              }`}
            >
              <Linkedin className="w-5 h-5 text-blue-400" />
              <span className={`text-xs font-semibold ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>LinkedIn</span>
            </button>

            <button
              onClick={handleEmail}
              id="share-email-btn"
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-2 cursor-pointer ${
                isDark 
                  ? 'border-[#2C2C2E] bg-[#252529] hover:border-emerald-500 hover:bg-[#2c2c32]' 
                  : 'border-stone-200 hover:bg-stone-50 hover:border-stone-400'
              }`}
            >
              <Mail className="w-5 h-5 text-emerald-400" />
              <span className={`text-xs font-semibold ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>Email</span>
            </button>
          </div>

          <div className="space-y-1.5 pt-2">
            <label className={`text-xs font-medium ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              {currentLang === 'id' ? 'Salin tautan permanen artikel' : 'Copy permanent story link'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className={`flex-1 px-3 py-2 text-xs border rounded-lg select-all focus:outline-none font-mono ${
                  isDark 
                    ? 'bg-[#121214] border-[#2C2C2E] text-stone-300' 
                    : 'bg-stone-100 border-stone-200 text-stone-600'
                }`}
              />
              <button
                onClick={handleCopy}
                id="copy-link-btn"
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#FF7A00] text-white hover:bg-[#ff8a1a]'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (currentLang === 'id' ? 'Tersalin!' : 'Copied!') : (currentLang === 'id' ? 'Salin' : 'Copy')}</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
