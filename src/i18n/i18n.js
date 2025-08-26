import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import language files
import en from './locales/en.json';
import th from './locales/th.json';
import zh from './locales/zh.json';
import ja from './locales/ja.json';

// Country to language mapping
export const countryLanguageMap = {
  'in': 'en', // India -> English
  'th': 'th', // Thailand -> Thai
  'cn': 'zh', // China -> Chinese
  'jp': 'ja', // Japan -> Japanese
};

const resources = {
  en: { translation: en },
  th: { translation: th },
  zh: { translation: zh },
  ja: { translation: ja },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en', // Set English as default (India maps to English)
    fallbackLng: 'en',
    
    interpolation: {
      escapeValue: false, // react already does escaping
    },
    
    // Debug mode - set to false in production
    debug: false,
  });

export default i18n;
