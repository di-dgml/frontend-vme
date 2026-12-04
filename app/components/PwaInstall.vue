<script setup lang="ts">
const { installable, install } = usePwa()
</script>
<template>
  <button
    v-if="installable"
    type="button"
    class="icon-button pwa-install"
    title="Installer VME"
    aria-label="Installer l’application VME"
    @click="install"
  >
    <AppIcon name="install" /><span class="pwa-install-label">Installer</span>
  </button>
</template>
