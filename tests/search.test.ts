import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useLiveSearch } from '../app/composables/useLiveSearch'
import { normalizeSearch } from '../app/utils/search'

describe('normalizeSearch', () => {
  it('ignore accents, casse et espaces superflus', () => {
    expect(normalizeSearch('  Unité   ÉCONOMIQUE ')).toBe('unite economique')
    expect(normalizeSearch('DGTCP')).toBe(normalizeSearch('dgtcp'))
  })
})

describe('useLiveSearch', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('lance une seule recherche 300 ms après la dernière frappe', async () => {
    const q = ref('')
    const busy = ref(false)
    const run = vi.fn()
    const scope = effectScope()
    scope.run(() => useLiveSearch(q, run, busy))
    q.value = 'd'
    await nextTick()
    q.value = 'dg'
    await nextTick()
    vi.advanceTimersByTime(299)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(run).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('attend la fin du chargement en cours pour ne pas perdre la saisie', async () => {
    const q = ref('')
    const busy = ref(true)
    const run = vi.fn()
    const scope = effectScope()
    scope.run(() => useLiveSearch(q, run, busy))
    q.value = 'dgtcp'
    await nextTick()
    vi.advanceTimersByTime(900)
    expect(run).not.toHaveBeenCalled()
    busy.value = false
    vi.advanceTimersByTime(300)
    expect(run).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('annule la recherche prévue quand la page est quittée', async () => {
    const q = ref('')
    const run = vi.fn()
    const scope = effectScope()
    scope.run(() => useLiveSearch(q, run, ref(false)))
    q.value = 'x'
    await nextTick()
    scope.stop()
    vi.advanceTimersByTime(1000)
    expect(run).not.toHaveBeenCalled()
  })
})
