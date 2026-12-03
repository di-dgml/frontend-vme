<script setup lang="ts">
/** Fenêtre modale accessible : focus déplacé à l’ouverture, piégé dans la fenêtre, rendu à la fermeture ; Échap ferme. */
const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLElement>()
const titleId = useId()
let previous: HTMLElement | null = null

const focusable = () =>
  Array.from(
    panel.value?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]',
    ) ?? [],
  )

watch(
  () => props.open,
  async (open) => {
    if (open) {
      previous = document.activeElement as HTMLElement | null
      await nextTick()
      focusable()[0]?.focus()
    } else {
      await nextTick()
      if (previous?.isConnected) previous.focus()
      previous = null
    }
  },
)

function keyboard(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
    return
  }
  if (event.key !== 'Tab') return
  const items = focusable()
  const first = items[0]
  const last = items[items.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
</script>

<template>
  <div v-if="open" class="ui-app modal-backdrop" @click.self="emit('close')" @keydown="keyboard">
    <section
      ref="panel"
      class="ui-panel modal-panel modal-wide"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
    >
      <h2 :id="titleId">{{ title }}</h2>
      <slot />
    </section>
  </div>
</template>
