/** Les 7 corps d’état fixes de l’ancien VME (même ordre que le serveur). */
export const TRADES = [
  'Gros-œuvre',
  'Couverture-Etanchéité',
  'Menuiserie-Vitrérie',
  'Plomberie-sanitaire',
  'Carrelage-Revêtement',
  'Electricité-Climatisation-Réseaux',
  'Peinture',
] as const

export const OLD_AGE = 30

/** Surface : « 123,45 » ou « 123.45 », 1 m² au moins, deux décimales au plus ; null si invalide. */
export function parseArea(value: string): string | null {
  const clean = value.replace(/\s/g, '').replace(',', '.')
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(clean) || Number(clean) < 1) return null
  return clean
}

/** Âge affiché pendant la saisie ; le serveur le recalcule. */
export function buildingAge(construction: string, evaluation: string): number | null {
  const start = Number(construction)
  const end = Number(evaluation)
  return Number.isInteger(start) && Number.isInteger(end) && start > 0 && end > start
    ? end - start
    : null
}

/** Formule du coefficient, telle que l’affichait l’ancien écran ; le calcul fait foi côté serveur. */
export function rateFormula(age: number | null, numerator: string, denominator: string): string {
  if (age !== null && age > OLD_AGE) return `1 - (${age} * numérateur / dénominateur) = 0.40 (fixe)`
  return `1 - (${age ?? 'âge'} * ${numerator || 'numérateur'} / ${denominator || 'dénominateur'})`
}

/** « 123.45 » → « 123,45 m² ». */
export function formatArea(value: string | number): string {
  const number = Number(value)
  return Number.isFinite(number)
    ? `${number.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m²`
    : ''
}

/** « 0.80 » → « 0,80 ». */
export function formatRate(value: string): string {
  return value.replace('.', ',')
}

/** Contrôles de l’assistant, messages de l’ancien écran (le serveur les refait tous). */
export function stepErrors(
  step: number,
  form: {
    building_project_id: string
    section_id: string
    administrative_unit_id: string
    title: string
    area: string
    construction_year: string
    evaluation_year: string
    mode: string
    trades: string[]
    reference_article_id: string
    numerator: string
    denominator: string
  },
  currentYear = new Date().getFullYear(),
): Record<string, string> {
  const errors: Record<string, string> = {}
  if (step === 1) {
    if (!form.building_project_id) errors.building_project_id = 'Veuillez sélectionner un projet.'
    if (!form.section_id) errors.section_id = 'Veuillez sélectionner une section.'
    if (!form.administrative_unit_id)
      errors.administrative_unit_id = 'Veuillez sélectionner une unité administrative.'
  }
  if (step === 2) {
    if (form.title.trim().length < 3)
      errors.title = 'Le nom du bâtiment doit contenir au moins 3 caractères.'
    if (parseArea(form.area) === null) errors.area = 'La surface doit être au moins de 1 m².'
    const construction = Number(form.construction_year)
    const evaluation = Number(form.evaluation_year)
    if (!Number.isInteger(construction) || construction < 1960 || construction > currentYear - 1)
      errors.construction_year = `L'année de construction doit être comprise entre 1960 et ${currentYear - 1}.`
    if (!Number.isInteger(evaluation) || evaluation < 1960 || evaluation > currentYear)
      errors.evaluation_year = `L'année d'évaluation doit être comprise entre 1960 et ${currentYear}.`
    else if (!errors.construction_year && evaluation <= construction)
      errors.evaluation_year =
        "L'année d'évaluation doit être supérieure à l'année de construction."
  }
  if (step === 3) {
    if (form.mode === 'trades') {
      form.trades.forEach((cost, index) => {
        if (!/^\d+$/.test(cost.replace(/\s/g, '')) || Number(cost.replace(/\s/g, '')) < 1)
          errors[`trades.${index}`] = 'Veuillez entrer un coût surfacique valide (minimum 1).'
      })
    } else if (!form.reference_article_id) {
      errors.reference_article_id = 'Veuillez sélectionner un bâtiment de référence.'
    }
    const age = buildingAge(form.construction_year, form.evaluation_year)
    if (age !== null && age <= OLD_AGE) {
      if (!/^\d+$/.test(form.numerator) || Number(form.numerator) < 1)
        errors.numerator = 'Le numérateur doit être au moins 1.'
      if (!/^\d+$/.test(form.denominator) || Number(form.denominator) < 1)
        errors.denominator = 'Le dénominateur doit être au moins 1.'
    }
  }
  return errors
}
