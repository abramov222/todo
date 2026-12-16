export const PRIORITIES = [0, 1, 2, 3] as const

export type Priority = (typeof PRIORITIES)[number]

export const PRIORITY_LABELS: Record<Priority, string> = {
  0: 'Низкий',
  1: 'Обычный',
  2: 'Высокий',
  3: 'Срочный'
}

export const MAX_TITLE_LENGTH = 200
export const MAX_TAG_LENGTH = 30

export interface Task {
  id: string
  userId: string
  title: string
  done: boolean
  createdAt: string
  startDate: string | null
  dueDate: string | null
  priority: Priority
  tags: string[]
}

export interface TaskInput {
  title: string
  startDate?: string | null
  dueDate?: string | null
  priority?: number
  tags?: readonly string[]
}

export interface TaskDraft {
  title: string
  startDate: string | null
  dueDate: string | null
  priority: Priority
  tags: string[]
}

export type TaskField = 'title' | 'startDate' | 'dueDate' | 'priority'

export type TaskErrors = Partial<Record<TaskField, string>>

export type TaskValidation =
  { ok: true; value: TaskDraft } | { ok: false; errors: TaskErrors }

export function isPriority(value: unknown): value is Priority {
  return PRIORITIES.some((priority) => priority === value)
}

export function parseDate(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value.trim() === '') return null
  const time = Date.parse(value)
  if (Number.isNaN(time)) throw new RangeError(`Некорректная дата: ${value}`)
  return new Date(time).toISOString()
}

function tryParseDate(
  value: string | null | undefined
): string | null | undefined {
  try {
    return parseDate(value)
  } catch {
    return undefined
  }
}

export function normalizeTags(tags: readonly string[]): string[] {
  const result: string[] = []
  for (const tag of tags) {
    const value = tag.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH)
    const exists = result.some(
      (item) => item.toLowerCase() === value.toLowerCase()
    )
    if (value && !exists) result.push(value)
  }
  return result
}

export function validateTaskInput(input: TaskInput): TaskValidation {
  const errors: TaskErrors = {}

  const title = input.title.trim()
  if (!title) {
    errors.title = 'Введите название задачи'
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Название не длиннее ${MAX_TITLE_LENGTH} символов`
  }

  const startDate = tryParseDate(input.startDate)
  if (startDate === undefined) {
    errors.startDate = 'Укажите корректные дату и время начала'
  }

  const dueDate = tryParseDate(input.dueDate)
  if (dueDate === undefined) {
    errors.dueDate = 'Укажите корректные дату и время дедлайна'
  } else if (startDate && dueDate && dueDate < startDate) {
    errors.dueDate = 'Дедлайн не может быть раньше начала'
  }

  const priority = input.priority ?? 0
  if (!isPriority(priority)) {
    errors.priority = 'Приоритет должен быть целым числом от 0 до 3'
  }

  if (
    Object.keys(errors).length ||
    startDate === undefined ||
    dueDate === undefined ||
    !isPriority(priority)
  ) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: {
      title,
      startDate,
      dueDate,
      priority,
      tags: normalizeTags(input.tags ?? [])
    }
  }
}

function readOptionalDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return tryParseDate(value) ?? null
}

export function restoreTask(value: unknown): Task | null {
  if (typeof value !== 'object' || value === null) return null
  if (!('id' in value) || !('userId' in value) || !('title' in value)) {
    return null
  }

  const { id, userId, title } = value
  const validId =
    (typeof id === 'number' && Number.isInteger(id)) ||
    (typeof id === 'string' && id !== '')
  if (!validId || typeof userId !== 'string' || typeof title !== 'string') {
    return null
  }

  const done = 'done' in value && value.done === true
  const createdAt =
    'createdAt' in value ? readOptionalDate(value.createdAt) : null
  const priority =
    'priority' in value && isPriority(value.priority) ? value.priority : 0
  const tags =
    'tags' in value && Array.isArray(value.tags)
      ? normalizeTags(
          value.tags.filter((tag): tag is string => typeof tag === 'string')
        )
      : []

  let startDate =
    'startDate' in value ? readOptionalDate(value.startDate) : null
  const dueDate = 'dueDate' in value ? readOptionalDate(value.dueDate) : null
  if (startDate && dueDate && dueDate < startDate) startDate = null

  return {
    id: String(id),
    userId,
    title,
    done,
    createdAt: createdAt ?? new Date(0).toISOString(),
    startDate,
    dueDate,
    priority,
    tags
  }
}
