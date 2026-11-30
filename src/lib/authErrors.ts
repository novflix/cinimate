import i18n from '@/i18n'

const messages: Record<string, string> = {
  'auth/invalid-credential': 'errors.invalidCredential',
  'auth/invalid-login-credentials': 'errors.invalidCredential',
  'auth/user-not-found': 'errors.invalidCredential',
  'auth/wrong-password': 'errors.invalidCredential',
  'auth/invalid-email': 'errors.invalidEmail',
  'auth/email-already-in-use': 'errors.emailInUse',
  'auth/weak-password': 'errors.weakPassword',
  'auth/too-many-requests': 'errors.tooManyRequests',
  'auth/user-disabled': 'errors.userDisabled',
  'auth/network-request-failed': 'errors.network',
  'auth/operation-not-allowed': 'errors.operationNotAllowed',
}

/** Turns a Firebase auth error into a short, localized, user-facing message. */
export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''

  return i18n.t(messages[code] ?? 'errors.generic')
}
