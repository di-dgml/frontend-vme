<script setup lang="ts">
/** Export groupé (Q28) : un fichier par liste affichée, téléchargés l’un après l’autre comme dans l’ancien VME. */
const props = defineProps<{ ids: number[]; apiBase: string }>()
const format = ref('pdf')
const running = ref(false)
const done = ref(0)
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function run() {
  if (running.value || !props.ids.length) return
  running.value = true
  done.value = 0
  try {
    for (const id of props.ids) {
      const link = document.createElement('a')
      link.href = `/api${props.apiBase}/${id}/export?format=${format.value}`
      link.download = ''
      document.body.appendChild(link)
      link.click()
      link.remove()
      done.value++
      await wait(800)
    }
  } finally {
    running.value = false
  }
}
</script>

<template>
  <div class="group-export">
    <UiSelect
      v-model="format"
      label="Format d’export"
      :options="[
        { value: 'pdf', label: 'PDF' },
        { value: 'csv', label: 'CSV' },
      ]"
    />
    <UiButton variant="secondary" :busy="running" :disabled="!ids.length" @click="run">
      <AppIcon name="download" />Exporter les listes affichées ({{ ids.length }})
    </UiButton>
    <span v-if="running" class="ui-muted" role="status">{{ done }} / {{ ids.length }}</span>
  </div>
</template>
