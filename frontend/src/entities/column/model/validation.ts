import { validateTitle } from '../../../shared/forms'

export const hexColor = /^[\da-f]{6}$/i

export function toColumnPayload(data: FormData, previousColor?: string | null) {
  const color = String(data.get('color'))
  return {
    title: String(data.get('title')).trim(),
    color: color === previousColor ? previousColor : color.trim() || null,
  }
}

export function validateColumnForm(
  data: FormData,
  previousColor?: string | null,
): string | undefined {
  const { title, color } = toColumnPayload(data, previousColor)
  return (
    validateTitle(title) ??
    (color && color !== previousColor && !hexColor.test(color)
      ? 'Введите шесть шестнадцатеричных цифр или оставьте поле цвета пустым.'
      : undefined)
  )
}
