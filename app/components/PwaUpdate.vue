<script setup lang="ts">
const { updateReady, offline, update } = usePwa()
const dismissed = ref(false)
</script>
<template>
  <aside
    v-if="offline || (updateReady && !dismissed)"
    class="ui-panel stack pwa-update"
    role="status"
  >
    <template v-if="offline"
      ><strong>Vous êtes hors connexion</strong>
      <p>
        Les données métier nécessitent une connexion. Vos données ne sont pas conservées dans le
        cache hors connexion.
      </p></template
    >
    <template v-else
      ><strong>Une nouvelle version de VME est disponible</strong>
      <p>Enregistrez vos modifications avant de recharger l’application.</p>
      <div class="actions">
        <UiButton @click="update">Mettre à jour</UiButton
        ><UiButton variant="secondary" @click="dismissed = true">Plus tard</UiButton>
      </div></template
    >
  </aside>
</template>
