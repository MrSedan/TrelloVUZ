import type { Card } from '../../../entities/card'
import { BoardDialog } from '../../../shared/forms'

export function DeleteCardDialog({
  card,
  onClose,
  onDelete,
}: {
  card: Card
  onClose: () => void
  onDelete: (card: Card) => Promise<void>
}) {
  return (
    <BoardDialog
      title="Удалить карточку?"
      submitLabel="Удалить"
      destructive
      onClose={onClose}
      onSubmit={() => onDelete(card)}
    >
      <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
        Карточка «{card.title}» будет удалена.
      </p>
    </BoardDialog>
  )
}
