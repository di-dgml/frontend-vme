<script setup lang="ts">
defineProps<{ label: string; options: { value: string; label: string }[]; hideLabel?: boolean }>()
const model = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="field">
    <label class="field-label" :class="{ 'visually-hidden': hideLabel }" :for="id">
      {{ label }}
    </label>
    <select :id="id" v-model="model" class="ui-input">
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </div>
</template>
