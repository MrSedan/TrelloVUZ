import { ColumnFormFields, toColumnPayload, validateColumnForm } from '../../../entities/column'
import type { BoardColumnFields } from '../../../entities/column'
import { BoardDialog } from '../../../shared/forms'

export function CreateColumnDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (fields: Omit<BoardColumnFields, 'ordinal_position'>) => Promise<void>
}) {
  return (
    <BoardDialog
      title="Новая колонка"
      submitLabel="Добавить"
      onClose={onClose}
      validate={validateColumnForm}
      onSubmit={(data) => onCreate(toColumnPayload(data))}
    >
      <ColumnFormFields />
    </BoardDialog>
  )
}
