import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';

// Custom hook that combines translation and language context
export const useAppTranslation = () => {
  const { t, i18n } = useTranslation();
  const languageContext = useLanguage();
  
  return {
    t,
    i18n,
    ...languageContext,
  };
};

export default useAppTranslation;
