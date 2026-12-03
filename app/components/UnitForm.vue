<script setup lang="ts">
import type { ReferenceOption } from '~/types/api'

/** Section, sigle et nom d’une unité administrative (ancien formulaire « Créer une unité administrative »). */
defineProps<{
  sections: ReferenceOption[]
  errors: Record<string, string>
  busy: boolean
  submitLabel: string
}>()
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<{ section_id: string; sigle: string; name: string }>({ required: true })
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <div class="field">
      <UiSelect
        v-model="model.section_id"
        label="Section (obligatoire)"
        :options="[
          { value: '', label: '— Sélectionner une section —' },
          ...sections.map((section) => ({
            value: String(section.id),
            label: `${section.sigle} — ${section.name}`,
          })),
        ]"
      />
      <p v-if="errors.section_id" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ errors.section_id }}
      </p>
    </div>
    <UiField
      v-model="model.sigle"
      label="Sigle de l’unité administrative"
      required
      :maxlength="100"
      hint="De 2 à 100 caractères, unique dans la section."
      :error="errors.sigle"
    />
    <UiField
      v-model="model.name"
      label="Nom de l’unité administrative"
      required
      :maxlength="255"
      hint="De 10 à 255 caractères, unique dans la section."
      :error="errors.name"
    />
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
