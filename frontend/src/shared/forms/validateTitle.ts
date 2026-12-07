export function validateTitle(title: string): string | undefined {
  if (!title) return 'Введите название.'
  if (Array.from(title).length > 255) return 'Название должно содержать не более 255 символов.'
}
