<script setup lang="ts">
import type { Section } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Modifier la section — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const loaded = ref(false)
const loadError = ref('')
const form = ref({ sigle: '', name: '' })
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    const section = (await api<{ data: Section }>(`/admin/sections/${id.value}`)).data
    form.value = { sigle: section.sigle, name: section.name }
    loaded.value = true
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const body = { ...form.value }
    const path = `/admin/sections/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/admin/sections/${id.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="`/admin/sections/${id}`">← Retour aux détails</NuxtLink></p>
    <h1>Modifier la section</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="loaded" class="ui-panel narrow">
      <SectionForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Enregistrer les modifications"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink :to="`/admin/sections/${id}`" class="ui-button ui-button-secondary">
            Annuler
          </NuxtLink>
        </template>
      </SectionForm>
    </section>
  </div>
</template>
