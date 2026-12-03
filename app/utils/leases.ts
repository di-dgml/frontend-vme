/** Contrats et factures de bail : règles d’affichage partagées par les écrans. */
export const PERIODS = ['T1', 'T2', 'T3', 'T4'] as const

/** « 2026-03-31 » → « 31/03/2026 » (date sans heure : aucun décalage de fuseau). */
export function formatDate(value: string | null): string {
  if (!value) return '—'
  const [year, month, day] = value.slice(0, 10).split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}

/** Années proposées pour une facture : de l’année suivante à 2000. */
export function invoiceYears(now = new Date()): string[] {
  const years: string[] = []
  for (let year = now.getFullYear() + 1; year >= 2000; year--) years.push(String(year))
  return years
}

/** Date du jour (Porto-Novo) au format AAAA-MM-JJ, pour préremplir un champ date. */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Porto-Novo' }).format(now)
}
