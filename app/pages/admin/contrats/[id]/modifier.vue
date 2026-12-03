<script setup lang="ts">
import type { Contract } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Modifier le contrat — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const loaded = ref(false)
const loadError = ref('')
const form = ref({ reference: '', last_name: '', first_name: '', object: '', effective_date: '' })
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    const contract = (await api<{ data: Contract }>(`/admin/contracts/${id.value}`)).data
    form.value = {
      reference: contract.reference,
      last_name: contract.last_name,
      first_name: contract.first_name,
      object: contract.object ?? '',
      effective_date: contract.effective_date,
    }
    loaded.value = true
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const path = `/admin/contracts/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body: { ...form.value } }))
      .message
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
    <h1>Modifier le contrat</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="loaded" class="ui-panel narrow">
      <ContractForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Enregistrer les modifications"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/contrats" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </ContractForm>
    </section>
  </div>
</template>
