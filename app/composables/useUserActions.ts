import type { AdminUser } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { displayName } from '~/utils/users'

export type UserAction = 'suspend' | 'reactivate' | 'activation' | 'delete'

type Ask = ReturnType<typeof useAppConfirm>['ask']

const CONFIRM: Record<UserAction, (user: AdminUser) => Parameters<Ask>> = {
  suspend: (user) => [
    `Suspendre le compte de ${displayName(user)} ? Ses sessions seront fermées.`,
    { title: 'Suspendre l’utilisateur', confirmLabel: 'Suspendre', danger: true },
  ],
  reactivate: (user) => [
    `Réactiver le compte de ${displayName(user)} ?`,
    { title: 'Réactiver l’utilisateur', confirmLabel: 'Réactiver' },
  ],
  activation: (user) => [
    `Envoyer un nouveau lien d’activation à ${user.email} ? Le lien précédent ne sera plus valable.`,
    { title: 'Renvoyer le lien d’activation', confirmLabel: 'Envoyer' },
  ],
  delete: () => [
    'Êtes-vous sûr de vouloir supprimer cet utilisateur ?',
    { title: 'Supprimer l’utilisateur', confirmLabel: 'Supprimer', danger: true },
  ],
}

/** Actions sur un compte : confirmées à l’écran, toujours contrôlées par le serveur. */
export const useUserActions = () => {
  const api = useApi()
  const { ask } = useAppConfirm()
  const busy = ref(false)
  const message = ref('')
  const failed = ref(false)

  /** Retourne true si l’action a abouti. */
  async function run(action: UserAction, user: AdminUser): Promise<boolean> {
    if (busy.value || !(await ask(...CONFIRM[action](user)))) return false
    busy.value = true
    message.value = ''
    failed.value = false
    try {
      const path = `/admin/users/${user.id}`
      const answer =
        action === 'delete'
          ? await api<{ message: string }>(path, { method: 'DELETE' })
          : await api<{ message: string }>(`${path}/${action}`, { method: 'POST' })
      message.value = answer.message
      return true
    } catch (error) {
      message.value = (error as ApiError).message
      failed.value = true
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, message, failed, run }
}
