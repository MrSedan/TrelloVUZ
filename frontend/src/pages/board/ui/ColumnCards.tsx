import { Draggable, Droppable } from '@hello-pangea/dnd'
import { GripVertical } from 'lucide-react'
import { CardItem } from '../../../entities/card'
import type { Card } from '../../../entities/card'
import { BoardActionButton } from '../../../shared/ui'

export function ColumnCards({
  columnId,
  title,
  cards,
  busy,
  onAction,
}: {
  columnId: number
  title: string
  cards: Card[]
  busy: boolean
  onAction: (action: 'edit' | 'delete', card: Card) => void
}) {
  return (
    <Droppable droppableId={String(columnId)}>
      {(list) => (
        <ul
          {...list.droppableProps}
          ref={list.innerRef}
          aria-label={`Карточки колонки «${title}»`}
          className="min-h-12 pt-2"
        >
          {cards.map((card, index) => (
            <Draggable
              key={card.card_id}
              draggableId={String(card.card_id)}
              index={index}
              isDragDisabled={busy}
            >
              {(item) => (
                <li ref={item.innerRef} {...item.draggableProps} className="pb-2">
                  <CardItem
                    card={card}
                    actions={
                      <>
                        <BoardActionButton
                          action="edit"
                          label={`Изменить карточку «${card.title}»`}
                          disabled={busy}
                          onClick={() => onAction('edit', card)}
                        />
                        <BoardActionButton
                          action="delete"
                          label={`Удалить карточку «${card.title}»`}
                          disabled={busy}
                          onClick={() => onAction('delete', card)}
                        />
                        <span
                          {...item.dragHandleProps}
                          id={`card-${card.card_id}-drag`}
                          aria-label={`Перетащить карточку «${card.title}»`}
                          className="grid size-8 shrink-0 cursor-grab place-items-center rounded-md text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 active:cursor-grabbing"
                        >
                          <GripVertical size={16} aria-hidden />
                        </span>
                      </>
                    }
                  />
                </li>
              )}
            </Draggable>
          ))}
          {list.placeholder}
        </ul>
      )}
    </Droppable>
  )
}
