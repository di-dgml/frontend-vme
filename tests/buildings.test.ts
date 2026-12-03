import { describe, expect, it } from 'vitest'
import { buildingAge, formatRate, parseArea, rateFormula, stepErrors } from '../app/utils/buildings'

const form = (patch: Record<string, unknown> = {}) => ({
  building_project_id: '1',
  section_id: '2',
  administrative_unit_id: '3',
  title: 'Bâtiment A',
  area: '120,50',
  construction_year: '2000',
  evaluation_year: '2020',
  mode: 'trades',
  trades: Array(7).fill('1000'),
  reference_article_id: '',
  numerator: '1',
  denominator: '100',
  ...patch,
})

describe('saisie du bâtiment', () => {
  it('lit la surface avec virgule ou point', () => {
    expect(parseArea('120,50')).toBe('120.50')
    expect(parseArea('1 000')).toBe('1000')
    expect(parseArea('0.5')).toBeNull()
    expect(parseArea('12.345')).toBeNull()
  })
  it('calcule l’âge et la formule', () => {
    expect(buildingAge('2000', '2020')).toBe(20)
    expect(buildingAge('2020', '2000')).toBeNull()
    expect(rateFormula(35, '1', '100')).toContain('0.40 (fixe)')
    expect(formatRate('0.80')).toBe('0,80')
  })
})

describe('contrôles des étapes (messages de l’ancien écran)', () => {
  it('étape 1 : projet, section et UA', () => {
    expect(stepErrors(1, form({ building_project_id: '', administrative_unit_id: '' }))).toEqual({
      building_project_id: 'Veuillez sélectionner un projet.',
      administrative_unit_id: 'Veuillez sélectionner une unité administrative.',
    })
  })
  it('étape 2 : intitulé, surface et années', () => {
    const errors = stepErrors(2, form({ title: 'AB', area: '0', evaluation_year: '1999' }), 2026)
    expect(errors.title).toBe('Le nom du bâtiment doit contenir au moins 3 caractères.')
    expect(errors.area).toBe('La surface doit être au moins de 1 m².')
    expect(errors.evaluation_year).toBe(
      "L'année d'évaluation doit être supérieure à l'année de construction.",
    )
  })
  it('étape 3 : corps d’état, référence et rapport', () => {
    expect(stepErrors(3, form({ trades: [...Array(6).fill('5'), '0'] }))['trades.6']).toBe(
      'Veuillez entrer un coût surfacique valide (minimum 1).',
    )
    expect(stepErrors(3, form({ mode: 'historical' })).reference_article_id).toBe(
      'Veuillez sélectionner un bâtiment de référence.',
    )
    expect(stepErrors(3, form({ construction_year: '1970', numerator: '' }))).toEqual({})
  })
})
