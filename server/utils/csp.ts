/** Politique de sécurité de contenu : seuls les scripts du serveur portant le jeton de la réponse s’exécutent. */
export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
  ].join('; ')
}

/** Ajoute le jeton aux balises produites par Nuxt (jamais au corps rendu, qui contient des données). */
export function addNonce(chunks: string[], nonce: string): string[] {
  return chunks.map((chunk) =>
    chunk.replace(/<(script|style|link)(?=[\s>])(?![^>]*\snonce=)/g, `<$1 nonce="${nonce}"`),
  )
}
