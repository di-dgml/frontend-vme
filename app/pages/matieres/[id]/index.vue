<script setup lang="ts">
definePageMeta({ permission: 'saisir_matiere' })
useHead({ title: 'Liste de valorisation — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <MaterialListDetail
    :id="id"
    api-base="/material-lists"
    back-to="/matieres/projets"
    pages-base="/matieres"
  />
</template>
