import { CardFormFields, toCardPayload, validateCardForm } from '../../../entities/card'
import type { CardFields } from '../../../entities/card'
import { BoardDialog } from '../../../shared/forms'

export function CreateCardDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (fields: CardFields) => Promise<void>
}) {
  return (
    <BoardDialog
      title="Новая карточка"
      submitLabel="Добавить"
      onClose={onClose}
      validate={validateCardForm}
      onSubmit={(data) => onCreate(toCardPayload(data))}
    >
      <CardFormFields />
    </BoardDialog>
  )
}
