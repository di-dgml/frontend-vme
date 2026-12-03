<script setup lang="ts">
import type { AppNotification, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'

useHead({ title: 'Notifications — VME' })
const api = useApi()
const { user } = useAuth()
const { unread, markRead, markAllRead } = useNotifications()
const filter = ref<'all' | 'unread'>('all')
const rows = ref<AppNotification[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 25, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<AppNotification> & { unread: number }>('/notifications', {
      query: { filter: filter.value, per_page: 25, page },
    })
    rows.value = answer.data
    meta.value = answer.meta
    unread.value = answer.unread
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
  if (!error.value && !rows.value.length && page > 1 && page > meta.value.last_page)
    await load(meta.value.last_page)
}

async function open(notification: AppNotification) {
  try {
    await markRead(notification)
  } catch (failure) {
    error.value = (failure as ApiError).message
    return
  }
  if (notification.path) await navigateTo(notification.path)
}

async function readOne(notification: AppNotification) {
  try {
    await markRead(notification)
    if (filter.value === 'unread') await load()
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

async function readAll() {
  notice.value = ''
  try {
    await markAllRead()
    notice.value = 'Toutes les notifications ont été marquées comme lues.'
    await load(1)
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

watch(filter, () => load(1))
watch(
  () => user.value?.active_role,
  () => load(1),
)
onMounted(() => load(1))
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Notifications</h1>
      <UiButton v-if="unread" variant="secondary" @click="readAll">
        <AppIcon name="check" />Tout marquer comme lu
      </UiButton>
    </div>
    <p class="ui-muted">Notifications liées à votre rôle actuel.</p>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <div class="filters">
        <UiSelect
          v-model="filter"
          label="Afficher"
          :options="[
            { value: 'all', label: 'Toutes les notifications' },
            { value: 'unread', label: 'Non lues seulement' },
          ]"
        />
      </div>
      <p v-if="busy && !rows.length" class="ui-muted" role="status">Chargement…</p>
      <p v-else-if="!rows.length && !error" class="ui-muted">
        {{ filter === 'unread' ? 'Aucune notification non lue.' : 'Aucune notification.' }}
      </p>
      <ul v-else class="notif-list is-page">
        <li
          v-for="row in rows"
          :key="row.id"
          class="notif-row"
          :class="{ 'is-unread': !row.read_at }"
        >
          <div class="notif-row-text">
            <span class="notif-message">{{ row.message }}</span>
            <span class="notif-date ui-muted">
              {{ formatDateTime(row.created_at) }}
              <span v-if="!row.read_at"> · non lue</span>
            </span>
          </div>
          <div class="actions">
            <UiButton v-if="row.path" variant="secondary" @click="open(row)">
              <AppIcon name="eye" />Voir le projet
            </UiButton>
            <UiButton v-if="!row.read_at" variant="secondary" @click="readOne(row)">
              <AppIcon name="check" />Marquer comme lue
            </UiButton>
          </div>
        </li>
      </ul>
      <UiPagination
        v-if="meta.total"
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="busy"
        @change="load"
      />
    </section>
  </div>
</template>
