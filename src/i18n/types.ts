import zhCN from './messages/zh-CN';

/** 站点支持的语言 */
export type Locale = 'zh-CN' | 'zh-TW' | 'en' | 'fr' | 'ja';

/** 所有可用的文案 key，由简体中文语言包推导 */
export type MessageKey = keyof typeof zhCN;

export interface LocaleOption {
  value: Locale;
  /** 用该语言自身的写法展示 */
  label: string;
  /** 写入 <html lang> 的值 */
  htmlLang: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { value: 'zh-CN', label: '简体中文', htmlLang: 'zh-CN' },
  { value: 'zh-TW', label: '繁體中文', htmlLang: 'zh-TW' },
  { value: 'en', label: 'English', htmlLang: 'en' },
  { value: 'fr', label: 'Français', htmlLang: 'fr' },
  { value: 'ja', label: '日本語', htmlLang: 'ja' },
];

export const SUPPORTED_LOCALES: Locale[] = LOCALE_OPTIONS.map((item) => item.value);
