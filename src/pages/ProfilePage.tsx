import { useState, type CSSProperties } from 'react'
import { SettingsIcon } from '@solar-icons/react/linear/settings'
import { ShuffleIcon } from '@solar-icons/react/linear/shuffle'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import FeedStatus from '@/components/FeedStatus/FeedStatus'
import MediaCard from '@/components/MediaCard/MediaCard'
import ProfileHeader from '@/components/ProfileHeader/ProfileHeader'
import ProfileTabs, { type ProfileTab } from '@/components/ProfileTabs/ProfileTabs'
import { MediaCardSkeleton } from '@/components/Skeleton/Skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useLibrary } from '@/hooks/useLibrary'
import { useTitleCards } from '@/hooks/useTitleCards'
import { titleKey, type TitleRef } from '@/lib/library'
import { formatRating } from '@/api/tmdb'
import i18n, { getLocale } from '@/i18n'
import { homePath } from '@/navigation'
import './ProfilePage.css'

type TabId = 'watchlist' | 'watched'

function emptyMessage(tab: TabId): { title: string; hint: string } {
  return tab === 'watchlist'
    ? {
        title: i18n.t('profile.watchlistEmptyTitle'),
        hint: i18n.t('profile.watchlistEmptyHint'),
      }
    : {
        title: i18n.t('profile.watchedEmptyTitle'),
        hint: i18n.t('profile.watchedEmptyHint'),
      }
}

function formatJoined(value: string | null): string | undefined {
  if (!value) return undefined

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined

  const formatted = date.toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' })
  return i18n.t('common.joined', { date: formatted })
}

/** The saved ids are turned into cards by TMDB; a skeleton holds each place until its card is in. */
/** Cards fade in one after another; the delay is capped so a long list does not drag on. */
const STAGGER_LIMIT = 14

function staggerStyle(index: number): CSSProperties {
  return { '--i': Math.min(index, STAGGER_LIMIT) } as CSSProperties
}

function ProfileGrid({ titles, tab }: { titles: TitleRef[]; tab: TabId }) {
  const { t } = useTranslation()
  const { cards, hasFailed, retry } = useTitleCards(titles)
  const { removeFromWatchlist, removeFromWatched, getRating } = useLibrary()
  const label = t(tab === 'watchlist' ? 'profile.watchlist' : 'profile.watched')
  const remove = tab === 'watchlist' ? removeFromWatchlist : removeFromWatched

  return (
    <>
      <ul className="profile-grid" aria-label={label}>
        {cards
          .filter((card) => !card.failed)
          .map(({ ref, item }, index) => (
            <li className="profile-grid__item" key={titleKey(ref)} style={staggerStyle(index)}>
              {item ? (
                <MediaCard
                  item={item}
                  showActions={false}
                  userRating={tab === 'watched' ? getRating(ref) : null}
                  onRemove={() => remove(ref)}
                  removeLabel={t('profile.removeFrom', {
                    title: item.title,
                    list: t(tab === 'watchlist' ? 'profile.theWatchlist' : 'profile.watched'),
                  })}
                />
              ) : (
                <MediaCardSkeleton />
              )}
            </li>
          ))}
      </ul>

      {hasFailed && <FeedStatus message={t('errors.titlesUnavailable')} onRetry={retry} />}
    </>
  )
}

const SKELETON_COUNT = 9

function ProfileGridSkeleton() {
  return (
    <ul className="profile-grid" aria-hidden="true">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <li className="profile-grid__item" key={index} style={staggerStyle(index)}>
          <MediaCardSkeleton />
        </li>
      ))}
    </ul>
  )
}

function ProfilePage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { ready, watchlist, watched, stats, library } = useLibrary()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab: TabId = searchParams.get('tab') === 'watched' ? 'watched' : 'watchlist'
  // The panel slides in from the side of the tab that was pressed.
  const [direction, setDirection] = useState<'forward' | 'backward' | null>(null)

  if (!user) return null

  const tabs: ProfileTab[] = [
    { id: 'watchlist', label: t('profile.watchlist'), count: ready ? watchlist.length : null },
    { id: 'watched', label: t('profile.watched'), count: ready ? watched.length : null },
  ]

  const scores = Object.values(library.ratings)
  const average = scores.length > 0 ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null

  const statItems = [
    { label: t('profile.watched'), value: ready ? stats.watched : '–', desktopOnly: false },
    { label: t('profile.queued'), value: ready ? stats.queued : '–', desktopOnly: false },
    { label: t('profile.movies'), value: ready ? stats.movies : '–', desktopOnly: false },
    { label: t('profile.series'), value: ready ? stats.series : '–', desktopOnly: false },
    {
      label: t('profile.avgRating'),
      value: ready && average !== null ? formatRating(average) : '–',
      desktopOnly: true,
    },
  ]

  const titles = activeTab === 'watchlist' ? watchlist : watched
  const empty = emptyMessage(activeTab)

  return (
    <div className="profile">
      <ProfileHeader
        name={user.displayName}
        subtitle={formatJoined(user.createdAt)}
        corner={
          <Link
            className="profile__settings"
            to="/settings"
            aria-label={t('nav.settings')}
            title={t('nav.settings')}
          >
            <SettingsIcon size={18} aria-hidden="true" />
          </Link>
        }
      >
        <dl className="profile-stats">
          {statItems.map((stat) => (
            <div
              className={`profile-stats__item${stat.desktopOnly ? ' profile-stats__item--desktop' : ''}`}
              key={stat.label}
            >
              <dt className="profile-stats__label">{stat.label}</dt>
              <dd className="profile-stats__value">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </ProfileHeader>

      <div className="profile__toolbar">
        {/* Placeholder: the roulette is built later, so the button stays disabled for now. */}
        <button
          type="button"
          className="profile__roulette"
          disabled
          title={t('categories.comingSoon')}
        >
          <ShuffleIcon size={20} aria-hidden="true" />
          {t('profile.whatToWatch')}
          <span className="profile__roulette-soon">{t('common.comingSoon')}</span>
        </button>

        <ProfileTabs
          tabs={tabs}
          activeId={activeTab}
          onChange={(id) => {
            const tab = id as TabId
            if (tab === activeTab) return

            const from = tabs.findIndex((item) => item.id === activeTab)
            const to = tabs.findIndex((item) => item.id === tab)
            setDirection(to > from ? 'forward' : 'backward')

            // Keeping the tab in the URL restores it when a title page is closed.
            const next = new URLSearchParams(searchParams)
            if (tab === 'watchlist') next.delete('tab')
            else next.set('tab', tab)
            setSearchParams(next, { replace: true })
          }}
          idPrefix="profile"
        />
      </div>

      <section
        key={activeTab}
        className="profile__panel"
        data-direction={direction ?? undefined}
        role="tabpanel"
        id={`profile-panel-${activeTab}`}
        aria-labelledby={`profile-tab-${activeTab}`}
      >
        {!ready ? (
          <ProfileGridSkeleton />
        ) : titles.length > 0 ? (
          <ProfileGrid titles={titles} tab={activeTab} />
        ) : (
          <div className="profile__empty">
            <p className="profile__empty-title">{empty.title}</p>
            <p className="profile__empty-hint">{empty.hint}</p>
            <Link className="profile__empty-link" to={homePath}>
              Browse titles
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}

export default ProfilePage