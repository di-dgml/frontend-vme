import { randomBytes } from 'node:crypto'
import { addNonce, contentSecurityPolicy } from '../utils/csp'

export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('render:html', (html, { event }) => {
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    // Le rechargement à chaud de Vite est incompatible avec une CSP stricte.
    if (import.meta.dev) return
    const nonce = randomBytes(18).toString('base64')
    html.head = addNonce(html.head, nonce)
    html.bodyPrepend = addNonce(html.bodyPrepend, nonce)
    html.bodyAppend = addNonce(html.bodyAppend, nonce)
    setResponseHeader(event, 'Content-Security-Policy', contentSecurityPolicy(nonce))
  })
  nitro.hooks.hook('render:response', (response) => {
    if (response.headers) delete response.headers['x-powered-by']
  })
})
