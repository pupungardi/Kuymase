import { Article } from '../types';

/**
 * Constructs a canonical, absolute share URL for an article based on the current origin.
 */
export const getArticleShareUrl = (article: { id: string; slug?: string }): string => {
  if (typeof window === 'undefined') return `https://kuymase.com/article/${article.id}`;
  const origin = window.location.origin || `${window.location.protocol}//${window.location.host}`;
  return `${origin}/article/${article.id}`;
};

/**
 * Copies plain text to clipboard with fallback support for all browser environments.
 */
export const copyToClipboard = async (
  text: string,
  showToast?: (message: string, type?: 'success' | 'info' | 'error') => void,
  currentLang: 'id' | 'en' = 'id'
): Promise<boolean> => {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    if (showToast) {
      showToast(currentLang === 'id' ? 'Link disalin' : 'Link copied to clipboard', 'success');
    }
    return true;
  } catch (err) {
    console.error('Copy failed:', err);
    if (showToast) {
      showToast(currentLang === 'id' ? 'Gagal menyalin tautan' : 'Failed to copy link', 'error');
    }
    return false;
  }
};

/**
 * Triggers native Web Share API if supported and available; otherwise copies the URL to clipboard with toast notification.
 */
export const shareArticle = async (
  article: Article,
  showToast?: (message: string, type?: 'success' | 'info' | 'error') => void,
  currentLang: 'id' | 'en' = 'id'
): Promise<boolean> => {
  const url = getArticleShareUrl(article);
  const shareData: ShareData = {
    title: article.title,
    text: article.subtitle || article.summary || article.title,
    url: url,
  };

  // Attempt Web Share API first
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(shareData);
      return true;
    } catch (err: any) {
      // AbortError indicates user simply closed/cancelled the share picker - this is normal
      if (err?.name === 'AbortError') {
        return true;
      }
      // If Web Share failed with any other error (e.g. permission or unsupported scheme), fall back to clipboard
      console.warn('Web Share failed, falling back to clipboard copy:', err);
    }
  }

  // Fallback to clipboard copy
  return copyToClipboard(url, showToast, currentLang);
};
