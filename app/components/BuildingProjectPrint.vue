<script setup lang="ts">
import type { BuildingProject } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatAmount } from '~/utils/materials'

/**
 * Récapitulatif imprimable d’un projet de bâtiments (ancien buildings/print) : n° VME figé à la validation,
 * total arrêté, commission avec emplacements de signature.
 */
const props = defineProps<{ id: string; apiBase: string; backTo: string }>()
const api = useApi()
const project = ref<BuildingProject | null>(null)
const loading = ref(true)
const error = ref('')
const today = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Porto-Novo' }).format(new Date())
const shortDate = (value: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    timeZone: 'Africa/Porto-Novo',
  }).format(new Date(value))
const plain = (value: string) => formatAmount(value).replace(' F CFA', '')
const area = (value: string) =>
  Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const printPage = () => window.print()

onMounted(async () => {
  try {
    project.value = (await api<{ data: BuildingProject }>(`${props.apiBase}/${props.id}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="print-page">
    <div class="no-print actions print-toolbar">
      <UiButton :disabled="loading || !project" @click="printPage">
        <AppIcon name="printer" />Imprimer
      </UiButton>
      <NuxtLink :to="backTo" class="ui-button ui-button-secondary">Retour</NuxtLink>
    </div>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <p v-if="loading" class="ui-muted" role="status">Préparation de l’impression…</p>
    <article v-if="project && !loading">
      <img
        class="print-logo"
        src="/images/vme-logo.png"
        width="1024"
        height="1024"
        alt="VME — Plateforme nationale de valorisation des matières et bâtiments de l’État"
      />
      <h1 class="print-title">
        RECAPITULATIF DE L'ESTIMATION DE LA VALEUR INTRINSEQUE DU PROJET
        {{ project.name.toLocaleUpperCase('fr-FR') }}
      </h1>
      <div class="print-info">
        <div>
          <div><strong>Nombre de bâtiments :</strong> {{ project.buildings_count }}</div>
          <div><strong>Date de création :</strong> {{ shortDate(project.created_at) }}</div>
          <div v-if="project.unit?.section">
            <strong>Section :</strong> {{ project.unit.section.name }} ({{
              project.unit.section.sigle
            }})
          </div>
          <div v-if="project.unit">
            <strong>Unité administrative :</strong> {{ project.unit.name }} ({{
              project.unit.sigle
            }})
          </div>
        </div>
        <div class="print-number">
          <strong>VME N°</strong>
          {{
            project.status === 'validated' && project.reference_number
              ? project.reference_number
              : '-------------------------------------------'
          }}
        </div>
      </div>
      <div
        class="print-table-scroll"
        tabindex="0"
        role="region"
        aria-label="Bâtiments valorisés, défilement horizontal"
      >
        <table class="print-table">
          <thead>
            <tr>
              <th>Intitulé</th>
              <th>Année cons.</th>
              <th>Année éval.</th>
              <th>Âge</th>
              <th>Surface (m²)</th>
              <th>Valeur à neuf (FCFA)</th>
              <th>Coeff. de vétusté</th>
              <th>Vétusté (FCFA)</th>
              <th>Valeur intrinsèque (FCFA)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="building in project.buildings ?? []" :key="building.id">
              <td>{{ building.title }}</td>
              <td class="center">{{ building.construction_year }}</td>
              <td class="center">{{ building.evaluation_year }}</td>
              <td class="center">{{ building.age }}</td>
              <td class="numeric">{{ area(building.area) }}</td>
              <td class="numeric">{{ plain(building.new_value) }}</td>
              <td class="numeric">{{ building.depreciation_rate.replace('.', ',') }}</td>
              <td class="numeric">{{ plain(building.depreciation_value) }}</td>
              <td class="numeric">{{ plain(building.intrinsic_value) }}</td>
            </tr>
            <tr v-if="!project.buildings?.length">
              <td colspan="9" class="center">Aucun bâtiment pour l'instant.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="print-total">
        Arrêté la valeur intrinsèque des bâtiments ci-dessus à la somme de
        <strong>{{ plain(project.total_intrinsic_value) }} FCFA</strong>
      </p>
      <p>
        Editer le <strong>{{ today }}</strong>
      </p>
      <section class="print-signatures">
        <h2>La commission d'évaluation</h2>
        <div class="print-members">
          <div v-for="(member, index) in project.committee ?? []" :key="index" class="print-member">
            <div>{{ member.last_name }} {{ member.first_names }} ({{ member.title }})</div>
            <div class="print-signature-line" />
          </div>
        </div>
      </section>
    </article>
  </div>
</template>
