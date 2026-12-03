<script setup lang="ts">
import type { AdministrativeUnit } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Détails de l’unité administrative — VME' })
const route = useRoute()
const api = useApi()
const { flash, take } = useFlash()
const deletion = useConfirmedDelete()
const unit = ref<AdministrativeUnit | null>(null)
const error = ref('')
const notice = ref('')
const id = computed(() => String(route.params.id))

async function removeUnit() {
  if (!unit.value) return
  const sectionId = unit.value.section_id
  const message = await deletion.remove(
    `/admin/units/${unit.value.id}`,
    'Êtes-vous sûr de vouloir supprimer cette UA ?',
    'Supprimer l’unité administrative',
  )
  if (message) {
    flash.value = message
    await navigateTo(`/admin/sections/${sectionId}`)
  }
}

onMounted(async () => {
  notice.value = take()
  try {
    unit.value = (await api<{ data: AdministrativeUnit }>(`/admin/units/${id.value}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
})
</script>

<template>
  <div class="stack">
    <p>
      <NuxtLink :to="unit ? `/admin/sections/${unit.section_id}` : '/admin/sections'">
        ← Retour à la section
      </NuxtLink>
    </p>
    <h1>Détails de l’unité administrative</h1>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section v-if="unit" class="ui-panel stack">
      <h2>{{ unit.sigle }} — {{ unit.name }}</h2>
      <dl class="details">
        <div>
          <dt>Section parente</dt>
          <dd>{{ unit.section ? `${unit.section.sigle} — ${unit.section.name}` : '—' }}</dd>
        </div>
        <div>
          <dt>Créée par</dt>
          <dd>{{ unit.created_by ?? '—' }}</dd>
        </div>
        <div>
          <dt>Modifiée par</dt>
          <dd>{{ unit.updated_by ?? '—' }}</dd>
        </div>
        <div>
          <dt>Créée le</dt>
          <dd>{{ formatDateTime(unit.created_at) }}</dd>
        </div>
        <div>
          <dt>Mise à jour le</dt>
          <dd>{{ formatDateTime(unit.updated_at) }}</dd>
        </div>
      </dl>
      <div class="actions">
        <NuxtLink :to="`/admin/unites/${unit.id}/modifier`" class="ui-button">
          <AppIcon name="edit" />Mettre à jour
        </NuxtLink>
        <UiButton variant="danger" :busy="deletion.busy.value" @click="removeUnit">
          <AppIcon name="trash" />Supprimer
        </UiButton>
      </div>
    </section>
  </div>
</template>
