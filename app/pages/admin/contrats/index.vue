<script setup lang="ts">
import type { Contract, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDate } from '~/utils/leases'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Contrats de bail — VME' })
const api = useApi()
const { take } = useFlash()
const deletion = useConfirmedDelete()
const q = ref('')
const sort = ref('reference')
const perPage = ref('25')
const rows = ref<Contract[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 25, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const columns = [
  { key: 'reference', label: 'Référence' },
  { key: 'lessor', label: 'Nom du bailleur' },
  { key: 'object', label: 'Objet' },
  { key: 'date', label: 'Date d’effet' },
  { key: 'invoices', label: 'Factures', numeric: true },
  { key: 'actions', label: 'Actions' },
]

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<Contract>>('/admin/contracts', {
      query: { q: q.value.trim() || undefined, sort: sort.value, per_page: perPage.value, page },
    })
    rows.value = answer.data
    meta.value = answer.meta
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
  if (!error.value && !rows.value.length && page > meta.value.last_page) {
    await load(meta.value.last_page)
  }
}

async function remove(contract: Contract) {
  notice.value = ''
  const message = await deletion.remove(
    `/admin/contracts/${contract.id}`,
    `Êtes-vous sûr de vouloir supprimer ce contrat ? (${contract.reference})`,
    'Supprimer le contrat',
  )
  if (message) {
    notice.value = message
    await load()
  }
}

/** L’objet est tronqué à 50 caractères comme dans l’ancienne liste. */
const shorten = (text: string | null) =>
  !text ? '—' : text.length > 50 ? `${text.slice(0, 50)}…` : text

onMounted(async () => {
  notice.value = take()
  await load(1)
})
watch([sort, perPage], () => load(1))
useLiveSearch(q, () => load(1), busy)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Contrats de bail</h1>
      <div class="actions">
        <NuxtLink to="/admin/contrats/import" class="ui-button ui-button-secondary">
          <AppIcon name="upload" />Importer
        </NuxtLink>
        <NuxtLink to="/admin/contrats/nouveau" class="ui-button">
          <AppIcon name="plus" />Nouveau contrat
        </NuxtLink>
      </div>
    </div>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="error || deletion.error.value" kind="error">
      {{ error || deletion.error.value }}
    </UiNotice>
    <section class="ui-panel stack">
      <form class="filters" role="search" @submit.prevent="load(1)">
        <UiField v-model="q" label="Rechercher" type="search" :maxlength="150" />
        <UiSelect
          v-model="sort"
          label="Tri"
          :options="[
            { value: 'reference', label: 'Référence' },
            { value: 'lessor', label: 'Bailleur' },
            { value: 'effective_date_desc', label: 'Date d’effet (récentes)' },
            { value: 'effective_date_asc', label: 'Date d’effet (anciennes)' },
            { value: 'recent', label: 'Derniers créés' },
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
        caption="Contrats de bail"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucun contrat trouvé."
      >
        <template #reference="{ row }">{{ row.reference }}</template>
        <template #lessor="{ row }">{{ row.lessor }}</template>
        <template #object="{ row }">
          <span :title="row.object ?? undefined">{{ shorten(row.object) }}</span>
        </template>
        <template #date="{ row }">{{ formatDate(row.effective_date) }}</template>
        <template #invoices="{ row }">{{ row.invoices_count ?? 0 }}</template>
        <template #actions="{ row }">
          <div class="row-actions">
            <NuxtLink
              :to="`/admin/contrats/${row.id}/modifier`"
              class="ui-button ui-button-secondary"
              :aria-label="`Modifier le contrat ${row.reference}`"
            >
              <AppIcon name="edit" />Modifier
            </NuxtLink>
            <UiButton
              variant="danger"
              :busy="deletion.busy.value"
              :aria-label="`Supprimer le contrat ${row.reference}`"
              @click="remove(row)"
            >
              <AppIcon name="trash" />Supprimer
            </UiButton>
          </div>
        </template>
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
