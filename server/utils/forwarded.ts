import { isIP } from 'node:net'

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

/**
 * Adresse à transmettre à Laravel. Un en-tête X-Forwarded-For n’est cru que s’il vient
 * du frontal local ; sinon un client pourrait falsifier son adresse (limites, audit).
 * Sur une plateforme qui réécrit elle-même un en-tête d’adresse (Vercel :
 * x-vercel-forwarded-for, NUXT_CLIENT_IP_HEADER), c’est cet en-tête qui fait foi.
 */
export function forwardedFor(peer: string, received?: string, platform?: string): string {
  const fromPlatform = platform?.split(',')[0]?.trim()
  if (fromPlatform && isIP(fromPlatform)) return fromPlatform
  if (LOOPBACK.has(peer)) return received?.trim() || peer
  return peer.replace(/^::ffff:/, '')
}

export function isLocalPeer(peer: string): boolean {
  return LOOPBACK.has(peer)
}
