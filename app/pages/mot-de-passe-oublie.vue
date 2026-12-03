<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Mot de passe oublié — VME' })
const api = useApi()
const { busy, message, failed, errors, submit } = useForm()
const email = ref('')

function send() {
  return submit(async () => {
    const body = { email: email.value.trim() }
    const answer = await api<{ message: string }>('/password/forgot', { method: 'POST', body })
    email.value = ''
    return answer.message
  })
}
</script>

<template>
  <div>
    <h1>Réinitialisation du mot de passe</h1>
    <p class="ui-muted">Entrez votre adresse pour recevoir un lien de réinitialisation.</p>
    <UiNotice v-if="message && !errors.email" :kind="failed ? 'error' : 'success'">
      {{ message }}
    </UiNotice>
    <form class="stack" novalidate @submit.prevent="send">
      <UiField
        v-model="email"
        label="Adresse e-mail"
        type="email"
        autocomplete="username"
        required
        :error="errors.email"
      />
      <UiButton type="submit" :busy="busy">Recevoir le lien</UiButton>
    </form>
    <p><NuxtLink to="/connexion">Retour à la page de connexion</NuxtLink></p>
  </div>
</template>
