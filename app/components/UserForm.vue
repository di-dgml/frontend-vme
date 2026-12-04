<script setup lang="ts">
import type { Role, UserInput } from '~/types/api'
import { GENDERS } from '~/utils/users'
import { ROLE_GUIDE, roleWarnings } from '~/utils/roles'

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
    <fieldset
      class="choices role-picker"
      :disabled="busy"
      :aria-describedby="rolesError ? `${legend}-erreur` : undefined"
    >
      <legend class="field-label">
        Rôles et habilitations
        <span class="ui-muted">({{ model.roles.length }} sélectionné(s), au moins un)</span>
      </legend>
      <div class="role-grid">
        <label
          v-for="role in roles"
          :key="role.name"
          class="role-option"
          :class="{ 'is-selected': model.roles.includes(role.name) }"
        >
          <input v-model="model.roles" type="checkbox" :value="role.name" />
          <span
            ><strong>{{ role.label }}</strong
            ><small>{{ ROLE_GUIDE[role.name]?.description }}</small></span
          >
        </label>
      </div>
      <p v-if="rolesError" :id="`${legend}-erreur`" class="field-error ui-error">
        <AppIcon name="error" :size="16" />{{ rolesError }}
      </p>
    </fieldset>
    <UiNotice v-for="warning in roleWarnings(model.roles)" :key="warning" kind="warning">{{
      warning
    }}</UiNotice>
    <slot name="extra" />
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
