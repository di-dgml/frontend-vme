const PRICE = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

/** Prix en francs CFA, comme l’ancien écran : « 12 500 F CFA » ; vide si absent (BI hors répertoire). */
export function formatPrice(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : `${PRICE.format(value)} F CFA`
}

/** Années proposées : répertoire de 2005 à l’année en cours ; hors répertoire de 2000 à 2099. */
export function importYears(type: 'repertoire' | 'hors_repertoire', now = new Date()): string[] {
  const [from, to] = type === 'repertoire' ? [2005, now.getFullYear()] : [2000, 2099]
  return Array.from({ length: to - from + 1 }, (_, index) => String(to - index))
}

/** Prix saisi : entier positif ; les espaces, insécables compris (\s), sont tolérés. Null si invalide. */
export function parsePrice(value: string): number | null {
  const clean = value.replace(/\s/g, '')
  return /^\d{1,12}$/.test(clean) ? Number(clean) : null
}
