import { BookmarkIcon } from '@solar-icons/react/bold/bookmark'
import { EyeIcon } from '@solar-icons/react/bold/eye'
import { StarsIcon } from '@solar-icons/react/bold/stars'
import { Trans, useTranslation } from 'react-i18next'
import './TasteSetup.css'

type TasteSetupProps = {
  /** Titles the user has already watched, rated or saved. */
  count: number
  /** How many are needed to unlock the feed. */
  required: number
}

/**
 * Shown on the For You page instead of the feed until the user has told the app enough about
 * their taste. The progress updates live as titles are marked on the cards below.
 */
function TasteSetup({ count, required }: TasteSetupProps) {
  const { t } = useTranslation()
  const done = Math.min(count, required)
  const remaining = Math.max(0, required - count)
  const target = remaining > 0 ? t('forYou.titles', { count: remaining }) : t('forYou.fewMore')

  return (
    <section className="taste-setup" aria-labelledby="taste-setup-title">
      <div className="taste-setup__glow" aria-hidden="true" />

      <div className="taste-setup__badge">
        <StarsIcon size={16} aria-hidden="true" />
        {t('forYou.personalFeed')}
      </div>

      <h2 className="taste-setup__title" id="taste-setup-title">
        {t('forYou.teach')}
      </h2>

      <p className="taste-setup__text">
        <Trans i18nKey="forYou.setupText" values={{ target }} components={{ strong: <strong /> }} />
      </p>

      <div
        className="taste-setup__progress"
        role="progressbar"
        aria-label={t('forYou.setupProgress')}
        aria-valuemin={0}
        aria-valuemax={required}
        aria-valuenow={done}
      >
        <div className="taste-setup__segments" aria-hidden="true">
          {Array.from({ length: required }, (_, index) => (
            <span
              className={`taste-setup__segment${index < done ? ' taste-setup__segment--filled' : ''}`}
              key={index}
            />
          ))}
        </div>

        <span className="taste-setup__count" aria-hidden="true">
          <strong>{done}</strong> / {required}
        </span>
      </div>

      <ul className="taste-setup__steps">
        <li className="taste-setup__step">
          <span className="taste-setup__step-icon">
            <EyeIcon size={18} aria-hidden="true" />
          </span>
          <span>
            <Trans i18nKey="forYou.watchStep" components={{ strong: <strong /> }} />
          </span>
        </li>
        <li className="taste-setup__step">
          <span className="taste-setup__step-icon">
            <BookmarkIcon size={18} aria-hidden="true" />
          </span>
          <span>
            <Trans i18nKey="forYou.saveStep" components={{ strong: <strong /> }} />
          </span>
        </li>
      </ul>
    </section>
  )
}

export default TasteSetup
