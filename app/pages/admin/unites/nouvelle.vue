<script setup lang="ts">
import type { AdministrativeUnit, ReferenceOption } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Créer une unité administrative — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const sections = ref<ReferenceOption[]>([])
const loadError = ref('')
const preset = typeof route.query.section === 'string' ? route.query.section : ''
const form = ref({ section_id: /^\d{1,18}$/.test(preset) ? preset : '', sigle: '', name: '' })
const back = computed(() =>
  form.value.section_id ? `/admin/sections/${form.value.section_id}` : '/admin/sections',
)

onMounted(async () => {
  try {
    sections.value = (await api<{ data: ReferenceOption[] }>('/sections')).data
    if (!sections.value.some((section) => String(section.id) === form.value.section_id)) {
      form.value.section_id = ''
    }
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const done = await submit(async () => {
    const body = { ...form.value, section_id: Number(form.value.section_id) || null }
    const answer = await api<{ data: AdministrativeUnit; message: string }>('/admin/units', {
      method: 'POST',
      body,
    })
    return answer.message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/admin/sections/${form.value.section_id}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="back">← Retour</NuxtLink></p>
    <h1>Créer une unité administrative</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel narrow">
      <UnitForm
        v-model="form"
        :sections="sections"
        :errors="errors"
        :busy="busy"
        submit-label="Créer l’unité"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink :to="back" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </UnitForm>
    </section>
  </div>
</template>
