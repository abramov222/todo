import type { Task } from './todo'

export type TaskView = 'search' | 'all' | 'today' | 'week' | 'done'

export interface ViewOptions {
  now: Date
  query?: string
  tag?: string | null
  showDone?: boolean
}

function compareOptionalDates(a: string | null, b: string | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a < b ? -1 : 1
}

export function compareTasks(a: Task, b: Task): number {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.priority !== b.priority) return b.priority - a.priority
  return (
    compareOptionalDates(a.dueDate, b.dueDate) ||
    compareOptionalDates(a.startDate, b.startDate) ||
    compareOptionalDates(a.createdAt, b.createdAt) ||
    a.id.localeCompare(b.id)
  )
}

export function sortTasks(tasks: readonly Task[]): Task[] {
  return [...tasks].sort(compareTasks)
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function startOfWeek(date: Date): Date {
  const day = startOfDay(date)
  const fromMonday = (day.getDay() + 6) % 7
  return addDays(day, -fromMonday)
}

function isDueBetween(task: Task, from: Date, to: Date): boolean {
  if (task.dueDate === null) return false
  const due = new Date(task.dueDate).getTime()
  return due >= from.getTime() && due < to.getTime()
}

export function isDueToday(task: Task, now: Date): boolean {
  const today = startOfDay(now)
  return isDueBetween(task, today, addDays(today, 1))
}

export function isDueThisWeek(task: Task, now: Date): boolean {
  const monday = startOfWeek(now)
  return isDueBetween(task, monday, addDays(monday, 7))
}

export function matchesQuery(task: Task, query: string): boolean {
  const search = query.trim().toLowerCase()
  return !search || task.title.toLowerCase().includes(search)
}

export function hasTag(task: Task, tag: string | null): boolean {
  if (tag === null) return true
  const wanted = tag.toLowerCase()
  return task.tags.some((item) => item.toLowerCase() === wanted)
}

export function selectTasks(
  tasks: readonly Task[],
  view: TaskView,
  { now, query = '', tag = null, showDone = false }: ViewOptions
): Task[] {
  const selected = tasks.filter((task) => {
    switch (view) {
      case 'search':
        return !task.done && matchesQuery(task, query) && hasTag(task, tag)
      case 'all':
        return true
      case 'today':
        return (showDone || !task.done) && isDueToday(task, now)
      case 'week':
        return (showDone || !task.done) && isDueThisWeek(task, now)
      case 'done':
        return task.done
    }
  })
  return sortTasks(selected)
}

export function collectTags(tasks: readonly Task[]): string[] {
  const tags = new Map<string, string>()
  for (const task of tasks) {
    for (const tag of task.tags) {
      const key = tag.toLowerCase()
      if (!tags.has(key)) tags.set(key, tag)
    }
  }
  return [...tags.values()].sort((a, b) => a.localeCompare(b, 'ru'))
}
