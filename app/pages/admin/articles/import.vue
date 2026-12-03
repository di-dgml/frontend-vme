<script setup lang="ts">
import type { ArticleImport, ArticleImportType, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { importYears } from '~/utils/articles'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Importation des articles — VME' })
const api = useApi()
const type = ref<ArticleImportType>('repertoire')
const year = ref(String(new Date().getFullYear()))
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement>()
const sending = ref(false)
const errors = ref<Record<string, string>>({})
const failure = ref('')
const current = ref<ArticleImport | null>(null)
const history = ref<ArticleImport[]>([])
const inputId = useId()
const years = computed(() => importYears(type.value))
const COLUMNS: Record<ArticleImportType, string> = {
  repertoire: 'code, famille, designations, unite_de_mesure (facultative), bi, bs',
  hors_repertoire: 'famille, designations, unite_de_mesure (facultative), bs',
}
let timer: ReturnType<typeof setTimeout> | undefined

watch(type, () => {
  if (!years.value.includes(year.value)) year.value = years.value[0] ?? ''
})

function choose(event: Event) {
  file.value = (event.target as HTMLInputElement).files?.[0] ?? null
}

async function loadHistory() {
  try {
    history.value = (await api<Paginated<ArticleImport>>('/admin/article-imports')).data
  } catch (error) {
    failure.value = (error as ApiError).message
  }
}

/** Suit le traitement en arrière-plan jusqu’à son terme. */
async function follow(id: number) {
  clearTimeout(timer)
  try {
    current.value = (await api<{ data: ArticleImport }>(`/admin/article-imports/${id}`)).data
  } catch (error) {
    failure.value = (error as ApiError).message
    return
  }
  if (current.value.finished) {
    await loadHistory()
    return
  }
  timer = setTimeout(() => follow(id), 2000)
}

async function send() {
  if (sending.value) return
  errors.value = {}
  failure.value = ''
  if (!file.value) {
    errors.value = { file: 'Le fichier est obligatoire.' }
    return
  }
  sending.value = true
  try {
    const body = new FormData()
    body.append('type', type.value)
    body.append('year', year.value)
    body.append('file', file.value)
    const answer = await api<{ data: ArticleImport }>('/admin/article-imports', {
      method: 'POST',
      body,
    })
    current.value = answer.data
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
    await follow(answer.data.id)
  } catch (error) {
    const apiError = error as ApiError
    errors.value = apiError.fields
    if (!Object.keys(apiError.fields).length) failure.value = apiError.message
  } finally {
    sending.value = false
  }
}

onMounted(loadHistory)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/articles">← Retour aux articles</NuxtLink></p>
    <h1>Importation des articles</h1>
    <UiNotice v-if="failure" kind="error">{{ failure }}</UiNotice>
    <section class="ui-panel stack narrow">
      <h2>Importer un fichier Excel</h2>
      <form class="stack" novalidate @submit.prevent="send">
        <fieldset class="choices">
          <legend class="field-label">Type d’articles</legend>
          <label class="choice">
            <input v-model="type" type="radio" value="repertoire" />
            <span>Répertoire de prix</span>
          </label>
          <label class="choice">
            <input v-model="type" type="radio" value="hors_repertoire" />
            <span>Hors répertoire (code SR, année HR-AAAA)</span>
          </label>
        </fieldset>
        <div class="field">
          <UiSelect
            v-model="year"
            label="Année"
            :options="years.map((value) => ({ value, label: value }))"
          />
          <p v-if="errors.year" class="field-error ui-error">
            <AppIcon name="error" :size="16" />{{ errors.year }}
          </p>
        </div>
        <div class="field">
          <label class="field-label" :for="inputId">
            Fichier Excel<span class="ui-muted"> (obligatoire)</span>
          </label>
          <input
            :id="inputId"
            ref="fileInput"
            class="ui-input"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            :aria-invalid="errors.file ? 'true' : undefined"
            :aria-describedby="`${inputId}-aide`"
            @change="choose"
          />
          <p :id="`${inputId}-aide`" class="field-hint ui-muted">
            Classeur .xlsx ou fichier .csv, 4 Mo et 50 000 lignes au plus. Les fichiers .xls doivent
            d’abord être enregistrés au format .xlsx. Colonnes : {{ COLUMNS[type] }}.
          </p>
          <p v-if="errors.file" class="field-error ui-error">
            <AppIcon name="error" :size="16" />{{ errors.file }}
          </p>
        </div>
        <UiNotice v-if="type === 'hors_repertoire'" kind="warning">
          Les articles hors répertoire de l’année choisie qui ne sont utilisés nulle part seront
          remplacés par ceux du fichier.
        </UiNotice>
        <div class="actions">
          <UiButton type="submit" :busy="sending" :disabled="!!current && !current.finished">
            <AppIcon name="upload" />Importer
          </UiButton>
        </div>
      </form>
    </section>

    <section v-if="current" class="ui-panel stack" aria-live="polite">
      <h2>Résultat — {{ current.original_name }}</h2>
      <p v-if="!current.finished" class="ui-muted" role="status">
        <span class="spinner" aria-hidden="true" /> Traitement en cours ({{
          current.status_label
        }}), patientez…
      </p>
      <template v-else>
        <UiNotice
          :kind="current.status === 'failed' ? 'error' : current.imported ? 'success' : 'info'"
        >
          {{ current.message }}
        </UiNotice>
        <details v-if="current.errors.length" open>
          <summary>Lignes à corriger ({{ current.errors.length }})</summary>
          <ul class="report-lines">
            <li v-for="(line, index) in current.errors" :key="index">{{ line }}</li>
          </ul>
        </details>
        <details v-if="current.ignored_rows.length">
          <summary>Lignes ignorées ({{ current.ignored }})</summary>
          <ul class="report-lines">
            <li v-for="(line, index) in current.ignored_rows" :key="index">{{ line }}</li>
          </ul>
        </details>
      </template>
    </section>

    <section class="ui-panel stack">
      <h2>Derniers imports</h2>
      <UiTable
        caption="Derniers imports d’articles"
        :columns="[
          { key: 'date', label: 'Date' },
          { key: 'type', label: 'Type' },
          { key: 'year', label: 'Année' },
          { key: 'file', label: 'Fichier' },
          { key: 'status', label: 'Statut' },
          { key: 'counts', label: 'Importées / ignorées', numeric: true },
          { key: 'user', label: 'Par' },
        ]"
        :rows="history"
        empty="Aucun import pour l’instant."
      >
        <template #date="{ row }">{{ formatDateTime(row.created_at) }}</template>
        <template #type="{ row }">{{ row.type_label }}</template>
        <template #year="{ row }">{{ row.year }}</template>
        <template #file="{ row }">
          <button type="button" class="link-button" @click="follow(row.id)">
            {{ row.original_name }}
          </button>
        </template>
        <template #status="{ row }">
          <UiBadge
            :kind="
              row.status === 'completed' ? 'success' : row.status === 'failed' ? 'error' : 'neutral'
            "
          >
            {{ row.status_label }}
          </UiBadge>
        </template>
        <template #counts="{ row }">{{ row.imported }} / {{ row.ignored }}</template>
        <template #user="{ row }">{{ row.user ?? '—' }}</template>
      </UiTable>
    </section>
  </div>
</template>
