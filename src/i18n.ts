import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './locales/en.json'
import ru from './locales/ru.json'
import uk from './locales/uk.json'

// The native languages a learner can already speak. This same code is used both
// to localize the UI AND to pick the right entry from each word's `translations`
// map. Adding a language = add a locale file + an entry here + translation keys
// in the vocabulary data.
export const NATIVE_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'uk', label: 'Українська' },
] as const

export type NativeLanguage = (typeof NATIVE_LANGUAGES)[number]['code']

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ru: { translation: ru },
      uk: { translation: uk },
    },
    fallbackLng: 'en',
    // Default to English: only honor a previously saved choice, otherwise fall
    // back to English (do NOT auto-switch to the browser's locale).
    supportedLngs: NATIVE_LANGUAGES.map((l) => l.code),
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage'],
      caches: ['localStorage'],
    },
  })

export default i18n
