export interface Confirmation {
  title: string
  message: string
  confirmLabel: string
  danger: boolean
}

const resolvers = new WeakMap<object, (value: boolean) => void>()

export const useAppConfirm = () => {
  const app = useNuxtApp()
  const dialog = useState<Confirmation | null>('vme-confirmation', () => null)

  function answer(value: boolean) {
    const resolve = resolvers.get(app)
    resolvers.delete(app)
    dialog.value = null
    resolve?.(value)
  }

  function ask(
    message: string,
    options: Partial<Omit<Confirmation, 'message'>> = {},
  ): Promise<boolean> {
    if (import.meta.server) return Promise.resolve(false)
    if (resolvers.has(app)) answer(false)
    dialog.value = {
      title: options.title ?? 'Confirmer l’action',
      message,
      confirmLabel: options.confirmLabel ?? 'Confirmer',
      danger: options.danger ?? false,
    }
    return new Promise((resolve) => resolvers.set(app, resolve))
  }

  return { dialog, ask, answer }
}
