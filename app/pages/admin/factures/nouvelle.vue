<script setup lang="ts">
import type { Invoice } from '~/types/api'
import { today } from '~/utils/leases'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Enregistrer une facture — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const form = ref({
  contract_id: '',
  year: today().slice(0, 4),
  period: 'T1',
  number: '',
  invoice_date: today(),
  amount: '',
})

async function send() {
  const done = await submit(async () => {
    const answer = await api<{ data: Invoice; message: string }>('/admin/invoices', {
      method: 'POST',
      body: { ...form.value },
    })
    return answer.message
  })
  if (done) {
    flash.value = message.value
    await navigateTo('/admin/factures')
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/factures">← Retour à la liste</NuxtLink></p>
    <h1>Enregistrer une facture</h1>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel narrow">
      <InvoiceForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Enregistrer la facture"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/factures" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </InvoiceForm>
    </section>
  </div>
</template>
