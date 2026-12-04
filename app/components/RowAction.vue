<script setup lang="ts">
defineProps<{
  label: string
  icon: string
  to?: string
  danger?: boolean
  disabled?: boolean
  busy?: boolean
}>()
defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    class="icon-button"
    :class="{ 'is-danger': danger }"
    :aria-label="label"
    :title="label"
  >
    <AppIcon :name="icon" />
  </NuxtLink>
  <button
    v-else
    type="button"
    class="icon-button"
    :class="{ 'is-danger': danger }"
    :disabled="disabled || busy"
    :aria-busy="busy || undefined"
    :aria-label="label"
    :title="label"
    @click="$emit('click', $event)"
  >
    <AppIcon :name="icon" />
  </button>
</template>
