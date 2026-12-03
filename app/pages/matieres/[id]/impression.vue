<script setup lang="ts">
definePageMeta({ permission: 'saisir_matiere', layout: 'print' })
useHead({ title: 'Impression — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <MaterialListPrint :id="id" api-base="/material-lists" :back-to="`/matieres/${id}`" />
</template>
