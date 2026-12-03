<script setup lang="ts">
import type { MaterialList, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { PROJECT_TABS, formatAmount, listStatusKind, projectTab } from '~/utils/materials'

definePageMeta({ permission: 'saisir_matiere' })
useHead({ title: 'Instance de validation — VME' })
const route = useRoute()
const api = useApi()
const { user } = useAuth()
const { take } = useFlash()
const deletion = useConfirmedDelete()
const tab = computed(() => projectTab(route.query.statut))
const isValidator = computed(() => user.value?.permissions.includes('valider_matiere') ?? false)
const q = ref('')
const sectionId = ref('')
const unitId = ref('')
const year = ref('')
const rows = ref<MaterialList[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 10, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const columns = computed(() => [
  { key: 'name', label: 'Liste' },
  { key: 'unit', label: 'Unité administrative' },
  ...(tab.value === 'in_waiting' && isValidator.value
    ? [{ key: 'owner', label: 'Opérateur' }]
    : []),
  { key: 'count', label: 'Articles', numeric: true },
  { key: 'total', label: 'Total', numeric: true },
  { key: 'status', label: 'Statut' },
  { key: 'date', label: tab.value === 'validated' ? 'Validé le' : 'Créé le' },
  { key: 'actions', label: 'Actions' },
])

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const query = {
      statut: tab.value,
      q: q.value.trim() || undefined,
      section_id: sectionId.value || undefined,
      unit_id: unitId.value || undefined,
      year: year.value || undefined,
      page,
    }
    const answer = await api<Paginated<MaterialList>>('/material-lists', { query })
    rows.value = answer.data
    meta.value = answer.meta
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
  if (!error.value && !rows.value.length && page > meta.value.last_page)
    await load(meta.value.last_page)
}

async function remove(list: MaterialList) {
  notice.value = ''
  const message = await deletion.remove(
    `/material-lists/${list.id}`,
    'Êtes-vous sûr de vouloir supprimer cette liste ? Cette action est irréversible.',
    'Supprimer la liste',
  )
  if (message) {
    notice.value = message
    await load()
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
      <h1>Instance de validation</h1>
      <NuxtLink to="/matieres/valorisation" class="ui-button">
        <AppIcon name="plus" />Nouvelle valorisation
      </NuxtLink>
    </div>
    <nav class="tabs" aria-label="Statut des projets">
      <NuxtLink
        v-for="item in PROJECT_TABS"
        :key="item.value"
        :to="{ path: '/matieres/projets', query: { statut: item.value } }"
        class="tab"
        :class="{ 'is-active': tab === item.value }"
        :aria-current="tab === item.value ? 'page' : undefined"
      >
        {{ item.label }}
      </NuxtLink>
    </nav>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters is-wide" role="search" @submit.prevent="load(1)">
        <UiField v-model="q" label="Rechercher une liste..." type="search" :maxlength="150" />
        <ProjectFilters
          v-model:section="sectionId"
          v-model:unit="unitId"
          v-model:year="year"
          @error="error = $event"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <p v-if="q.trim() && !busy" class="ui-muted">
        {{ meta.total }} résultat(s) pour « {{ q.trim() }} »
      </p>
      <UiTable
        caption="Listes de valorisation"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucune liste trouvée."
      >
        <template #name="{ row }">
          <NuxtLink :to="`/matieres/${row.id}`">{{ row.name }}</NuxtLink>
        </template>
        <template #unit="{ row }">{{
          row.unit ? `${row.unit.sigle} — ${row.unit.section?.sigle ?? ''}` : '—'
        }}</template>
        <template #owner="{ row }">{{ row.owner ?? '—' }}</template>
        <template #count="{ row }">{{ row.items_count }}</template>
        <template #total="{ row }">{{ formatAmount(row.total_amount) }}</template>
        <template #status="{ row }">
          <UiBadge :kind="listStatusKind(row.status)">{{ row.status_label }}</UiBadge>
        </template>
        <template #date="{ row }">
          {{
            formatDateTime(
              tab === 'validated' && row.validated_at ? row.validated_at : row.created_at,
            )
          }}
        </template>
        <template #actions="{ row }">
          <div class="row-actions">
            <NuxtLink
              :to="`/matieres/${row.id}`"
              class="icon-button"
              :aria-label="`Voir ${row.name}`"
              :title="`Voir ${row.name}`"
            >
              <AppIcon name="eye" />
            </NuxtLink>
            <NuxtLink
              v-if="row.can.update"
              :to="`/matieres/${row.id}/modifier`"
              class="icon-button"
              :aria-label="`Modifier ${row.name}`"
              :title="`Modifier ${row.name}`"
            >
              <AppIcon name="edit" />
            </NuxtLink>
            <button
              v-if="row.can.delete"
              type="button"
              class="icon-button is-danger"
              :disabled="deletion.busy.value"
              :aria-label="`Supprimer ${row.name}`"
              :title="`Supprimer ${row.name}`"
              @click="remove(row)"
            >
              <AppIcon name="trash" />
            </button>
          </div>
        </template>
      </UiTable>
      <GroupExport :ids="rows.map((row) => row.id)" api-base="/material-lists" />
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
