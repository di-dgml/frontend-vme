<script setup lang="ts">
withDefaults(defineProps<{ kind?: 'success' | 'error' | 'warning' | 'info' }>(), { kind: 'info' })
</script>

<template>
  <p
    class="notice"
    :class="`is-${kind}`"
    :role="kind === 'error' ? 'alert' : 'status'"
    aria-live="polite"
  >
    <AppIcon :name="kind" /><span><slot /></span>
  </p>
</template>
