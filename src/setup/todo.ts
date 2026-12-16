import { createTodoService } from '../application/todoService'
import { createLocalStorageTodoRepository } from '../infrastructure/localStorageTodoRepository'

function createId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

const repository = createLocalStorageTodoRepository(window.localStorage)

export const todoService = createTodoService({
  repository,
  createId,
  now: () => new Date()
})
