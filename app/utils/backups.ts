/** Taille lisible en octets, Ko, Mo ou Go (base 1024, format français). */
export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—'
  const units = ['octets', 'Ko', 'Mo', 'Go']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  const digits = unit === 0 ? 0 : 1
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits }).format(value)} ${units[unit]}`
}

export const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

/** Phrase décrivant la planification (« Chaque dimanche à 02:00 »). */
export function scheduleLabel(settings: {
  enabled: boolean
  frequency: string
  weekday: number
  time: string
}): string {
  if (!settings.enabled) return 'Sauvegarde automatique désactivée'
  const day =
    settings.frequency === 'daily'
      ? 'Chaque jour'
      : `Chaque ${(WEEKDAYS[settings.weekday] ?? '').toLowerCase()}`
  return `${day} à ${settings.time} (heure de Porto-Novo)`
}

/** Statut affiché sous forme de badge. */
export function backupKind(status: string): 'neutral' | 'success' | 'error' | 'warning' {
  return status === 'ready' ? 'success' : status === 'failed' ? 'error' : 'warning'
}
