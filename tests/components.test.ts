import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * nuxt.config.ts enregistre les composants sans préfixe de dossier (pathPrefix: false) :
 * components/charts/StatTile.vue s'appelle <StatTile>. Un nom inconnu n'est signalé ni
 * par le typecheck ni par le lint, et Vue n'affiche rien : ce test le détecte.
 */
const root = join(__dirname, '..', 'app')
const builtins = new Set([
  'NuxtLayout',
  'NuxtLink',
  'NuxtPage',
  'NuxtRouteAnnouncer',
  'ClientOnly',
  'Teleport',
  'Transition',
  'TransitionGroup',
  'KeepAlive',
  'Suspense',
])

function vueFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return vueFiles(path)
    return name.endsWith('.vue') ? [path] : []
  })
}

describe('composants utilisés dans les gabarits', () => {
  const known = new Set(vueFiles(join(root, 'components')).map((file) => basename(file, '.vue')))

  it.each(vueFiles(root).map((file) => [file.slice(root.length + 1), file]))(
    '%s n’utilise que des composants existants',
    (_, file) => {
      const source = readFileSync(file, 'utf8')
      const template = source.slice(source.indexOf('<template'))
      const tags = [...template.matchAll(/<([A-Z][A-Za-z0-9]*)/g)].map((match) => match[1]!)
      expect(tags.filter((tag) => !known.has(tag) && !builtins.has(tag))).toEqual([])
    },
  )
})
