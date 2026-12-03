<script setup lang="ts">
import type { Article, MaterialList, MaterialListItem } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatAmount, listStatusKind } from '~/utils/materials'

definePageMeta({ permission: 'saisir_matiere' })
useHead({ title: 'Valorisation des matières — VME' })
const route = useRoute()
const api = useApi()
const { ask } = useAppConfirm()
const { flash, take } = useFlash()
const id = computed(() => String(route.params.id))
const base = computed(() => `/material-lists/${id.value}`)
const list = ref<MaterialList | null>(null)
const meta = ref({ name: '', section_id: '', administrative_unit_id: '' })
const metaForm = useForm()
const busy = ref(false)
const notice = ref('')
const failure = ref('')
const refreshKey = ref(0)

function apply(answer: { data: MaterialList; message?: string }) {
  list.value = answer.data
  if (answer.message) notice.value = answer.message
  refreshKey.value++
}

/** Toute écriture envoie la version connue : une modification faite ailleurs entre-temps est refusée. */
async function write(
  path: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body: Record<string, unknown> = {},
) {
  if (busy.value || !list.value) return
  busy.value = true
  failure.value = ''
  notice.value = ''
  try {
    apply(
      await api<{ data: MaterialList; message: string }>(path, {
        method,
        body: { ...body, version: list.value.version },
      }),
    )
  } catch (error) {
    failure.value = (error as ApiError).message
  } finally {
    busy.value = false
  }
}

const add = (article: Article, quantity: number) =>
  write(`${base.value}/items`, 'POST', { article_id: article.id, quantity })
const changeQuantity = (item: MaterialListItem, quantity: number) =>
  write(`${base.value}/items/${item.id}`, 'PUT', { quantity })
const removeLine = (item: MaterialListItem) => write(`${base.value}/items/${item.id}`, 'DELETE')

async function clear() {
  if (
    await ask('Retirer tous les articles de la liste ?', {
      title: 'Vider la liste',
      confirmLabel: 'Vider',
      danger: true,
    })
  ) {
    await write(`${base.value}/items`, 'DELETE')
  }
}

async function saveMeta() {
  if (!list.value) return
  await metaForm.submit(async () => {
    const body = {
      name: meta.value.name,
      administrative_unit_id: Number(meta.value.administrative_unit_id) || null,
      version: list.value?.version,
    }
    const answer = await api<{ data: MaterialList; message: string }>(base.value, {
      method: 'PUT',
      body,
    })
    list.value = answer.data
    return answer.message
  })
}

async function finish() {
  flash.value = 'Liste modifiée avec succès'
  await navigateTo('/matieres/projets?statut=not_validated')
}

onMounted(async () => {
  notice.value = take()
  try {
    const data = (await api<{ data: MaterialList }>(base.value)).data
    list.value = data
    meta.value = {
      name: data.name,
      section_id: data.unit?.section ? String(data.unit.section.id) : '',
      administrative_unit_id: data.unit ? String(data.unit.id) : '',
    }
  } catch (error) {
    failure.value = (error as ApiError).message
  }
})
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/matieres/projets">← Mes projets</NuxtLink></p>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="failure" kind="error">{{ failure }}</UiNotice>
    <template v-if="list">
      <div class="page-head">
        <h1>{{ list.name }}</h1>
        <UiBadge :kind="listStatusKind(list.status)">{{ list.status_label }}</UiBadge>
      </div>
      <UiNotice v-if="!list.can.update" kind="warning">
        Cette liste ne peut plus être modifiée : elle est en attente de validation ou validée.
        <NuxtLink :to="`/matieres/${list.id}`">Voir la liste</NuxtLink>
      </UiNotice>
      <template v-else>
        <details class="ui-panel">
          <summary>Nom, section et unité administrative</summary>
          <UiNotice
            v-if="metaForm.message.value"
            :kind="metaForm.failed.value ? 'error' : 'success'"
          >
            {{ metaForm.message.value }}
          </UiNotice>
          <MaterialListMetaForm
            v-model="meta"
            :errors="metaForm.errors.value"
            :busy="metaForm.busy.value"
            submit-label="Enregistrer"
            @submit="saveMeta"
          />
        </details>
        <ArticlePicker :busy="busy" @add="add" />
        <MaterialListLines
          :api-base="base"
          :total="list.total_amount"
          :refresh-key="refreshKey"
          :editable="true"
          :busy="busy"
          :per-page="10"
          @quantity="changeQuantity"
          @remove="removeLine"
        />
        <div class="actions">
          <UiButton @click="finish"><AppIcon name="check" />Terminer</UiButton>
          <UiButton variant="danger" :disabled="busy || !list.items_count" @click="clear">
            <AppIcon name="trash" />Vider la liste
          </UiButton>
          <span class="ui-muted">
            {{ list.items_count }} article(s) · {{ formatAmount(list.total_amount) }}
          </span>
        </div>
      </template>
    </template>
  </div>
</template>
