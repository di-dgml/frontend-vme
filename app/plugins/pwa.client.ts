import { initializePwa } from '~/composables/usePwa'
export default defineNuxtPlugin(() => {
  onNuxtReady(initializePwa)
})
