import { restoreTask } from '../domain/todo'
import type { Task } from '../domain/todo'
import type { TodoRepository } from '../application/TodoRepository'

export const TASKS_KEY = 'todo-tasks-by-user'
export const LEGACY_KEY = 'todo'

type TasksByUser = Map<string, Task[]>

function readJson(storage: Storage, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function restoreList(list: unknown, userId: string): Task[] {
  if (!Array.isArray(list)) return []
  const tasks: Task[] = []
  for (const item of list) {
    const task = restoreTask(item)
    if (
      task &&
      task.userId === userId &&
      !tasks.some((t) => t.id === task.id)
    ) {
      tasks.push(task)
    }
  }
  return tasks
}

function parseTasksByUser(data: unknown): TasksByUser {
  const result: TasksByUser = new Map()
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return result
  }
  for (const [userId, list] of Object.entries(data)) {
    result.set(userId, restoreList(list, userId))
  }
  return result
}

function groupLegacyTasks(data: unknown): TasksByUser | null {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('tasks' in data) ||
    !Array.isArray(data.tasks)
  ) {
    return null
  }
  const result: TasksByUser = new Map()
  for (const item of data.tasks) {
    const task = restoreTask(item)
    if (!task) continue
    const list = result.get(task.userId) ?? []
    if (!list.some((t) => t.id === task.id)) list.push(task)
    result.set(task.userId, list)
  }
  return result
}

function writeTasksByUser(storage: Storage, tasks: TasksByUser): void {
  storage.setItem(TASKS_KEY, JSON.stringify(Object.fromEntries(tasks)))
}

export function migrateLegacyTasks(storage: Storage): void {
  try {
    if (storage.getItem(TASKS_KEY) !== null) return
    const legacy = groupLegacyTasks(readJson(storage, LEGACY_KEY))
    if (!legacy) return
    writeTasksByUser(storage, legacy)
    storage.removeItem(LEGACY_KEY)
  } catch {
    return
  }
}

export function createLocalStorageTodoRepository(
  storage: Storage
): TodoRepository {
  migrateLegacyTasks(storage)

  function readAll(): TasksByUser {
    return parseTasksByUser(readJson(storage, TASKS_KEY))
  }

  return {
    load(userId) {
      return readAll().get(userId) ?? []
    },
    save(userId, tasks) {
      const all = readAll()
      all.set(
        userId,
        tasks.map((task) => ({ ...task, tags: [...task.tags] }))
      )
      writeTasksByUser(storage, all)
    }
  }
}
