<script setup lang="ts">
definePageMeta({ permission: 'administrer' })
useHead({ title: 'Liste valorisée — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <MaterialListDetail
    :id="id"
    api-base="/admin/material-lists"
    back-to="/admin/matieres"
    pages-base="/admin/matieres"
  />
</template>
