import type { ApiError } from '~/utils/errors'

/** État commun d’un formulaire : chargement, double soumission empêchée, erreurs par champ. */
export const useForm = () => {
  const busy = ref(false)
  const message = ref('')
  const failed = ref(false)
  const errors = ref<Record<string, string>>({})

  async function submit(action: () => Promise<string | undefined>): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    message.value = ''
    failed.value = false
    errors.value = {}
    try {
      message.value = (await action()) ?? ''
      return true
    } catch (error) {
      const failure = error as ApiError
      errors.value = failure.fields ?? {}
      message.value = failure.message ?? 'L’opération n’a pas pu aboutir.'
      failed.value = true
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, message, failed, errors, submit }
}
