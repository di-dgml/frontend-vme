<script setup lang="ts">
import { safeReturn } from '~/utils/navigation'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Connexion — VME' })
const { login, home, user } = useAuth()
const route = useRoute()
const { busy, message, failed, errors, submit } = useForm()
const form = reactive({ email: '', password: '' })

async function send() {
  const done = await submit(async () => {
    await login(form.email.trim(), form.password)
    return undefined
  })
  form.password = ''
  if (!done) return
  const arrival = home()
  const back = safeReturn(route.query.retour)
  const direct = !user.value?.must_change_password && arrival !== '/choix-role'
  await navigateTo(direct && back ? back : arrival, { replace: true })
}
</script>

<template>
  <div>
    <h1 class="auth-title">Connexion</h1>
    <p class="ui-muted">Connectez-vous pour accéder à votre compte</p>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <form class="stack" novalidate @submit.prevent="send">
      <UiField
        v-model="form.email"
        label="Email"
        type="email"
        autocomplete="username"
        required
        :error="failed && errors.email !== message ? errors.email : ''"
      />
      <UiField
        v-model="form.password"
        label="Mot de passe"
        type="password"
        autocomplete="current-password"
        :maxlength="200"
        required
        :error="errors.password"
      />
      <UiButton type="submit" :busy="busy">Se connecter</UiButton>
    </form>
    <p class="auth-footer">
      Mot de passe oublié ? <NuxtLink to="/mot-de-passe-oublie">Cliquez ici.</NuxtLink>
    </p>
  </div>
</template>
