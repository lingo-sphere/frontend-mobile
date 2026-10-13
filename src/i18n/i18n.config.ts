// Cấu hình quốc tế hóa i18next cho ứng dụng di động hỗ trợ Tiếng Việt và Tiếng Anh
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import vi from '@/i18n/vi.json'
import en from '@/i18n/en.json'

const resources = {
  vi: { translation: vi },
  en: { translation: en },
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    compatibilityJSON: 'v4',
    resources,
    lng: 'vi',
    fallbackLng: 'vi',
    defaultNS: 'translation',
    fallbackNS: 'translation',
    ns: ['translation'],
    supportedLngs: ['vi', 'en'],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  })
}

i18n.addResourceBundle('vi', 'translation', vi, true, true)
i18n.addResourceBundle('en', 'translation', en, true, true)

export default i18n

export const initMobileLanguage = async (): Promise<'vi' | 'en'> => {
  try {
    i18n.addResourceBundle('vi', 'translation', vi, true, true)
    i18n.addResourceBundle('en', 'translation', en, true, true)
    const raw = (await storage.get<string>(STORAGE_KEYS.I18N_LNG)) || (await storage.get<string>(STORAGE_KEYS.LANGUAGE))
    const lang: 'vi' | 'en' = raw && raw.toLowerCase().startsWith('en') ? 'en' : 'vi'
    if (i18n.language !== lang) {
      await i18n.changeLanguage(lang)
    }
    return lang
  } catch {
    return 'vi'
  }
}

export const changeLanguage = async (lang: 'vi' | 'en'): Promise<void> => {
  try {
    i18n.addResourceBundle('vi', 'translation', vi, true, true)
    i18n.addResourceBundle('en', 'translation', en, true, true)
    await i18n.changeLanguage(lang)
    await storage.set(STORAGE_KEYS.I18N_LNG, lang)
    await storage.set(STORAGE_KEYS.LANGUAGE, lang)
  } catch {}
}

export const getCurrentLanguage = (): 'vi' | 'en' => {
  return i18n.language && i18n.language.startsWith('en') ? 'en' : 'vi'
}

