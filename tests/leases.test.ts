import { describe, expect, it } from 'vitest'
import { formatDate, invoiceYears, today } from '../app/utils/leases'

describe('contrats et factures', () => {
  it('affiche une date sans décalage de fuseau', () => {
    expect(formatDate('2026-03-31')).toBe('31/03/2026')
    expect(formatDate(null)).toBe('—')
  })
  it('propose les années de l’année suivante à 2000', () => {
    const years = invoiceYears(new Date('2026-11-24T12:00:00Z'))
    expect(years[0]).toBe('2027')
    expect(years.at(-1)).toBe('2000')
  })
  it('date du jour à Porto-Novo', () => {
    expect(today(new Date('2026-11-23T23:30:00Z'))).toBe('2026-11-24')
  })
})
