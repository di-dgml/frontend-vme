<script setup lang="ts">
import type { MaterialListItem, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatPrice } from '~/utils/articles'
import { formatAmount, parseQuantity } from '~/utils/materials'

/**
 * Lignes d’une liste, paginées par le serveur. En modification : quantité modifiable et retrait de ligne ;
 * les opérations sont confiées à la page, qui détient la version de la liste.
 */
const props = withDefaults(
  defineProps<{
    apiBase: string
    total: string
    refreshKey?: number
    editable?: boolean
    busy?: boolean
    perPage?: number
  }>(),
  { refreshKey: 0, editable: false, busy: false, perPage: 50 },
)
const emit = defineEmits<{
  quantity: [item: MaterialListItem, quantity: number]
  remove: [item: MaterialListItem]
}>()
const api = useApi()
const rows = ref<MaterialListItem[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: props.perPage, total: 0 })
const drafts = ref<Record<number, string>>({})
const loading = ref(false)
const error = ref('')
const columns = computed(() => [
  { key: 'year', label: 'Année' },
  { key: 'code', label: 'Code' },
  { key: 'family', label: 'Famille' },
  { key: 'description', label: 'Désignation' },
  { key: 'price', label: 'Prix unitaire', numeric: true },
  { key: 'quantity', label: 'Quantité', numeric: true },
  { key: 'total', label: 'Valeur totale', numeric: true },
  ...(props.editable ? [{ key: 'action', label: 'Action' }] : []),
])

async function load(page = meta.value.current_page) {
  loading.value = true
  error.value = ''
  try {
    const query = { page, per_page: props.perPage }
    const answer = await api<Paginated<MaterialListItem>>(`${props.apiBase}/items`, { query })
    rows.value = answer.data
    meta.value = answer.meta
    drafts.value = Object.fromEntries(answer.data.map((item) => [item.id, String(item.quantity)]))
    if (!answer.data.length && page > answer.meta.last_page && answer.meta.last_page >= 1) {
      await load(answer.meta.last_page)
    }
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    loading.value = false
  }
}

function saveQuantity(item: MaterialListItem) {
  const quantity = parseQuantity(drafts.value[item.id] ?? '')
  if (quantity === null) {
    error.value = 'La quantité doit être positive'
    return
  }
  error.value = ''
  if (quantity !== item.quantity) emit('quantity', item, quantity)
}

watch(
  () => props.refreshKey,
  () => load(),
)
onMounted(() => load(1))
</script>

<template>
  <section class="ui-panel stack" aria-labelledby="lignes-liste">
    <div class="page-head">
      <h2 id="lignes-liste">Liste des articles valorisés</h2>
      <p class="list-total">Total : {{ formatAmount(total) || '0 F CFA' }}</p>
    </div>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <UiTable
      caption="Articles valorisés de la liste"
      :columns="columns"
      :rows="rows"
      :busy="loading"
      empty="Aucun article dans la liste."
    >
      <template #year="{ row }">{{ row.year }}</template>
      <template #code="{ row }">{{ row.code }}</template>
      <template #family="{ row }">{{ row.family }}</template>
      <template #description="{ row }">{{ row.description }}</template>
      <template #price="{ row }">{{ formatPrice(row.unit_price) }}</template>
      <template #quantity="{ row }">
        <input
          v-if="editable"
          v-model="drafts[row.id]"
          class="ui-input quantity-input"
          type="number"
          min="1"
          max="1000000"
          step="1"
          inputmode="numeric"
          :aria-label="`Quantité pour ${row.description}`"
          @keydown.enter.prevent="saveQuantity(row)"
          @blur="saveQuantity(row)"
        />
        <template v-else>{{ row.quantity }}</template>
      </template>
      <template #total="{ row }">{{ formatAmount(row.total) }}</template>
      <template #action="{ row }">
        <button
          type="button"
          class="icon-button is-danger"
          :disabled="busy"
          :aria-label="`Retirer ${row.description}`"
          :title="`Retirer ${row.description}`"
          @click="emit('remove', row)"
        >
          <AppIcon name="trash" />
        </button>
      </template>
    </UiTable>
    <UiPagination
      :page="meta.current_page"
      :last-page="meta.last_page"
      :total="meta.total"
      :busy="loading"
      @change="load"
    />
  </section>
</template>
