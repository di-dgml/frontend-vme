<script setup lang="ts">
definePageMeta({ permission: 'administrer' })
useHead({ title: 'Matières — VME' })
</script>

<template>
  <div class="stack">
    <h1>Matières valorisées</h1>
    <ValuedListsTable
      endpoint="/admin/material-lists"
      detail-base="/admin/matieres"
      delete-base="/admin/material-lists"
      :show-owner="true"
      :allow-delete="true"
    />
  </div>
</template>
