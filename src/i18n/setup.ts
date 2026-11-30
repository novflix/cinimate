import { clearAllResources } from '@/api/resource'
import { clearSearchCache } from '@/api/search'
import { subscribeLanguage } from './index'

/**
 * Titles, people and search results are cached in module-level resources. They contain localized
 * text, so changing the language has to drop them before the next request.
 */
subscribeLanguage(() => {
  clearAllResources()
  clearSearchCache()
})
