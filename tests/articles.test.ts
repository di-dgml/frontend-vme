import { describe, expect, it } from 'vitest'
import { formatPrice, importYears, parsePrice } from '../app/utils/articles'

describe('formatPrice', () => {
  it('affiche les francs CFA avec séparateur de milliers', () => {
    expect(formatPrice(12500).replace(/\s/g, ' ')).toBe('12 500 F CFA')
    expect(formatPrice(0)).toBe('0 F CFA')
  })
  it('laisse vide une borne absente (hors répertoire)', () => {
    expect(formatPrice(null)).toBe('')
  })
})

describe('parsePrice', () => {
  it('accepte un entier avec espaces', () => {
    expect(parsePrice('12 500')).toBe(12500)
    expect(parsePrice('0')).toBe(0)
  })
  it.each(['12,5', '-3', 'abc', '', '1234567890123'])('refuse %j', (value) => {
    expect(parsePrice(value)).toBeNull()
  })
})

describe('importYears', () => {
  it('reprend les bornes de l’ancien VME', () => {
    const now = new Date('2026-11-23')
    const catalogue = importYears('repertoire', now)
    expect(catalogue[0]).toBe('2026')
    expect(catalogue.at(-1)).toBe('2005')
    const off = importYears('hors_repertoire', now)
    expect([off[0], off.at(-1)]).toEqual(['2099', '2000'])
  })
})
