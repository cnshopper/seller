import { createI18n } from 'vue-i18n';
import zh from './zh';
import en from './en';

const saved = localStorage.getItem('cn_seller_lang') || 'en';

export const i18n = createI18n({
  legacy: false,
  locale: saved,
  fallbackLocale: 'en',
  messages: { zh, en },
});

export function setLocale(lang) {
  i18n.global.locale.value = lang;
  localStorage.setItem('cn_seller_lang', lang);
}
