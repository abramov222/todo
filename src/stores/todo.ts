import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from './user'
import { isTask } from '../types/todo'
import type { Task } from '../types/todo'

export const useTodoStore = defineStore(
  'todo',
  () => {
    const tasks = ref<Task[]>([])
    const nextId = ref(1)

    const userStore = useUserStore()

    // Все операции работают только с задачами текущего пользователя
    const userTasks = computed(() =>
      tasks.value.filter((task) => task.userId === userStore.currentUserId)
    )
    const doneCount = computed(
      () => userTasks.value.filter((task) => task.done).length
    )

    function findTask(id: number): Task | null {
      return userTasks.value.find((task) => task.id === id) ?? null
    }

    function addTask(title: string): Task | null {
      const userId = userStore.currentUserId
      if (!userId) return null

      const id = nextId.value
      tasks.value.push({
        id,
        userId,
        title,
        done: false,
        createdAt: new Date().toISOString()
      })
      nextId.value += 1
      return findTask(id)
    }

    function renameTask(id: number, title: string): Task | null {
      const task = findTask(id)
      if (task) task.title = title
      return task
    }

    function toggleTask(id: number): Task | null {
      const task = findTask(id)
      if (task) task.done = !task.done
      return task
    }

    function removeTask(id: number): Task | null {
      const task = findTask(id)
      if (task) tasks.value = tasks.value.filter((item) => item !== task)
      return task
    }

    function sanitize(): void {
      const loaded: unknown = tasks.value
      tasks.value = Array.isArray(loaded) ? loaded.filter(isTask) : []

      const maxId = tasks.value.reduce((max, task) => Math.max(max, task.id), 0)
      const storedNext: unknown = nextId.value
      nextId.value =
        typeof storedNext === 'number' &&
        Number.isInteger(storedNext) &&
        storedNext > maxId
          ? storedNext
          : maxId + 1
    }

    return {
      tasks,
      nextId,
      userTasks,
      doneCount,
      findTask,
      addTask,
      renameTask,
      toggleTask,
      removeTask,
      sanitize
    }
  },
  {
    persist: {
      pick: ['tasks', 'nextId'],
      afterHydrate: ({ store }) => {
        store.sanitize()
      }
    }
  }
)
