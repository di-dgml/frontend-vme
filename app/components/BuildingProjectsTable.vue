<script setup lang="ts">
import type { BuildingProject, Paginated, ReferenceOption } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { formatAmount } from '~/utils/materials'

/**
 * Projets validés filtrés par nom, section et UA (ancien « Projet de bâtiment valorisés », 5 par page) ;
 * sert aussi à l’écran administrateur (10 par page, suppression avec saisie de « SUPPRIMER »).
 */
const props = withDefaults(
  defineProps<{
    endpoint: string
    detailBase: string
    scope?: 'mine' | 'all'
    showOwner?: boolean
    allowDelete?: boolean
    deleteBase?: string
  }>(),
  {
    scope: undefined,
    showOwner: false,
    allowDelete: false,
    deleteBase: '/admin/building-projects',
  },
)
const api = useApi()
const { take } = useFlash()
const sections = ref<ReferenceOption[]>([])
const units = ref<ReferenceOption[]>([])
const sectionId = ref('')
const unitId = ref('')
const q = ref('')
const rows = ref<BuildingProject[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 5, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const target = ref<BuildingProject | null>(null)
const deleting = ref(false)
const columns = computed(() => [
  { key: 'number', label: 'N°' },
  { key: 'name', label: 'Nom' },
  ...(props.showOwner ? [{ key: 'owner', label: 'Opérateur' }] : []),
  { key: 'section', label: 'Section' },
  { key: 'unit', label: 'Unité admin.' },
  { key: 'total', label: 'Valeur intrinsèque totale', numeric: true },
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
      q: q.value.trim() || undefined,
      page,
    }
    const answer = await api<Paginated<BuildingProject>>(props.endpoint, { query })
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

async function destroy() {
  if (!target.value) return
  deleting.value = true
  try {
    notice.value = (
      await api<{ message: string }>(`${props.deleteBase}/${target.value.id}`, { method: 'DELETE' })
    ).message
    target.value = null
    await load()
  } catch (failure) {
    error.value = (failure as ApiError).message
    target.value = null
  } finally {
    deleting.value = false
  }
}

watch(sectionId, async (value) => {
  unitId.value = ''
  units.value = value
    ? (await api<{ data: ReferenceOption[] }>(`/sections/${value}/units`)).data
    : []
  await load(1)
})
watch([unitId, () => props.scope], () => load(1))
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
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters is-wide" role="search" @submit.prevent="load(1)">
        <UiField v-model="q" label="Rechercher un projet..." type="search" :maxlength="150" />
        <UiSelect
          v-model="sectionId"
          label="Section"
          :options="[
            { value: '', label: 'Toutes les sections' },
            ...sections.map((s) => ({ value: String(s.id), label: `${s.sigle} — ${s.name}` })),
          ]"
        />
        <UiSelect
          v-model="unitId"
          label="Unité administrative"
          :options="[
            { value: '', label: sectionId ? 'Toutes les UA' : 'Choisissez une section' },
            ...units.map((u) => ({ value: String(u.id), label: `${u.sigle} — ${u.name}` })),
          ]"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <UiTable
        caption="Projets de bâtiments valorisés"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucun projet valorisé pour l'instant."
      >
        <template #number="{ row }">{{ row.reference_number ?? '----' }}</template>
        <template #name="{ row }"
          ><NuxtLink :to="`${detailBase}/${row.id}`">{{ row.name }}</NuxtLink></template
        >
        <template #owner="{ row }">{{ row.owner ?? '—' }}</template>
        <template #section="{ row }">{{ row.unit?.section?.name ?? '—' }}</template>
        <template #unit="{ row }">{{ row.unit?.name ?? '—' }}</template>
        <template #total="{ row }">{{ formatAmount(row.total_intrinsic_value) }}</template>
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
              :aria-label="`Supprimer ${row.name}`"
              :title="`Supprimer ${row.name}`"
              @click="target = row"
            >
              <AppIcon name="trash" />
            </button>
          </div>
        </template>
      </UiTable>
      <GroupExport
        :ids="rows.map((row) => row.id)"
        :api-base="allowDelete ? '/admin/building-projects' : '/building-projects'"
      />
      <UiPagination
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="busy"
        @change="load"
      />
    </section>
    <TypedConfirm
      :open="!!target"
      :subject="target?.name ?? ''"
      :busy="deleting"
      @close="target = null"
      @confirm="destroy"
    />
  </div>
</template>
