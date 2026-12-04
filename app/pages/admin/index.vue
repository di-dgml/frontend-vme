<script setup lang="ts">
import type { DashboardSummary } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Tableau de bord — VME' })
const api = useApi()
const { user } = useAuth()
const summary = ref<DashboardSummary | null>(null)
const error = ref('')

const usersDetail = computed(() => {
  const users = summary.value?.users
  return users
    ? `${users.active} actif(s) · ${users.inactive} inactif(s) · ${users.suspended} suspendu(s)`
    : ''
})

onMounted(async () => {
  try {
    summary.value = (await api<{ data: DashboardSummary }>('/admin/dashboard')).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
})
</script>

<template>
  <div class="stack">
    <h1>Tableau de bord</h1>
    <section v-if="user" class="dashboard-hero">
      <div>
        <p class="hero-eyebrow">Bienvenue, {{ user.first_name }}</p>
        <h2>Une gestion optimisée<br /><span>des matières et bâtiments de l’État</span></h2>
        <p>Recenser · Valoriser · Piloter</p>
      </div>
    </section>
    <div class="actions">
      <NuxtLink to="/admin/statistiques" class="ui-button"
        ><AppIcon name="statistics" />Statistiques avancées</NuxtLink
      ><NuxtLink to="/admin/roles" class="ui-button ui-button-secondary"
        ><AppIcon name="shield" />Rôles & habilitations</NuxtLink
      >
    </div>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <p v-if="!summary && !error" class="ui-muted" role="status">Chargement…</p>
    <template v-if="summary">
      <div class="stat-grid">
        <StatTile
          label="Utilisateurs"
          icon="users"
          :value="summary.users.total"
          :detail="usersDetail"
          to="/admin/utilisateurs"
        />
        <StatTile label="Articles" icon="articles" :value="summary.articles" to="/admin/articles" />
        <StatTile label="Sections" icon="sections" :value="summary.sections" to="/admin/sections" />
        <StatTile
          label="Unités administratives"
          icon="sections"
          :value="summary.units"
          to="/admin/sections"
        />
      </div>
      <h2 class="dashboard-subtitle">Activité de valorisation ({{ summary.activity.year }})</h2>
      <div class="stat-grid">
        <StatTile
          label="Listes de matières en attente"
          icon="materials"
          :value="summary.activity.material_lists_waiting"
        />
        <StatTile
          label="Listes de matières validées"
          icon="check"
          :value="summary.activity.material_lists_validated"
          detail="dans l’année"
          to="/admin/matieres"
        />
        <StatTile
          label="Projets de bâtiments en attente"
          icon="buildings"
          :value="summary.activity.building_projects_waiting"
        />
        <StatTile
          label="Projets de bâtiments validés"
          icon="check"
          :value="summary.activity.building_projects_validated"
          detail="dans l’année"
          to="/admin/batiments"
        />
      </div>
      <div class="dashboard-charts">
        <section class="ui-panel">
          <LineChart
            title="Articles ajoutés (6 derniers mois)"
            unit="article(s)"
            :points="
              summary.articles_by_month.map((month) => ({ label: month.label, value: month.count }))
            "
          />
        </section>
        <section class="ui-panel">
          <BarList
            title="Répartition des utilisateurs"
            unit="compte(s)"
            :items="summary.users_by_role.map((role) => ({ label: role.label, value: role.count }))"
            note="Un compte qui a plusieurs rôles est compté dans chacun."
          />
        </section>
      </div>
    </template>
  </div>
</template>
