<script setup lang="ts">
import type { Article, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatPrice } from '~/utils/articles'

/**
 * Mode « coût historique » : année de référence (répertoire ou HR-AAAA), puis recherche du bâtiment de référence ;
 * sa BS sert de prix au m² (figé par le serveur à l’enregistrement).
 */
defineProps<{ error?: string }>()
const selected = defineModel<Article | null>({ required: true })
const api = useApi()
const years = ref<string[]>([])
const year = ref('')
const q = ref('')
const rows = ref<Article[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 5, total: 0 })
const loading = ref(false)
const failure = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

async function search(page = 1) {
  if (!year.value) {
    rows.value = []
    return
  }
  loading.value = true
  failure.value = ''
  try {
    const query = { year: year.value, q: q.value.trim() || undefined, page }
    const answer = await api<Paginated<Article>>('/articles', { query })
    rows.value = answer.data
    meta.value = answer.meta
  } catch (error) {
    failure.value = (error as ApiError).message
  } finally {
    loading.value = false
  }
}

watch(year, () => search(1))
watch(q, () => {
  clearTimeout(timer)
  timer = setTimeout(() => search(1), 300)
})
onMounted(async () => {
  try {
    years.value = (await api<{ data: string[] }>('/articles/years')).data
  } catch (error) {
    failure.value = (error as ApiError).message
  }
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="stack">
    <h3>Valorisation basée sur les matières</h3>
    <div v-if="selected" class="ui-panel reference-selected">
      <h4>Bâtiment de référence sélectionné</h4>
      <p>
        <strong>{{ selected.code }}</strong> — {{ selected.description }} ({{ selected.year }})
      </p>
      <p>
        Coût au m² : <strong>{{ formatPrice(selected.upper_price) }}</strong>
      </p>
      <UiButton variant="secondary" @click="selected = null"
        >Changer de bâtiment de référence</UiButton
      >
    </div>
    <template v-else>
      <div class="filters">
        <UiSelect
          v-model="year"
          label="Année de référence"
          :options="[
            { value: '', label: '— Choisir une année —' },
            ...years.map((value) => ({ value, label: value })),
          ]"
        />
        <UiField
          v-model="q"
          label="Rechercher un bâtiment de référence"
          type="search"
          :maxlength="150"
        />
      </div>
      <UiNotice v-if="failure" kind="error">{{ failure }}</UiNotice>
      <p v-if="error" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ error }}
      </p>
      <UiTable
        v-if="year"
        caption="Bâtiments de référence"
        :columns="[
          { key: 'code', label: 'Code' },
          { key: 'description', label: 'Désignation' },
          { key: 'price', label: 'Coût au m² (BS)', numeric: true },
          { key: 'action', label: 'Action' },
        ]"
        :rows="rows"
        :busy="loading"
        empty="Aucun article trouvé pour la recherche"
      >
        <template #code="{ row }">{{ row.code }}</template>
        <template #description="{ row }">{{ row.description }}</template>
        <template #price="{ row }">{{ formatPrice(row.upper_price) }}</template>
        <template #action="{ row }">
          <UiButton variant="secondary" :disabled="row.upper_price <= 0" @click="selected = row">
            Choisir
          </UiButton>
        </template>
      </UiTable>
      <UiPagination
        v-if="year"
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="loading"
        @change="search"
      />
    </template>
  </div>
</template>
