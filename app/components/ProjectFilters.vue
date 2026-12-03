<script setup lang="ts">
import type { ReferenceOption } from '~/types/api'
import type { ApiError } from '~/utils/errors'

/**
 * Filtres section → UA → année des écrans de projets en cours (matières et bâtiments).
 * Changer de section vide l'UA choisie et recharge les UA de cette section.
 */
const sectionId = defineModel<string>('section', { required: true })
const unitId = defineModel<string>('unit', { required: true })
const year = defineModel<string>('year', { required: true })
const emit = defineEmits<{ error: [message: string] }>()
const api = useApi()
const sections = ref<ReferenceOption[]>([])
const units = ref<ReferenceOption[]>([])
const currentYear = new Date().getFullYear()
const years = Array.from({ length: currentYear - 2004 }, (_, index) => String(currentYear - index))

watch(sectionId, async (value) => {
  unitId.value = ''
  units.value = []
  if (!value) return
  try {
    units.value = (await api<{ data: ReferenceOption[] }>(`/sections/${value}/units`)).data
  } catch (failure) {
    emit('error', (failure as ApiError).message)
  }
})
onMounted(async () => {
  try {
    sections.value = (await api<{ data: ReferenceOption[] }>('/sections')).data
  } catch (failure) {
    emit('error', (failure as ApiError).message)
  }
})
</script>

<template>
  <UiSelect
    v-model="sectionId"
    label="Filtrer par section"
    :options="[
      { value: '', label: 'Toutes les sections' },
      ...sections.map((s) => ({ value: String(s.id), label: `${s.sigle} — ${s.name}` })),
    ]"
  />
  <UiSelect
    v-model="unitId"
    label="Filtrer par unité administrative"
    :options="[
      { value: '', label: sectionId ? 'Toutes les UA' : 'Choisissez une section' },
      ...units.map((u) => ({ value: String(u.id), label: `${u.sigle} — ${u.name}` })),
    ]"
  />
  <UiSelect
    v-model="year"
    label="Filtrer par année"
    :options="[
      { value: '', label: 'Toutes les années' },
      ...years.map((value) => ({ value, label: value })),
    ]"
  />
</template>
