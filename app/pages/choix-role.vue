<script setup lang="ts">
import type { RoleName } from '~/types/api'
import { ROLE_GUIDE } from '~/utils/roles'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Choix du rôle — VME' })
const { user, selectRole, home, logout } = useAuth()
const { busy, message, failed, errors, submit } = useForm()

async function choose(role: RoleName) {
  const done = await submit(async () => {
    await selectRole(role)
    return undefined
  })
  if (done) await navigateTo(home())
}
</script>

<template>
  <div>
    <h1>Sélection du rôle</h1>
    <p class="ui-muted">Sélectionnez le rôle avec lequel vous souhaitez vous connecter.</p>
    <UiNotice v-if="failed" kind="error">{{ errors.role ?? message }}</UiNotice>
    <div class="stack">
      <UiButton
        v-for="role in user?.roles ?? []"
        :key="role.name"
        variant="secondary"
        :busy="busy"
        @click="choose(role.name)"
      >
        {{ role.label }}
        <span v-if="role.name === user?.active_role"> · Actif</span>
      </UiButton>
      <p v-if="user?.active_role" class="ui-muted">
        {{ ROLE_GUIDE[user.active_role]?.description }}
      </p>
    </div>
    <p><button type="button" class="link-button" @click="logout">Déconnexion</button></p>
  </div>
</template>
