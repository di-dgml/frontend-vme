import type { CurrentUser } from '~/types/api'

export const useCurrentUser = () => useState<CurrentUser | null>('vme-user', () => null)
