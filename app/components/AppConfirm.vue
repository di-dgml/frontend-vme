<script setup lang="ts">
const { dialog, answer } = useAppConfirm()
const panel = ref<HTMLElement>()
const cancel = ref<HTMLButtonElement>()
let previous: HTMLElement | null = null

watch(dialog, async (value) => {
  if (value) {
    previous = document.activeElement as HTMLElement | null
    await nextTick()
    cancel.value?.focus()
  } else {
    await nextTick()
    if (previous?.isConnected) previous.focus()
    previous = null
  }
})

function keyboard(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    answer(false)
    return
  }
  if (event.key !== 'Tab') return
  const buttons = panel.value?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
  const first = buttons?.[0]
  const last = buttons?.[buttons.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
onBeforeUnmount(() => answer(false))
</script>

<template>
  <div v-if="dialog" class="ui-app modal-backdrop" @click.self="answer(false)" @keydown="keyboard">
    <section
      ref="panel"
      class="ui-panel modal-panel"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirmation-titre"
      aria-describedby="confirmation-message"
    >
      <h2 id="confirmation-titre">{{ dialog.title }}</h2>
      <p id="confirmation-message">{{ dialog.message }}</p>
      <div class="actions">
        <button
          ref="cancel"
          type="button"
          class="ui-button ui-button-secondary"
          @click="answer(false)"
        >
          Annuler
        </button>
        <button
          type="button"
          class="ui-button"
          :class="{ 'is-danger': dialog.danger }"
          @click="answer(true)"
        >
          {{ dialog.confirmLabel }}
        </button>
      </div>
    </section>
  </div>
</template>
