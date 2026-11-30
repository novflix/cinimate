import { useTranslation } from 'react-i18next'
import FeedStatus from '@/components/FeedStatus/FeedStatus'
import MediaRail from '@/components/MediaRail/MediaRail'
import { MediaRailSkeleton } from '@/components/Skeleton/Skeleton'
import { useNowPlayingMedia } from '@/hooks/useNowPlayingMedia'
// Same layout as the Popular tab, so its styles are shared.
import '@/components/PopularTab/PopularTab.css'

function NowPlayingTab() {
  const { t } = useTranslation()
  const { media, error, isLoading, reload } = useNowPlayingMedia()

  if (isLoading) {
    return (
      <section className="popular-tab" aria-label={t('categories.nowPlaying')} aria-busy="true">
        <span className="visually-hidden" role="status">
          {t('home.loadingNowPlaying')}
        </span>
        <MediaRailSkeleton />
        <MediaRailSkeleton />
      </section>
    )
  }

  if (error || !media) {
    return (
      <section className="popular-tab" aria-label={t('categories.nowPlaying')}>
        <FeedStatus
          message={t('errors.nowPlayingUnavailable')}
          onRetry={reload}
        />
      </section>
    )
  }

  const isEmpty = media.movies.length === 0 && media.animation.length === 0

  return (
    <section className="popular-tab" aria-label={t('categories.nowPlaying')}>
      {isEmpty ? (
        <p className="popular-tab__status">{t('home.noInTheaters')}</p>
      ) : (
        <div className="popular-tab__content">
          {media.movies.length > 0 && <MediaRail title={t('common.movies')} items={media.movies} priority />}
          {media.animation.length > 0 && (
            <MediaRail title={t('common.animation')} items={media.animation} />
          )}
        </div>
      )}
    </section>
  )
}

export default NowPlayingTab
