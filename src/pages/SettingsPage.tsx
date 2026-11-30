import { useState } from 'react'
import { Logout2Icon } from '@solar-icons/react/linear/logout-2'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import Avatar from '@/components/Avatar/Avatar'
import { useAuth } from '@/hooks/useAuth'
import i18n, { getLocale } from '@/i18n'
import { useLanguage } from '@/i18n/useLanguage'
import './SettingsPage.css'

function formatJoined(value: string | null): string | null {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  const formatted = date.toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' })
  return i18n.t('common.joined', { date: formatted })
}

function SettingsPage() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { code, options, change } = useLanguage()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  if (!user) return null

  const joined = formatJoined(user.createdAt)

  // Signing out lands on a clean login page, not one that sends the next user back here.
  const handleLogout = async () => {
    setBusy(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="settings-page">
      <header className="settings-page__header">
        <h1 className="settings-page__title">{t('settings.title')}</h1>
        <p className="settings-page__subtitle">{t('settings.subtitle')}</p>
      </header>

      <section className="settings-card" aria-labelledby="settings-account">
        <div className="settings-card__head">
          <span className="settings-card__avatar">
            <Avatar name={user.displayName} />
          </span>

          <div className="settings-card__identity">
            <h2 className="settings-card__name" id="settings-account">
              {user.displayName ?? t('common.yourAccount')}
            </h2>
            {joined && <p className="settings-card__meta">{joined}</p>}
          </div>
        </div>

        <dl className="settings-list">
          <div className="settings-list__row">
            <dt className="settings-list__label">{t('settings.email')}</dt>
            <dd className="settings-list__value">{user.email ?? t('common.notSet')}</dd>
          </div>

          <div className="settings-list__row settings-list__row--language">
            <div>
              <dt className="settings-list__label">{t('settings.language')}</dt>
              <dd className="settings-list__hint">{t('settings.languageHint')}</dd>
            </div>
            <dd className="settings-list__value">
              <select
                className="settings-select"
                aria-label={t('settings.language')}
                value={code}
                onChange={(event) => change(event.target.value as typeof code)}
              >
                {options.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
            </dd>
          </div>
        </dl>

        <button
          type="button"
          className="settings-card__logout"
          onClick={() => void handleLogout()}
          disabled={busy}
        >
          <Logout2Icon size={18} aria-hidden="true" />
          {busy ? t('settings.loggingOut') : t('settings.logout')}
        </button>
      </section>
    </div>
  )
}

export default SettingsPage
