<script setup lang="ts">
import type { Section } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { normalizeSearch } from '~/utils/search'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Détails de la section — VME' })
const route = useRoute()
const api = useApi()
const { flash, take } = useFlash()
const deletion = useConfirmedDelete()
const section = ref<Section | null>(null)
const error = ref('')
const notice = ref('')
const id = computed(() => String(route.params.id))
const unitSearch = ref('')
const units = computed(() => {
  const term = normalizeSearch(unitSearch.value)
  const all = section.value?.units ?? []
  return term
    ? all.filter((unit) => normalizeSearch(`${unit.sigle} ${unit.name}`).includes(term))
    : all
})
const columns = [
  { key: 'sigle', label: 'Sigle' },
  { key: 'name', label: 'Nom' },
  { key: 'actions', label: 'Actions' },
]

async function load() {
  error.value = ''
  try {
    section.value = (await api<{ data: Section }>(`/admin/sections/${id.value}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

async function removeSection() {
  if (!section.value) return
  const message = await deletion.remove(
    `/admin/sections/${section.value.id}`,
    'Êtes-vous sûr de vouloir supprimer cette section ?',
    'Supprimer la section',
  )
  if (message) {
    flash.value = message
    await navigateTo('/admin/sections')
  }
}

onMounted(async () => {
  notice.value = take()
  await load()
})
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/sections">← Retour à la liste</NuxtLink></p>
    <h1>Détails de la section</h1>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <template v-if="section">
      <section class="ui-panel stack">
        <dl class="details">
          <div>
            <dt>Sigle</dt>
            <dd>{{ section.sigle }}</dd>
          </div>
          <div>
            <dt>Nom</dt>
            <dd>{{ section.name }}</dd>
          </div>
          <div>
            <dt>Créée par</dt>
            <dd>{{ section.created_by ?? '—' }}</dd>
          </div>
          <div>
            <dt>Modifiée par</dt>
            <dd>{{ section.updated_by ?? '—' }}</dd>
          </div>
          <div>
            <dt>Créée le</dt>
            <dd>{{ formatDateTime(section.created_at) }}</dd>
          </div>
          <div>
            <dt>Mise à jour le</dt>
            <dd>{{ formatDateTime(section.updated_at) }}</dd>
          </div>
        </dl>
        <div class="actions">
          <NuxtLink :to="`/admin/sections/${section.id}/modifier`" class="ui-button">
            <AppIcon name="edit" />Mettre à jour
          </NuxtLink>
          <UiButton variant="danger" :busy="deletion.busy.value" @click="removeSection">
            <AppIcon name="trash" />Supprimer
          </UiButton>
        </div>
      </section>
      <section class="ui-panel stack">
        <div class="page-head">
          <h2>Unités administratives ({{ section.units_count ?? 0 }})</h2>
          <NuxtLink
            :to="`/admin/unites/nouvelle?section=${section.id}`"
            class="ui-button ui-button-secondary"
          >
            <AppIcon name="plus" />Ajouter une unité
          </NuxtLink>
        </div>
        <div v-if="section.units?.length" class="filters" role="search">
          <UiField
            v-model="unitSearch"
            label="Rechercher une unité (sigle ou nom)"
            type="search"
            :maxlength="150"
          />
        </div>
        <UiTable
          caption="Unités administratives de la section"
          :columns="columns"
          :rows="units"
          :empty="
            unitSearch.trim()
              ? 'Aucune unité ne correspond à la recherche.'
              : 'Aucune unité administrative associée !'
          "
        >
          <template #sigle="{ row }">{{ row.sigle }}</template>
          <template #name="{ row }">
            <NuxtLink :to="`/admin/unites/${row.id}`">{{ row.name }}</NuxtLink>
          </template>
          <template #actions="{ row }">
            <NuxtLink
              :to="`/admin/unites/${row.id}/modifier`"
              class="icon-button"
              :aria-label="`Modifier l’unité ${row.sigle}`"
              :title="`Modifier l’unité ${row.sigle}`"
            >
              <AppIcon name="edit" />
            </NuxtLink>
          </template>
        </UiTable>
      </section>
    </template>
  </div>
</template>
