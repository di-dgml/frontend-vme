<script setup lang="ts">
definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Détails du bâtiment — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <BuildingDetail :id="id" api-base="/buildings" project-base="/batiments/projets" />
</template>
