export interface User {
  id: string
  email: string
  passwordHash: string
  createdAt: string
}

export interface RegistrationForm {
  email: string
  password: string
  confirm: string
}

export type RegistrationField = keyof RegistrationForm

export type RegistrationErrors = Partial<Record<RegistrationField, string>>

export interface RegistrationResult {
  ok: boolean
  errors: RegistrationErrors
}

export function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'email' in value &&
    typeof value.email === 'string' &&
    'passwordHash' in value &&
    typeof value.passwordHash === 'string' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string'
  )
}
