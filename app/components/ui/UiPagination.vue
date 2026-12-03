<script setup lang="ts">
defineProps<{ page: number; lastPage: number; total: number; busy?: boolean }>()
defineEmits<{ change: [page: number] }>()
</script>

<template>
  <nav class="pagination" aria-label="Pagination">
    <span class="ui-muted">{{ total }} résultat(s)</span>
    <div class="actions">
      <UiButton
        variant="secondary"
        :disabled="busy || page <= 1"
        aria-label="Page précédente"
        @click="$emit('change', page - 1)"
      >
        <AppIcon name="previous" :size="18" />
      </UiButton>
      <span>Page {{ page }} / {{ Math.max(1, lastPage) }}</span>
      <UiButton
        variant="secondary"
        :disabled="busy || page >= lastPage"
        aria-label="Page suivante"
        @click="$emit('change', page + 1)"
      >
        <AppIcon name="next" :size="18" />
      </UiButton>
    </div>
  </nav>
</template>
