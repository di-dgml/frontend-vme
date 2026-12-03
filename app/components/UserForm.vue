<script setup lang="ts">
import type { Role, UserInput } from '~/types/api'
import { GENDERS } from '~/utils/users'

/** Identité et rôles d’un compte (ancien formulaire de création et de modification). */
const props = defineProps<{
  roles: Role[]
  errors: Record<string, string>
  busy: boolean
  submitLabel: string
}>()
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<UserInput>({ required: true })
const legend = useId()
const rolesError = computed(() => {
  const key = Object.keys(props.errors).find(
    (name) => name === 'roles' || name.startsWith('roles.'),
  )
  return key ? props.errors[key] : ''
})
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <div class="form-grid">
      <UiField
        v-model="model.last_name"
        label="Nom"
        required
        :maxlength="100"
        autocomplete="off"
        :error="errors.last_name"
      />
      <UiField
        v-model="model.first_name"
        label="Prénom(s)"
        required
        :maxlength="100"
        autocomplete="off"
        :error="errors.first_name"
      />
      <UiField
        v-model="model.email"
        label="Adresse e-mail"
        type="email"
        required
        :maxlength="255"
        autocomplete="off"
        :error="errors.email"
      />
      <div class="field">
        <UiSelect
          v-model="model.gender"
          label="Sexe (obligatoire)"
          :options="[
            { value: '', label: '— Sélectionner —' },
            ...GENDERS.map((value) => ({ value, label: value })),
          ]"
        />
        <p v-if="errors.gender" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.gender }}
        </p>
      </div>
    </div>
    <fieldset class="choices" :aria-describedby="rolesError ? `${legend}-erreur` : undefined">
      <legend class="field-label">Rôles<span class="ui-muted"> (au moins un)</span></legend>
      <label v-for="role in roles" :key="role.name" class="choice">
        <input v-model="model.roles" type="checkbox" :value="role.name" />
        <span>{{ role.label }}</span>
      </label>
      <p v-if="rolesError" :id="`${legend}-erreur`" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ rolesError }}
      </p>
    </fieldset>
    <slot name="extra" />
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
