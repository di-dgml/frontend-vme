<script setup lang="ts">
import type { AdministrativeUnit, ReferenceOption } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Modifier l’unité administrative — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const sections = ref<ReferenceOption[]>([])
const loaded = ref(false)
const loadError = ref('')
const form = ref({ section_id: '', sigle: '', name: '' })
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    const [answer, list] = await Promise.all([
      api<{ data: AdministrativeUnit }>(`/admin/units/${id.value}`),
      api<{ data: ReferenceOption[] }>('/sections'),
    ])
    sections.value = list.data
    form.value = {
      section_id: String(answer.data.section_id),
      sigle: answer.data.sigle,
      name: answer.data.name,
    }
    loaded.value = true
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const body = { ...form.value, section_id: Number(form.value.section_id) || null }
    const path = `/admin/units/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/admin/unites/${id.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="`/admin/unites/${id}`">← Retour aux détails</NuxtLink></p>
    <h1>Modifier l’unité administrative</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="loaded" class="ui-panel narrow">
      <UiNotice kind="info">
        Changer de section déplace l’unité ; ses listes et projets la suivent.
      </UiNotice>
      <UnitForm
        v-model="form"
        :sections="sections"
        :errors="errors"
        :busy="busy"
        submit-label="Enregistrer les modifications"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink :to="`/admin/unites/${id}`" class="ui-button ui-button-secondary">
            Annuler
          </NuxtLink>
        </template>
      </UnitForm>
    </section>
  </div>
</template>
