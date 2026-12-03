<script setup lang="ts">
import type { CommitteeMember, MaterialList } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { formatAmount, listStatusKind } from '~/utils/materials'

/**
 * Détail d’une liste : en-tête, commission, lignes paginées et actions du circuit de validation.
 * Les boutons suivent les droits renvoyés par le serveur, qui contrôle de nouveau chaque action.
 */
const props = defineProps<{ id: string; apiBase: string; backTo: string; pagesBase: string }>()
const api = useApi()
const { ask } = useAppConfirm()
const { flash, take } = useFlash()
const deletion = useConfirmedDelete()
const list = ref<MaterialList | null>(null)
const error = ref('')
const notice = ref('')
const busy = ref(false)
const refreshKey = ref(0)
const submitOpen = ref(false)
const rejectOpen = ref(false)
const members = ref<CommitteeMember[]>([])
const reason = ref('')
const errors = ref<Record<string, string>>({})
const exportBase = computed(() => `/api${props.apiBase}/${props.id}/export`)
const keepsCommittee = computed(
  () => list.value?.status === 'refused' && (list.value.committee?.length ?? 0) > 0,
)

async function load() {
  try {
    list.value = (await api<{ data: MaterialList }>(`${props.apiBase}/${props.id}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

async function act(path: string, body: Record<string, unknown> = {}): Promise<boolean> {
  if (busy.value || !list.value) return false
  busy.value = true
  error.value = ''
  notice.value = ''
  errors.value = {}
  try {
    const answer = await api<{ data: MaterialList; message: string }>(
      `/material-lists/${list.value.id}/${path}`,
      { method: 'POST', body },
    )
    list.value = answer.data
    notice.value = answer.message
    refreshKey.value++
    return true
  } catch (failure) {
    const apiError = failure as ApiError
    errors.value = apiError.fields
    error.value = apiError.message
    return false
  } finally {
    busy.value = false
  }
}

function openSubmit() {
  const current = list.value?.committee ?? []
  members.value = current.length
    ? current.map((member) => ({ ...member }))
    : [{ last_name: '', first_names: '', title: '' }]
  errors.value = {}
  submitOpen.value = true
}

async function submit(keep: boolean) {
  if (await act('submit', keep ? {} : { members: members.value })) submitOpen.value = false
}

async function validate() {
  if (
    await ask('Valider ce projet ? Le n° VME lui sera attribué et ne changera plus.', {
      title: 'Valider le projet',
      confirmLabel: 'Valider',
    })
  ) {
    await act('validate')
  }
}

async function reject() {
  if (await act('reject', { reason: reason.value })) {
    rejectOpen.value = false
    reason.value = ''
  }
}

async function remove() {
  if (!list.value) return
  const message = await deletion.remove(
    `${props.apiBase}/${list.value.id}`,
    'Êtes-vous sûr de vouloir supprimer cette liste ? Cette action est irréversible.',
    'Supprimer la liste',
  )
  if (message) {
    flash.value = message
    await navigateTo(props.backTo)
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
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error && !submitOpen && !rejectOpen" kind="error">{{ error }}</UiNotice>
    <template v-if="list">
      <div class="page-head">
        <h1>{{ list.name }}</h1>
        <UiBadge :kind="listStatusKind(list.status)">{{ list.status_label }}</UiBadge>
      </div>
      <UiNotice v-if="list.status === 'refused'" kind="warning">
        Projet retourné{{ list.rejected_at ? ` le ${formatDateTime(list.rejected_at)}` : '' }}.
        {{ list.rejection_reason ? `Motif : ${list.rejection_reason}` : 'Aucun motif indiqué.' }}
      </UiNotice>
      <section class="ui-panel stack">
        <dl class="details">
          <div>
            <dt>N° VME</dt>
            <dd>{{ list.reference_number ?? '----' }}</dd>
          </div>
          <div>
            <dt>Section</dt>
            <dd>{{ list.unit?.section?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Unité administrative</dt>
            <dd>{{ list.unit ? `${list.unit.name} (${list.unit.sigle})` : '—' }}</dd>
          </div>
          <div>
            <dt>Opérateur</dt>
            <dd>{{ list.owner ?? '—' }}</dd>
          </div>
          <div>
            <dt>Créée le</dt>
            <dd>{{ formatDateTime(list.created_at) }}</dd>
          </div>
          <div v-if="list.submitted_at">
            <dt>Soumise le</dt>
            <dd>{{ formatDateTime(list.submitted_at) }}</dd>
          </div>
          <div v-if="list.validated_at">
            <dt>Validée le</dt>
            <dd>{{ formatDateTime(list.validated_at) }}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{{ formatAmount(list.total_amount) }} ({{ list.items_count }} article(s))</dd>
          </div>
        </dl>
        <div v-if="list.committee?.length" class="stack">
          <h2>Commission d’évaluation</h2>
          <ul class="committee-list">
            <li v-for="(member, index) in list.committee" :key="index">
              {{ member.last_name }} {{ member.first_names }} ({{ member.title }})
            </li>
          </ul>
        </div>
        <div class="actions">
          <UiButton v-if="list.can.submit" :busy="busy" @click="openSubmit">
            <AppIcon name="check" />{{ list.can.validate_directly ? 'Valider' : 'Soumettre' }}
          </UiButton>
          <template v-if="list.can.decide">
            <UiButton :busy="busy" @click="validate"><AppIcon name="check" />Valider</UiButton>
            <UiButton variant="secondary" :disabled="busy" @click="rejectOpen = true">
              <AppIcon name="reactivate" />Retourner
            </UiButton>
          </template>
          <NuxtLink
            v-if="list.can.update"
            :to="`${pagesBase}/${list.id}/modifier`"
            class="ui-button ui-button-secondary"
          >
            <AppIcon name="edit" />Modifier
          </NuxtLink>
          <NuxtLink
            v-if="list.can.committee && list.committee?.length"
            :to="`${pagesBase}/${list.id}/commission`"
            class="ui-button ui-button-secondary"
          >
            <AppIcon name="users" />Modifier la commission
          </NuxtLink>
          <NuxtLink
            :to="`${pagesBase}/${list.id}/impression`"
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
          <UiButton
            v-if="list.can.delete"
            variant="danger"
            :busy="deletion.busy.value"
            @click="remove"
          >
            <AppIcon name="trash" />Supprimer
          </UiButton>
        </div>
      </section>
      <MaterialListLines
        :api-base="`${apiBase}/${list.id}`"
        :total="list.total_amount"
        :refresh-key="refreshKey"
      />
    </template>

    <UiModal
      :open="submitOpen"
      :title="list?.can.validate_directly ? 'Valider le projet' : 'Soumettre le projet'"
      @close="submitOpen = false"
    >
      <form class="stack" novalidate @submit.prevent="submit(false)">
        <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
        <UiNotice v-if="list?.can.validate_directly" kind="info">
          Vous êtes valideur : votre projet sera validé directement et recevra son n° VME.
        </UiNotice>
        <CommitteeFields v-model="members" :errors="errors" />
        <div class="actions modal-actions">
          <UiButton variant="secondary" :disabled="busy" @click="submitOpen = false"
            >Annuler</UiButton
          >
          <UiButton v-if="keepsCommittee" variant="secondary" :busy="busy" @click="submit(true)">
            Resoumettre avec la commission actuelle
          </UiButton>
          <UiButton type="submit" :busy="busy">
            {{ list?.can.validate_directly ? 'Valider' : 'Soumettre' }}
          </UiButton>
        </div>
      </form>
    </UiModal>

    <UiModal :open="rejectOpen" title="Retourner le projet" @close="rejectOpen = false">
      <form class="stack" novalidate @submit.prevent="reject">
        <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
        <div class="field">
          <label class="field-label" for="motif-retour">Motif du retour (facultatif)</label>
          <textarea id="motif-retour" v-model="reason" class="ui-input" rows="4" maxlength="1000" />
          <p class="field-hint ui-muted">
            Le motif figure dans le courriel envoyé à l’auteur du projet.
          </p>
        </div>
        <div class="actions modal-actions">
          <UiButton variant="secondary" :disabled="busy" @click="rejectOpen = false"
            >Annuler</UiButton
          >
          <UiButton type="submit" variant="danger" :busy="busy">Retourner</UiButton>
        </div>
      </form>
    </UiModal>
  </div>
</template>
