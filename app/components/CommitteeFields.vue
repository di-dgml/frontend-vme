<script setup lang="ts">
import type { CommitteeMember } from '~/types/api'

/** Membres de la commission d’évaluation : nom, prénoms, titre ; au moins un membre (ancien ComiteController). */
defineProps<{ errors: Record<string, string> }>()
const members = defineModel<CommitteeMember[]>({ required: true })

function add() {
  members.value = [...members.value, { last_name: '', first_names: '', title: '' }]
}

function remove(index: number) {
  members.value = members.value.filter((_, position) => position !== index)
}
</script>

<template>
  <fieldset class="choices committee">
    <legend class="field-label">Membres de la commission d’évaluation</legend>
    <p v-if="errors.members" class="field-error ui-error">
      <AppIcon name="error" :size="16" />{{ errors.members }}
    </p>
    <div v-for="(member, index) in members" :key="index" class="committee-row">
      <UiField
        v-model="member.last_name"
        :label="`Nom (membre ${index + 1})`"
        required
        :maxlength="255"
        :error="errors[`members.${index}.last_name`]"
      />
      <UiField
        v-model="member.first_names"
        :label="`Prénoms (membre ${index + 1})`"
        required
        :maxlength="255"
        :error="errors[`members.${index}.first_names`]"
      />
      <UiField
        v-model="member.title"
        :label="`Titre (membre ${index + 1})`"
        required
        :maxlength="255"
        :error="errors[`members.${index}.title`]"
      />
      <button
        v-if="members.length > 1"
        type="button"
        class="icon-button is-danger"
        :aria-label="`Retirer le membre ${index + 1}`"
        :title="`Retirer le membre ${index + 1}`"
        @click="remove(index)"
      >
        <AppIcon name="trash" />
      </button>
    </div>
    <div>
      <UiButton variant="secondary" :disabled="members.length >= 50" @click="add">
        <AppIcon name="plus" />Ajouter un membre
      </UiButton>
    </div>
  </fieldset>
</template>
