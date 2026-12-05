import { Article } from '../types';
import { getArticleShareUrl } from './share';

export const DEFAULT_META = {
  siteName: 'KuyMase.com',
  title: 'KuyMase.com — Platform publikasi modern',
  description: 'Platform publikasi modern untuk berbagi pengetahuan, teknologi, seni desain, dan gagasan inspiratif.',
  image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1600&h=840&q=85',
  url: 'https://kuymase.com',
  type: 'article',
  card: 'summary_large_image',
};

/**
 * Ensures an image or URL is an absolute HTTPS/HTTP link
 */
export const toAbsoluteUrl = (url?: string, fallback = DEFAULT_META.image): string => {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();

  // If blob or data URI, use fallback public hosted image
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return fallback;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (trimmed.startsWith('/')) {
      return `${origin}${trimmed}`;
    }
    return `${origin}/${trimmed}`;
  }

  return fallback;
};

/**
 * Helper to get or create a meta tag with a specific attribute pair
 */
const setMetaTag = (attributeName: 'name' | 'property', attributeValue: string, content: string) => {
  if (typeof document === 'undefined') return;

  let element = document.querySelector(`meta[${attributeName}="${attributeValue}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attributeName, attributeValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
};

/**
 * Update document title and Open Graph / Twitter card meta tags at runtime
 */
export const updatePageMetadata = (options?: {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
}) => {
  if (typeof document === 'undefined') return;

  const title = options?.title ? `${options.title} — KuyMase.com` : DEFAULT_META.title;
  const rawTitle = options?.title || DEFAULT_META.title;
  const description = options?.description || DEFAULT_META.description;
  const image = toAbsoluteUrl(options?.image, DEFAULT_META.image);
  
  let url = DEFAULT_META.url;
  if (options?.url) {
    url = toAbsoluteUrl(options.url, typeof window !== 'undefined' ? window.location.href : DEFAULT_META.url);
  } else if (typeof window !== 'undefined') {
    url = window.location.href;
  }

  // 1. Browser Title
  document.title = title;

  // 2. Standard Meta Description
  setMetaTag('name', 'description', description);

  // 3. Open Graph Metadata
  setMetaTag('property', 'og:site_name', DEFAULT_META.siteName);
  setMetaTag('property', 'og:type', options?.type || DEFAULT_META.type);
  setMetaTag('property', 'og:title', rawTitle);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:image', image);
  setMetaTag('property', 'og:url', url);

  // 4. Twitter Card Metadata
  setMetaTag('name', 'twitter:card', DEFAULT_META.card);
  setMetaTag('name', 'twitter:title', rawTitle);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', image);
};

/**
 * Set page metadata for a specific article
 */
export const updateArticleMetadata = (article: Article, currentLang: 'id' | 'en' = 'id') => {
  const isId = currentLang === 'id';
  const title = isId ? (article.title_id || article.title) : (article.title || article.title_id);
  const excerpt = isId 
    ? (article.summary_id || article.subtitle_id || article.subtitle || article.summary || article.content_id?.slice(0, 160)) 
    : (article.summary || article.subtitle || article.subtitle_id || article.summary_id || article.content?.slice(0, 160));
  
  const shareUrl = getArticleShareUrl(article);
  const coverImage = toAbsoluteUrl(article.coverImage, DEFAULT_META.image);

  updatePageMetadata({
    title,
    description: excerpt,
    image: coverImage,
    url: shareUrl,
    type: 'article',
  });
};

/**
 * Restore default KuyMase metadata (e.g. on feed, bookmarks, write, profile)
 */
export const resetDefaultMetadata = () => {
  updatePageMetadata({
    title: DEFAULT_META.title,
    description: DEFAULT_META.description,
    image: DEFAULT_META.image,
    url: typeof window !== 'undefined' ? `${window.location.origin}/` : DEFAULT_META.url,
    type: 'website',
  });
};
