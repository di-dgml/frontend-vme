<script setup lang="ts">
import type { BuildingProject, MaterialList, Paginated } from '~/types/api'
import { formatDateTime } from '~/utils/audit'
import { listStatusKind } from '~/utils/materials'

useHead({ title: 'Mon tableau de bord — VME' })
const { user, can } = useAuth()
if (can('administrer')) await navigateTo('/admin', { replace: true })
else if (!can('saisir_matiere') && !can('saisir_batiment'))
  throw createError({ statusCode: 403, message: 'Aucun domaine de valorisation autorisé.' })

const api = useApi()
const buildings = computed(() => can('saisir_batiment'))
const validator = computed(() => can(buildings.value ? 'valider_batiment' : 'valider_matiere'))
const base = computed(() => (buildings.value ? '/batiments/projets' : '/matieres/projets'))
const role = computed(
  () => user.value?.roles.find((role) => role.name === user.value?.active_role)?.label,
)
type Project = MaterialList | BuildingProject
const overview = shallowRef<{
  drafts: number
  waiting: number
  validated: number
  unread: number
  recent: Project[]
} | null>(null)
const busy = ref(false)
const error = ref('')
const columns = [
  { key: 'name', label: 'Projet' },
  { key: 'status', label: 'Statut' },
  { key: 'date', label: 'Créé le' },
  { key: 'actions', label: 'Actions' },
]
const projectLink = (id: number) =>
  buildings.value ? `/batiments/projets/${id}` : `/matieres/${id}`
async function load() {
  if (busy.value || can('administrer')) return
  busy.value = true
  error.value = ''
  overview.value = null
  const endpoint = buildings.value ? '/building-projects' : '/material-lists'
  try {
    const [drafts, waiting, validated, notifications] = await Promise.all([
      api<Paginated<Project>>(endpoint, { query: { statut: 'not_validated' } }),
      api<Paginated<Project>>(endpoint, { query: { statut: 'in_waiting' } }),
      api<Paginated<Project>>(`${endpoint}/valued`),
      api<{ unread: number }>('/notifications/unread-count'),
    ])
    overview.value = {
      drafts: drafts.meta.total,
      waiting: waiting.meta.total,
      validated: validated.meta.total,
      unread: notifications.unread,
      recent: (validator.value ? waiting.data : drafts.data).slice(0, 5),
    }
  } catch (failure) {
    error.value =
      failure instanceof Error ? failure.message : 'Impossible de charger le tableau de bord.'
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Mon tableau de bord</h1>
      <UiButton variant="secondary" :busy="busy" @click="load"
        ><AppIcon name="reactivate" />Actualiser</UiButton
      >
    </div>
    <section class="dashboard-hero">
      <div>
        <p class="hero-eyebrow">Bienvenue, {{ user?.first_name }} {{ user?.last_name }}</p>
        <h2>{{ buildings ? 'Valorisation des bâtiments' : 'Valorisation des matières' }}</h2>
        <p>{{ role }}</p>
      </div>
    </section>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <p v-if="busy" role="status" class="ui-muted">Chargement du tableau de bord…</p>
    <template v-if="overview">
      <div class="stat-grid">
        <StatTile
          label="Mes projets à compléter"
          icon="edit"
          :value="overview.drafts"
          detail="Brouillons et projets retournés"
          :to="base"
        />
        <StatTile
          :label="validator ? 'Projets à valider' : 'En attente de validation'"
          icon="materials"
          :value="overview.waiting"
          :detail="
            validator ? 'File de validation de votre domaine' : 'Projets accessibles en attente'
          "
          :to="`${base}?statut=in_waiting`"
        />
        <StatTile
          label="Mes projets validés"
          icon="check"
          :value="overview.validated"
          :to="buildings ? '/batiments/valorises' : '/matieres/valorisees'"
        />
        <StatTile
          label="Notifications non lues"
          icon="bell"
          :value="overview.unread"
          to="/notifications"
        />
      </div>
      <div class="actions">
        <NuxtLink
          :to="buildings ? '/batiments/projets/nouveau' : '/matieres/valorisation'"
          class="ui-button"
          ><AppIcon name="plus" />Nouveau projet</NuxtLink
        >
        <NuxtLink
          :to="validator ? `${base}?statut=in_waiting` : base"
          class="ui-button ui-button-secondary"
          ><AppIcon name="materials" />{{
            validator ? 'Ouvrir les validations' : 'Reprendre mes projets'
          }}</NuxtLink
        >
      </div>
      <section class="ui-panel stack">
        <h2>
          {{
            validator
              ? 'Derniers projets en attente de validation'
              : 'Mes derniers projets à compléter'
          }}
        </h2>
        <UiTable
          :caption="validator ? 'Projets à valider' : 'Mes projets à compléter'"
          :columns="columns"
          :rows="overview.recent"
          empty="Aucun projet à traiter."
        >
          <template #name="{ row }"
            ><NuxtLink :to="projectLink(row.id)">{{ row.name }}</NuxtLink></template
          >
          <template #status="{ row }"
            ><UiBadge :kind="listStatusKind(row.status)">{{ row.status_label }}</UiBadge></template
          >
          <template #date="{ row }">{{ formatDateTime(row.created_at) }}</template>
          <template #actions="{ row }"
            ><RowAction
              icon="eye"
              :label="`Ouvrir le projet ${row.name}`"
              :to="projectLink(row.id)"
          /></template>
        </UiTable>
      </section>
    </template>
  </div>
</template>
