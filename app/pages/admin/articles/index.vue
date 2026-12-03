<script setup lang="ts">
import type { Article, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatPrice } from '~/utils/articles'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Articles — VME' })
const api = useApi()
const { take } = useFlash()
const deletion = useConfirmedDelete()
const q = ref('')
const year = ref('')
const sort = ref('year_desc')
const perPage = ref('10')
const years = ref<string[]>([])
const rows = ref<Article[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 10, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const columns = [
  { key: 'code', label: 'Code' },
  { key: 'family', label: 'Famille' },
  { key: 'description', label: 'Désignation' },
  { key: 'unit', label: 'Unité' },
  { key: 'lower', label: 'BI', numeric: true },
  { key: 'upper', label: 'BS', numeric: true },
  { key: 'year', label: 'Année' },
  { key: 'actions', label: 'Actions' },
]

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<Article>>('/admin/articles', {
      query: {
        q: q.value.trim() || undefined,
        year: year.value || undefined,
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
  if (!error.value && !rows.value.length && page > meta.value.last_page) {
    await load(meta.value.last_page)
  }
}

async function loadYears() {
  try {
    years.value = (await api<{ data: string[] }>('/articles/years')).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

async function remove(article: Article) {
  notice.value = ''
  const message = await deletion.remove(
    `/admin/articles/${article.id}`,
    'Êtes-vous sûr de vouloir supprimer cet article ?',
    'Supprimer l’article',
  )
  if (message) {
    notice.value = message
    await Promise.all([load(), loadYears()])
  }
}

onMounted(async () => {
  notice.value = take()
  await Promise.all([load(1), loadYears()])
})
watch([year, sort, perPage], () => load(1))
useLiveSearch(q, () => load(1), busy)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Articles</h1>
      <div class="actions">
        <NuxtLink to="/admin/articles/import" class="ui-button ui-button-secondary">
          <AppIcon name="upload" />Importer un fichier
        </NuxtLink>
        <NuxtLink to="/admin/articles/nouveau" class="ui-button">
          <AppIcon name="plus" />Nouvel article
        </NuxtLink>
      </div>
    </div>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters is-wide" role="search" @submit.prevent="load(1)">
        <UiField
          v-model="q"
          label="Rechercher un article..."
          type="search"
          :maxlength="150"
          hint="Code, famille ou désignation"
        />
        <UiSelect
          v-model="year"
          label="Année"
          :options="[
            { value: '', label: 'Toutes les années' },
            ...years.map((value) => ({ value, label: value })),
          ]"
        />
        <UiSelect
          v-model="sort"
          label="Tri"
          :options="[
            { value: 'year_desc', label: 'Année (récentes) puis code' },
            { value: 'code_asc', label: 'Code' },
            { value: 'description_asc', label: 'Désignation' },
            { value: 'created_desc', label: 'Derniers créés' },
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
        caption="Liste des articles"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucun article trouvé"
      >
        <template #code="{ row }">{{ row.code }}</template>
        <template #family="{ row }">{{ row.family }}</template>
        <template #description="{ row }">{{ row.description }}</template>
        <template #unit="{ row }">{{ row.unit }}</template>
        <template #lower="{ row }">{{ formatPrice(row.lower_price) }}</template>
        <template #upper="{ row }">{{ formatPrice(row.upper_price) }}</template>
        <template #year="{ row }">
          <UiBadge v-if="row.off_catalogue" kind="warning">{{ row.year }}</UiBadge>
          <template v-else>{{ row.year }}</template>
        </template>
        <template #actions="{ row }">
          <div class="row-actions">
            <NuxtLink
              :to="`/admin/articles/${row.id}/modifier`"
              class="icon-button"
              :aria-label="`Modifier l’article ${row.code}`"
              :title="`Modifier l’article ${row.code}`"
            >
              <AppIcon name="edit" />
            </NuxtLink>
            <button
              type="button"
              class="icon-button is-danger"
              :disabled="deletion.busy.value"
              :aria-label="`Supprimer l’article ${row.code}`"
              :title="`Supprimer l’article ${row.code}`"
              @click="remove(row)"
            >
              <AppIcon name="trash" />
            </button>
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
