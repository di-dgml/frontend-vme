<script setup lang="ts">
/** Double confirmation de l’ancien écran administrateur : saisir exactement « SUPPRIMER ». */
const props = defineProps<{ open: boolean; subject: string; busy?: boolean }>()
const emit = defineEmits<{ confirm: []; close: [] }>()
const typed = ref('')
const error = ref('')

watch(
  () => props.open,
  () => {
    typed.value = ''
    error.value = ''
  },
)

function confirm() {
  if (typed.value !== 'SUPPRIMER') {
    error.value = 'Suppression annulée. Le texte de confirmation ne correspond pas.'
    return
  }
  emit('confirm')
}
</script>

<template>
  <UiModal :open="open" title="Supprimer le projet" @close="emit('close')">
    <form class="stack" novalidate @submit.prevent="confirm">
      <UiNotice kind="warning">
        Êtes-vous absolument sûr de vouloir supprimer le projet « {{ subject }} » ? Il disparaîtra
        des listes ; la suppression est tracée dans le journal d’audit.
      </UiNotice>
      <UiField
        v-model="typed"
        label="Pour confirmer, tapez exactement : SUPPRIMER"
        :maxlength="20"
        required
        :error="error"
      />
      <div class="actions modal-actions">
        <UiButton variant="secondary" :disabled="busy" @click="emit('close')">Annuler</UiButton>
        <UiButton type="submit" variant="danger" :busy="busy">Supprimer</UiButton>
      </div>
    </form>
  </UiModal>
</template>
