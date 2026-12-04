import { describe, expect, it } from 'vitest'
import {
  allPages,
  filterStatistics,
  formatMoney,
  money,
  statisticsCsv,
  totalMoney,
  summarizeStatistics,
} from '../app/utils/statistics'
import type { StatisticRow } from '../app/utils/statistics'

const row = (patch: Partial<StatisticRow> = {}): StatisticRow => ({
  id: 'm-1',
  name: 'Projet',
  domain: 'materials',
  amount: '9007199254740993',
  date: '2026-12-03T12:00:00Z',
  sectionId: '1',
  section: 'MEF',
  unitId: '2',
  unit: 'DGML',
  count: 2,
  to: '/admin/matieres/1',
  ...patch,
})
describe('statistiques', () => {
  it('regroupe les périodes et unités tout en préservant les montants exacts', () => {
    const result = summarizeStatistics([
      row({ amount: '9007199254740993.25', date: '2026-01-01' }),
      row({ id: 'b-1', domain: 'buildings', amount: '0.75', date: '2026-03-31' }),
      row({ id: 'm-2', unitId: '3', unit: 'Autre', amount: '10', date: '2025-12-31' }),
    ])
    expect(result.amount).toBe(900719925474100400n)
    expect(result.domains).toEqual({ materials: 2, buildings: 1 })
    expect(result.months).toEqual([1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1])
    expect(result.quarters).toEqual([2, 0, 0, 1])
    expect([...result.years]).toEqual([
      ['2026', 2],
      ['2025', 1],
    ])
    expect(result.unitCount).toBe(2)
    expect(result.ranking).toEqual([
      { label: 'DGML · MEF', count: 2, amount: 900719925474099400n },
      { label: 'Autre · MEF', count: 1, amount: 1000n },
    ])
  })
  it('gère une synthèse vide et limite le classement à dix unités', () => {
    expect(summarizeStatistics([])).toMatchObject({ amount: 0n, unitCount: 0, ranking: [] })
    const rows = Array.from({ length: 12 }, (_, i) => row({ unitId: String(i), amount: String(i) }))
    const ranking = summarizeStatistics(rows).ranking
    expect(ranking).toHaveLength(10)
    expect(ranking[0]?.amount).toBe(1100n)
    expect(ranking[9]?.amount).toBe(200n)
    expect(() => summarizeStatistics([row({ amount: 'NaN' })])).toThrow()
  })
  it('préserve les grands montants et les centimes', () => {
    expect(totalMoney([row(), row({ amount: '0.25' })])).toBe(900719925474099325n)
    expect(formatMoney(money('1200.25'))).toMatch(/1\s200,25 FCFA/)
    expect(() => money('invalide')).toThrow()
  })
  it('combine les filtres et la date de validation', () => {
    const rows = [
      row(),
      row({ id: 'b-1', domain: 'buildings' }),
      row({ id: 'm-2', date: '2025-01-01' }),
    ]
    expect(
      filterStatistics(rows, {
        year: '2026',
        domain: 'materials',
        section: '1',
        unit: '2',
        q: 'dgml',
      }),
    ).toEqual([rows[0]])
    expect(
      filterStatistics(rows, { year: '2026', domain: '', section: '3', unit: '', q: '' }),
    ).toEqual([])
  })
  it('charge toutes les pages et refuse les résultats incomplets', async () => {
    const fetchPage = async (page: number) => ({
      data: [{ id: page }],
      meta: { current_page: page, last_page: 2, total: 2, per_page: 1 },
    })
    expect(await allPages(fetchPage)).toEqual([{ id: 1 }, { id: 2 }])
    await expect(
      allPages(async (page) => ({ ...(await fetchPage(page)), data: [{ id: 1 }] })),
    ).rejects.toThrow('incomplète')
    await expect(
      allPages(async (page) => ({
        ...(await fetchPage(page)),
        meta: { current_page: page, last_page: 2, total: page, per_page: 1 },
      })),
    ).rejects.toThrow('changé')
  })
  it('protège le CSV contre les formules et échappe les guillemets', () => {
    const csv = statisticsCsv([row({ name: '=HYPERLINK("x")' })])
    expect(csv).toContain('"\'=HYPERLINK(""x"")"')
    expect(csv.startsWith('\uFEFF')).toBe(true)
  })
})
