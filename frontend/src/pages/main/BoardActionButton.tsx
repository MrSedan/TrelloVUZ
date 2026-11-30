import pencil from './icons/pencil.png'
import trash from './icons/trash.png'

type BoardActionButtonProps = {
  action: 'edit' | 'delete'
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
      className={`grid size-8 shrink-0 place-items-center rounded-md border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-35 ${
        action === 'delete' ? 'hover:bg-red-50' : 'hover:bg-indigo-50'
      }`}
    >
      <img src={action === 'edit' ? pencil : trash} width={16} height={16} alt="" />
    </button>
  )
}
