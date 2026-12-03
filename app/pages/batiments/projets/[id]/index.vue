<script setup lang="ts">
definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Projet de bâtiments — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <BuildingProjectDetail
    :id="id"
    api-base="/building-projects"
    back-to="/batiments/projets"
    building-base="/batiments"
    pages-base="/batiments/projets"
  />
</template>
