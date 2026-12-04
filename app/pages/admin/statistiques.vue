<script setup lang="ts">
import type { BuildingProject, DashboardSummary, MaterialList, Paginated } from '~/types/api'
import type { StatisticRow } from '~/utils/statistics'
import {
  allPages,
  buildingStatistic,
  materialStatistic,
  filterStatistics,
  totalMoney,
  formatMoney,
  statisticsCsv,
  summarizeStatistics,
  money,
} from '~/utils/statistics'
import { formatDateTime } from '~/utils/audit'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Statistiques avancées — VME' })
const api = useApi()
const rows = shallowRef<StatisticRow[]>([])
const summary = ref<DashboardSummary | null>(null)
const busy = ref(false)
const loaded = ref(false)
const error = ref('')
const updated = ref('')
const year = ref(String(new Date().getFullYear()))
const domain = ref('')
const section = ref('')
const unit = ref('')
const q = ref('')
const page = ref(1)
const printing = ref(false)
const grouping = ref('month')
const filters = computed(() => ({
  year: year.value,
  domain: domain.value,
  section: section.value,
  unit: unit.value,
  q: q.value,
}))
const filtered = computed(() => filterStatistics(rows.value, filters.value))
const previous = computed(() =>
  filterStatistics(rows.value, { ...filters.value, year: String(Number(year.value) - 1) }),
)
const aggregates = computed(() => summarizeStatistics(filtered.value))
const amount = computed(() => aggregates.value.amount)
const previousAmount = computed(() => totalMoney(previous.value))
const variation = computed(() =>
  !year.value || previousAmount.value === 0n
    ? null
    : Number(((amount.value - previousAmount.value) * 1000n) / previousAmount.value) / 10,
)
const years = computed(() =>
  [
    ...new Set([
      String(new Date().getFullYear()),
      ...rows.value.map((row) => row.date.slice(0, 4)).filter(Boolean),
    ]),
  ]
    .sort()
    .reverse(),
)
const sections = computed(() => [
  ...new Map(
    rows.value
      .filter((row) => row.sectionId)
      .map((row) => [row.sectionId, { value: row.sectionId, label: row.section }]),
  ).values(),
])
const units = computed(() => [
  ...new Map(
    rows.value
      .filter((row) => row.unitId && (!section.value || row.sectionId === section.value))
      .map((row) => [row.unitId, { value: row.unitId, label: row.unit }]),
  ).values(),
])
const months = [
  'Jan.',
  'Fév.',
  'Mars',
  'Avr.',
  'Mai',
  'Juin',
  'Juil.',
  'Août',
  'Sept.',
  'Oct.',
  'Nov.',
  'Déc.',
]
const timeline = computed(() => {
  if (!year.value)
    return years.value
      .slice()
      .reverse()
      .map((label) => ({
        label,
        value: aggregates.value.years.get(label) ?? 0,
      }))
  if (grouping.value === 'quarter')
    return [1, 2, 3, 4].map((quarter) => ({
      label: `T${quarter}`,
      value: aggregates.value.quarters[quarter - 1] ?? 0,
    }))
  return months.map((label, index) => ({
    label,
    value: aggregates.value.months[index] ?? 0,
  }))
})
const distribution = computed(() => [
  { label: 'Matières', value: aggregates.value.domains.materials },
  { label: 'Bâtiments', value: aggregates.value.domains.buildings },
])
const ranking = computed(() => aggregates.value.ranking)
const sorted = computed(() => [...filtered.value].sort((a, b) => b.date.localeCompare(a.date)))
const displayed = computed(() => sorted.value.slice((page.value - 1) * 10, page.value * 10))
const columns = [
  { key: 'name', label: 'Projet' },
  { key: 'domain', label: 'Domaine' },
  { key: 'unit', label: 'Section / UA' },
  { key: 'date', label: 'Validé le' },
  { key: 'count', label: 'Éléments', numeric: true },
  { key: 'amount', label: 'Valeur (FCFA)', numeric: true },
]

async function load() {
  if (busy.value) return
  busy.value = true
  loaded.value = false
  rows.value = []
  error.value = ''
  try {
    const [materials, buildings, dashboard] = await Promise.all([
      allPages<MaterialList>((page) =>
        api<Paginated<MaterialList>>('/admin/material-lists', { query: { page } }),
      ),
      allPages<BuildingProject>((page) =>
        api<Paginated<BuildingProject>>('/admin/building-projects', { query: { page } }),
      ),
      api<{ data: DashboardSummary }>('/admin/dashboard'),
    ])
    const result = [...materials.map(materialStatistic), ...buildings.map(buildingStatistic)]
    totalMoney(result) // Échouer explicitement plutôt que masquer un montant invalide.
    rows.value = result
    summary.value = dashboard.data
    updated.value = new Date().toISOString()
    loaded.value = true
  } catch (failure) {
    error.value =
      failure instanceof Error ? failure.message : 'Impossible de charger les statistiques.'
  } finally {
    busy.value = false
  }
}
function reset() {
  year.value = String(new Date().getFullYear())
  domain.value = ''
  section.value = ''
  unit.value = ''
  q.value = ''
}
function download() {
  const url = URL.createObjectURL(
    new Blob([statisticsCsv(sorted.value)], { type: 'text/csv;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `vme-statistiques-${year.value || 'toutes-annees'}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function print() {
  printing.value = true
  await nextTick()
  window.print()
  printing.value = false
}
watch(section, () => (unit.value = ''))
watch(filters, () => (page.value = 1))
onMounted(load)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <div>
        <h1>Statistiques avancées</h1>
        <p class="ui-muted">Analyse des valorisations, évolution et répartition du patrimoine.</p>
      </div>
      <div class="actions analytics-controls">
        <UiButton variant="secondary" :busy="busy" @click="load"
          ><AppIcon name="reactivate" />Actualiser</UiButton
        ><UiButton :disabled="!loaded || !filtered.length" @click="download"
          ><AppIcon name="download" />Exporter CSV</UiButton
        ><UiButton variant="secondary" :disabled="!loaded" @click="print"
          ><AppIcon name="printer" />Imprimer</UiButton
        >
      </div>
    </div>
    <nav class="analytics-tabs analytics-controls" aria-label="Domaine statistique">
      <button
        v-for="tab in [
          { value: '', label: 'Vue d’ensemble' },
          { value: 'materials', label: 'Matières' },
          { value: 'buildings', label: 'Bâtiments' },
        ]"
        :key="tab.value"
        class="ui-button"
        :class="{ 'ui-button-secondary': domain !== tab.value }"
        :aria-pressed="domain === tab.value"
        @click="domain = tab.value"
      >
        {{ tab.label }}
      </button>
    </nav>
    <section class="ui-panel stack analytics-controls">
      <div class="filters is-wide">
        <UiSelect
          v-model="year"
          label="Année de validation"
          :options="[
            { value: '', label: 'Toutes les années' },
            ...years.map((value) => ({ value, label: value })),
          ]"
        />
        <UiSelect
          v-model="section"
          label="Section"
          :options="[{ value: '', label: 'Toutes les sections' }, ...sections]"
        />
        <UiSelect
          v-model="unit"
          label="Unité administrative"
          :options="[{ value: '', label: 'Toutes les unités' }, ...units]"
        />
        <UiField v-model="q" label="Rechercher un projet" type="search" :maxlength="150" />
      </div>
      <div class="actions">
        <UiButton variant="secondary" @click="reset">Réinitialiser</UiButton
        ><span v-if="loaded" class="ui-muted" role="status"
          >{{ filtered.length }} projet(s) · mise à jour {{ formatDateTime(updated) }}</span
        >
      </div>
    </section>
    <UiNotice v-if="error" kind="error"
      >{{ error }} <button class="link-button" @click="load">Réessayer</button></UiNotice
    >
    <p v-if="busy" role="status" class="ui-panel">Chargement de l’ensemble des pages…</p>
    <template v-if="loaded">
      <p class="ui-muted">
        Périmètre : projets validés accessibles à l’administration. Les montants sont regroupés
        selon la date de validation ; les brouillons et refus ne sont pas inclus.
      </p>
      <div class="analytics-kpis">
        <section class="ui-panel">
          <p>Valeur totale</p>
          <strong>{{ formatMoney(amount) }}</strong><small
            >{{ year || 'Toutes les années' }} ·
            {{
              domain === 'materials'
                ? 'Matières'
                : domain === 'buildings'
                  ? 'Bâtiments'
                  : 'Tous domaines'
            }}</small
          >
        </section>
        <section class="ui-panel">
          <p>Projets valorisés</p>
          <strong>{{ filtered.length.toLocaleString('fr-FR') }}</strong><small
            >{{ aggregates.unitCount }} unité(s) représentée(s)</small
          >
        </section>
        <section class="ui-panel">
          <p>Évolution de la valeur / année précédente</p>
          <strong>{{
            variation === null
              ? '—'
              : `${variation > 0 ? '+' : ''}${variation.toLocaleString('fr-FR')} %`
          }}</strong><small>{{
            !year
              ? 'Sélectionnez une année pour comparer'
              : previousAmount === 0n
                ? 'Aucune base comparable sur l’année précédente'
                : `Base ${Number(year) - 1} : ${formatMoney(previousAmount)}`
          }}</small>
        </section>
      </div>
      <UiNotice v-if="!filtered.length" kind="info"
        >Aucune valorisation ne correspond aux filtres sélectionnés.</UiNotice
      >
      <div v-else class="dashboard-charts">
        <section class="ui-panel stack">
          <UiSelect
            v-model="grouping"
            label="Regrouper l’évolution"
            :options="[
              { value: 'month', label: 'Par mois' },
              { value: 'quarter', label: 'Par trimestre' },
            ]"
          /><LineChart title="Évolution des projets validés" unit="projet(s)" :points="timeline" />
        </section>
        <section class="ui-panel">
          <BarList title="Répartition par domaine" unit="projet(s)" :items="distribution" />
        </section>
      </div>
      <section v-if="ranking.length" class="ui-panel stack">
        <h2>Top 10 des unités par valeur</h2>
        <div
          class="table-wrap"
          tabindex="0"
          role="region"
          aria-label="Classement des unités, défilement horizontal"
        >
          <table class="table">
            <caption class="visually-hidden">
              Classement des unités par valeur totale
            </caption>
            <thead>
              <tr>
                <th scope="col">Rang</th>
                <th scope="col">Unité · Section</th>
                <th scope="col" class="numeric">Projets</th>
                <th scope="col" class="numeric">Valeur totale</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in ranking" :key="row.label">
                <td>{{ index + 1 }}</td>
                <td>{{ row.label }}</td>
                <td class="numeric">{{ row.count }}</td>
                <td class="numeric">{{ formatMoney(row.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="ui-panel stack">
        <h2>Détail des valorisations</h2>
        <UiTable
          caption="Projets inclus dans la synthèse"
          :columns="columns"
          :rows="printing ? sorted : displayed"
          empty="Aucun projet pour ces filtres"
          ><template #name="{ row }"
            ><NuxtLink :to="row.to">{{ row.name }}</NuxtLink></template
          ><template #domain="{ row }"
            ><UiBadge>{{
              row.domain === 'materials' ? 'Matières' : 'Bâtiments'
            }}</UiBadge></template
          ><template #unit="{ row }">{{ row.section }} / {{ row.unit }}</template
          ><template #date="{ row }">{{
            row.date ? formatDateTime(row.date) : 'Non renseignée'
          }}</template
          ><template #count="{ row }">{{ row.count }}</template
          ><template #amount="{ row }">{{ formatMoney(money(row.amount)) }}</template></UiTable
        ><UiPagination
          :page="page"
          :last-page="Math.max(1, Math.ceil(filtered.length / 10))"
          :total="filtered.length"
          @change="page = $event"
        />
      </section>
      <section v-if="summary" class="ui-panel stack">
        <h2>À traiter · situation actuelle</h2>
        <p class="ui-muted">Ces indicateurs globaux ne dépendent pas des filtres de la synthèse.</p>
        <div class="actions">
          <UiBadge kind="warning"
            >{{ summary.activity.material_lists_waiting }} liste(s) de matières en attente</UiBadge
          ><UiBadge kind="warning"
            >{{ summary.activity.building_projects_waiting }} projet(s) de bâtiments en
            attente</UiBadge
          >
        </div>
      </section>
    </template>
  </div>
</template>
