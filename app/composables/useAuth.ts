import type { CurrentUser, RoleName, Permission } from '~/types/api'
import { toApiError, type ApiError } from '~/utils/errors'
import { homePath } from '~/utils/navigation'
import { effectivePermissions } from '~/utils/roles'

export const useAuth = () => {
  const user = useCurrentUser()
  const loaded = useState('vme-user-loaded', () => false)
  const api = useApi()
  const router = useRouter()
  const exists = (path: string) => router.resolve(path).matched.length > 0

  async function load() {
    if (loaded.value) return
    try {
      user.value = (await api<{ data: CurrentUser }>('/me')).data
    } catch (error) {
      const failure = error as ApiError
      if (failure.status !== 401)
        throw createError({ statusCode: 503, message: toUserMessage(failure) })
      user.value = null
    }
    loaded.value = true
  }

  async function login(email: string, password: string) {
    const body = { email, password }
    user.value = (await api<{ data: CurrentUser }>('/login', { method: 'POST', body })).data
    loaded.value = true
  }

  async function selectRole(role: RoleName) {
    if (!user.value?.roles.some((item) => item.name === role))
      throw new Error('Ce rôle ne vous est pas attribué.')
    const body = { role }
    user.value = (await api<{ data: CurrentUser }>('/me/active-role', { method: 'PUT', body })).data
  }

  async function refresh() {
    loaded.value = false
    await load()
  }

  async function logout() {
    try {
      await api('/logout', { method: 'POST' })
    } catch (error) {
      if ((error as ApiError).status !== 401) throw error
    }
    user.value = null
    await navigateTo('/connexion')
  }

  const home = () => (user.value ? homePath(user.value, exists) : '/connexion')
  const can = (permission: Permission) =>
    !!user.value && effectivePermissions(user.value).includes(permission)

  return { user, load, login, logout, selectRole, refresh, home, exists, can }
}

function toUserMessage(failure: ApiError): string {
  return failure.message || toApiError(failure).message
}
