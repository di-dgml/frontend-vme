<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string
    type?: 'text' | 'email' | 'password' | 'search'
    error?: string
    hint?: string
    required?: boolean
    autocomplete?: string
    maxlength?: number
  }>(),
  {
    type: 'text',
    error: '',
    hint: '',
    required: false,
    autocomplete: 'off',
    maxlength: 255,
  },
)
const model = defineModel<string>({ required: true })
const id = useId()
const visible = ref(false)
const inputType = computed(() => (props.type === 'password' && visible.value ? 'text' : props.type))
const described = computed(() =>
  [props.hint && `${id}-aide`, props.error && `${id}-erreur`].filter(Boolean).join(' '),
)
</script>

<template>
  <div class="field">
    <label class="field-label" :for="id">
      {{ label }}<span v-if="required" class="ui-muted"> (obligatoire)</span>
    </label>
    <div class="field-control">
      <input
        :id="id"
        v-model="model"
        class="ui-input"
        :class="{ 'has-toggle': type === 'password' }"
        :type="inputType"
        :required="required"
        :autocomplete="autocomplete"
        :maxlength="maxlength"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="described || undefined"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="icon-button field-toggle"
        :aria-label="visible ? 'Masquer la saisie' : 'Afficher la saisie'"
        :aria-pressed="visible"
        @click="visible = !visible"
      >
        <AppIcon :name="visible ? 'eye-off' : 'eye'" :size="18" />
      </button>
    </div>
    <p v-if="hint" :id="`${id}-aide`" class="field-hint ui-muted">{{ hint }}</p>
    <p v-if="error" :id="`${id}-erreur`" class="field-error ui-error">
      <AppIcon name="error" :size="16" />{{ error }}
    </p>
  </div>
</template>
