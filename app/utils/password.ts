export interface PasswordRule {
  label: string
  valid: boolean
}

/** Mêmes règles que le serveur (Password::defaults), affichées pendant la saisie. */
export function passwordRules(value: string): PasswordRule[] {
  return [
    { label: '12 caractères au moins', valid: [...value].length >= 12 && [...value].length <= 200 },
    { label: 'Une minuscule', valid: /\p{Ll}/u.test(value) },
    { label: 'Une majuscule', valid: /\p{Lu}/u.test(value) },
    { label: 'Un chiffre', valid: /\p{N}/u.test(value) },
    { label: 'Un caractère spécial', valid: /\p{Z}|\p{S}|\p{P}/u.test(value) },
  ]
}

/** Lit le jeton placé après « # » dans le lien de réinitialisation. */
export function parseResetHash(hash: string): { token: string; email: string } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const token = params.get('token')
  const email = params.get('email')
  return token && email ? { token, email } : null
}
