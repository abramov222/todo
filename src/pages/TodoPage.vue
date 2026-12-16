<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import TodoList from '../components/TodoList.vue'
import SearchBar from '../components/SearchBar.vue'
import AddTodoModal from '../components/AddTodoModal.vue'
import TaskTabs from '../components/TaskTabs.vue'
import type { TabItem } from '../components/TaskTabs.vue'
import { useTodoStore } from '../stores/todo'
import { selectTasks } from '../domain/todoRules'
import type { TaskView } from '../domain/todoRules'
import type { Task, TaskErrors, TaskInput } from '../domain/todo'

const todoStore = useTodoStore()

const view = ref<TaskView>('search')
const query = ref('')
const tag = ref('')
const showDoneToday = ref(false)
const showDoneWeek = ref(false)
const now = ref(new Date())
const status = ref('')

const modalOpen = ref(false)
const editingId = ref<string | null>(null)
const modalErrors = ref<TaskErrors>({})
const addButton = ref<HTMLButtonElement | null>(null)

const clock = window.setInterval(() => {
  now.value = new Date()
}, 60_000)
onBeforeUnmount(() => window.clearInterval(clock))

watch(
  () => todoStore.tags,
  (tags) => {
    if (tag.value && !tags.includes(tag.value)) tag.value = ''
  }
)

const VIEWS: TaskView[] = ['search', 'all', 'today', 'week', 'done']

const titles: Record<TaskView, string> = {
  search: 'Поиск',
  all: 'Все',
  today: 'На сегодня',
  week: 'Грядущие',
  done: 'Выполненные'
}

function tasksFor(target: TaskView): Task[] {
  return selectTasks(todoStore.tasks, target, {
    now: now.value,
    query: query.value,
    tag: tag.value || null,
    showDone: target === 'today' ? showDoneToday.value : showDoneWeek.value
  })
}

const tabs = computed<TabItem[]>(() =>
  VIEWS.map((id) => ({ id, label: titles[id], count: tasksFor(id).length }))
)

const visibleTasks = computed(() => tasksFor(view.value))

const emptyText = computed(() => {
  if (!todoStore.tasks.length) return 'Задач пока нет'
  switch (view.value) {
    case 'search':
      return query.value.trim() || tag.value
        ? 'Ничего не найдено'
        : 'Невыполненных задач нет'
    case 'today':
      return 'На сегодня задач с дедлайном нет'
    case 'week':
      return 'На этой неделе задач с дедлайном нет'
    case 'done':
      return 'Выполненных задач нет'
    default:
      return 'Задач нет'
  }
})

const summary = computed(() => {
  const total = todoStore.tasks.length
  if (!total) return 'Задач нет'
  return `Выполнено ${todoStore.doneCount} из ${total}`
})

const editingTask = computed<Task | null>(() =>
  editingId.value === null ? null : todoStore.findTask(editingId.value)
)

function announce(message: string): void {
  status.value = ''
  setTimeout(() => {
    status.value = message
  }, 100)
}

async function focusById(id: string | null): Promise<void> {
  await nextTick()
  const element = id ? document.getElementById(id) : null
  const target = element ?? addButton.value
  target?.focus()
}

function neighbourOf(id: string): Task | undefined {
  const ordered = visibleTasks.value
  const index = ordered.findIndex((task) => task.id === id)
  return ordered[index + 1] ?? ordered[index - 1]
}

function toggleTask(id: string): void {
  const neighbour = neighbourOf(id)
  const task = todoStore.toggleTask(id)
  if (!task) return
  const stillVisible = visibleTasks.value.some((item) => item.id === id)
  const focusTarget = stillVisible ? task : neighbour
  focusById(focusTarget ? `task-${focusTarget.id}-done` : null)
  announce(
    task.done
      ? `Задача «${task.title}» выполнена`
      : `Задача «${task.title}» снова активна`
  )
}

function deleteTask(id: string): void {
  const neighbour = neighbourOf(id)
  const task = todoStore.removeTask(id)
  if (!task) return
  focusById(neighbour ? `task-${neighbour.id}-done` : null)
  announce(`Задача «${task.title}» удалена`)
}

function openModal(id: string | null = null): void {
  editingId.value = id
  modalErrors.value = {}
  modalOpen.value = true
}

function closeModal(): void {
  modalOpen.value = false
  focusById(editingId.value === null ? null : `task-${editingId.value}-edit`)
  editingId.value = null
}

function saveTask(input: TaskInput): void {
  const editing = editingTask.value
  const result = editing
    ? todoStore.updateTask(editing.id, input)
    : todoStore.addTask(input)

  if (!result.ok) {
    modalErrors.value = result.errors
    return
  }
  announce(
    editing
      ? `Задача «${result.task.title}» сохранена`
      : `Задача «${result.task.title}» добавлена`
  )
  closeModal()
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h1 id="page-title" class="header__title" tabindex="-1">Мои задачи</h1>
      <p class="header__subtitle">{{ summary }}</p>
    </div>

    <div class="toolbar toolbar--end">
      <button
        ref="addButton"
        type="button"
        class="button button--primary"
        @click="openModal()"
      >
        <svg
          class="button__icon"
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        Добавить задачу
      </button>
    </div>

    <TaskTabs v-model="view" :tabs="tabs" panel-id="tasks-panel" />

    <div
      id="tasks-panel"
      class="tasks-panel"
      role="tabpanel"
      :aria-labelledby="`tab-${view}`"
    >
      <div v-if="view === 'search'" class="toolbar">
        <SearchBar v-model="query" />
        <div class="filter">
          <label class="filter__label" for="tag-filter">Метка</label>
          <select id="tag-filter" v-model="tag" class="filter__select">
            <option value="">Все метки</option>
            <option v-for="item in todoStore.tags" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
        </div>
      </div>

      <label v-if="view === 'today'" class="checkbox-field">
        <input
          v-model="showDoneToday"
          class="checkbox-field__input"
          type="checkbox"
        />
        Показать выполненные
      </label>

      <label v-if="view === 'week'" class="checkbox-field">
        <input
          v-model="showDoneWeek"
          class="checkbox-field__input"
          type="checkbox"
        />
        Показать выполненные
      </label>

      <TodoList
        :title="titles[view]"
        heading-id="tasks-heading"
        :tasks="visibleTasks"
        :empty-text="emptyText"
        @toggle="toggleTask"
        @edit="openModal"
        @delete="deleteTask"
      />
    </div>

    <p class="visually-hidden" role="status" aria-live="polite">{{ status }}</p>

    <AddTodoModal
      :open="modalOpen"
      :task="editingTask"
      :save-errors="modalErrors"
      @save="saveTask"
      @close="closeModal"
    />
  </div>
</template>
