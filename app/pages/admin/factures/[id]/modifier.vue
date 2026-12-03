<script setup lang="ts">
import type { Invoice } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer', feature: 'leases' })
useHead({ title: 'Modifier la facture — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const loaded = ref(false)
const loadError = ref('')
const contractLabel = ref('')
const form = ref({
  contract_id: '',
  year: '',
  period: '',
  number: '',
  invoice_date: '',
  amount: '',
})
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    const invoice = (await api<{ data: Invoice }>(`/admin/invoices/${id.value}`)).data
    if (invoice.validated) {
      loadError.value = 'Cette facture est validée : elle ne peut plus être modifiée.'
      return
    }
    form.value = {
      contract_id: String(invoice.contract_id),
      year: String(invoice.year),
      period: invoice.period,
      number: invoice.number,
      invoice_date: invoice.invoice_date,
      amount: invoice.amount,
    }
    contractLabel.value = invoice.contract
      ? `${invoice.contract.reference} — ${invoice.contract.lessor}`
      : ''
    loaded.value = true
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const path = `/admin/invoices/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body: { ...form.value } }))
      .message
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
    <h1>Modifier la facture</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="loaded" class="ui-panel narrow">
      <InvoiceForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        :contract-label="contractLabel"
        submit-label="Enregistrer les modifications"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/factures" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </InvoiceForm>
    </section>
  </div>
</template>
