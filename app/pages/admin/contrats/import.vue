<script setup lang="ts">
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Importer des contrats — VME' })
const api = useApi()
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement>()
const sending = ref(false)
const failure = ref('')
const lineErrors = ref<string[]>([])
const result = ref<{ message: string; imported: number; ignored: string[] } | null>(null)
const inputId = useId()

function choose(event: Event) {
  file.value = (event.target as HTMLInputElement).files?.[0] ?? null
}

async function send() {
  if (sending.value) return
  failure.value = ''
  lineErrors.value = []
  result.value = null
  if (!file.value) {
    failure.value = 'Le fichier est obligatoire.'
    return
  }
  sending.value = true
  try {
    const body = new FormData()
    body.append('file', file.value)
    const answer = await api<{ data: { imported: number; ignored: string[] }; message: string }>(
      '/admin/contracts/import',
      { method: 'POST', body },
    )
    result.value = { message: answer.message, ...answer.data }
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
  } catch (error) {
    const apiError = error as ApiError
    const lines = apiError.lists.file ?? []
    if (lines.length > 1 || lines[0]?.startsWith('Ligne ')) {
      failure.value = 'Le fichier contient des erreurs : aucun contrat n’a été importé.'
      lineErrors.value = lines
    } else {
      failure.value = lines[0] ?? apiError.message
    }
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/contrats">← Retour aux contrats</NuxtLink></p>
    <h1>Importer des contrats</h1>
    <UiNotice v-if="failure" kind="error">
      {{ failure }}
      <ul v-if="lineErrors.length" class="import-lines">
        <li v-for="line in lineErrors" :key="line">{{ line }}</li>
      </ul>
    </UiNotice>
    <template v-if="result">
      <UiNotice :kind="result.imported ? 'success' : 'warning'">{{ result.message }}</UiNotice>
      <UiNotice v-if="result.ignored.length" kind="warning">
        Lignes ignorées :
        <ul class="import-lines">
          <li v-for="line in result.ignored" :key="line">{{ line }}</li>
        </ul>
      </UiNotice>
    </template>
    <section class="ui-panel stack narrow">
      <p>
        Le fichier (.xlsx ou .csv, 4 Mo et 5 000 lignes au plus) doit contenir les colonnes
        <strong>bailleurs</strong>, <strong>numero</strong> et <strong>date</strong> (date d’effet,
        JJ/MM/AAAA). Le premier mot du bailleur devient le nom, le reste le prénom. Une référence
        déjà connue est ignorée. Si une ligne est invalide, rien n’est importé.
      </p>
      <form class="stack" novalidate @submit.prevent="send">
        <div class="field">
          <label class="field-label" :for="inputId">
            Fichier<span class="ui-muted"> (obligatoire)</span>
          </label>
          <input
            :id="inputId"
            ref="fileInput"
            class="ui-input"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            @change="choose"
          />
        </div>
        <div class="actions">
          <UiButton type="submit" :busy="sending"><AppIcon name="upload" />Importer</UiButton>
        </div>
      </form>
    </section>
  </div>
</template>
