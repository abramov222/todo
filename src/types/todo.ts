export interface Task {
  id: number
  userId: string
  title: string
  done: boolean
  createdAt: string
}

export function isTask(value: unknown): value is Task {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isInteger(value.id) &&
    'userId' in value &&
    typeof value.userId === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'done' in value &&
    typeof value.done === 'boolean' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string'
  )
}
