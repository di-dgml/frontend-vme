<script setup lang="ts">
import type { BuildingProject } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Modifier le projet — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const id = computed(() => String(route.params.id))
const project = ref<BuildingProject | null>(null)
const loadError = ref('')
const form = ref({ name: '', section_id: '', administrative_unit_id: '' })

onMounted(async () => {
  try {
    const data = (await api<{ data: BuildingProject }>(`/building-projects/${id.value}`)).data
    project.value = data
    form.value = {
      name: data.name,
      section_id: data.unit?.section ? String(data.unit.section.id) : '',
      administrative_unit_id: data.unit ? String(data.unit.id) : '',
    }
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const body = {
      name: form.value.name,
      administrative_unit_id: Number(form.value.administrative_unit_id) || null,
      version: project.value?.version,
    }
    const path = `/building-projects/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/batiments/projets/${id.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="`/batiments/projets/${id}`">← Retour au projet</NuxtLink></p>
    <h1>Modifier le projet</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="project" class="ui-panel narrow">
      <MaterialListMetaForm
        v-model="form"
        name-label="Nom du projet"
        :errors="errors"
        :busy="busy"
        submit-label="Enregistrer"
        @submit="send"
      />
    </section>
  </div>
</template>
