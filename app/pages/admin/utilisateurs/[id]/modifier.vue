<script setup lang="ts">
import type { AdminUser, Role, UserInput } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { displayName } from '~/utils/users'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Modifier l’utilisateur — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const roles = ref<Role[]>([])
const user = ref<AdminUser | null>(null)
const loadError = ref('')
const form = ref<UserInput>({ last_name: '', first_name: '', email: '', gender: '', roles: [] })
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    const [answer, list] = await Promise.all([
      api<{ data: AdminUser }>(`/admin/users/${id.value}`),
      api<{ data: Role[] }>('/admin/roles'),
    ])
    user.value = answer.data
    roles.value = list.data
    form.value = {
      last_name: answer.data.last_name,
      first_name: answer.data.first_name,
      email: answer.data.email,
      gender: answer.data.gender,
      roles: answer.data.roles.map((role) => role.name),
    }
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const body = { ...form.value }
    const path = `/admin/users/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/admin/utilisateurs/${id.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="`/admin/utilisateurs/${id}`">← Retour aux détails</NuxtLink></p>
    <h1>Modifier l’utilisateur</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <UiNotice v-if="user && !user.can.update" kind="warning">
      Ce compte ne peut pas être modifié depuis cet écran.
    </UiNotice>
    <section v-if="user && user.can.update" class="ui-panel stack">
      <h2>{{ displayName(user) }}</h2>
      <UiNotice kind="info">
        Un changement de rôles ferme les sessions ouvertes de l’utilisateur.
      </UiNotice>
      <UserForm
        v-model="form"
        :roles="roles"
        :errors="errors"
        :busy="busy"
        submit-label="Enregistrer les modifications"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink :to="`/admin/utilisateurs/${id}`" class="ui-button ui-button-secondary">
            Annuler
          </NuxtLink>
        </template>
      </UserForm>
    </section>
  </div>
</template>
