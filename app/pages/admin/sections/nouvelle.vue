<script setup lang="ts">
import type { Section } from '~/types/api'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Créer une section — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const form = ref({ sigle: '', name: '' })

async function send() {
  const done = await submit(async () => {
    const body = { ...form.value }
    const answer = await api<{ data: Section; message: string }>('/admin/sections', {
      method: 'POST',
      body,
    })
    return answer.message
  })
  if (done) {
    flash.value = message.value
    await navigateTo('/admin/sections')
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/sections">← Retour à la liste</NuxtLink></p>
    <h1>Créer une section</h1>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel narrow">
      <SectionForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Créer la section"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/sections" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </SectionForm>
    </section>
  </div>
</template>
