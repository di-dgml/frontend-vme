<script setup lang="ts">
import type { Building, BuildingProject, CommitteeMember } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { formatArea, formatRate } from '~/utils/buildings'
import { formatAmount, listStatusKind } from '~/utils/materials'

/** « Liste des bâtiments du projet » : en-tête, bâtiments, total, actions autorisées par le serveur. */
const props = defineProps<{
  id: string
  apiBase: string
  backTo: string
  buildingBase: string
  pagesBase: string
  admin?: boolean
}>()
const submitOpen = ref(false)
const rejectOpen = ref(false)
const members = ref<CommitteeMember[]>([])
const reason = ref('')
const fields = ref<Record<string, string>>({})
const exportBase = computed(() => `/api${props.apiBase}/${props.id}/export`)
const keepsCommittee = computed(
  () => project.value?.status === 'refused' && (project.value.committee?.length ?? 0) > 0,
)

/** Circuit de validation : les droits renvoyés par le serveur pilotent les boutons, le serveur décide. */
async function act(path: string, body: Record<string, unknown> = {}): Promise<boolean> {
  if (busy.value || !project.value) return false
  busy.value = true
  error.value = ''
  notice.value = ''
  fields.value = {}
  try {
    const answer = await api<{ data: BuildingProject; message: string }>(
      `/building-projects/${project.value.id}/${path}`,
      { method: 'POST', body },
    )
    project.value = answer.data
    notice.value = answer.message
    return true
  } catch (failure) {
    const apiError = failure as ApiError
    fields.value = apiError.fields
    error.value = apiError.message
    return false
  } finally {
    busy.value = false
  }
}

function openSubmit() {
  const current = project.value?.committee ?? []
  members.value = current.length
    ? current.map((member) => ({ ...member }))
    : [{ last_name: '', first_names: '', title: '' }]
  fields.value = {}
  error.value = ''
  submitOpen.value = true
}

async function submit(keep: boolean) {
  if (await act('submit', keep ? {} : { members: members.value })) submitOpen.value = false
}

async function validate() {
  const question = 'Valider ce projet ? Le n° VME lui sera attribué et ne changera plus.'
  if (await ask(question, { title: 'Valider le projet', confirmLabel: 'Valider' })) {
    await act('validate')
  }
}

async function reject() {
  if (await act('reject', { reason: reason.value })) {
    rejectOpen.value = false
    reason.value = ''
  }
}
const api = useApi()
const { ask } = useAppConfirm()
const { flash, take } = useFlash()
const project = ref<BuildingProject | null>(null)
const error = ref('')
const notice = ref('')
const busy = ref(false)
const typedOpen = ref(false)
const columns = computed(() => [
  { key: 'title', label: 'Intitulé' },
  { key: 'age', label: 'Âge', numeric: true },
  { key: 'area', label: 'Surface', numeric: true },
  { key: 'rate', label: 'Coeff. de vétusté', numeric: true },
  { key: 'depreciation', label: 'Vétusté (FCFA)', numeric: true },
  { key: 'new', label: 'Valeur à neuf (FCFA)', numeric: true },
  { key: 'intrinsic', label: 'Valeur intrinsèque (FCFA)', numeric: true },
  { key: 'actions', label: 'Actions' },
])
const plain = (value: string) => formatAmount(value).replace(' F CFA', '')

async function load() {
  try {
    project.value = (await api<{ data: BuildingProject }>(`${props.apiBase}/${props.id}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

async function removeBuilding(building: Building) {
  if (!project.value || busy.value) return
  if (
    !(await ask(`Supprimer le bâtiment « ${building.title} » ?`, {
      title: 'Supprimer le bâtiment',
      confirmLabel: 'Supprimer',
      danger: true,
    }))
  )
    return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<{ message: string }>(`/buildings/${building.id}`, {
      method: 'DELETE',
      query: { version: project.value.version },
    })
    notice.value = answer.message
    await load()
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
}

async function removeProject() {
  if (!project.value || busy.value) return
  if (props.admin) {
    typedOpen.value = true
    return
  }
  if (
    await ask('Supprimer ce projet et tous ses bâtiments ? Cette action est irréversible.', {
      title: 'Supprimer le projet',
      confirmLabel: 'Supprimer',
      danger: true,
    })
  ) {
    await destroy()
  }
}

async function destroy() {
  if (!project.value) return
  busy.value = true
  try {
    const answer = await api<{ message: string }>(`${props.apiBase}/${project.value.id}`, {
      method: 'DELETE',
    })
    flash.value = answer.message
    await navigateTo(props.backTo)
  } catch (failure) {
    error.value = (failure as ApiError).message
    typedOpen.value = false
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  notice.value = take()
  await load()
})
</script>

<template>
  <div class="stack">
    <p><NuxtLink :to="backTo">← Retour</NuxtLink></p>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="error && !submitOpen && !rejectOpen" kind="error">{{ error }}</UiNotice>
    <template v-if="project">
      <div class="page-head">
        <h1>Liste des bâtiments du projet {{ project.name }}</h1>
        <UiBadge :kind="listStatusKind(project.status)">{{ project.status_label }}</UiBadge>
      </div>
      <UiNotice v-if="project.status === 'refused'" kind="warning">
        Projet rejeté{{ project.rejected_at ? ` le ${formatDateTime(project.rejected_at)}` : '' }}.
        {{
          project.rejection_reason ? `Motif : ${project.rejection_reason}` : 'Aucun motif indiqué.'
        }}
      </UiNotice>
      <section class="ui-panel stack">
        <dl class="details">
          <div>
            <dt>N° VME</dt>
            <dd>{{ project.reference_number ?? '----' }}</dd>
          </div>
          <div>
            <dt>Section</dt>
            <dd>{{ project.unit?.section?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Unité administrative</dt>
            <dd>{{ project.unit ? `${project.unit.name} (${project.unit.sigle})` : '—' }}</dd>
          </div>
          <div>
            <dt>Opérateur</dt>
            <dd>{{ project.owner ?? '—' }}</dd>
          </div>
          <div>
            <dt>Créé le</dt>
            <dd>{{ formatDateTime(project.created_at) }}</dd>
          </div>
          <div v-if="project.validated_at">
            <dt>Validé le</dt>
            <dd>{{ formatDateTime(project.validated_at) }}</dd>
          </div>
          <div>
            <dt>Bâtiments</dt>
            <dd>{{ project.buildings_count }}</dd>
          </div>
          <div>
            <dt>Valeur intrinsèque totale</dt>
            <dd>
              <strong>{{ formatAmount(project.total_intrinsic_value) }}</strong>
            </dd>
          </div>
        </dl>
        <div v-if="project.committee?.length" class="stack">
          <h2>Commission d’évaluation</h2>
          <ul class="committee-list">
            <li v-for="(member, index) in project.committee" :key="index">
              {{ member.last_name }} {{ member.first_names }} ({{ member.title }})
            </li>
          </ul>
        </div>
        <div class="actions">
          <UiButton v-if="project.can.submit" :busy="busy" @click="openSubmit">
            <AppIcon name="check" />{{ project.can.validate_directly ? 'Valider' : 'Soumettre' }}
          </UiButton>
          <template v-if="project.can.decide">
            <UiButton :busy="busy" @click="validate"><AppIcon name="check" />Valider</UiButton>
            <UiButton variant="secondary" :disabled="busy" @click="rejectOpen = true">
              <AppIcon name="reactivate" />Rejeter
            </UiButton>
          </template>
          <NuxtLink
            v-if="project.can.committee && project.committee?.length"
            :to="`/batiments/projets/${project.id}/commission`"
            class="ui-button ui-button-secondary"
          >
            <AppIcon name="users" />Modifier la commission
          </NuxtLink>
          <NuxtLink
            :to="`${pagesBase}/${project.id}/impression`"
            class="ui-button ui-button-secondary"
          >
            <AppIcon name="printer" />Imprimer
          </NuxtLink>
          <a :href="`${exportBase}?format=pdf`" class="ui-button ui-button-secondary" download>
            <AppIcon name="download" />PDF
          </a>
          <a :href="`${exportBase}?format=csv`" class="ui-button ui-button-secondary" download>
            <AppIcon name="download" />CSV
          </a>
        </div>
        <div class="actions">
          <NuxtLink
            v-if="project.can.update"
            :to="`/batiments/nouveau?projet=${project.id}`"
            class="ui-button"
          >
            <AppIcon name="plus" />Ajouter un bâtiment
          </NuxtLink>
          <NuxtLink
            v-if="project.can.update"
            :to="`/batiments/projets/${project.id}/modifier`"
            class="ui-button ui-button-secondary"
          >
            <AppIcon name="edit" />Modifier le projet
          </NuxtLink>
          <UiButton v-if="project.can.delete" variant="danger" :busy="busy" @click="removeProject">
            <AppIcon name="trash" />Supprimer le projet
          </UiButton>
        </div>
      </section>
      <section class="ui-panel stack">
        <UiTable
          caption="Bâtiments du projet"
          :columns="columns"
          :rows="project.buildings ?? []"
          empty="Aucun bâtiment pour l'instant."
        >
          <template #title="{ row }"
            ><NuxtLink :to="`${buildingBase}/${row.id}`">{{ row.title }}</NuxtLink></template
          >
          <template #age="{ row }">{{ row.age }}</template>
          <template #area="{ row }">{{ formatArea(row.area) }}</template>
          <template #rate="{ row }">{{ formatRate(row.depreciation_rate) }}</template>
          <template #depreciation="{ row }">{{ plain(row.depreciation_value) }}</template>
          <template #new="{ row }">{{ plain(row.new_value) }}</template>
          <template #intrinsic="{ row }">{{ plain(row.intrinsic_value) }}</template>
          <template #actions="{ row }">
            <div class="row-actions">
              <NuxtLink
                :to="`${buildingBase}/${row.id}`"
                class="icon-button"
                :aria-label="`Voir ${row.title}`"
                :title="`Voir ${row.title}`"
              >
                <AppIcon name="eye" />
              </NuxtLink>
              <template v-if="project.can.update">
                <NuxtLink
                  :to="`/batiments/${row.id}/modifier`"
                  class="icon-button"
                  :aria-label="`Modifier ${row.title}`"
                  :title="`Modifier ${row.title}`"
                >
                  <AppIcon name="edit" />
                </NuxtLink>
                <button
                  type="button"
                  class="icon-button is-danger"
                  :disabled="busy"
                  :aria-label="`Supprimer ${row.title}`"
                  :title="`Supprimer ${row.title}`"
                  @click="removeBuilding(row)"
                >
                  <AppIcon name="trash" />
                </button>
              </template>
            </div>
          </template>
        </UiTable>
      </section>
    </template>
    <UiModal
      :open="submitOpen"
      :title="project?.can.validate_directly ? 'Valider le projet' : 'Soumettre le projet'"
      @close="submitOpen = false"
    >
      <form class="stack" novalidate @submit.prevent="submit(false)">
        <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
        <UiNotice v-if="project?.can.validate_directly" kind="info">
          Vous êtes valideur : votre projet sera validé directement et recevra son n° VME.
        </UiNotice>
        <CommitteeFields v-model="members" :errors="fields" />
        <div class="actions modal-actions">
          <UiButton variant="secondary" :disabled="busy" @click="submitOpen = false"
            >Annuler</UiButton
          >
          <UiButton v-if="keepsCommittee" variant="secondary" :busy="busy" @click="submit(true)">
            Resoumettre avec la commission actuelle
          </UiButton>
          <UiButton type="submit" :busy="busy">
            {{ project?.can.validate_directly ? 'Valider' : 'Soumettre' }}
          </UiButton>
        </div>
      </form>
    </UiModal>
    <UiModal :open="rejectOpen" title="Rejeter le projet" @close="rejectOpen = false">
      <form class="stack" novalidate @submit.prevent="reject">
        <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
        <div class="field">
          <label class="field-label" for="motif-rejet">Motif du rejet (facultatif)</label>
          <textarea id="motif-rejet" v-model="reason" class="ui-input" rows="4" maxlength="1000" />
          <p class="field-hint ui-muted">
            Le motif figure dans le courriel envoyé à l’auteur du projet.
          </p>
        </div>
        <div class="actions modal-actions">
          <UiButton variant="secondary" :disabled="busy" @click="rejectOpen = false"
            >Annuler</UiButton
          >
          <UiButton type="submit" variant="danger" :busy="busy">Rejeter</UiButton>
        </div>
      </form>
    </UiModal>
    <TypedConfirm
      :open="typedOpen"
      :subject="project?.name ?? ''"
      :busy="busy"
      @close="typedOpen = false"
      @confirm="destroy"
    />
  </div>
</template>
