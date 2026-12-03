<script setup lang="ts">
definePageMeta({ permission: 'administrer', layout: 'print' })
useHead({ title: 'Impression — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <MaterialListPrint :id="id" api-base="/admin/material-lists" :back-to="`/admin/matieres/${id}`" />
</template>
