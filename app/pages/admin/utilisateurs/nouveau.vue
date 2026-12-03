<script setup lang="ts">
import type { AdminUser, Role, UserInput } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Nouvel utilisateur — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const roles = ref<Role[]>([])
const loadError = ref('')
const form = ref<UserInput>({ last_name: '', first_name: '', email: '', gender: '', roles: [] })

onMounted(async () => {
  try {
    roles.value = (await api<{ data: Role[] }>('/admin/roles')).data
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

const createdId = ref<number | null>(null)

async function send() {
  const done = await submit(async () => {
    const body = { ...form.value }
    const answer = await api<{ data: AdminUser; message: string }>('/admin/users', {
      method: 'POST',
      body,
    })
    createdId.value = answer.data.id
    return answer.message
  })
  if (done && createdId.value) {
    flash.value = message.value
    await navigateTo(`/admin/utilisateurs/${createdId.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/utilisateurs">← Retour à la liste</NuxtLink></p>
    <h1>Nouvel utilisateur</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel stack">
      <UiNotice kind="info">
        Un lien d’activation, valable 7 jours, sera envoyé à l’adresse indiquée. L’utilisateur y
        choisira son mot de passe : aucun mot de passe n’est envoyé par e-mail.
      </UiNotice>
      <UserForm
        v-model="form"
        :roles="roles"
        :errors="errors"
        :busy="busy"
        submit-label="Créer l’utilisateur"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/utilisateurs" class="ui-button ui-button-secondary">
            Annuler
          </NuxtLink>
        </template>
      </UserForm>
    </section>
  </div>
</template>
