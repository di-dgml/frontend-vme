<script setup lang="ts">
import type { AppNotification, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'

/**
 * Cloche de l'en-tête : nombre de non lues (rôle actif), panneau des 10 dernières.
 * Le compteur est rafraîchi toutes les 60 s quand l'onglet est visible, au retour sur l'onglet
 * et à chaque changement de page.
 */
const POLL_MS = 60_000
const api = useApi()
const route = useRoute()
const { user } = useAuth()
const { unread, refreshCount, markRead, markAllRead } = useNotifications()
const open = ref(false)
const busy = ref(false)
const error = ref('')
const items = ref<AppNotification[]>([])
const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
let timer: ReturnType<typeof setInterval> | undefined

const label = computed(() =>
  unread.value
    ? `Notifications : ${unread.value} non lue${unread.value > 1 ? 's' : ''}`
    : 'Notifications : aucune non lue',
)
const badge = computed(() => (unread.value > 99 ? '99+' : String(unread.value)))
const active = computed(() => Boolean(user.value?.active_role))

async function loadPanel() {
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<AppNotification> & { unread: number }>('/notifications', {
      query: { per_page: 10 },
    })
    items.value = answer.data
    unread.value = answer.unread
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
}

async function toggle() {
  open.value = !open.value
  if (open.value) await loadPanel()
}

function close(focusButton = false) {
  if (!open.value) return
  open.value = false
  if (focusButton) button.value?.focus()
}

async function openNotification(notification: AppNotification) {
  try {
    await markRead(notification)
  } catch (failure) {
    error.value = (failure as ApiError).message
    return
  }
  close()
  if (notification.path) await navigateTo(notification.path)
}

async function readAll() {
  try {
    await markAllRead()
    const now = new Date().toISOString()
    items.value.forEach((item) => (item.read_at ??= now))
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

function poll() {
  if (active.value && document.visibilityState === 'visible') void refreshCount()
}
function onVisibility() {
  if (document.visibilityState === 'visible') poll()
}
function onOutside(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) close()
}

watch(
  () => route.fullPath,
  () => {
    close()
    poll()
  },
)
watch(
  () => user.value?.active_role,
  () => {
    unread.value = 0
    poll()
  },
)
onMounted(() => {
  poll()
  timer = setInterval(poll, POLL_MS)
  document.addEventListener('visibilitychange', onVisibility)
  document.addEventListener('click', onOutside)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisibility)
  document.removeEventListener('click', onOutside)
})
</script>

<template>
  <div v-if="active" ref="root" class="notif" @keydown.esc="close(true)">
    <button
      ref="button"
      type="button"
      class="icon-button notif-button"
      :aria-label="label"
      :aria-expanded="open"
      aria-controls="panneau-notifications"
      @click="toggle"
    >
      <AppIcon name="bell" :size="22" />
      <span v-if="unread" class="notif-badge" aria-hidden="true">{{ badge }}</span>
    </button>
    <span class="visually-hidden" aria-live="polite">{{ label }}</span>
    <section
      v-if="open"
      id="panneau-notifications"
      class="ui-panel notif-panel"
      aria-label="Notifications"
    >
      <div class="notif-head">
        <h2 class="notif-title">Notifications</h2>
        <button v-if="unread" type="button" class="link-button" @click="readAll">
          Tout marquer comme lu
        </button>
      </div>
      <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
      <p v-if="busy && !items.length" class="ui-muted" role="status">Chargement…</p>
      <p v-else-if="!items.length && !error" class="ui-muted">Aucune notification.</p>
      <ul v-else class="notif-list">
        <li v-for="item in items" :key="item.id">
          <button
            type="button"
            class="notif-item"
            :class="{ 'is-unread': !item.read_at }"
            @click="openNotification(item)"
          >
            <span class="notif-message">{{ item.message }}</span>
            <span class="notif-date ui-muted">
              {{ formatDateTime(item.created_at) }}
              <span v-if="!item.read_at"> · non lue</span>
            </span>
          </button>
        </li>
      </ul>
      <NuxtLink to="/notifications" class="notif-all" @click="close()">
        Voir toutes les notifications
      </NuxtLink>
    </section>
  </div>
</template>
