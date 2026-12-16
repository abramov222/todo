import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from './user'
import { todoService } from '../setup/todo'
import { collectTags } from '../domain/todoRules'
import type { Task, TaskInput } from '../domain/todo'
import type { SaveResult } from '../application/todoService'

export const useTodoStore = defineStore('todo', () => {
  const userStore = useUserStore()
  const tasks = ref<Task[]>([])

  watch(
    () => userStore.currentUserId,
    (userId) => {
      tasks.value = userId ? todoService.loadTasks(userId) : []
    },
    { immediate: true }
  )

  const doneCount = computed(
    () => tasks.value.filter((task) => task.done).length
  )
  const tags = computed(() => collectTags(tasks.value))

  function findTask(id: string): Task | null {
    return tasks.value.find((task) => task.id === id) ?? null
  }

  function applySave(result: SaveResult): SaveResult {
    if (result.ok) tasks.value = result.tasks
    return result
  }

  function addTask(input: TaskInput): SaveResult {
    const userId = userStore.currentUserId
    if (!userId) {
      return { ok: false, errors: { title: 'Войдите, чтобы добавлять задачи' } }
    }
    return applySave(todoService.createTask(userId, input))
  }

  function updateTask(id: string, input: TaskInput): SaveResult {
    const userId = userStore.currentUserId
    if (!userId) {
      return { ok: false, errors: { title: 'Войдите, чтобы изменять задачи' } }
    }
    return applySave(todoService.updateTask(userId, id, input))
  }

  function toggleTask(id: string): Task | null {
    const userId = userStore.currentUserId
    const task = findTask(id)
    if (!userId || !task) return null
    const result = todoService.setDone(userId, id, !task.done)
    tasks.value = result.tasks
    return result.task
  }

  function removeTask(id: string): Task | null {
    const userId = userStore.currentUserId
    if (!userId) return null
    const result = todoService.removeTask(userId, id)
    tasks.value = result.tasks
    return result.task
  }

  return {
    tasks,
    doneCount,
    tags,
    findTask,
    addTask,
    updateTask,
    toggleTask,
    removeTask
  }
})
