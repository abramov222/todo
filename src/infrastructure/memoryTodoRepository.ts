import type { Task } from '../domain/todo'
import type { TodoRepository } from '../application/TodoRepository'

function copyTasks(tasks: readonly Task[]): Task[] {
  return tasks.map((task) => ({ ...task, tags: [...task.tags] }))
}

export function createMemoryTodoRepository(): TodoRepository {
  const tasksByUser = new Map<string, Task[]>()

  return {
    load(userId) {
      return copyTasks(tasksByUser.get(userId) ?? [])
    },
    save(userId, tasks) {
      tasksByUser.set(userId, copyTasks(tasks))
    }
  }
}
