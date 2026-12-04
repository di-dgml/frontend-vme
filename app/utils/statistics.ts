import type { BuildingProject, MaterialList, Paginated } from '../types/api'

export interface StatisticRow {
  id: string
  name: string
  domain: 'materials' | 'buildings'
  amount: string
  date: string
  sectionId: string
  section: string
  unitId: string
  unit: string
  count: number
  to: string
}

export function materialStatistic(row: MaterialList): StatisticRow {
  return {
    id: `m-${row.id}`,
    name: row.name,
    domain: 'materials',
    amount: row.total_amount,
    date: row.validated_at ?? '',
    sectionId: String(row.unit?.section?.id ?? ''),
    section: row.unit?.section?.sigle ?? 'Sans section',
    unitId: String(row.unit?.id ?? ''),
    unit: row.unit?.sigle ?? 'Sans unité',
    count: row.items_count,
    to: `/admin/matieres/${row.id}`,
  }
}

export function buildingStatistic(row: BuildingProject): StatisticRow {
  return {
    id: `b-${row.id}`,
    name: row.name,
    domain: 'buildings',
    amount: row.total_intrinsic_value,
    date: row.validated_at ?? '',
    sectionId: String(row.unit?.section?.id ?? ''),
    section: row.unit?.section?.sigle ?? 'Sans section',
    unitId: String(row.unit?.id ?? ''),
    unit: row.unit?.sigle ?? 'Sans unité',
    count: row.buildings_count,
    to: `/admin/batiments/${row.id}`,
  }
}

/** Calcul en centimes entiers pour préserver les grands montants. */
export function money(value: string): bigint {
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw new Error('Un montant reçu est invalide. La synthèse ne peut pas être calculée.')
  const [whole = '0', cents = ''] = value.split('.')
  return BigInt(whole) * 100n + BigInt(cents.padEnd(2, '0'))
}

export function totalMoney(rows: StatisticRow[]): bigint {
  return rows.reduce((sum, row) => sum + money(row.amount), 0n)
}

/** Une seule lecture des lignes pour les indicateurs et graphiques de la synthèse. */
export function summarizeStatistics(rows: StatisticRow[]) {
  let amount = 0n
  const domains = { materials: 0, buildings: 0 }
  const months = Array<number>(12).fill(0)
  const quarters = Array<number>(4).fill(0)
  const years = new Map<string, number>()
  const units = new Set<string>()
  const ranking = new Map<string, { label: string; count: number; amount: bigint }>()
  for (const row of rows) {
    const value = money(row.amount)
    amount += value
    domains[row.domain]++
    const year = row.date.slice(0, 4)
    years.set(year, (years.get(year) ?? 0) + 1)
    const month = Number(row.date.slice(5, 7)) - 1
    if (Number.isInteger(month) && month >= 0 && month < 12) {
      months[month]!++
      quarters[Math.floor(month / 3)]!++
    }
    if (row.unitId) units.add(row.unitId)
    const key = `${row.sectionId}:${row.unitId}`
    const entry = ranking.get(key) ?? {
      label: `${row.unit} · ${row.section}`,
      count: 0,
      amount: 0n,
    }
    entry.count++
    entry.amount += value
    ranking.set(key, entry)
  }
  return {
    amount,
    domains,
    months,
    quarters,
    years,
    unitCount: units.size,
    ranking: [...ranking.values()]
      .sort((a, b) => (a.amount === b.amount ? b.count - a.count : a.amount > b.amount ? -1 : 1))
      .slice(0, 10),
  }
}

export function formatMoney(cents: bigint): string {
  const digits = (cents / 100n).toLocaleString('fr-FR')
  const fraction = cents % 100n
  return `${digits}${fraction ? ',' + String(fraction).padStart(2, '0') : ''} FCFA`
}

export interface StatisticFilters {
  year: string
  domain: string
  section: string
  unit: string
  q: string
}
export function filterStatistics(rows: StatisticRow[], filters: StatisticFilters): StatisticRow[] {
  const q = filters.q.trim().toLocaleLowerCase('fr-FR')
  return rows.filter(
    (row) =>
      (!filters.year || row.date.slice(0, 4) === filters.year) &&
      (!filters.domain || row.domain === filters.domain) &&
      (!filters.section || row.sectionId === filters.section) &&
      (!filters.unit || row.unitId === filters.unit) &&
      (!q || `${row.name} ${row.section} ${row.unit}`.toLocaleLowerCase('fr-FR').includes(q)),
  )
}

/** Charge toutes les pages. Aucune synthèse partielle n’est présentée comme complète. */
export async function allPages<T extends { id: number }>(
  fetchPage: (page: number) => Promise<Paginated<T>>,
): Promise<T[]> {
  const first = await fetchPage(1)
  if (
    !Number.isInteger(first.meta.last_page) ||
    first.meta.last_page < 1 ||
    first.meta.last_page > 1000
  )
    throw new Error('Volume trop important pour cette analyse. Un agrégat serveur est nécessaire.')
  const rows = [...first.data]
  for (let page = 2; page <= first.meta.last_page; page++) {
    const next = await fetchPage(page)
    if (next.meta.total !== first.meta.total || next.meta.current_page !== page)
      throw new Error('Les données ont changé pendant le chargement. Actualisez la synthèse.')
    rows.push(...next.data)
  }
  if (rows.length !== first.meta.total || new Set(rows.map((row) => row.id)).size !== rows.length)
    throw new Error('La récupération est incomplète. Actualisez la synthèse.')
  return rows
}

export function statisticsCsv(rows: StatisticRow[]): string {
  const cell = (value: string) =>
    `"${(/^(\s*[=+\-@]|[\t\r\n])/.test(value) ? "'" : '') + value.replaceAll('"', '""')}"`
  const records = rows.map((row) => [
    row.name,
    row.domain === 'materials' ? 'Matières' : 'Bâtiments',
    row.section,
    row.unit,
    row.date.slice(0, 10),
    row.amount,
    String(row.count),
  ])
  return (
    '\uFEFF' +
    [
      ['Projet', 'Domaine', 'Section', 'Unité', 'Date de validation', 'Montant FCFA', 'Éléments'],
      ...records,
    ]
      .map((row) => row.map(cell).join(';'))
      .join('\r\n')
  )
}
