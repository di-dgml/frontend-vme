import { describe, expect, it } from 'vitest'
import { formatAmount, listStatusKind, parseQuantity, projectTab } from '../app/utils/materials'

describe('formatAmount', () => {
  it('formate un montant texte sans perte de précision', () => {
    expect(formatAmount('1250000')).toBe('1 250 000 F CFA')
    expect(formatAmount('123456789012345678901')).toBe('123 456 789 012 345 678 901 F CFA')
    expect(formatAmount(0)).toBe('0 F CFA')
  })
  it('ignore une valeur non entière', () => {
    expect(formatAmount('12.5')).toBe('')
    expect(formatAmount(null)).toBe('')
  })
})

describe('parseQuantity', () => {
  it('accepte un entier de 1 à 1 000 000', () => {
    expect(parseQuantity('3')).toBe(3)
    expect(parseQuantity(1000000)).toBe(1000000)
  })
  it.each(['0', '-2', '1.5', 'abc', '', '1000001'])('refuse %j', (value) => {
    expect(parseQuantity(value)).toBeNull()
  })
})

describe('onglets et statuts', () => {
  it('ramène un onglet inconnu sur « non validés »', () => {
    expect(projectTab('in_waiting')).toBe('in_waiting')
    expect(projectTab('autre')).toBe('not_validated')
    expect(projectTab(undefined)).toBe('not_validated')
  })
  it('associe une couleur à chaque statut', () => {
    expect(listStatusKind('validated')).toBe('success')
    expect(listStatusKind('refused')).toBe('error')
  })
})
