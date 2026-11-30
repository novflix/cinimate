import { useTranslation } from 'react-i18next'
import './FeedStatus.css'

type FeedStatusProps = {
  message: string
  onRetry?: () => void
}

function FeedStatus({ message, onRetry }: FeedStatusProps) {
  const { t } = useTranslation()
  return (
    <div className="feed-status" role="status">
      <p>{message}</p>

      {onRetry && (
        <button type="button" className="feed-status__retry" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

export default FeedStatus
