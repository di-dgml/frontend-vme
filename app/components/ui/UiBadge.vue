<script setup lang="ts">
withDefaults(defineProps<{ kind?: 'neutral' | 'success' | 'error' | 'warning' }>(), {
  kind: 'neutral',
})
</script>

<template>
  <span class="badge" :class="`is-${kind}`"><slot /></span>
</template>
