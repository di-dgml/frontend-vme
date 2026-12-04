<script setup lang="ts">
defineProps<{
  label: string
  icon: string
  to?: string
  href?: string
  download?: boolean
  title?: string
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
    :title="title || label"
  >
    <AppIcon :name="icon" />
  </NuxtLink>
  <a
    v-else-if="href"
    :href="href"
    :download="download || undefined"
    class="icon-button"
    :aria-label="label"
    :title="title || label"
  >
    <AppIcon :name="icon" />
  </a>
  <button
    v-else
    type="button"
    class="icon-button"
    :class="{ 'is-danger': danger }"
    :disabled="disabled || busy"
    :aria-busy="busy || undefined"
    :aria-label="label"
    :title="title || label"
    @click="$emit('click', $event)"
  >
    <AppIcon :name="icon" />
  </button>
</template>
