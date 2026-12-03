<script setup lang="ts">
/** Contrat de bail : référence, bailleur, objet, date d’effet (ancien formulaire « Créer un contrat »). */
defineProps<{ errors: Record<string, string>; busy: boolean; submitLabel: string }>()
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<{
  reference: string
  last_name: string
  first_name: string
  object: string
  effective_date: string
}>({ required: true })
const ids = { object: useId(), date: useId() }
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <UiField
      v-model="model.reference"
      label="Référence du contrat"
      required
      :error="errors.reference"
    />
    <div class="form-grid">
      <UiField
        v-model="model.last_name"
        label="Nom du bailleur"
        required
        :error="errors.last_name"
      />
      <UiField
        v-model="model.first_name"
        label="Prénom du bailleur"
        required
        :error="errors.first_name"
      />
    </div>
    <div class="field">
      <label class="field-label" :for="ids.date">
        Date d’effet<span class="ui-muted"> (obligatoire)</span>
      </label>
      <input
        :id="ids.date"
        v-model="model.effective_date"
        class="ui-input"
        type="date"
        required
        :aria-invalid="errors.effective_date ? 'true' : undefined"
        :aria-describedby="errors.effective_date ? `${ids.date}-erreur` : undefined"
      />
      <p v-if="errors.effective_date" :id="`${ids.date}-erreur`" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ errors.effective_date }}
      </p>
    </div>
    <div class="field">
      <label class="field-label" :for="ids.object">Objet</label>
      <textarea
        :id="ids.object"
        v-model="model.object"
        class="ui-input"
        rows="4"
        maxlength="2000"
        :aria-invalid="errors.object ? 'true' : undefined"
      />
      <p v-if="errors.object" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ errors.object }}
      </p>
    </div>
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
