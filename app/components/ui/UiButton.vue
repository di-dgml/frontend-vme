<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: 'button' | 'submit'
    variant?: 'primary' | 'secondary' | 'danger'
    busy?: boolean
    disabled?: boolean
  }>(),
  { type: 'button', variant: 'primary', busy: false, disabled: false },
)
</script>

<template>
  <button
    :type="type"
    class="ui-button"
    :class="{ 'ui-button-secondary': variant === 'secondary', 'is-danger': variant === 'danger' }"
    :disabled="busy || disabled"
    :aria-busy="busy"
  >
    <span v-if="busy" class="spinner" aria-hidden="true" /><slot />
  </button>
</template>
