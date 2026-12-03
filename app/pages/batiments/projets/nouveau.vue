<script setup lang="ts">
import type { BuildingProject } from '~/types/api'

definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Nouveau projet — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const form = ref({ name: '', section_id: '', administrative_unit_id: '' })
const createdId = ref<number | null>(null)

async function send() {
  const done = await submit(async () => {
    const body = {
      name: form.value.name,
      administrative_unit_id: Number(form.value.administrative_unit_id) || null,
    }
    const answer = await api<{ data: BuildingProject; message: string }>('/building-projects', {
      method: 'POST',
      body,
    })
    createdId.value = answer.data.id
    return answer.message
  })
  if (done && createdId.value) {
    flash.value = message.value
    await navigateTo(`/batiments/projets/${createdId.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/batiments/projets">← Projets</NuxtLink></p>
    <h1>Nouveau projet</h1>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel narrow">
      <MaterialListMetaForm
        v-model="form"
        name-label="Nom du projet"
        :errors="errors"
        :busy="busy"
        submit-label="Créer le projet"
        @submit="send"
      />
    </section>
  </div>
</template>
