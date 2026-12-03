import { LOCALE_OPTIONS, SUPPORTED_LOCALES, type Locale } from './types';

const STORAGE_KEY = 'tia-locale';

let current: Locale = 'zh-CN';
const listeners = new Set<() => void>();

function isLocale(value: string | null): value is Locale {
  return value !== null && (SUPPORTED_LOCALES as string[]).includes(value);
}

/** 把浏览器语言标签归一到站点支持的语言 */
function normalizeTag(tag: string): Locale | null {
  const value = tag.toLowerCase();
  if (value.startsWith('zh')) {
    return /hant|tw|hk|mo/.test(value) ? 'zh-TW' : 'zh-CN';
  }
  if (value.startsWith('fr')) return 'fr';
  if (value.startsWith('ja')) return 'ja';
  if (value.startsWith('en')) return 'en';
  return null;
}

function readStored(): Locale | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

function detect(): Locale {
  const stored = readStored();
  if (stored) return stored;
  const languages = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  for (const tag of languages) {
    const matched = normalizeTag(tag || '');
    if (matched) return matched;
  }
  return 'zh-CN';
}

function applyHtmlLang(locale: Locale) {
  const option = LOCALE_OPTIONS.find((item) => item.value === locale);
  document.documentElement.lang = option?.htmlLang || locale;
}

function emit() {
  listeners.forEach((listener) => listener());
}

/** 在首屏渲染前同步确定语言，避免中文闪现 */
export function initLocale(): Locale {
  current = detect();
  applyHtmlLang(current);
  return current;
}

export function getLocale(): Locale {
  return current;
}

export function setLocale(next: Locale) {
  if (!isLocale(next) || next === current) return;
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // 隐私模式下写入失败时忽略
  }
  applyHtmlLang(next);
  emit();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
