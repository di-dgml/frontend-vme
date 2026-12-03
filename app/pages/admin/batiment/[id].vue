<script setup lang="ts">
definePageMeta({ permission: 'administrer' })
useHead({ title: 'Détails du bâtiment — VME' })
const route = useRoute()
const id = computed(() => String(route.params.id))
</script>

<template>
  <BuildingDetail :id="id" api-base="/admin/buildings" project-base="/admin/batiments" />
</template>
