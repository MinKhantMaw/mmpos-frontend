import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '@/locales/en/common.json'
import my from '@/locales/my/common.json'
import enShell from '@/locales/en/shell.json'
import myShell from '@/locales/my/shell.json'
import enDashboard from '@/locales/en/dashboard.json'
import myDashboard from '@/locales/my/dashboard.json'
import enPos from '@/locales/en/pos.json'
import myPos from '@/locales/my/pos.json'
import enInventory from '@/locales/en/inventory.json'
import myInventory from '@/locales/my/inventory.json'
import enSuppliers from '@/locales/en/suppliers.json'
import mySuppliers from '@/locales/my/suppliers.json'
import enPurchases from '@/locales/en/purchases.json'
import myPurchases from '@/locales/my/purchases.json'

i18n.on('languageChanged', language => {
  document.documentElement.lang = language
  localStorage.setItem('orbit.language', language)
})

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: { ...en, ...enShell }, dashboard: enDashboard, pos: enPos, inventory: enInventory, suppliers: enSuppliers, purchases: enPurchases },
    my: { translation: { ...my, ...myShell }, dashboard: myDashboard, pos: myPos, inventory: myInventory, suppliers: mySuppliers, purchases: myPurchases },
  },
  lng: localStorage.getItem('orbit.language') === 'my' ? 'my' : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
