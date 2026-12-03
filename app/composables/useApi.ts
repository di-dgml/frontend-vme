import { toApiError, type ApiError } from '~/utils/errors'

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Record<string, string | number | undefined>
  body?: Record<string, unknown> | FormData
}

/** Appels à l’API par le relais Nuxt : cookie de session HttpOnly, jeton CSRF sur chaque écriture. */
export const useApi = () => {
  const app = useNuxtApp()
  const requestFetch = useRequestFetch()

  return async <T>(path: string, options: ApiOptions = {}): Promise<T> => {
    const method = options.method ?? 'GET'
    const headers: Record<string, string> = { Accept: 'application/json' }
    try {
      if (method !== 'GET') {
        const csrf = await requestFetch<{ token: string }>('/api/csrf', { headers })
        headers['X-CSRF-TOKEN'] = csrf.token
      }
      return (await requestFetch(`/api${path}`, {
        method,
        headers,
        query: options.query,
        body: options.body,
        retry: 0,
      })) as T
    } catch (error) {
      const failure: ApiError = toApiError(error)
      if (import.meta.client) await app.runWithContext(() => reactToFailure(failure, path))
      throw failure
    }
  }
}

async function reactToFailure(failure: ApiError, path: string) {
  const user = useCurrentUser()
  if (failure.status === 401 && path !== '/me' && user.value) {
    user.value = null
    await navigateTo('/connexion')
  }
  if (failure.code === 'password_change_required') await navigateTo('/mot-de-passe')
}
