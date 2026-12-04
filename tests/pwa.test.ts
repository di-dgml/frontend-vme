import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
const root = new URL('../public/', import.meta.url)
describe('PWA', () => {
  it('déclare des icônes installables de dimensions correctes', () => {
    const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'))
    expect(manifest.display).toBe('standalone')
    for (const icon of manifest.icons) {
      const png = readFileSync(new URL(icon.src.slice(1), root))
      const size = Number(icon.sizes.split('x')[0])
      expect(png.readUInt32BE(16)).toBe(size)
      expect(png.readUInt32BE(20)).toBe(size)
    }
  })
  it('ne traite ni les API, ni les écritures, ni les origines externes', () => {
    const handlers: Record<string, (event: unknown) => void> = {}
    vm.runInNewContext(readFileSync(new URL('sw.js', root), 'utf8'), {
      self: {
        location: { origin: 'https://vme.test' },
        addEventListener: (name: string, handler: (event: unknown) => void) =>
          (handlers[name] = handler),
      },
      URL,
    })
    for (const [url, method] of [
      ['https://vme.test/api/me', 'GET'],
      ['https://vme.test/api/admin/users', 'POST'],
      ['https://other.test/page', 'GET'],
    ]) {
      const respondWith = vi.fn()
      handlers.fetch!({ request: { url, method, mode: 'navigate' }, respondWith })
      expect(respondWith).not.toHaveBeenCalled()
    }
  })
  it('renvoie uniquement la page publique hors ligne si la navigation échoue', async () => {
    const handlers: Record<string, (event: unknown) => void> = {}
    const match = vi.fn().mockResolvedValue('offline-public')
    vm.runInNewContext(readFileSync(new URL('sw.js', root), 'utf8'), {
      self: {
        location: { origin: 'https://vme.test' },
        addEventListener: (name: string, handler: (event: unknown) => void) =>
          (handlers[name] = handler),
      },
      URL,
      fetch: vi.fn().mockRejectedValue(new Error('offline')),
      caches: { match },
    })
    let response: Promise<unknown> | undefined
    handlers.fetch!({
      request: { url: 'https://vme.test/profil', method: 'GET', mode: 'navigate' },
      respondWith: (value: Promise<unknown>) => (response = value),
    })
    expect(await response).toBe('offline-public')
    expect(match).toHaveBeenCalledWith('/offline.html')
  })
})
