import { useTranslation } from 'react-i18next'
import FeedStatus from '@/components/FeedStatus/FeedStatus'
import MediaRail from '@/components/MediaRail/MediaRail'
import { MediaRailSkeleton } from '@/components/Skeleton/Skeleton'
import { usePopularMedia } from '@/hooks/usePopularMedia'
import './PopularTab.css'

function PopularTab() {
  const { t } = useTranslation()
  const { media, error, isLoading, reload } = usePopularMedia()

  if (isLoading) {
    return (
      <section className="popular-tab" aria-label={t('categories.popular')} aria-busy="true">
        <span className="visually-hidden" role="status">
          {t('home.loadingPopular')}
        </span>
        <MediaRailSkeleton />
        <MediaRailSkeleton />
        <MediaRailSkeleton />
      </section>
    )
  }

  if (error || !media) {
    return (
      <section className="popular-tab" aria-label={t('categories.popular')}>
        <FeedStatus message={t('errors.popularUnavailable')} onRetry={reload} />
      </section>
    )
  }

  return (
    <section className="popular-tab" aria-label={t('categories.popular')}>
      <div className="popular-tab__content">
        <MediaRail title={t('common.movies')} items={media.movies} priority />
        <MediaRail title={t('common.series')} items={media.series} />
        <MediaRail title={t('common.animation')} items={media.animation} />
      </div>
    </section>
  )
}

export default PopularTab
