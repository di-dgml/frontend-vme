interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let pendingInstall: InstallPrompt | null = null
let registration: ServiceWorkerRegistration | null = null
export function usePwa() {
  const installable = useState('pwa-installable', () => false)
  const updateReady = useState('pwa-update-ready', () => false)
  const offline = useState('pwa-offline', () => false)
  async function install() {
    if (!pendingInstall) return
    const prompt = pendingInstall
    pendingInstall = null
    installable.value = false
    await prompt.prompt()
    await prompt.userChoice
  }
  function update() {
    registration?.waiting?.postMessage({ type: 'SKIP_WAITING' })
  }
  return { installable, updateReady, offline, install, update }
}
export function initializePwa() {
  const { installable, updateReady, offline } = usePwa()
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    pendingInstall = event as InstallPrompt
    installable.value = true
  })
  window.addEventListener('appinstalled', () => {
    pendingInstall = null
    installable.value = false
  })
  const connection = () => {
    offline.value = !navigator.onLine
  }
  connection()
  window.addEventListener('online', connection)
  window.addEventListener('offline', connection)
  if (!('serviceWorker' in navigator)) return
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!reloading) {
      reloading = true
      window.location.reload()
    }
  })
  navigator.serviceWorker
    .register('/sw.js', { scope: '/', updateViaCache: 'none' })
    .then((reg) => {
      registration = reg
      if (reg.waiting) updateReady.value = true
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller)
            updateReady.value = true
        })
      })
    })
    .catch(() => {
      /* Le site reste utilisable sans service worker. */
    })
}
