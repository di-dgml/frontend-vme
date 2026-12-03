export interface ApiError {
  status: number
  message: string
  code?: string
  fields: Record<string, string>
  /** Tous les messages d’un champ (ex. chaque ligne en erreur d’un import). */
  lists: Record<string, string[]>
}

interface FetchErrorLike {
  statusCode?: number
  status?: number
  data?: {
    message?: unknown
    code?: unknown
    error_id?: unknown
    errors?: Record<string, unknown>
  }
}

const FALLBACK = 'L’opération n’a pas pu aboutir.'

/** Normalise une erreur de l’API ; n’affiche jamais de détail technique. */
export function toApiError(error: unknown): ApiError {
  const source = (error ?? {}) as FetchErrorLike
  const status = source.statusCode ?? source.status ?? 0
  const data = source.data && typeof source.data === 'object' ? source.data : {}
  const fields: Record<string, string> = {}
  const lists: Record<string, string[]> = {}
  for (const [name, messages] of Object.entries(data.errors ?? {})) {
    const first = Array.isArray(messages) ? messages[0] : messages
    if (typeof first === 'string') fields[name] = first
    const all = (Array.isArray(messages) ? messages : [messages]).filter(
      (message): message is string => typeof message === 'string',
    )
    if (all.length) lists[name] = all
  }
  let message = typeof data.message === 'string' && data.message ? data.message : FALLBACK
  if (status === 0) message = 'Erreur de communication avec le serveur.'
  if (typeof data.error_id === 'string') message += ` (référence ${data.error_id})`
  return {
    status,
    message,
    code: typeof data.code === 'string' ? data.code : undefined,
    fields,
    lists,
  }
}
