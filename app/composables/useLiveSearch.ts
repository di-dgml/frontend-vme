import { onScopeDispose, watch } from 'vue'
import type { Ref, WatchSource } from 'vue'

/**
 * Recherche pendant la frappe, comme l'ancien VME : relance `run` 300 ms après la
 * dernière modification du texte. Si la liste est encore en chargement (`busy`), le
 * lancement est repoussé, pour que la dernière saisie soit toujours prise en compte.
 */
export function useLiveSearch(
  source: WatchSource<string> | WatchSource<string>[],
  run: () => unknown,
  busy: Ref<boolean>,
  delay = 300,
) {
  let timer: ReturnType<typeof setTimeout> | undefined

  function fire() {
    if (busy.value) {
      timer = setTimeout(fire, delay)
      return
    }
    void run()
  }

  watch(source, () => {
    clearTimeout(timer)
    timer = setTimeout(fire, delay)
  })
  onScopeDispose(() => clearTimeout(timer))
}
