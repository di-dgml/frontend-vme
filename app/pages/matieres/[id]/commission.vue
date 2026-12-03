<script setup lang="ts">
import type { CommitteeMember, MaterialList } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'saisir_matiere' })
useHead({ title: 'Commission d’évaluation — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const list = ref<MaterialList | null>(null)
const members = ref<CommitteeMember[]>([])
const loadError = ref('')
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    list.value = (await api<{ data: MaterialList }>(`/material-lists/${id.value}`)).data
    members.value = (list.value.committee ?? []).map((member) => ({ ...member }))
    if (!members.value.length) members.value = [{ last_name: '', first_names: '', title: '' }]
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function save() {
  const done = await submit(async () => {
    const body = { members: members.value }
    const path = `/material-lists/${id.value}/committee`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/matieres/${id.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="`/matieres/${id}`">← Retour au projet</NuxtLink></p>
    <h1>Modifier la commission d’évaluation</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <template v-if="list">
      <p class="ui-muted">Projet : {{ list.name }}</p>
      <UiNotice v-if="!list.can.committee" kind="warning">
        Vous n'avez pas l'autorisation de modifier cette commission.
      </UiNotice>
      <section v-else class="ui-panel">
        <form class="stack" novalidate @submit.prevent="save">
          <CommitteeFields v-model="members" :errors="errors" />
          <div class="actions">
            <UiButton type="submit" :busy="busy">
              <AppIcon name="check" />Enregistrer les modifications
            </UiButton>
            <NuxtLink :to="`/matieres/${id}`" class="ui-button ui-button-secondary"
              >Annuler</NuxtLink
            >
          </div>
        </form>
      </section>
    </template>
  </div>
</template>
