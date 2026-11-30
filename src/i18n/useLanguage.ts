import { useCallback, useSyncExternalStore } from 'react'
import {
  getLanguage,
  getLanguageOption,
  languages,
  setLanguage,
  subscribeLanguage,
  type LanguageCode,
} from './index'

/** Selected language plus the options available in the language picker. */
export function useLanguage() {
  const code = useSyncExternalStore(subscribeLanguage, getLanguage)
  const change = useCallback((next: LanguageCode) => setLanguage(next), [])

  return { code, option: getLanguageOption(), options: languages, change }
}
