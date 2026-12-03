import type { MaterialListStatus } from '../types/api'

/**
 * Montant en francs CFA à partir d’un entier en texte (aucune perte de précision au-delà de 2^53),
 * présenté comme l’ancien VME : « 1 250 000 F CFA ».
 */
export function formatAmount(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value).trim()
  if (!/^-?\d+$/.test(text)) return ''
  const [sign, digits] = text.startsWith('-') ? ['-', text.slice(1)] : ['', text]
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} F CFA`
}

/** Couleur du badge de statut (toujours accompagnée du libellé). */
export function listStatusKind(
  status: MaterialListStatus,
): 'neutral' | 'warning' | 'success' | 'error' {
  if (status === 'validated') return 'success'
  if (status === 'in_waiting') return 'warning'
  if (status === 'refused') return 'error'
  return 'neutral'
}

export const PROJECT_TABS = [
  { value: 'not_validated', label: 'Mes projets non validés' },
  { value: 'in_waiting', label: 'Projets en attente de validation' },
  { value: 'validated', label: 'Projets validés' },
] as const

export type ProjectTab = (typeof PROJECT_TABS)[number]['value']

/** Onglet lu dans l’adresse ; « non validés » par défaut. */
export function projectTab(value: unknown): ProjectTab {
  return PROJECT_TABS.some((tab) => tab.value === value) ? (value as ProjectTab) : 'not_validated'
}

/** Quantité saisie : entier de 1 à 1 000 000, sinon null. */
export function parseQuantity(value: string | number): number | null {
  const text = String(value).trim()
  if (!/^\d{1,7}$/.test(text)) return null
  const quantity = Number(text)
  return quantity >= 1 && quantity <= 1_000_000 ? quantity : null
}
