<script setup lang="ts">
import type { BuildingProject, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { PROJECT_TABS, formatAmount, listStatusKind, projectTab } from '~/utils/materials'

definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Projets en cours de valorisation — VME' })
const route = useRoute()
const api = useApi()
const { user } = useAuth()
const { take } = useFlash()
const tab = computed(() => projectTab(route.query.statut))
const isValidator = computed(() => user.value?.permissions.includes('valider_batiment') ?? false)
const q = ref('')
const sectionId = ref('')
const unitId = ref('')
const year = ref('')
const rows = ref<BuildingProject[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 10, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const columns = computed(() => [
  { key: 'name', label: 'Projet' },
  { key: 'unit', label: 'Unité administrative' },
  ...(tab.value !== 'not_validated' && isValidator.value
    ? [{ key: 'owner', label: 'Opérateur' }]
    : []),
  { key: 'count', label: 'Bâtiments', numeric: true },
  { key: 'total', label: 'Valeur intrinsèque totale', numeric: true },
  { key: 'status', label: 'Statut' },
  { key: 'date', label: tab.value === 'validated' ? 'Validé le' : 'Créé le' },
])

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<BuildingProject>>('/building-projects', {
      query: {
        statut: tab.value,
        q: q.value.trim() || undefined,
        section_id: sectionId.value || undefined,
        unit_id: unitId.value || undefined,
        year: year.value || undefined,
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

watch(tab, () => load(1))
onMounted(async () => {
  notice.value = take()
  await load(1)
})
useLiveSearch(q, () => load(1), busy)
// Menus : relance immédiate (100 ms), repoussée si un chargement est en cours.
useLiveSearch([sectionId, unitId, year], () => load(1), busy, 100)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Projets en cours de valorisation</h1>
      <NuxtLink to="/batiments/projets/nouveau" class="ui-button"
        ><AppIcon name="plus" />Nouveau projet</NuxtLink
      >
    </div>
    <nav class="tabs" aria-label="Statut des projets">
      <NuxtLink
        v-for="item in PROJECT_TABS"
        :key="item.value"
        :to="{ path: '/batiments/projets', query: { statut: item.value } }"
        class="tab"
        :class="{ 'is-active': tab === item.value }"
        :aria-current="tab === item.value ? 'page' : undefined"
      >
        {{ item.label }}
      </NuxtLink>
    </nav>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters is-wide" role="search" @submit.prevent="load(1)">
        <UiField v-model="q" label="Rechercher un projet..." type="search" :maxlength="150" />
        <ProjectFilters
          v-model:section="sectionId"
          v-model:unit="unitId"
          v-model:year="year"
          @error="error = $event"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <UiTable
        caption="Projets de bâtiments"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucun projet trouvé."
      >
        <template #name="{ row }"
          ><NuxtLink :to="`/batiments/projets/${row.id}`">{{ row.name }}</NuxtLink></template
        >
        <template #unit="{ row }">{{
          row.unit ? `${row.unit.sigle} — ${row.unit.section?.sigle ?? ''}` : '—'
        }}</template>
        <template #owner="{ row }">{{ row.owner ?? '—' }}</template>
        <template #count="{ row }">{{ row.buildings_count }}</template>
        <template #total="{ row }">{{ formatAmount(row.total_intrinsic_value) }}</template>
        <template #status="{ row }"
          ><UiBadge :kind="listStatusKind(row.status)">{{ row.status_label }}</UiBadge></template
        >
        <template #date="{ row }">{{
          formatDateTime(
            tab === 'validated' && row.validated_at ? row.validated_at : row.created_at,
          )
        }}</template>
      </UiTable>
      <GroupExport :ids="rows.map((row) => row.id)" api-base="/building-projects" />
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
