<script setup lang="ts">
import type { AdminUser, Paginated, Role } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import type { UserAction } from '~/composables/useUserActions'
import { STATUS_OPTIONS, displayName, statusKind } from '~/utils/users'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Utilisateurs — VME' })
const api = useApi()
const route = useRoute()
const { busy: acting, message: actionMessage, failed: actionFailed, run } = useUserActions()
const { take } = useFlash()
const q = ref('')
const status = ref('')
const role = ref(typeof route.query.role === 'string' ? route.query.role : '')
const sort = ref('created_asc')
const perPage = ref('10')
const roles = ref<Role[]>([])
const rows = ref<AdminUser[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 10, total: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')
const columns = [
  { key: 'name', label: 'Utilisateur' },
  { key: 'email', label: 'Adresse e-mail' },
  { key: 'gender', label: 'Sexe' },
  { key: 'roles', label: 'Rôles' },
  { key: 'status', label: 'Statut' },
  { key: 'actions', label: 'Actions' },
]

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<AdminUser>>('/admin/users', {
      query: {
        q: q.value.trim() || undefined,
        status: status.value || undefined,
        role: role.value || undefined,
        sort: sort.value,
        per_page: perPage.value,
        page,
      },
    })
    rows.value = answer.data
    meta.value = answer.meta
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
  // Après une suppression, la dernière page peut être vide.
  if (!error.value && !rows.value.length && page > meta.value.last_page) {
    await load(meta.value.last_page)
  }
}

async function act(action: UserAction, user: AdminUser) {
  notice.value = ''
  if (await run(action, user)) notice.value = actionMessage.value
  await load()
}

onMounted(async () => {
  notice.value = take()
  await load(1)
  try {
    roles.value = (await api<{ data: Role[] }>('/admin/roles')).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
})
watch([status, role, sort, perPage], () => load(1))
useLiveSearch(q, () => load(1), busy)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Utilisateurs</h1>
      <NuxtLink to="/admin/utilisateurs/nouveau" class="ui-button">
        <AppIcon name="plus" />Nouvel utilisateur
      </NuxtLink>
    </div>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="actionFailed" kind="error">{{ actionMessage }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form
        class="filters is-wide aligned-filters user-filters"
        role="search"
        @submit.prevent="load(1)"
      >
        <UiField
          v-model="q"
          label="Rechercher un utilisateur"
          type="search"
          :maxlength="150"
          hint="Nom, prénom ou adresse e-mail"
        />
        <UiSelect
          v-model="status"
          label="Statut"
          :options="[{ value: '', label: 'Tous' }, ...STATUS_OPTIONS]"
        />
        <UiSelect
          v-model="role"
          label="Rôle"
          :options="[
            { value: '', label: 'Tous' },
            ...roles.map((item) => ({ value: item.name, label: item.label })),
          ]"
        />
        <UiSelect
          v-model="sort"
          label="Tri"
          :options="[
            { value: 'created_asc', label: 'Création (plus anciens)' },
            { value: 'created_desc', label: 'Création (plus récents)' },
            { value: 'name_asc', label: 'Nom (A → Z)' },
            { value: 'name_desc', label: 'Nom (Z → A)' },
          ]"
        />
        <UiSelect
          v-model="perPage"
          label="Par page"
          :options="['10', '25', '50'].map((value) => ({ value, label: value }))"
        />
        <div class="filter-submit"><UiButton type="submit" :busy="busy">Rechercher</UiButton></div>
      </form>
      <UiTable
        caption="Liste des utilisateurs"
        :columns="columns"
        :rows="rows"
        :busy="busy"
        empty="Aucun utilisateur trouvé"
      >
        <template #name="{ row }">
          <NuxtLink :to="`/admin/utilisateurs/${row.id}`">{{ displayName(row) }}</NuxtLink>
        </template>
        <template #email="{ row }">{{ row.email }}</template>
        <template #gender="{ row }">{{ row.gender }}</template>
        <template #roles="{ row }"
          ><div class="role-summary">
            <UiBadge v-for="item in row.roles" :key="item.name">{{ item.label }}</UiBadge>
          </div></template
        >
        <template #status="{ row }">
          <UiBadge :kind="statusKind(row.status)">{{ row.status_label }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <UiBadge v-if="row.is_self">Vous-même</UiBadge>
          <div v-else class="row-actions">
            <NuxtLink
              :to="`/admin/utilisateurs/${row.id}`"
              class="icon-button"
              :aria-label="`Voir ${displayName(row)}`"
              :title="`Voir ${displayName(row)}`"
            >
              <AppIcon name="eye" />
            </NuxtLink>
            <NuxtLink
              v-if="row.can.update"
              :to="`/admin/utilisateurs/${row.id}/modifier`"
              class="icon-button"
              :aria-label="`Modifier ${displayName(row)}`"
              :title="`Modifier ${displayName(row)}`"
            >
              <AppIcon name="edit" />
            </NuxtLink>
            <button
              v-if="row.status !== 'suspended' && row.can.suspend"
              type="button"
              class="icon-button"
              :disabled="acting"
              :aria-label="`Suspendre ${displayName(row)}`"
              :title="`Suspendre ${displayName(row)}`"
              @click="act('suspend', row)"
            >
              <AppIcon name="ban" />
            </button>
            <button
              v-if="row.status === 'suspended' && row.can.reactivate"
              type="button"
              class="icon-button"
              :disabled="acting"
              :aria-label="`Réactiver ${displayName(row)}`"
              :title="`Réactiver ${displayName(row)}`"
              @click="act('reactivate', row)"
            >
              <AppIcon name="reactivate" />
            </button>
            <button
              v-if="row.can.delete"
              type="button"
              class="icon-button is-danger"
              :disabled="acting"
              :aria-label="`Supprimer ${displayName(row)}`"
              :title="`Supprimer ${displayName(row)}`"
              @click="act('delete', row)"
            >
              <AppIcon name="trash" />
            </button>
          </div>
        </template>
      </UiTable>
      <UiPagination
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="busy"
        @change="load"
      />
    </section>
  </div>
</template>
