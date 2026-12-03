<script setup lang="ts">
definePageMeta({ permission: 'administrer', layout: 'print' })
useHead({ title: 'Impression — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <BuildingProjectPrint
    :id="id"
    api-base="/admin/building-projects"
    :back-to="`/admin/batiments/${id}`"
  />
</template>
