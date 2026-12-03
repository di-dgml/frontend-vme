import { forwardedFor, isLocalPeer } from '../utils/forwarded'

export default defineEventHandler((event) => {
  // Indéfini pour les appels internes du rendu serveur : les en-têtes y sont déjà assainis.
  const peer = event.node.req.socket?.remoteAddress
  if (!peer) return
  const headers = event.node.req.headers
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)
  const { clientIpHeader } = useRuntimeConfig(event)
  const platform = clientIpHeader ? first(headers[clientIpHeader.toLowerCase()]) : undefined
  headers['x-forwarded-for'] = forwardedFor(peer, first(headers['x-forwarded-for']), platform)
  if (!isLocalPeer(peer)) delete headers['x-forwarded-proto']
})
