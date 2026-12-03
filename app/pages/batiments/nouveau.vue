<script setup lang="ts">
definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Nouveau bâtiment — VME' })
const route = useRoute()
const preset = computed(() =>
  typeof route.query.projet === 'string' && /^\d{1,18}$/.test(route.query.projet)
    ? route.query.projet
    : undefined,
)
</script>

<template>
  <div class="stack">
    <h1>Nouveau bâtiment</h1>
    <BuildingWizard :preset-project="preset" />
  </div>
</template>
