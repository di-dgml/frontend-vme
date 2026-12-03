<script setup lang="ts">
definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Modifier le bâtiment — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <div class="stack">
    <h1>Modifier le bâtiment</h1>
    <BuildingWizard :building-id="id" />
  </div>
</template>
