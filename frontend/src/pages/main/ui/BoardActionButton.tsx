import '@flaticon/flaticon-uicons/css/regular/rounded.css'
import { cn } from '../../../shared/lib/cn'

const icons = { create: 'fi-rr-plus', edit: 'fi-rr-pencil', delete: 'fi-rr-trash' }

type BoardActionButtonProps = {
  action: keyof typeof icons
  label: string
  onClick: () => void
  disabled?: boolean
}

export function BoardActionButton({ action, label, onClick, disabled }: BoardActionButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-md border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-35',
        action === 'delete' ? 'hover:bg-red-50' : 'hover:bg-indigo-50',
      )}
    >
      <i aria-hidden="true" className={cn('fi leading-none', icons[action])} />
    </button>
  )
}
