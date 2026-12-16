import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { isUser } from '../types/user'
import type {
  RegistrationErrors,
  RegistrationForm,
  RegistrationResult,
  User
} from '../types/user'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function createId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

// Пароль хранится только в виде хеша SHA-256, но это учебная схема без сервера
async function hashPassword(email: string, password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${email}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
}

export const useUserStore = defineStore(
  'user',
  () => {
    const users = ref<User[]>([])
    const currentUserId = ref<string | null>(null)

    const currentUser = computed<User | null>(
      () => users.value.find((user) => user.id === currentUserId.value) ?? null
    )
    const isAuthenticated = computed(() => currentUser.value !== null)

    function findByEmail(email: string): User | null {
      const normalized = normalizeEmail(email)
      return users.value.find((user) => user.email === normalized) ?? null
    }

    function validateRegistration({
      email,
      password,
      confirm
    }: RegistrationForm): RegistrationErrors {
      const errors: RegistrationErrors = {}
      const normalized = normalizeEmail(email)

      if (!normalized) {
        errors.email = 'Введите email'
      } else if (!EMAIL_PATTERN.test(normalized)) {
        errors.email = 'Введите email в формате name@example.com'
      } else if (findByEmail(normalized)) {
        errors.email = 'Пользователь с таким email уже зарегистрирован'
      }

      if (!password) {
        errors.password = 'Введите пароль'
      } else if (password.length < MIN_PASSWORD_LENGTH) {
        errors.password = `Пароль должен содержать не менее ${MIN_PASSWORD_LENGTH} символов`
      }

      if (!confirm) {
        errors.confirm = 'Повторите пароль'
      } else if (confirm !== password) {
        errors.confirm = 'Пароли не совпадают'
      }

      return errors
    }

    async function register(
      form: RegistrationForm
    ): Promise<RegistrationResult> {
      const errors = validateRegistration(form)
      if (Object.keys(errors).length) return { ok: false, errors }

      const email = normalizeEmail(form.email)
      const passwordHash = await hashPassword(email, form.password)

      if (findByEmail(email)) {
        return {
          ok: false,
          errors: { email: 'Пользователь с таким email уже зарегистрирован' }
        }
      }

      users.value.push({
        id: createId(),
        email,
        passwordHash,
        createdAt: new Date().toISOString()
      })
      return { ok: true, errors: {} }
    }

    async function login(email: string, password: string): Promise<boolean> {
      const user = findByEmail(email)
      if (!user) return false

      const passwordHash = await hashPassword(user.email, password)
      if (passwordHash !== user.passwordHash) return false

      currentUserId.value = user.id
      return true
    }

    function logout(): void {
      currentUserId.value = null
    }

    function sanitize(): void {
      const loaded: unknown = users.value
      users.value = Array.isArray(loaded) ? loaded.filter(isUser) : []

      const id: unknown = currentUserId.value
      currentUserId.value =
        typeof id === 'string' && users.value.some((user) => user.id === id)
          ? id
          : null
    }

    return {
      users,
      currentUserId,
      currentUser,
      isAuthenticated,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      register,
      login,
      logout,
      sanitize
    }
  },
  {
    persist: {
      pick: ['users', 'currentUserId'],
      afterHydrate: ({ store }) => {
        store.sanitize()
      }
    }
  }
)
