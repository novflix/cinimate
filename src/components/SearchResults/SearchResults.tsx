import { Trans, useTranslation } from 'react-i18next'
import type { SearchResult } from '@/api/search'
import type { PopularMediaItem } from '@/api/tmdb'
import CardGrid, { CardGridSkeleton } from '@/components/CardGrid/CardGrid'
import type { SearchStatus } from '@/hooks/useSearch'
import './SearchResults.css'

type SearchResultsProps = {
  query: string
  results: SearchResult[]
  status: SearchStatus
  isRefining: boolean
  showSkeleton: boolean
  error: unknown
  onRetry: () => void
}

/** Search rows reuse the catalogue card, so results look like the rest of the app. */
function toCard(result: SearchResult): PopularMediaItem {
  return {
    id: result.id,
    kind: result.kind,
    title: result.title,
    year: result.year,
    rating: result.rating,
    backdrop: result.backdrop,
    poster: result.poster,
    popularity: result.popularity,
    releaseDate: result.releaseDate,
  }
}

function SearchResults({
  query,
  results,
  status,
  isRefining,
  showSkeleton,
  error,
  onRetry,
}: SearchResultsProps) {
  const { t } = useTranslation()
  const busy = status === 'loading' || isRefining

  return (
    <section className="search-results" aria-label={t('search.resultsFor', { query })} aria-busy={busy}>
      <span className="visually-hidden" role="status">
        {status === 'loading'
          ? t('search.searching')
          : results.length > 0
            ? t('search.found', { count: results.length })
            : ''}
      </span>

      {status === 'error' && (
        <div className="search-results__error" role="status">
          <p>{t('errors.searchUnavailable')}</p>
          <button type="button" className="search-results__retry" onClick={onRetry}>
            {t('common.retry')}
          </button>
        </div>
      )}

      {status === 'loading' && showSkeleton && <CardGridSkeleton rows={2} />}

      {status === 'ready' && results.length === 0 && (
        <p className="search-results__empty">
          <Trans i18nKey="search.empty" values={{ query }} components={{ strong: <strong /> }} />
        </p>
      )}

      {results.length > 0 && (
        <>
          <div className="search-results__summary">
            <span>{t('common.result', { count: results.length })}</span>
            {isRefining && <span className="search-results__refining">{t('search.refining')}</span>}
          </div>

          <CardGrid
            label={t('search.resultsFor', { query })}
            items={results.map(toCard)}
            priority
          />
        </>
      )}

      {status === 'ready' && error !== null && error !== undefined && (
        <p className="search-results__note">{t('errors.sourcesUnreachable')}</p>
      )}
    </section>
  )
}

export default SearchResults
