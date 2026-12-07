import {
  ColumnFormFields,
  editBoardColumnAction,
  toColumnPayload,
  validateColumnForm,
} from '../../../entities/column'
import type { BoardColumn } from '../../../entities/column'
import { BoardDialog } from '../../../shared/forms'

export function EditColumnDialog({
  column,
  onClose,
  onUpdated,
}: {
  column: BoardColumn
  onClose: () => void
  onUpdated: (column: BoardColumn) => void
}) {
  return (
    <BoardDialog
      title="Изменить колонку"
      submitLabel="Сохранить"
      onClose={onClose}
      validate={(data) => validateColumnForm(data, column.color)}
      onSubmit={async (data) => {
        const [updated] = await editBoardColumnAction(
          column.board_id,
          column.column_id,
          toColumnPayload(data, column.color),
        )
        onUpdated(updated)
      }}
    >
      <ColumnFormFields column={column} />
    </BoardDialog>
  )
}
