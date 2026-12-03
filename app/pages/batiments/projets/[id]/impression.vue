<script setup lang="ts">
definePageMeta({ permission: 'saisir_batiment', layout: 'print' })
useHead({ title: 'Impression — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <BuildingProjectPrint
    :id="id"
    api-base="/building-projects"
    :back-to="`/batiments/projets/${id}`"
  />
</template>
