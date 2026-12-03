<script setup lang="ts">
const { dialog } = useAppConfirm()
</script>

<template>
  <div>
    <div :inert="dialog !== null">
      <NuxtLayout><NuxtPage /></NuxtLayout>
    </div>
    <AppConfirm />
  </div>
</template>
