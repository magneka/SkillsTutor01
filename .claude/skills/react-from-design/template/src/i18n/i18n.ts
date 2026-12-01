import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { config } from '../theme/config';
import nb from './locales/nb.json';
import nn from './locales/nn.json';
import en from './locales/en.json';

// Shared texts live in ./locales/<lang>.json (namespace "common").
// Each page adds its own namespace from the nb/nn/en.json files in its folder (see usePageText).
void i18n.use(initReactI18next).init({
  resources: { nb: { common: nb }, nn: { common: nn }, en: { common: en } },
  lng: config.i18n.defaultLanguage,
  fallbackLng: ['nb', 'en'],
  defaultNS: 'common',
  ns: ['common'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
