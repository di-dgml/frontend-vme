<script setup lang="ts">
import type { MaterialList, Paginated, ReferenceOption } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { formatAmount } from '~/utils/materials'

/**
 * Listes validées filtrées par section, UA, année (de validation) et nom ; 10 par page.
 * Sert aux écrans « Listes valorisées » (opérateurs) et « Matières » (administrateur).
 */
const props = withDefaults(
  defineProps<{
    endpoint: string
    detailBase: string
    deleteBase?: string
    scope?: 'mine' | 'all'
    showOwner?: boolean
    allowDelete?: boolean
  }>(),
  { scope: undefined, deleteBase: '/material-lists', showOwner: false, allowDelete: false },
)
const api = useApi()
const { take } = useFlash()
const deletion = useConfirmedDelete()
const sections = ref<ReferenceOption[]>([])
const units = ref<ReferenceOption[]>([])
const sectionId = ref('')
const unitId = ref('')
const year = ref('')
const q = ref('')
const rows = ref<MaterialList[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 10, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const currentYear = new Date().getFullYear()
const years = Array.from({ length: currentYear - 2004 }, (_, index) => String(currentYear - index))
const columns = computed(() => [
  { key: 'number', label: 'N°' },
  { key: 'name', label: 'Projet' },
  { key: 'section', label: 'Section' },
  { key: 'unit', label: 'UA' },
  ...(props.showOwner ? [{ key: 'owner', label: 'Opérateur' }] : []),
  { key: 'total', label: 'Total', numeric: true },
  { key: 'date', label: 'Date' },
  { key: 'actions', label: 'Actions' },
])

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const query = {
      scope: props.scope,
      section_id: sectionId.value || undefined,
      unit_id: unitId.value || undefined,
      year: year.value || undefined,
      q: q.value.trim() || undefined,
      page,
    }
    const answer = await api<Paginated<MaterialList>>(props.endpoint, { query })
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
    `${props.deleteBase}/${list.id}`,
    'Êtes-vous sûr de vouloir supprimer cette liste ? Cette action est irréversible.',
    'Supprimer la liste',
  )
  if (message) {
    notice.value = message
    await load()
  }
}

watch(sectionId, async (value) => {
  unitId.value = ''
  units.value = []
  if (value) {
    try {
      units.value = (await api<{ data: ReferenceOption[] }>(`/sections/${value}/units`)).data
    } catch (failure) {
      error.value = (failure as ApiError).message
    }
  }
  await load(1)
})
watch([unitId, year, () => props.scope], () => load(1))
onMounted(async () => {
  notice.value = take()
  await load(1)
  try {
    sections.value = (await api<{ data: ReferenceOption[] }>('/sections')).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
})
useLiveSearch(q, () => load(1), busy)
</script>

<template>
  <div class="stack">
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters is-wide" role="search" @submit.prevent="load(1)">
        <UiField v-model="q" label="Rechercher une liste..." type="search" :maxlength="150" />
        <UiSelect
          v-model="sectionId"
          label="Filtrer par section"
          :options="[
            { value: '', label: 'Toutes les sections' },
            ...sections.map((s) => ({ value: String(s.id), label: `${s.sigle} — ${s.name}` })),
          ]"
        />
        <UiSelect
          v-model="unitId"
          label="Filtrer par unité administrative"
          :options="[
            { value: '', label: sectionId ? 'Toutes les UA' : 'Choisissez une section' },
            ...units.map((u) => ({ value: String(u.id), label: `${u.sigle} — ${u.name}` })),
          ]"
        />
        <UiSelect
          v-model="year"
          label="Filtrer par année"
          :options="[
            { value: '', label: 'Toutes les années' },
            ...years.map((value) => ({ value, label: value })),
          ]"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <UiTable
        caption="Listes valorisées"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucune liste valorisée pour l’instant."
      >
        <template #number="{ row }">{{ row.reference_number ?? '----' }}</template>
        <template #name="{ row }">
          <NuxtLink :to="`${detailBase}/${row.id}`">{{ row.name }}</NuxtLink>
        </template>
        <template #section="{ row }">{{ row.unit?.section?.name ?? '—' }}</template>
        <template #unit="{ row }">{{
          row.unit ? `${row.unit.name} (${row.unit.sigle})` : '—'
        }}</template>
        <template #owner="{ row }">{{ row.owner ?? '—' }}</template>
        <template #total="{ row }">{{ formatAmount(row.total_amount) }}</template>
        <template #date="{ row }">{{
          formatDateTime(row.validated_at ?? row.created_at)
        }}</template>
        <template #actions="{ row }">
          <div class="row-actions">
            <NuxtLink
              :to="`${detailBase}/${row.id}`"
              class="icon-button"
              :aria-label="`Voir ${row.name}`"
              :title="`Voir ${row.name}`"
            >
              <AppIcon name="eye" />
            </NuxtLink>
            <button
              v-if="allowDelete && row.can.delete"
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
      <GroupExport :ids="rows.map((row) => row.id)" :api-base="deleteBase" />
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
