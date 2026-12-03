<script setup lang="ts">
import type { Article, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatPrice } from '~/utils/articles'
import { parseQuantity } from '~/utils/materials'

/**
 * Recherche d’articles « Articles RPR » : choix de l’année (répertoire ou HR-AAAA), recherche sur le code, la famille
 * ou la désignation, 5 résultats par page, quantité puis « Ajouter ».
 */
defineProps<{ busy: boolean }>()
const emit = defineEmits<{ add: [article: Article, quantity: number] }>()
const api = useApi()
const years = ref<string[]>([])
const year = ref('')
const q = ref('')
const rows = ref<Article[]>([])
const quantities = ref<Record<number, string>>({})
const meta = ref({ current_page: 1, last_page: 1, per_page: 5, total: 0 })
const loading = ref(false)
const error = ref('')
const columns = [
  { key: 'code', label: 'Code' },
  { key: 'family', label: 'Famille' },
  { key: 'description', label: 'Désignation' },
  { key: 'unit', label: 'Unité' },
  { key: 'price', label: 'Prix (BS)', numeric: true },
  { key: 'quantity', label: 'Quantité' },
  { key: 'action', label: 'Action' },
]
let timer: ReturnType<typeof setTimeout> | undefined

async function search(page = 1) {
  if (!year.value) {
    rows.value = []
    return
  }
  loading.value = true
  error.value = ''
  try {
    const query = { year: year.value, q: q.value.trim() || undefined, page }
    const answer = await api<Paginated<Article>>('/articles', { query })
    rows.value = answer.data
    meta.value = answer.meta
    for (const article of answer.data) quantities.value[article.id] ??= '1'
  } catch (failure) {
    error.value = 'Erreur lors du chargement des articles'
    if ((failure as ApiError).status === 401) throw failure
  } finally {
    loading.value = false
  }
}

function add(article: Article) {
  const quantity = parseQuantity(quantities.value[article.id] ?? '')
  if (quantity === null) {
    error.value = 'La quantité doit être positive'
    return
  }
  error.value = ''
  emit('add', article, quantity)
  quantities.value[article.id] = '1'
}

watch(year, () => search(1))
watch(q, () => {
  clearTimeout(timer)
  timer = setTimeout(() => search(1), 300)
})
onMounted(async () => {
  try {
    years.value = (await api<{ data: string[] }>('/articles/years')).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="ui-panel stack" aria-labelledby="articles-rpr">
    <h2 id="articles-rpr">Articles RPR</h2>
    <div class="filters">
      <UiSelect
        v-model="year"
        label="Filtrer par année"
        :options="[
          { value: '', label: '— Choisir une année —' },
          ...years.map((value) => ({ value, label: value })),
        ]"
      />
      <UiField
        v-model="q"
        label="Rechercher un article"
        type="search"
        :maxlength="150"
        hint="Code, famille, désignation..."
      />
    </div>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <p v-if="!year" class="ui-muted">
      Veuillez choisir une année (ou une année HR) pour afficher les articles.
    </p>
    <template v-else>
      <UiTable
        caption="Articles du répertoire"
        :columns="columns"
        :rows="rows"
        :busy="loading"
        empty="Aucun article trouvé pour la recherche"
      >
        <template #code="{ row }">{{ row.code }}</template>
        <template #family="{ row }">{{ row.family }}</template>
        <template #description="{ row }">{{ row.description }}</template>
        <template #unit="{ row }">{{ row.unit }}</template>
        <template #price="{ row }">{{ formatPrice(row.upper_price) }}</template>
        <template #quantity="{ row }">
          <input
            v-model="quantities[row.id]"
            class="ui-input quantity-input"
            type="number"
            min="1"
            max="1000000"
            step="1"
            inputmode="numeric"
            :aria-label="`Quantité pour ${row.description}`"
            @keydown.enter.prevent="add(row)"
          />
        </template>
        <template #action="{ row }">
          <UiButton variant="secondary" :disabled="busy" @click="add(row)">
            <AppIcon name="plus" />Ajouter
          </UiButton>
        </template>
      </UiTable>
      <UiPagination
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="loading"
        @change="search"
      />
    </template>
  </section>
</template>
