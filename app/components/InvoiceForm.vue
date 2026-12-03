<script setup lang="ts">
import type { Contract } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { PERIODS, invoiceYears } from '~/utils/leases'

/**
 * Facture de bail : contrat (recherche par référence ou bailleur), année, période, numéro, date, montant.
 * Le serveur refuse une deuxième facture pour le même contrat, la même année et la même période.
 */
const props = defineProps<{
  errors: Record<string, string>
  busy: boolean
  submitLabel: string
  contractLabel?: string
}>()
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<{
  contract_id: string
  year: string
  period: string
  number: string
  invoice_date: string
  amount: string
}>({ required: true })
const api = useApi()
const search = ref('')
const options = ref<Contract[]>([])
const searchError = ref('')
const ids = { date: useId(), amount: useId(), contract: useId() }
let timer: ReturnType<typeof setTimeout> | undefined

const choices = computed(() => {
  const list = options.value.map((contract) => ({
    value: String(contract.id),
    label: `${contract.reference} — ${contract.lessor}`,
  }))
  if (model.value.contract_id && !list.some((item) => item.value === model.value.contract_id)) {
    list.unshift({ value: model.value.contract_id, label: props.contractLabel ?? 'Contrat actuel' })
  }
  return [{ value: '', label: 'Choisir un contrat…' }, ...list]
})

async function loadContracts() {
  searchError.value = ''
  try {
    options.value = (
      await api<{ data: Contract[] }>('/admin/contracts/options', {
        query: { q: search.value.trim() || undefined },
      })
    ).data
  } catch (failure) {
    searchError.value = (failure as ApiError).message
  }
}

watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(loadContracts, 300)
})
onMounted(loadContracts)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <fieldset class="stack">
      <legend class="field-label">Contrat<span class="ui-muted"> (obligatoire)</span></legend>
      <UiField
        v-model="search"
        label="Rechercher un contrat (référence ou bailleur)"
        type="search"
        :maxlength="100"
        :error="searchError"
      />
      <UiSelect v-model="model.contract_id" label="Contrat" hide-label :options="choices" />
      <p v-if="errors.contract_id" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ errors.contract_id }}
      </p>
    </fieldset>
    <div class="form-grid">
      <div class="field">
        <UiSelect
          v-model="model.year"
          label="Année"
          :options="invoiceYears().map((value) => ({ value, label: value }))"
        />
        <p v-if="errors.year" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.year }}
        </p>
      </div>
      <div class="field">
        <UiSelect
          v-model="model.period"
          label="Période"
          :options="PERIODS.map((value) => ({ value, label: value }))"
        />
        <p v-if="errors.period" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.period }}
        </p>
      </div>
    </div>
    <UiField
      v-model="model.number"
      label="Numéro de facture"
      required
      hint="Lettres, chiffres, tirets et barres obliques."
      :error="errors.number"
    />
    <div class="form-grid">
      <div class="field">
        <label class="field-label" :for="ids.date">
          Date de la facture<span class="ui-muted"> (obligatoire)</span>
        </label>
        <input
          :id="ids.date"
          v-model="model.invoice_date"
          class="ui-input"
          type="date"
          required
          :aria-invalid="errors.invoice_date ? 'true' : undefined"
        />
        <p v-if="errors.invoice_date" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.invoice_date }}
        </p>
      </div>
      <div class="field">
        <label class="field-label" :for="ids.amount">
          Montant (F CFA)<span class="ui-muted"> (obligatoire)</span>
        </label>
        <input
          :id="ids.amount"
          v-model="model.amount"
          class="ui-input numeric"
          type="text"
          inputmode="numeric"
          maxlength="20"
          required
          :aria-invalid="errors.amount ? 'true' : undefined"
        />
        <p v-if="errors.amount" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.amount }}
        </p>
      </div>
    </div>
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
