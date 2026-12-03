/** Nombre entier au format français (« 138 245 »). */
export function formatCount(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(value)
}

/** Borne haute « ronde » de l’axe et ses graduations (0 inclus), pour 3 à 5 lignes de grille discrètes. */
export function niceScale(max: number, ticks = 4): { max: number; ticks: number[] } {
  if (max <= 0) return { max: 1, ticks: [0, 1] }
  const raw = max / ticks
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= raw) ??
    raw
  const top = Math.ceil(max / step) * step
  const values: number[] = []
  for (let value = 0; value <= top + step / 2; value += step)
    values.push(Math.round(value * 1e6) / 1e6)
  return { max: top, ticks: values }
}
