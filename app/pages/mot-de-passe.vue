<script setup lang="ts">
useHead({ title: 'Mot de passe — VME' })
const api = useApi()
const { user, refresh, home } = useAuth()
const { busy, message, failed, errors, submit } = useForm()
const form = reactive({ current_password: '', password: '', password_confirmation: '' })

async function send() {
  const forced = user.value?.must_change_password ?? false
  const done = await submit(async () => {
    const body = { ...form }
    const answer = await api<{ message: string }>('/me/password', { method: 'PUT', body })
    await refresh()
    return answer.message
  })
  form.current_password = form.password = form.password_confirmation = ''
  if (done && forced) await navigateTo(home())
}
</script>

<template>
  <section class="ui-panel narrow">
    <h1>Modifier mon mot de passe</h1>
    <UiNotice v-if="user?.must_change_password && !message" kind="warning">
      Vous devez changer votre mot de passe avant de continuer.
    </UiNotice>
    <UiNotice v-if="message && !failed" kind="success">{{ message }}</UiNotice>
    <UiNotice v-if="failed && !Object.keys(errors).length" kind="error">{{ message }}</UiNotice>
    <form class="stack" novalidate @submit.prevent="send">
      <UiField
        v-model="form.current_password"
        label="Mot de passe actuel"
        type="password"
        autocomplete="current-password"
        :maxlength="200"
        required
        :error="errors.current_password"
      />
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
      <UiButton type="submit" :busy="busy">Changer le mot de passe</UiButton>
    </form>
  </section>
</template>
