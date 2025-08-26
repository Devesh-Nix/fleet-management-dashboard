import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { Card, CardBody, Typography } from '@material-tailwind/react';
import Button from './common/Button';

const LanguageDemo = () => {
  const { t } = useTranslation();
  const { currentCountry, currentLanguage, countries, changeCountry, getCurrentCountry } = useLanguage();
  
  const currentCountryData = getCurrentCountry();

  return (
    <Card className="w-full max-w-lg mx-auto mt-8">
      <CardBody>
        <Typography variant="h5" className="mb-4">
          Language Switching Demo
        </Typography>
        
        <div className="mb-4">
          <Typography variant="small" color="gray" className="mb-2">
            Current Country: {currentCountry}
          </Typography>
          <Typography variant="small" color="gray" className="mb-2">
            Current Language: {currentLanguage}
          </Typography>
          <Typography variant="small" color="gray" className="mb-4">
            Country Display: {t(`topbar.countries.${currentCountryData.name}`)}
          </Typography>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          {countries.map((country) => (
            <Button
              key={country.code}
              variant={currentCountry === country.code ? "filled" : "outlined"}
              size="sm"
              onClick={() => changeCountry(country.code)}
              className="flex items-center justify-center space-x-2"
            >
              <img src={country.flag} alt={country.name} className="w-4 h-3" />
              <span className="text-xs">{country.nativeName}</span>
            </Button>
          ))}
        </div>

        <div className="border-t pt-4">
          <Typography variant="h6" className="mb-2">
            {t('dashboard.title')}
          </Typography>
          <Typography variant="small" className="mb-4">
            {t('dashboard.welcome')}
          </Typography>
          
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>{t('dashboard.all_vehicles')}</div>
            <div>{t('dashboard.running')}</div>
            <div>{t('dashboard.stopped')}</div>
            <div>{t('dashboard.idle')}</div>
            <div>{t('dashboard.online')}</div>
            <div>{t('dashboard.offline')}</div>
          </div>
        </div>

        <div className="border-t pt-4 mt-4">
          <Typography variant="small" color="gray">
            Navigation items:
          </Typography>
          <div className="grid grid-cols-1 gap-1 text-xs mt-2">
            <div>{t('navigation.dashboard')}</div>
            <div>{t('navigation.fleet_utilization')}</div>
            <div>{t('navigation.fleet_operations')}</div>
            <div>{t('navigation.administration')}</div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

export default LanguageDemo;
