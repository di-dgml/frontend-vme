<script setup lang="ts">
import type { Contract } from '~/types/api'
import { today } from '~/utils/leases'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Créer un contrat — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const form = ref({
  reference: '',
  last_name: '',
  first_name: '',
  object: '',
  effective_date: today(),
})

async function send() {
  const done = await submit(async () => {
    const answer = await api<{ data: Contract; message: string }>('/admin/contracts', {
      method: 'POST',
      body: { ...form.value },
    })
    return answer.message
  })
  if (done) {
    flash.value = message.value
    await navigateTo('/admin/contrats')
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/contrats">← Retour à la liste</NuxtLink></p>
    <h1>Créer un contrat</h1>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel narrow">
      <ContractForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Créer le contrat"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/contrats" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </ContractForm>
    </section>
  </div>
</template>
