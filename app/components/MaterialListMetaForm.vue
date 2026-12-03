<script setup lang="ts">
import type { ReferenceOption } from '~/types/api'
import type { ApiError } from '~/utils/errors'

/** Nom, section et unité administrative d’une liste (ancienne fenêtre « Sauvegarder la liste »). */
withDefaults(
  defineProps<{
    errors: Record<string, string>
    busy: boolean
    submitLabel: string
    nameLabel?: string
  }>(),
  { nameLabel: 'Nom de la liste' },
)
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<{ name: string; section_id: string; administrative_unit_id: string }>({
  required: true,
})
const api = useApi()
const sections = ref<ReferenceOption[]>([])
const units = ref<ReferenceOption[]>([])
const loadError = ref('')

async function loadUnits(sectionId: string) {
  units.value = []
  if (!sectionId) return
  try {
    units.value = (await api<{ data: ReferenceOption[] }>(`/sections/${sectionId}/units`)).data
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
}

watch(
  () => model.value.section_id,
  async (sectionId, previous) => {
    await loadUnits(sectionId)
    // Changer de section vide l’UA si elle n’appartient pas à la nouvelle section.
    if (
      previous !== undefined &&
      !units.value.some((u) => String(u.id) === model.value.administrative_unit_id)
    ) {
      model.value.administrative_unit_id = ''
    }
  },
)

onMounted(async () => {
  try {
    sections.value = (await api<{ data: ReferenceOption[] }>('/sections')).data
    await loadUnits(model.value.section_id)
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiField
      v-model="model.name"
      :label="nameLabel"
      required
      :maxlength="255"
      :error="errors.name"
    />
    <div class="form-grid">
      <UiSelect
        v-model="model.section_id"
        label="Section (obligatoire)"
        :options="[
          { value: '', label: '— Sélectionner une section —' },
          ...sections.map((s) => ({ value: String(s.id), label: `${s.sigle} — ${s.name}` })),
        ]"
      />
      <div class="field">
        <UiSelect
          v-model="model.administrative_unit_id"
          label="Unité administrative (obligatoire)"
          :options="[
            {
              value: '',
              label: model.section_id
                ? '— Sélectionner une UA —'
                : 'Choisissez d’abord une section',
            },
            ...units.map((u) => ({ value: String(u.id), label: `${u.sigle} — ${u.name}` })),
          ]"
        />
        <p v-if="errors.administrative_unit_id" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.administrative_unit_id }}
        </p>
      </div>
    </div>
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
