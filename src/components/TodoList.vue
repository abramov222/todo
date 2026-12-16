<script setup lang="ts">
import TodoItem from './TodoItem.vue'
import type { Task } from '../domain/todo'

defineProps<{
  title: string
  headingId: string
  tasks: readonly Task[]
  emptyText: string
}>()

const emit = defineEmits<{
  toggle: [id: string]
  edit: [id: string]
  delete: [id: string]
}>()
</script>

<template>
  <section class="task-section" :aria-labelledby="headingId">
    <h2 :id="headingId" class="task-section__title" tabindex="-1">
      {{ title }} <span class="task-section__count">{{ tasks.length }}</span>
    </h2>
    <ul v-if="tasks.length" class="task-section__list">
      <TodoItem
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        @toggle="emit('toggle', $event)"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
      />
    </ul>
    <p v-else class="task-section__empty">{{ emptyText }}</p>
  </section>
</template>
