import { CardFormFields, toCardPayload, validateCardForm } from '../../../entities/card'
import type { Card, CardFields } from '../../../entities/card'
import { BoardDialog } from '../../../shared/forms'

export function EditCardDialog({
  card,
  onClose,
  onEdit,
}: {
  card: Card
  onClose: () => void
  onEdit: (card: Card, fields: CardFields) => Promise<void>
}) {
  return (
    <BoardDialog
      title="Изменить карточку"
      submitLabel="Сохранить"
      onClose={onClose}
      validate={validateCardForm}
      onSubmit={(data) => onEdit(card, toCardPayload(data))}
    >
      <CardFormFields card={card} />
    </BoardDialog>
  )
}
