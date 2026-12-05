/**
 * Security & Content Sanitization Utilities for KuyMase.com
 */

/**
 * Strips script tags, javascript: pseudo-protocols, dangerous attributes, and inline event handlers
 */
export function sanitizeContent(input: string | null | undefined): string {
  if (!input) return '';
  let sanitized = String(input);

  // 1. Remove script tags and content within
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

  // 2. Remove iframe, object, embed, applet tags
  sanitized = sanitized.replace(/<\/?(?:iframe|object|embed|applet|form|input|textarea|button|base|meta|link)\b[^>]*>/gi, '');

  // 3. Remove inline event handlers (onerror=, onclick=, onload=, etc.)
  sanitized = sanitized.replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // 4. Remove javascript: and vbscript: URIs
  sanitized = sanitized.replace(/href\s*=\s*["']?\s*(?:javascript|vbscript|data):[^"'>\s]+/gi, 'href="#"');
  sanitized = sanitized.replace(/src\s*=\s*["']?\s*(?:javascript|vbscript):[^"'>\s]+/gi, 'src=""');

  return sanitized;
}

/**
 * Sanitizes plain text input (e.g. user names, short labels)
 */
export function sanitizePlainText(input: string | null | undefined, maxLength = 100): string {
  if (!input) return '';
  const trimmed = input.trim().slice(0, maxLength);
  // Strip any HTML tags completely for plain text fields
  return trimmed.replace(/<[^>]*>?/gm, '');
}

/**
 * Validates and sanitizes URLs
 */
export function sanitizeUrl(url: string | null | undefined, fallback = ''): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (/^(?:https?:\/\/|\/|data:image\/)/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

/**
 * Checks if an event target is an interactive form element (input, textarea, contenteditable)
 */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }
  return target.isContentEditable || Boolean(target.closest('input, textarea, [contenteditable="true"]'));
}
