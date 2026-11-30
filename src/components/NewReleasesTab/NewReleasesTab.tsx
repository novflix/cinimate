import { useTranslation } from 'react-i18next'
import FeedStatus from '@/components/FeedStatus/FeedStatus'
import MediaRail from '@/components/MediaRail/MediaRail'
import { MediaRailSkeleton } from '@/components/Skeleton/Skeleton'
import { useNewReleasesMedia } from '@/hooks/useNewReleasesMedia'
// Same layout as the Popular tab, so its styles are shared.
import '@/components/PopularTab/PopularTab.css'

function NewReleasesTab() {
  const { t } = useTranslation()
  const { media, error, isLoading, reload } = useNewReleasesMedia()
  const year = new Date().getFullYear()
  const label = t('categories.newReleases', { year })

  if (isLoading) {
    return (
      <section className="popular-tab" aria-label={label} aria-busy="true">
        <span className="visually-hidden" role="status">
          {t('home.loadingNewReleases')}
        </span>
        <MediaRailSkeleton />
        <MediaRailSkeleton />
        <MediaRailSkeleton />
      </section>
    )
  }

  if (error || !media) {
    return (
      <section className="popular-tab" aria-label={label}>
        <FeedStatus message={t('errors.newReleasesUnavailable')} onRetry={reload} />
      </section>
    )
  }

  return (
    <section className="popular-tab" aria-label={label}>
      <div className="popular-tab__content">
        <MediaRail title={t('common.movies')} items={media.movies} priority />
        {media.series.length > 0 && <MediaRail title={t('common.series')} items={media.series} />}
        {media.animation.length > 0 && <MediaRail title={t('common.animation')} items={media.animation} />}
      </div>
    </section>
  )
}

export default NewReleasesTab
