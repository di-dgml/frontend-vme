<script setup lang="ts">
definePageMeta({ permission: 'administrer' })
useHead({ title: 'Projet de bâtiments — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <BuildingProjectDetail
    :id="id"
    api-base="/admin/building-projects"
    back-to="/admin/batiments"
    building-base="/admin/batiment"
    pages-base="/admin/batiments"
    :admin="true"
  />
</template>
