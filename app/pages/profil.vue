<script setup lang="ts">
import type { CurrentUser } from '~/types/api'
import { GENDERS } from '~/utils/users'
import { effectivePermissions, PERMISSION_LABELS } from '~/utils/roles'

useHead({ title: 'Mon profil — VME' })
const api = useApi()
const { user, logout } = useAuth()
const { busy, message, failed, errors, submit } = useForm()
const editing = ref(false)
const leaving = ref(false)
const form = reactive({
  last_name: '',
  first_name: '',
  email: '',
  gender: '',
  current_password: '',
})
const changesEmail = computed(
  () => !!user.value && form.email.trim().toLowerCase() !== user.value.email.toLowerCase(),
)

function edit() {
  if (!user.value) return
  Object.assign(form, {
    last_name: user.value.last_name,
    first_name: user.value.first_name,
    email: user.value.email,
    gender: user.value.gender,
    current_password: '',
  })
  message.value = ''
  errors.value = {}
  editing.value = true
}

async function send() {
  const done = await submit(async () => {
    const body: Record<string, unknown> = { ...form }
    if (!changesEmail.value) delete body.current_password
    const answer = await api<{ data: CurrentUser; message: string }>('/me', { method: 'PUT', body })
    user.value = answer.data
    return answer.message
  })
  form.current_password = ''
  if (done) editing.value = false
}

async function leave() {
  if (leaving.value) return
  leaving.value = true
  try {
    await logout()
  } finally {
    leaving.value = false
  }
}
</script>

<template>
  <div v-if="user" class="stack">
    <h1>Mon profil</h1>
    <section class="ui-panel stack">
      <div class="page-head">
        <h2>Mon espace et mes habilitations</h2>
        <UiBadge>{{ user.status_label }}</UiBadge>
      </div>
      <p>
        Rôle actif :
        <strong>{{
          user.roles.find((role) => role.name === user?.active_role)?.label || 'À sélectionner'
        }}</strong>
      </p>
      <div class="role-summary">
        <UiBadge v-for="permission in effectivePermissions(user)" :key="permission">{{
          PERMISSION_LABELS[permission]
        }}</UiBadge>
      </div>
      <NuxtLink v-if="user.roles.length > 1" to="/choix-role">Changer de rôle →</NuxtLink>
      <p class="ui-muted">
        Pour modifier les rôles qui vous sont attribués, contactez un administrateur.
      </p>
    </section>
    <UiNotice v-if="message && !failed" kind="success">{{ message }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="!editing" class="ui-panel stack">
      <h2>Informations personnelles</h2>
      <dl class="details">
        <div>
          <dt>Nom complet</dt>
          <dd>{{ user.last_name }} {{ user.first_name }}</dd>
        </div>
        <div>
          <dt>Adresse e-mail</dt>
          <dd>{{ user.email }}</dd>
        </div>
        <div>
          <dt>Sexe</dt>
          <dd>{{ user.gender }}</dd>
        </div>
        <div>
          <dt>Rôle(s)</dt>
          <dd>{{ user.roles.map((role) => role.label).join(', ') || '—' }}</dd>
        </div>
      </dl>
      <div class="actions">
        <UiButton @click="edit"><AppIcon name="edit" />Modifier mon profil</UiButton>
        <NuxtLink to="/mot-de-passe" class="ui-button ui-button-secondary">
          <AppIcon name="key" />Changer mon mot de passe
        </NuxtLink>
        <UiButton variant="danger" :busy="leaving" @click="leave">
          <AppIcon name="logout" />Déconnexion
        </UiButton>
      </div>
    </section>
    <section v-else class="ui-panel stack narrow">
      <h2>Modifier mon profil</h2>
      <form class="stack" novalidate @submit.prevent="send">
        <UiField
          v-model="form.last_name"
          label="Nom"
          required
          :maxlength="100"
          autocomplete="family-name"
          :error="errors.last_name"
        />
        <UiField
          v-model="form.first_name"
          label="Prénom(s)"
          required
          :maxlength="100"
          autocomplete="given-name"
          :error="errors.first_name"
        />
        <UiField
          v-model="form.email"
          label="Adresse e-mail"
          type="email"
          required
          :maxlength="255"
          autocomplete="email"
          :error="errors.email"
        />
        <div class="field">
          <UiSelect
            v-model="form.gender"
            label="Sexe (obligatoire)"
            :options="GENDERS.map((value) => ({ value, label: value }))"
          />
          <p v-if="errors.gender" class="field-error ui-error">
            <AppIcon name="error" :size="16" />{{ errors.gender }}
          </p>
        </div>
        <UiField
          v-if="changesEmail"
          v-model="form.current_password"
          label="Mot de passe actuel"
          type="password"
          autocomplete="current-password"
          :maxlength="200"
          required
          hint="Exigé pour changer l’adresse de connexion. Vos autres sessions seront fermées."
          :error="errors.current_password"
        />
        <div class="actions">
          <UiButton type="submit" :busy="busy">Enregistrer</UiButton>
          <UiButton variant="secondary" :disabled="busy" @click="editing = false">Annuler</UiButton>
        </div>
      </form>
    </section>
  </div>
</template>
