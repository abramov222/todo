<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import ThemeToggle from './components/ThemeToggle.vue'
import { useUserStore } from './stores/user'
import { loadTheme, saveTheme } from './storage'
import type { Theme } from './types/theme'

const userStore = useUserStore()
const router = useRouter()
const theme = ref<Theme>(loadTheme())

watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
    saveTheme(value)
  },
  { immediate: true }
)

function toggleTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

function logout(): void {
  userStore.logout()
  router.push({ name: 'login' })
}

// После перехода фокус переносится на заголовок новой страницы, чтобы скринридер её озвучил
router.afterEach(async (_to, from) => {
  if (!from.matched.length) return
  await nextTick()
  document.getElementById('page-title')?.focus()
})
</script>

<template>
  <div class="app">
    <header class="site-header">
      <nav class="nav" aria-label="Основная навигация">
        <ul class="nav__list">
          <li v-if="userStore.isAuthenticated">
            <RouterLink class="nav__link" :to="{ name: 'todo' }"
              >Задачи</RouterLink
            >
          </li>
          <template v-else>
            <li>
              <RouterLink class="nav__link" :to="{ name: 'login' }"
                >Вход</RouterLink
              >
            </li>
            <li>
              <RouterLink class="nav__link" :to="{ name: 'register' }"
                >Регистрация</RouterLink
              >
            </li>
          </template>
          <li>
            <RouterLink class="nav__link" :to="{ name: 'about' }"
              >О приложении</RouterLink
            >
          </li>
        </ul>
      </nav>

      <div class="site-header__actions">
        <template v-if="userStore.currentUser">
          <span class="site-header__user" :title="userStore.currentUser.email">
            {{ userStore.currentUser.email }}
          </span>
          <button
            type="button"
            class="button button--secondary"
            @click="logout"
          >
            Выйти
          </button>
        </template>
        <ThemeToggle :theme="theme" @toggle="toggleTheme" />
      </div>
    </header>

    <main class="main">
      <RouterView />
    </main>
  </div>
</template>
