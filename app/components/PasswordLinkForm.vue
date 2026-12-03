<script setup lang="ts">
import { parseResetHash } from '~/utils/password'

/** Choix d’un mot de passe à partir d’un lien à usage unique (réinitialisation ou activation). */
const props = defineProps<{
  endpoint: '/password/reset' | '/password/activate'
  submitLabel: string
  invalidMessage: string
}>()
const api = useApi()
const { busy, message, failed, errors, submit } = useForm()
const link = ref<{ token: string; email: string } | null>(null)
const ready = ref(false)
const done = ref(false)
const form = reactive({ password: '', password_confirmation: '' })

onMounted(() => {
  link.value = parseResetHash(window.location.hash)
  // Le jeton ne reste ni dans la barre d’adresse ni dans l’historique.
  window.history.replaceState(window.history.state, '', window.location.pathname)
  ready.value = true
})

async function send() {
  if (!link.value) return
  const current = link.value
  done.value = await submit(async () => {
    const body = { ...current, ...form }
    return (await api<{ message: string }>(props.endpoint, { method: 'POST', body })).message
  })
  form.password = form.password_confirmation = ''
}
</script>

<template>
  <div class="stack">
    <UiNotice v-if="message" :kind="failed ? 'error' : 'success'">{{ message }}</UiNotice>
    <UiNotice v-else-if="ready && !link" kind="error">{{ invalidMessage }}</UiNotice>
    <p v-if="link && !done" class="ui-muted">Compte : {{ link.email }}</p>
    <form v-if="link && !done" class="stack" novalidate @submit.prevent="send">
      <UiField
        v-model="form.password"
        label="Nouveau mot de passe"
        type="password"
        autocomplete="new-password"
        :maxlength="200"
        required
        :error="errors.password"
      />
      <PasswordChecklist :value="form.password" />
      <UiField
        v-model="form.password_confirmation"
        label="Confirmer le mot de passe"
        type="password"
        autocomplete="new-password"
        :maxlength="200"
        required
      />
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
    </form>
    <p><NuxtLink to="/connexion">Retour à la page de connexion</NuxtLink></p>
  </div>
</template>
