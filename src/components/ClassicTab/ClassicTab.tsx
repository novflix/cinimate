import { useTranslation } from 'react-i18next'
import FeedStatus from '@/components/FeedStatus/FeedStatus'
import MediaRail from '@/components/MediaRail/MediaRail'
import { MediaRailSkeleton } from '@/components/Skeleton/Skeleton'
import { useClassicMedia } from '@/hooks/useClassicMedia'
import '@/components/PopularTab/PopularTab.css'

function ClassicTab() {
  const { t } = useTranslation()
  const { media, error, isLoading, reload } = useClassicMedia()

  if (isLoading) {
    return (
      <section className="popular-tab" aria-label={t('categories.classic')} aria-busy="true">
        <span className="visually-hidden" role="status">
          {t('home.loadingClassic')}
        </span>
        <MediaRailSkeleton />
        <MediaRailSkeleton />
        <MediaRailSkeleton />
      </section>
    )
  }

  if (error || !media) {
    return (
      <section className="popular-tab" aria-label={t('categories.classic')}>
        <FeedStatus message={t('errors.classicUnavailable')} onRetry={reload} />
      </section>
    )
  }

  return (
    <section className="popular-tab" aria-label={t('categories.classic')}>
      <div className="popular-tab__content">
        <MediaRail title={t('common.movies')} items={media.movies} priority />
        {media.series.length > 0 && <MediaRail title={t('common.series')} items={media.series} />}
        {media.animation.length > 0 && <MediaRail title={t('common.animation')} items={media.animation} />}
      </div>
    </section>
  )
}

export default ClassicTab
