<script setup lang="ts">
import type { AuditEvent, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { auditDetails, auditLabel, formatDateTime } from '~/utils/audit'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Journal d’audit — VME' })
const api = useApi()
const q = ref('')
const sort = ref('date_desc')
const perPage = ref('25')
const rows = ref<AuditEvent[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 25, total: 0 })
const busy = ref(false)
const error = ref('')
const columns = [
  { key: 'date', label: 'Date' },
  { key: 'user', label: 'Utilisateur' },
  { key: 'action', label: 'Action' },
  { key: 'details', label: 'Détails' },
  { key: 'ip', label: 'Adresse IP' },
]

async function load(page = 1) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<AuditEvent>>('/admin/audit-events', {
      query: {
        q: q.value.trim() || undefined,
        sort: sort.value,
        per_page: perPage.value,
        page,
      },
    })
    rows.value = answer.data
    meta.value = answer.meta
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
}
onMounted(() => load())
watch([sort, perPage], () => load())
useLiveSearch(q, () => load(), busy)
</script>

<template>
  <div class="stack">
    <h1>Journal d’audit</h1>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters" role="search" @submit.prevent="load()">
        <UiField v-model="q" label="Rechercher" type="search" :maxlength="150" />
        <UiSelect
          v-model="sort"
          label="Tri"
          :options="[
            { value: 'date_desc', label: 'Plus récents' },
            { value: 'date_asc', label: 'Plus anciens' },
          ]"
        />
        <UiSelect
          v-model="perPage"
          label="Par page"
          :options="['10', '25', '50'].map((value) => ({ value, label: value }))"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <UiTable
        caption="Journal d’audit"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucun événement trouvé."
      >
        <template #date="{ row }">{{ formatDateTime(row.created_at) }}</template>
        <template #user="{ row }">{{ row.user?.name ?? '—' }}</template>
        <template #action="{ row }">
          <UiBadge
            :kind="
              row.action === 'login.failed' || row.action === 'login.locked' ? 'warning' : 'neutral'
            "
          >
            {{ auditLabel(row.action) }}
          </UiBadge>
        </template>
        <template #details="{ row }">{{ auditDetails(row.details) || '—' }}</template>
        <template #ip="{ row }">{{ row.ip_address ?? '—' }}</template>
      </UiTable>
      <UiPagination
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="busy"
        @change="load"
      />
    </section>
  </div>
</template>
