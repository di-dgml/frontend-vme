<script setup lang="ts">
/** Sigle et nom d’une section (ancien formulaire « Créer une Section »). */
defineProps<{ errors: Record<string, string>; busy: boolean; submitLabel: string }>()
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<{ sigle: string; name: string }>({ required: true })
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <UiField
      v-model="model.sigle"
      label="Sigle de la section"
      required
      :maxlength="20"
      hint="De 2 à 20 caractères."
      :error="errors.sigle"
    />
    <UiField
      v-model="model.name"
      label="Nom de la section"
      required
      :maxlength="100"
      hint="De 10 à 100 caractères."
      :error="errors.name"
    />
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
