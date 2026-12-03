/** Message de succès conservé le temps d’une navigation (ex. après une création). */
export const useFlash = () => {
  const flash = useState<string>('vme-flash', () => '')
  const take = () => {
    const value = flash.value
    flash.value = ''
    return value
  }
  return { flash, take }
}
