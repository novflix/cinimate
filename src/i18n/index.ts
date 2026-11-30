import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import de from './locales/de'
import en from './locales/en'
import es from './locales/es'
import fr from './locales/fr'
import ptBR from './locales/pt-BR'
import ptPT from './locales/pt-PT'
import ru from './locales/ru'

export type LanguageCode = 'en-US' | 'es-ES' | 'de-DE' | 'fr-FR' | 'pt-BR' | 'pt-PT' | 'ru-RU'

export type LanguageOption = {
  /** Stored value. */
  code: LanguageCode
  /** i18next locale; uses the full code when regional variants need distinct strings. */
  ui: string
  /** Locale for `Intl` date and number formatting. */
  intl: string
  /** TMDB `language` query parameter. */
  tmdb: LanguageCode
  label: string
  /** ISO 3166-1 alpha-2 code used by `flag-icons`. */
  flag: string
}

export const languages: readonly LanguageOption[] = [
  { code: 'en-US', ui: 'en', intl: 'en-US', tmdb: 'en-US', label: 'English', flag: 'us' },
  { code: 'es-ES', ui: 'es', intl: 'es-ES', tmdb: 'es-ES', label: 'Español', flag: 'es' },
  { code: 'de-DE', ui: 'de', intl: 'de-DE', tmdb: 'de-DE', label: 'Deutsch', flag: 'de' },
  { code: 'fr-FR', ui: 'fr', intl: 'fr-FR', tmdb: 'fr-FR', label: 'Français', flag: 'fr' },
  {
    code: 'pt-BR',
    ui: 'pt-BR',
    intl: 'pt-BR',
    tmdb: 'pt-BR',
    label: 'Português (Brasil)',
    flag: 'br',
  },
  {
    code: 'pt-PT',
    ui: 'pt-PT',
    intl: 'pt-PT',
    tmdb: 'pt-PT',
    label: 'Português (Portugal)',
    flag: 'pt',
  },
  { code: 'ru-RU', ui: 'ru', intl: 'ru-RU', tmdb: 'ru-RU', label: 'Русский', flag: 'ru' },
] as const

const STORAGE_KEY = 'cinimate:language'
const listeners = new Set<() => void>()

function optionFor(code: string): LanguageOption {
  return languages.find((option) => option.code === code) ?? languages[0]
}

function readStoredLanguage(): LanguageCode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (languages.some((option) => option.code === stored)) return stored as LanguageCode
  } catch {
    // Private mode or blocked storage: the default language is still fine.
  }

  return languages[0].code
}

let currentCode = readStoredLanguage()

/** Current user-selected language code, e.g. `en-US`. */
export function getLanguage(): LanguageCode {
  return currentCode
}

export function getLanguageOption(): LanguageOption {
  return optionFor(currentCode)
}

/** Locale for `Intl` date/number formatting that follows the selected language. */
export function getLocale(): string {
  return getLanguageOption().intl
}

/** Locale sent to TMDB for titles, descriptions, names and search. */
export function getTmdbLanguage(): LanguageCode {
  return getLanguageOption().tmdb
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setLanguage(code: LanguageCode): void {
  if (!languages.some((option) => option.code === code) || code === currentCode) return

  currentCode = code
  try {
    window.localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // A failed save only means the choice is not remembered after a reload.
  }

  void i18n.changeLanguage(optionFor(code).ui)
  listeners.forEach((listener) => listener())
}

export const i18n = i18next.use(initReactI18next)

void i18n.init({
  resources: {
    en: { translation: en },
    es: { translation: es },
    de: { translation: de },
    fr: { translation: fr },
    'pt-BR': { translation: ptBR },
    'pt-PT': { translation: ptPT },
    ru: { translation: ru },
  },
  lng: optionFor(currentCode).ui,
  fallbackLng: 'en',
  supportedLngs: languages.map((option) => option.ui),
  interpolation: { escapeValue: false },
})

export default i18n
