import { useTranslation } from 'react-i18next'
import { Spinner } from '@/components/ui/spinner'

export function LoadingState({ label }: { label?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" className="type-secondary flex items-center justify-center gap-2 p-8">
      <Spinner aria-hidden="true" className="text-primary" />
      {label ?? t('loading')}
    </div>
  )
}
