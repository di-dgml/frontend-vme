<script setup lang="ts">
import type { BuildingProject, CommitteeMember } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Commission d’évaluation — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const project = ref<BuildingProject | null>(null)
const members = ref<CommitteeMember[]>([])
const loadError = ref('')
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    project.value = (await api<{ data: BuildingProject }>(`/building-projects/${id.value}`)).data
    members.value = (project.value.committee ?? []).map((member) => ({ ...member }))
    if (!members.value.length) members.value = [{ last_name: '', first_names: '', title: '' }]
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function save() {
  const done = await submit(async () => {
    const body = { members: members.value }
    const path = `/building-projects/${id.value}/committee`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo(`/batiments/projets/${id.value}`)
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="`/batiments/projets/${id}`">← Retour au projet</NuxtLink></p>
    <h1>Modifier la commission d’évaluation</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <template v-if="project">
      <p class="ui-muted">Projet : {{ project.name }}</p>
      <UiNotice v-if="!project.can.committee" kind="warning">
        Vous n'avez pas l'autorisation de modifier cette commission.
      </UiNotice>
      <section v-else class="ui-panel">
        <form class="stack" novalidate @submit.prevent="save">
          <CommitteeFields v-model="members" :errors="errors" />
          <div class="actions">
            <UiButton type="submit" :busy="busy">
              <AppIcon name="check" />Enregistrer les modifications
            </UiButton>
            <NuxtLink :to="`/batiments/projets/${id}`" class="ui-button ui-button-secondary">
              Annuler
            </NuxtLink>
          </div>
        </form>
      </section>
    </template>
  </div>
</template>
