<script setup lang="ts">
import type { Role, Permission } from '~/types/api'
import { ROLE_GUIDE, PERMISSION_LABELS } from '~/utils/roles'
definePageMeta({ permission: 'administrer' })
useHead({ title: 'Rôles & habilitations — VME' })
const api = useApi()
const roles = ref<Role[]>([])
const busy = ref(true)
const error = ref('')
const q = ref('')
const visible = computed(() =>
  roles.value.filter((role) =>
    `${role.label} ${ROLE_GUIDE[role.name]?.description}`
      .toLocaleLowerCase('fr-FR')
      .includes(q.value.trim().toLocaleLowerCase('fr-FR')),
  ),
)
const permissions = Object.entries(PERMISSION_LABELS) as [Permission, string][]
async function load() {
  busy.value = true
  error.value = ''
  try {
    roles.value = (await api<{ data: Role[] }>('/admin/roles')).data
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : 'Impossible de charger les rôles.'
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
<template>
  <div class="stack">
    <div class="page-head">
      <div>
        <h1>Rôles & habilitations</h1>
        <p class="ui-muted">Comprendre les responsabilités et attribuer les bons accès.</p>
      </div>
      <NuxtLink to="/admin/utilisateurs" class="ui-button"
        ><AppIcon name="users" />Gérer les utilisateurs</NuxtLink
      >
    </div>
    <UiNotice v-if="error" kind="error"
      >{{ error }} <button class="link-button" @click="load">Réessayer</button></UiNotice
    >
    <p v-if="busy" role="status">Chargement des rôles…</p>
    <section class="ui-panel stack">
      <UiField v-model="q" label="Rechercher un rôle" type="search" :maxlength="150" />
      <p class="ui-muted">{{ visible.length }} rôle(s) disponible(s)</p>
      <div class="role-grid">
        <article v-for="role in visible" :key="role.name" class="role-option">
          <AppIcon name="shield" />
          <div class="stack">
            <h2>{{ role.label }}</h2>
            <p class="ui-muted">{{ ROLE_GUIDE[role.name]?.description }}</p>
            <NuxtLink :to="{ path: '/admin/utilisateurs', query: { role: role.name } }"
              >Voir les utilisateurs de ce rôle →</NuxtLink
            >
          </div>
        </article>
      </div>
      <p v-if="!busy && !visible.length">Aucun rôle trouvé.</p>
    </section>
    <section class="ui-panel stack">
      <h2>Matrice des responsabilités</h2>
      <p class="ui-muted">
        Référentiel des rôles VME. L’API contrôle les droits effectifs à chaque action.
      </p>
      <div
        class="table-wrap"
        tabindex="0"
        role="region"
        aria-label="Matrice des rôles, défilement horizontal"
      >
        <table class="table">
          <caption class="visually-hidden">
            Permissions attendues pour chaque rôle
          </caption>
          <thead>
            <tr>
              <th scope="col">Habilitation</th>
              <th v-for="role in roles" :key="role.name" scope="col">{{ role.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="[permission, label] in permissions" :key="permission">
              <th scope="row">{{ label }}</th>
              <td v-for="role in roles" :key="role.name">
                <UiBadge
                  :kind="
                    ROLE_GUIDE[role.name]?.permissions.includes(permission) ? 'success' : 'neutral'
                  "
                  >{{
                    ROLE_GUIDE[role.name]?.permissions.includes(permission) ? 'Autorisé' : '—'
                  }}</UiBadge
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <UiNotice kind="info"
      >Les rôles sont attribués depuis la fiche utilisateur. Le changement de rôle actif reste
      limité aux rôles déjà attribués au compte.</UiNotice
    >
  </div>
</template>
