<script setup lang="ts">
import type { Invoice, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatAmount } from '~/utils/materials'
import { PERIODS, formatDate } from '~/utils/leases'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Factures de bail — VME' })
const api = useApi()
const { take } = useFlash()
const { ask } = useAppConfirm()
const deletion = useConfirmedDelete()
const filters = reactive({ q: '', year: '', period: '', lessor: '', status: '', sort: 'date_desc' })
const perPage = ref('12')
const rows = ref<Invoice[]>([])
const years = ref<number[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 12, total: 0 })
const selected = ref<number[]>([])
const busy = ref(false)
const working = ref<number | null>(null)
const error = ref('')
const notice = ref('')
const columns = [
  { key: 'select', label: 'Sélection' },
  { key: 'number', label: 'N° Facture' },
  { key: 'lessor', label: 'Bailleur' },
  { key: 'contract', label: 'Contrat' },
  { key: 'period', label: 'Période' },
  { key: 'date', label: 'Date' },
  { key: 'amount', label: 'Montant (F CFA)', numeric: true },
  { key: 'status', label: 'Statut' },
  { key: 'actions', label: 'Actions' },
]

const query = computed(() => ({
  q: filters.q.trim() || undefined,
  year: filters.year || undefined,
  period: filters.period || undefined,
  lessor: filters.lessor.trim() || undefined,
  status: filters.status || undefined,
  sort: filters.sort,
}))

/** Lien d’export : la sélection si elle existe, sinon la liste filtrée. */
function exportLink(format: 'pdf' | 'csv'): string {
  const params = new URLSearchParams({ format })
  if (selected.value.length) {
    for (const id of selected.value) params.append('ids[]', String(id))
    params.set('sort', filters.sort)
  } else {
    for (const [key, value] of Object.entries(query.value)) if (value) params.set(key, value)
  }
  return `/api/admin/invoices/export?${params.toString()}`
}

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<Invoice> & { years: number[] }>('/admin/invoices', {
      query: { ...query.value, per_page: perPage.value, page },
    })
    rows.value = answer.data
    meta.value = answer.meta
    years.value = answer.years
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
  if (!error.value && !rows.value.length && page > meta.value.last_page) {
    await load(meta.value.last_page)
  }
}

function search() {
  selected.value = []
  return load(1)
}

async function validate(invoice: Invoice) {
  if (working.value) return
  notice.value = ''
  error.value = ''
  const confirmed = await ask(
    `Valider la facture ${invoice.number} ? Elle ne pourra plus être modifiée.`,
    { title: 'Valider la facture', confirmLabel: 'Valider' },
  )
  if (!confirmed) return
  working.value = invoice.id
  try {
    notice.value = (
      await api<{ message: string }>(`/admin/invoices/${invoice.id}/validate`, { method: 'POST' })
    ).message
    await load()
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    working.value = null
  }
}

async function remove(invoice: Invoice) {
  notice.value = ''
  const message = await deletion.remove(
    `/admin/invoices/${invoice.id}`,
    `Êtes-vous sûr de vouloir supprimer la facture ${invoice.number}${invoice.validated ? ' (validée)' : ''} ?`,
    'Supprimer la facture',
  )
  if (message) {
    notice.value = message
    selected.value = selected.value.filter((id) => id !== invoice.id)
    await load()
  }
}

onMounted(async () => {
  notice.value = take()
  await load(1)
})
watch(
  [() => filters.sort, () => filters.status, () => filters.year, () => filters.period, perPage],
  search,
)
useLiveSearch([() => filters.q, () => filters.lessor], search, busy)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Factures de bail</h1>
      <NuxtLink to="/admin/factures/nouvelle" class="ui-button">
        <AppIcon name="plus" />Nouvelle facture
      </NuxtLink>
    </div>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="error || deletion.error.value" kind="error">
      {{ error || deletion.error.value }}
    </UiNotice>
    <section class="ui-panel stack">
      <form class="filters is-wide" role="search" @submit.prevent="search">
        <UiField
          v-model="filters.q"
          label="Rechercher (N° facture, bailleur, contrat, montant)"
          type="search"
          :maxlength="150"
        />
        <UiField v-model="filters.lessor" label="Bailleur" type="search" :maxlength="150" />
        <UiSelect
          v-model="filters.year"
          label="Année"
          :options="[
            { value: '', label: 'Toutes' },
            ...years.map((year) => ({ value: String(year), label: String(year) })),
          ]"
        />
        <UiSelect
          v-model="filters.period"
          label="Période"
          :options="[
            { value: '', label: 'Toutes' },
            ...PERIODS.map((value) => ({ value, label: value })),
          ]"
        />
        <UiSelect
          v-model="filters.status"
          label="Statut"
          :options="[
            { value: '', label: 'Tous' },
            { value: 'draft', label: 'Brouillons' },
            { value: 'validated', label: 'Validées' },
          ]"
        />
        <UiSelect
          v-model="filters.sort"
          label="Tri"
          :options="[
            { value: 'date_desc', label: 'Date (récentes)' },
            { value: 'date_asc', label: 'Date (anciennes)' },
            { value: 'amount_desc', label: 'Montant décroissant' },
            { value: 'amount_asc', label: 'Montant croissant' },
            { value: 'number', label: 'N° de facture' },
          ]"
        />
        <UiSelect
          v-model="perPage"
          label="Par page"
          :options="['12', '24', '48'].map((value) => ({ value, label: value }))"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <div class="actions">
        <span class="ui-muted" role="status">
          {{
            selected.length
              ? `${selected.length} facture(s) sélectionnée(s)`
              : 'Export de la liste filtrée'
          }}
        </span>
        <a :href="exportLink('pdf')" class="ui-button ui-button-secondary" download>
          <AppIcon name="download" />PDF
        </a>
        <a :href="exportLink('csv')" class="ui-button ui-button-secondary" download>
          <AppIcon name="download" />CSV
        </a>
        <UiButton v-if="selected.length" variant="secondary" @click="selected = []">
          Vider la sélection
        </UiButton>
      </div>
      <UiTable
        caption="Factures de bail"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucune facture trouvée."
      >
        <template #select="{ row }">
          <input
            v-model="selected"
            type="checkbox"
            :value="row.id"
            :aria-label="`Sélectionner la facture ${row.number}`"
          />
        </template>
        <template #number="{ row }">{{ row.number }}</template>
        <template #lessor="{ row }">{{ row.contract?.lessor ?? '—' }}</template>
        <template #contract="{ row }">{{ row.contract?.reference ?? '—' }}</template>
        <template #period="{ row }">{{ row.period }} {{ row.year }}</template>
        <template #date="{ row }">{{ formatDate(row.invoice_date) }}</template>
        <template #amount="{ row }">{{ formatAmount(row.amount) }}</template>
        <template #status="{ row }">
          <UiBadge :kind="row.validated ? 'success' : 'warning'">
            {{ row.validated ? 'Validée' : 'Brouillon' }}
          </UiBadge>
        </template>
        <template #actions="{ row }">
          <div class="row-actions">
            <template v-if="!row.validated">
              <NuxtLink
                :to="`/admin/factures/${row.id}/modifier`"
                class="ui-button ui-button-secondary"
                :aria-label="`Modifier la facture ${row.number}`"
              >
                <AppIcon name="edit" />Modifier
              </NuxtLink>
              <UiButton
                variant="secondary"
                :busy="working === row.id"
                :aria-label="`Valider la facture ${row.number}`"
                @click="validate(row)"
              >
                <AppIcon name="check" />Valider
              </UiButton>
            </template>
            <UiButton
              variant="danger"
              :busy="deletion.busy.value"
              :aria-label="`Supprimer la facture ${row.number}`"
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
