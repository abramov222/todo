<script setup lang="ts">
import { nextTick, reactive, ref, watch } from 'vue'
import {
  MAX_TITLE_LENGTH,
  PRIORITIES,
  PRIORITY_LABELS,
  validateTaskInput
} from '../domain/todo'
import type { Task, TaskErrors, TaskField, TaskInput } from '../domain/todo'
import { toDateTimeInput } from '../utils/dates'

const props = withDefaults(
  defineProps<{
    open?: boolean
    task?: Task | null
    saveErrors?: TaskErrors
  }>(),
  { open: false, task: null, saveErrors: () => ({}) }
)

const emit = defineEmits<{
  save: [input: TaskInput]
  close: []
}>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleInput = ref<HTMLInputElement | null>(null)
const extraOpen = ref(false)

const form = reactive({
  title: '',
  startDate: '',
  dueDate: '',
  priority: '0',
  tags: ''
})
const errors = ref<TaskErrors>({})

const FIELD_ORDER: TaskField[] = ['title', 'startDate', 'dueDate', 'priority']

const fieldIds: Record<TaskField, string> = {
  title: 'task-title',
  startDate: 'task-start',
  dueDate: 'task-due',
  priority: 'task-priority'
}

function fillForm(task: Task | null): void {
  form.title = task?.title ?? ''
  form.startDate = toDateTimeInput(task?.startDate ?? null)
  form.dueDate = toDateTimeInput(task?.dueDate ?? null)
  form.priority = String(task?.priority ?? 0)
  form.tags = task?.tags.join(', ') ?? ''
  extraOpen.value = Boolean(
    task &&
    (task.startDate || task.dueDate || task.priority || task.tags.length)
  )
}

async function showErrors(next: TaskErrors): Promise<void> {
  errors.value = next
  if (next.startDate || next.dueDate || next.priority) extraOpen.value = true
  await nextTick()
  const field = FIELD_ORDER.find((key) => next[key])
  if (field) document.getElementById(fieldIds[field])?.focus()
}

function onExtraToggle(event: Event): void {
  if (event.target instanceof HTMLDetailsElement) {
    extraOpen.value = event.target.open
  }
}

// Нативный <dialog> открывается методом showModal(), поэтому состояние из props синхронизируется вручную
watch(
  () => props.open,
  (isOpen) => {
    if (!dialog.value) return
    if (isOpen) {
      fillForm(props.task)
      errors.value = {}
      dialog.value.showModal()
      titleInput.value?.focus()
    } else if (dialog.value.open) {
      dialog.value.close()
    }
  }
)

watch(
  () => props.saveErrors,
  (next) => {
    if (Object.keys(next).length) showErrors(next)
  }
)

function clearError(field: TaskField): void {
  if (errors.value[field]) errors.value = { ...errors.value, [field]: '' }
}

function submit(): void {
  const input: TaskInput = {
    title: form.title,
    startDate: form.startDate || null,
    dueDate: form.dueDate || null,
    priority: Number(form.priority),
    tags: form.tags.split(',')
  }
  const validation = validateTaskInput(input)
  if (!validation.ok) {
    showErrors(validation.errors)
    return
  }
  emit('save', input)
}

function cancel(event: Event): void {
  event.preventDefault()
  emit('close')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="modal"
    aria-labelledby="task-dialog-title"
    @cancel="cancel"
  >
    <form class="modal__form" novalidate @submit.prevent="submit">
      <h2 id="task-dialog-title" class="modal__title">
        {{ task ? 'Редактирование задачи' : 'Новая задача' }}
      </h2>
      <div class="form-field">
        <label class="form-field__label" for="task-title">Название</label>
        <input
          id="task-title"
          ref="titleInput"
          v-model="form.title"
          class="form-field__input"
          name="title"
          type="text"
          :maxlength="MAX_TITLE_LENGTH"
          required
          autocomplete="off"
          aria-describedby="task-title-error"
          :aria-invalid="errors.title ? 'true' : undefined"
          @input="clearError('title')"
        />
        <p id="task-title-error" class="form-field__error">
          {{ errors.title }}
        </p>
      </div>

      <details class="modal__extra" :open="extraOpen" @toggle="onExtraToggle">
        <summary class="modal__extra-toggle">Даты, приоритет и метки</summary>
        <div class="modal__extra-fields">
          <div class="form-field">
            <label class="form-field__label" for="task-start">Начало</label>
            <input
              id="task-start"
              v-model="form.startDate"
              class="form-field__input"
              name="startDate"
              type="datetime-local"
              aria-describedby="task-start-error"
              :aria-invalid="errors.startDate ? 'true' : undefined"
              @input="clearError('startDate')"
            />
            <p id="task-start-error" class="form-field__error">
              {{ errors.startDate }}
            </p>
          </div>

          <div class="form-field">
            <label class="form-field__label" for="task-due">Дедлайн</label>
            <input
              id="task-due"
              v-model="form.dueDate"
              class="form-field__input"
              name="dueDate"
              type="datetime-local"
              aria-describedby="task-due-error"
              :aria-invalid="errors.dueDate ? 'true' : undefined"
              @input="clearError('dueDate')"
            />
            <p id="task-due-error" class="form-field__error">
              {{ errors.dueDate }}
            </p>
          </div>

          <div class="form-field">
            <label class="form-field__label" for="task-priority"
              >Приоритет</label
            >
            <select
              id="task-priority"
              v-model="form.priority"
              class="form-field__input"
              name="priority"
              aria-describedby="task-priority-error"
              :aria-invalid="errors.priority ? 'true' : undefined"
              @change="clearError('priority')"
            >
              <option
                v-for="priority in PRIORITIES"
                :key="priority"
                :value="String(priority)"
              >
                {{ priority }} — {{ PRIORITY_LABELS[priority] }}
              </option>
            </select>
            <p id="task-priority-error" class="form-field__error">
              {{ errors.priority }}
            </p>
          </div>

          <div class="form-field">
            <label class="form-field__label" for="task-tags">Метки</label>
            <input
              id="task-tags"
              v-model="form.tags"
              class="form-field__input"
              name="tags"
              type="text"
              autocomplete="off"
              aria-describedby="task-tags-hint"
            />
            <p id="task-tags-hint" class="form-field__hint">
              Через запятую, например: учёба, дом
            </p>
          </div>
        </div>
      </details>

      <div class="modal__actions">
        <button
          type="button"
          class="button button--secondary"
          @click="emit('close')"
        >
          Отмена
        </button>
        <button type="submit" class="button button--primary">
          {{ task ? 'Сохранить' : 'Добавить' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
