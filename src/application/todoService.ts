import { validateTaskInput } from '../domain/todo'
import type { Task, TaskErrors, TaskInput } from '../domain/todo'
import type { TodoRepository } from './TodoRepository'

export interface TodoServiceDeps {
  repository: TodoRepository
  createId: () => string
  now: () => Date
}

export type SaveResult =
  | { ok: true; task: Task; tasks: Task[] }
  | { ok: false; errors: TaskErrors; notFound?: boolean }

export interface ChangeResult {
  task: Task | null
  tasks: Task[]
}

export function createTodoService({
  repository,
  createId,
  now
}: TodoServiceDeps) {
  function loadTasks(userId: string): Task[] {
    return repository.load(userId)
  }

  function createTask(userId: string, input: TaskInput): SaveResult {
    const validation = validateTaskInput(input)
    if (!validation.ok) return validation

    const task: Task = {
      ...validation.value,
      id: createId(),
      userId,
      done: false,
      createdAt: now().toISOString()
    }
    const tasks = [...repository.load(userId), task]
    repository.save(userId, tasks)
    return { ok: true, task, tasks }
  }

  function updateTask(
    userId: string,
    id: string,
    input: TaskInput
  ): SaveResult {
    const validation = validateTaskInput(input)
    if (!validation.ok) return validation

    const current = repository.load(userId)
    const existing = current.find((task) => task.id === id)
    if (!existing) {
      return {
        ok: false,
        notFound: true,
        errors: { title: 'Задача не найдена, возможно, она уже удалена' }
      }
    }

    const task: Task = { ...existing, ...validation.value }
    const tasks = current.map((item) => (item.id === id ? task : item))
    repository.save(userId, tasks)
    return { ok: true, task, tasks }
  }

  function setDone(userId: string, id: string, done: boolean): ChangeResult {
    const current = repository.load(userId)
    const existing = current.find((task) => task.id === id)
    if (!existing) return { task: null, tasks: current }

    const task: Task = { ...existing, done }
    const tasks = current.map((item) => (item.id === id ? task : item))
    repository.save(userId, tasks)
    return { task, tasks }
  }

  function removeTask(userId: string, id: string): ChangeResult {
    const current = repository.load(userId)
    const task = current.find((item) => item.id === id) ?? null
    if (!task) return { task: null, tasks: current }

    const tasks = current.filter((item) => item.id !== id)
    repository.save(userId, tasks)
    return { task, tasks }
  }

  return { loadTasks, createTask, updateTask, setDone, removeTask }
}

export type TodoService = ReturnType<typeof createTodoService>
