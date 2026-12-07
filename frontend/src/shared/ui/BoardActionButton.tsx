import { Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '../lib/cn'

const icons = { create: Plus, edit: Pencil, delete: Trash2 }

type BoardActionButtonProps = {
  action: keyof typeof icons
  label: string
  onClick: () => void
  disabled?: boolean
}

export function BoardActionButton({ action, label, onClick, disabled }: BoardActionButtonProps) {
  const Icon = icons[action]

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
      <Icon size={14} aria-hidden />
    </button>
  )
}
