<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const titles: Record<number, string> = {
  403: 'Accès refusé',
  404: 'Page introuvable',
  503: 'Service indisponible',
}
const texts: Record<number, string> = {
  403: 'Vous n’avez pas les autorisations nécessaires.',
  404: 'La page demandée n’existe pas ou n’est plus disponible.',
  503: 'Le service est momentanément indisponible. Réessayez dans quelques instants.',
}
const status = computed(() => props.error.statusCode ?? 500)
</script>

<template>
  <main class="ui-app auth-page">
    <section class="ui-panel auth-card">
      <p class="auth-brand">VME</p>
      <h1>{{ titles[status] ?? 'Une erreur est survenue' }}</h1>
      <p>{{ texts[status] ?? 'L’opération n’a pas pu aboutir.' }}</p>
      <UiButton @click="clearError({ redirect: '/' })">Retour à l’accueil</UiButton>
    </section>
  </main>
</template>
