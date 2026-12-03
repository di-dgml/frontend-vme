<script setup lang="ts">
import type { MaterialList } from '~/types/api'

definePageMeta({ permission: 'saisir_matiere' })
useHead({ title: 'Nouvelle valorisation — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const form = ref({ name: '', section_id: '', administrative_unit_id: '' })
const createdId = ref<number | null>(null)

async function send() {
  if (!form.value.name.trim() || !form.value.section_id || !form.value.administrative_unit_id) {
    failed.value = true
    message.value = 'Veuillez remplir tous les champs'
    return
  }
  const done = await submit(async () => {
    const body = {
      name: form.value.name,
      administrative_unit_id: Number(form.value.administrative_unit_id),
    }
    const answer = await api<{ data: MaterialList; message: string }>('/material-lists', {
      method: 'POST',
      body,
    })
    createdId.value = answer.data.id
    return answer.message
  })
  if (done && createdId.value) {
    flash.value = `${message.value}. Ajoutez maintenant les articles.`
    await navigateTo(`/matieres/${createdId.value}/modifier`)
  }
}
</script>

<template>
  <div class="stack">
    <h1>Nouvelle valorisation</h1>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel stack narrow">
      <UiNotice kind="info">
        Indiquez le nom de la liste et son unité administrative, puis ajoutez les articles : chaque
        ajout est enregistré aussitôt.
      </UiNotice>
      <MaterialListMetaForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Créer la liste"
        @submit="send"
      />
    </section>
  </div>
</template>
