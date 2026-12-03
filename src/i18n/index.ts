import { useEffect, useState } from 'preact/hooks';
import zhCN from './messages/zh-CN';
import zhTW from './messages/zh-TW';
import en from './messages/en';
import fr from './messages/fr';
import ja from './messages/ja';
import { getLocale, setLocale, subscribe } from './store';
import type { Locale, MessageKey } from './types';

type LocaleTable = Record<MessageKey, string>;

const TABLES: Record<Locale, LocaleTable> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  en,
  fr,
  ja,
};

function interpolate(template: string, params?: Record<string, string | number>) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

/** 读取当前语言的文案；可在组件外调用 */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const table = TABLES[getLocale()] || zhCN;
  const template = table[key] ?? zhCN[key] ?? key;
  return interpolate(template, params);
}

/** 组件内使用：语言变化时自动重渲染 */
export function useI18n() {
  const [locale, setCurrentLocale] = useState<Locale>(getLocale);
  useEffect(() => subscribe(() => setCurrentLocale(getLocale())), []);
  return { locale, t, setLocale };
}

export { getLocale, initLocale, setLocale, subscribe } from './store';
export type { Locale, MessageKey } from './types';
export { LOCALE_OPTIONS } from './types';
