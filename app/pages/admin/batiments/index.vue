<script setup lang="ts">
definePageMeta({ permission: 'administrer' })
useHead({ title: 'Bâtiments — VME' })
</script>

<template>
  <div class="stack">
    <h1>Projets de bâtiments valorisés</h1>
    <BuildingProjectsTable
      endpoint="/admin/building-projects"
      detail-base="/admin/batiments"
      :show-owner="true"
      :allow-delete="true"
    />
  </div>
</template>
