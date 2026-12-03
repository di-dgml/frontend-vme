import { describe, expect, it } from 'vitest'
import { formatCount, niceScale } from '../app/utils/charts'

describe('niceScale', () => {
  it('arrondit la borne et produit des graduations régulières', () => {
    expect(niceScale(37)).toEqual({ max: 40, ticks: [0, 10, 20, 30, 40] })
    expect(niceScale(3)).toEqual({ max: 3, ticks: [0, 1, 2, 3] })
    expect(niceScale(0)).toEqual({ max: 1, ticks: [0, 1] })
  })
})

describe('formatCount', () => {
  it('sépare les milliers à la française', () => {
    expect(formatCount(138245).replace(/\s/g, ' ')).toBe('138 245')
  })
})
