import React, { createContext, useContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { countryLanguageMap } from '../i18n/i18n';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  
  // Clear old localStorage data and set defaults
  const initializeCountry = () => {
    // Clear old data
    localStorage.removeItem('selectedCountry');
    localStorage.removeItem('selectedLanguage');
    
    // Set India as default
    localStorage.setItem('selectedCountry', 'in');
    localStorage.setItem('selectedLanguage', 'en');
    
    return 'in';
  };
  
  const [currentCountry, setCurrentCountry] = useState(() => {
    return initializeCountry();
  });
  
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    return 'en'; // Set English as default (India maps to English)
  });

  // Countries configuration (moved from Topbar)
  const countries = [
    { code: "in", name: "INDIA", nativeName: "INDIA", flag: "https://flagcdn.com/w40/in.png" },
    { code: "th", name: "THAILAND", nativeName: "ประเทศไทย", flag: "https://flagcdn.com/w40/th.png" },
    { code: "cn", name: "CHINA", nativeName: "中国", flag: "https://flagcdn.com/w40/cn.png" },
    { code: "jp", name: "JAPAN", nativeName: "日本", flag: "https://flagcdn.com/w40/jp.png" },
  ];

  const changeCountry = (countryCode) => {
    const language = countryLanguageMap[countryCode] || 'en';
    
    setCurrentCountry(countryCode);
    setCurrentLanguage(language);
    
    // Save to localStorage
    localStorage.setItem('selectedCountry', countryCode);
    localStorage.setItem('selectedLanguage', language);
    
    // Change i18n language
    i18n.changeLanguage(language);
  };

  const getCurrentCountry = () => {
    const foundCountry = countries.find(country => country.code === currentCountry);
    // Return the found country or default to India if not found
    return foundCountry || countries.find(country => country.code === 'in') || countries[0];
  };

  // Initialize language on mount
  useEffect(() => {
    i18n.changeLanguage(currentLanguage);
  }, [currentLanguage, i18n]);

  const value = {
    currentCountry,
    currentLanguage,
    countries,
    changeCountry,
    getCurrentCountry,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
