<script setup lang="ts">
import type { Building } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatPrice } from '~/utils/articles'
import { formatArea, formatRate } from '~/utils/buildings'
import { formatAmount } from '~/utils/materials'

/** « Détails du bâtiment » (ancien show-detailed) : informations générales, valeurs et corps d’état. */
const props = defineProps<{ id: string; apiBase: string; projectBase: string }>()
const api = useApi()
const building = ref<Building | null>(null)
const error = ref('')
const whole = (value: string) => formatAmount(value.split('.')[0])

onMounted(async () => {
  try {
    building.value = (await api<{ data: Building }>(`${props.apiBase}/${props.id}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
})
</script>

<template>
  <div class="stack">
    <p v-if="building">
      <NuxtLink :to="`${projectBase}/${building.building_project_id}`">← Retour au projet</NuxtLink>
    </p>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <template v-if="building">
      <h1>
        Détails du bâtiment : <em>{{ building.title }}</em>
      </h1>
      <section class="ui-panel stack">
        <h2>Informations générales</h2>
        <dl class="details">
          <div>
            <dt>Projet</dt>
            <dd>{{ building.project?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Section</dt>
            <dd>{{ building.unit?.section?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Unité administrative</dt>
            <dd>{{ building.unit?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Année de construction</dt>
            <dd>{{ building.construction_year }}</dd>
          </div>
          <div>
            <dt>Année d'évaluation</dt>
            <dd>{{ building.evaluation_year }}</dd>
          </div>
          <div>
            <dt>Âge du bâtiment</dt>
            <dd>{{ building.age }} ans</dd>
          </div>
          <div>
            <dt>Surface du bâtiment</dt>
            <dd>{{ formatArea(building.area) }}</dd>
          </div>
          <div>
            <dt>Mode</dt>
            <dd>{{ building.mode_label }}</dd>
          </div>
          <div v-if="building.numerator">
            <dt>Numérateur / dénominateur</dt>
            <dd>{{ building.numerator }} / {{ building.denominator }}</dd>
          </div>
          <div>
            <dt>Coût surfacique total</dt>
            <dd>{{ whole(building.surface_cost) }}</dd>
          </div>
          <div>
            <dt>Coefficient de vétusté</dt>
            <dd>{{ formatRate(building.depreciation_rate) }}</dd>
          </div>
          <div>
            <dt>Vétusté</dt>
            <dd>{{ formatAmount(building.depreciation_value) }}</dd>
          </div>
          <div>
            <dt>Valeur à neuf</dt>
            <dd>{{ formatAmount(building.new_value) }}</dd>
          </div>
          <div>
            <dt>Valeur intrinsèque</dt>
            <dd>
              <strong>{{ formatAmount(building.intrinsic_value) }}</strong>
            </dd>
          </div>
        </dl>
      </section>
      <section v-if="building.mode === 'historical'" class="ui-panel stack">
        <h2>Bâtiment de référence</h2>
        <p v-if="building.reference">
          {{ building.reference.code ?? '—' }} — {{ building.reference.description ?? '—' }} ({{
            building.reference.year ?? '—'
          }}) : <strong>{{ formatPrice(building.reference.unit_price) }}</strong> le m² (prix retenu
          au calcul).
        </p>
      </section>
      <section v-else class="ui-panel stack">
        <h2>Corps d'état</h2>
        <p v-if="!building.trades?.length" class="ui-muted">Aucun corps d'état associé.</p>
        <UiTable
          v-else
          caption="Corps d'état du bâtiment"
          :columns="[
            { key: 'title', label: 'Nom' },
            { key: 'surface', label: 'Coût surfacique (FCFA/m²)', numeric: true },
            { key: 'cost', label: 'Coût (FCFA)', numeric: true },
          ]"
          :rows="building.trades.map((trade, index) => ({ id: index, ...trade }))"
        >
          <template #title="{ row }">{{ row.title }}</template>
          <template #surface="{ row }">{{ whole(row.surface_cost) }}</template>
          <template #cost="{ row }">{{ formatAmount(row.cost) }}</template>
        </UiTable>
      </section>
    </template>
  </div>
</template>
