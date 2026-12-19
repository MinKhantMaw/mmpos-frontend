import { CircleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { EmptyState } from './empty-state'

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { t } = useTranslation()
  return (
    <div role="alert">
      <EmptyState
        title={t('error')}
        description={message}
        icon={<CircleAlert className="text-destructive" />}
        action={onRetry && (
          <Button type="button" variant="outline" onClick={onRetry}>{t('retry')}</Button>
        )}
      />
    </div>
  )
}
