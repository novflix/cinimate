import { useTranslation } from 'react-i18next'
import FeedStatus from '@/components/FeedStatus/FeedStatus'
import MediaGrid from '@/components/MediaGrid/MediaGrid'
import { MediaGridSkeleton } from '@/components/Skeleton/Skeleton'
import { useComingSoonMedia } from '@/hooks/useComingSoonMedia'
// Same page layout as the Popular tab, so its styles are shared.
import '@/components/PopularTab/PopularTab.css'

function ComingSoonTab() {
  const { t } = useTranslation()
  const { media, error, isLoading, reload } = useComingSoonMedia()

  if (isLoading) {
    return (
      <section className="popular-tab" aria-label={t('categories.comingSoon')} aria-busy="true">
        <span className="visually-hidden" role="status">
          {t('home.loadingUpcoming')}
        </span>
        <MediaGridSkeleton />
      </section>
    )
  }

  if (error || !media) {
    return (
      <section className="popular-tab" aria-label={t('categories.comingSoon')}>
        <FeedStatus message={t('errors.upcomingUnavailable')} onRetry={reload} />
      </section>
    )
  }

  return (
    <section className="popular-tab" aria-label={t('categories.comingSoon')}>
      {media.length === 0 ? (
        <p className="popular-tab__status">{t('home.noUpcoming')}</p>
      ) : (
        <div className="popular-tab__content">
          <MediaGrid label={t('categories.comingSoon')} items={media} variant="upcoming" />
        </div>
      )}
    </section>
  )
}

export default ComingSoonTab
