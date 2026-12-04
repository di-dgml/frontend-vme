<script setup lang="ts">
const { home } = useAuth()
const destination = home()
if (destination !== '/') await navigateTo(destination, { replace: true })
</script>

<template>
  <UiNotice kind="info">Aucun tableau de bord disponible pour ce compte.</UiNotice>
</template>
