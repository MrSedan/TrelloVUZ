import type { BoardColumn } from '../../../entities/column'
import { BoardDialog } from '../../../shared/forms'

export function DeleteColumnDialog({
  column,
  onClose,
  onDelete,
}: {
  column: BoardColumn
  onClose: () => void
  onDelete: (columnId: number) => Promise<void>
}) {
  return (
    <BoardDialog
      title="Удалить колонку?"
      submitLabel="Удалить"
      destructive
      onClose={onClose}
      onSubmit={() => onDelete(column.column_id)}
    >
      <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
        Колонка «{column.title}» и её карточки будут удалены.
      </p>
    </BoardDialog>
  )
}
