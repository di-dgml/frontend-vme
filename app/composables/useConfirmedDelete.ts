import type { ApiError } from '~/utils/errors'

/** Suppression confirmée puis contrôlée par le serveur ; retourne le message de succès, ou null. */
export const useConfirmedDelete = () => {
  const api = useApi()
  const { ask } = useAppConfirm()
  const busy = ref(false)
  const error = ref('')

  async function remove(path: string, question: string, title: string): Promise<string | null> {
    if (busy.value) return null
    error.value = ''
    if (!(await ask(question, { title, confirmLabel: 'Supprimer', danger: true }))) return null
    busy.value = true
    try {
      return (await api<{ message: string }>(path, { method: 'DELETE' })).message
    } catch (failure) {
      error.value = (failure as ApiError).message
      return null
    } finally {
      busy.value = false
    }
  }

  return { busy, error, remove }
}
