<script setup lang="ts">
import { nextTick } from 'vue'
import type { TaskView } from '../domain/todoRules'

export interface TabItem {
  id: TaskView
  label: string
  count: number
}

const props = defineProps<{
  tabs: readonly TabItem[]
  panelId: string
}>()

const active = defineModel<TaskView>({ required: true })

const tabId = (id: TaskView): string => `tab-${id}`

async function select(index: number): Promise<void> {
  const tab = props.tabs[index]
  if (!tab) return
  active.value = tab.id
  await nextTick()
  document.getElementById(tabId(tab.id))?.focus()
}

function onKeydown(event: KeyboardEvent, index: number): void {
  const last = props.tabs.length - 1
  const moves: Record<string, number> = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last
  }
  const target = moves[event.key]
  if (target === undefined) return
  event.preventDefault()
  select(target)
}
</script>

<template>
  <div class="tabs" role="tablist" aria-label="Представления списка">
    <button
      v-for="(tab, index) in tabs"
      :id="tabId(tab.id)"
      :key="tab.id"
      type="button"
      role="tab"
      class="tabs__tab"
      :aria-selected="tab.id === active"
      :aria-controls="panelId"
      :tabindex="tab.id === active ? 0 : -1"
      @click="select(index)"
      @keydown="onKeydown($event, index)"
    >
      {{ tab.label }}
      <span class="tabs__count">{{ tab.count }}</span>
    </button>
  </div>
</template>
