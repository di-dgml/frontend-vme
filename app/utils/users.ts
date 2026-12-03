import type { UserStatus } from '../types/api'

export const GENDERS = ['Masculin', 'Féminin'] as const

export const STATUS_OPTIONS: { value: UserStatus; label: string }[] = [
  { value: 'active', label: 'Actif' },
  { value: 'inactive', label: 'Inactif' },
  { value: 'suspended', label: 'Suspendu' },
]

/** Couleur du badge de statut (toujours accompagnée du libellé). */
export function statusKind(status: string): 'success' | 'warning' | 'error' | 'neutral' {
  if (status === 'active') return 'success'
  if (status === 'inactive') return 'warning'
  if (status === 'suspended') return 'error'
  return 'neutral'
}

/** Présentation de l’ancien VME : NOM en capitales, prénom avec initiales en capitale. */
export function displayName(person: { last_name: string; first_name: string }): string {
  const first = person.first_name
    .toLocaleLowerCase('fr-FR')
    .replace(
      /(^|[\s'’-])(\p{L})/gu,
      (_, sep: string, letter: string) => sep + letter.toLocaleUpperCase('fr-FR'),
    )
  return `${person.last_name.toLocaleUpperCase('fr-FR')} ${first}`.trim()
}
