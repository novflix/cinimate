import type { CSSProperties } from 'react'
import { formatRating } from '@/api/tmdb'
import logo from '@/assets/logo.svg'
import { useTranslation } from 'react-i18next'
import { useTrendingToday } from '@/hooks/useTrendingToday'
import './AuthPitch.css'

const WORD_KEYS = ['auth.pitchWatch', 'auth.pitchTrack', 'auth.pitchDiscover'] as const

/** Desktop-only text block to the left of the form card. */
function AuthPitch() {
  const { t } = useTranslation()
  const { media } = useTrendingToday()
  const featured = (media ?? []).filter((item) => item.rating > 0).slice(0, 2)

  return (
    <section className="auth-pitch" aria-label={t('auth.pitchAbout')}>
      <img className="auth-pitch__logo" src={logo} alt="Cinimate" />

      <h2 className="auth-pitch__headline">
        {WORD_KEYS.map((key, index) => (
          <span key={key} className="auth-pitch__word" style={{ '--i': index } as CSSProperties}>
            {t(key)}
          </span>
        ))}
      </h2>

      <p className="auth-pitch__text">{t('auth.pitchTagline')}</p>

      {featured.length > 0 && (
        <ul className="auth-pitch__chips" aria-label={t('home.trendingToday')}>
          {featured.map((item, index) => (
            <li
              key={`${item.kind}-${item.id}`}
              className="auth-pitch__chip"
              style={{ '--i': index } as CSSProperties}
            >
              <span className="auth-pitch__chip-label">{t('home.trendingToday')}</span>
              <span className="auth-pitch__chip-title">{item.title}</span>
              <span className="auth-pitch__chip-rating">★ {formatRating(item.rating)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default AuthPitch
