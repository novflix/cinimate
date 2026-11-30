import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowRightUpIcon } from '@solar-icons/react/bold/arrow-right-up'
import { BookmarkIcon } from '@solar-icons/react/bold/bookmark'
import { EyeIcon } from '@solar-icons/react/bold/eye'
import { LinkRoundIcon } from '@solar-icons/react/bold/link-round'
import { MenuDotsVerticalIcon } from '@solar-icons/react/bold/menu-dots-vertical'
import { StarIcon } from '@solar-icons/react/bold/star'
import { AltArrowLeftIcon } from '@solar-icons/react/linear/alt-arrow-left'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { backdropUrl, daysUntil, posterUrl } from '@/api/tmdb'
import type { TitleDetails } from '@/api/details'
import SmartImage from '@/components/SmartImage/SmartImage'
import { useLibrary } from '@/hooks/useLibrary'
import { ratingColor } from '@/lib/rating'
import { homePath } from '@/navigation'
import './TitleHero.css'

type TitleHeroProps = {
  details: TitleDetails
}

function TitleHero({ details }: TitleHeroProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()

  const { isWatched, isWatchlisted, toggleWatched, toggleWatchlist, getRating, promptRating } =
    useLibrary()
  const watched = isWatched(details)
  const watchlisted = isWatchlisted(details)
  const rating = watched ? getRating(details) : null
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const copiedTimer = useRef<number | undefined>(undefined)

  // A title that is not out yet cannot be marked as watched.
  const isUnreleased = details.releaseDate !== '' && daysUntil(details.releaseDate) > 0

  useEffect(() => {
    if (!menuOpen) return

    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  useEffect(() => () => window.clearTimeout(copiedTimer.current), [])

  // `key` is "default" for the first entry of the session, i.e. there is nothing to go back to.
  const goBack = () => {
    if (location.key !== 'default') navigate(-1)
    else navigate(homePath)
  }

  const copyLink = () => {
    void navigator.clipboard?.writeText(window.location.href)
    setCopied(true)
    window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => {
      setCopied(false)
      setMenuOpen(false)
    }, 1200)
  }

  const imagePath = details.backdrop ?? details.poster

  return (
    <header className="title-hero">
      {imagePath ? (
        <SmartImage
          className="title-hero__image"
          src={
            details.backdrop
              ? backdropUrl(details.backdrop, 'w1280')
              : posterUrl(imagePath, 'w500')
          }
          srcSet={
            details.backdrop
              ? `${backdropUrl(details.backdrop, 'w780')} 780w, ${backdropUrl(
                  details.backdrop,
                  'w1280',
                )} 1280w, ${backdropUrl(details.backdrop, 'original')} 1920w`
              : undefined
          }
          sizes="(max-width: 768px) 100vw, (max-width: 2000px) 72vw, 1440px"
          alt=""
          fetchPriority="high"
          decoding="async"
        />
      ) : null}

      <div className="title-hero__shade" aria-hidden="true" />

      <div className="title-hero__top">
        <button
          type="button"
          className="title-hero__circle"
          aria-label={t('title.goBack')}
          onClick={goBack}
        >
          <AltArrowLeftIcon size={24} aria-hidden="true" />
        </button>

        <div className="title-hero__menu" ref={menuRef}>
          <button
            type="button"
            className="title-hero__circle"
            aria-label={t('title.moreActions')}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MenuDotsVerticalIcon size={22} aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="title-hero__popover" role="menu">
              <button
                type="button"
                role="menuitem"
                className="title-hero__menu-item"
                onClick={copyLink}
              >
                <LinkRoundIcon size={18} aria-hidden="true" />
                {copied ? t('title.linkCopied') : t('title.copyLink')}
              </button>
              <a
                role="menuitem"
                className="title-hero__menu-item"
                href={details.tmdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                <ArrowRightUpIcon size={18} aria-hidden="true" />
                {t('title.openOnTmdb')}
              </a>
            </div>
          )}
        </div>
      </div>

      <div className="title-hero__info">
        <h1 className="title-hero__title">{details.title}</h1>

        <div className="title-hero__actions">
          {!isUnreleased && (
            <button
              type="button"
              className={`title-hero__button${watched ? ' title-hero__button--active' : ''}`}
              aria-pressed={watched}
              onClick={() => toggleWatched(details)}
            >
              <EyeIcon size={20} aria-hidden="true" />
              {t('title.watched')}
            </button>
          )}
          {!isUnreleased && watched && (
            <button
              type="button"
              className="title-hero__rating"
              style={
                rating === null
                  ? undefined
                  : ({ '--rating-color': ratingColor(rating) } as CSSProperties)
              }
              aria-label={
                rating === null ? t('title.rateThis') : t('title.changeRating', { rating })
              }
              onClick={() => promptRating(details)}
            >
              {rating === null ? <StarIcon size={20} aria-hidden="true" /> : rating}
            </button>
          )}
          <button
            type="button"
            className={`title-hero__button${watchlisted ? ' title-hero__button--active' : ''}`}
            aria-pressed={watchlisted}
            onClick={() => toggleWatchlist(details)}
          >
            <BookmarkIcon size={20} aria-hidden="true" />
            {t('title.watchlist')}
          </button>
        </div>
      </div>
    </header>
  )
}

export default TitleHero