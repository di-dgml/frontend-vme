<script setup lang="ts">
import type { Backup, BackupSettings } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatDateTime } from '~/utils/audit'
import { WEEKDAYS, backupKind, formatBytes, scheduleLabel } from '~/utils/backups'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Sauvegardes — VME' })
const api = useApi()
const { busy: deleting, error: deleteError, remove } = useConfirmedDelete()
const backups = ref<Backup[]>([])
const settings = ref<BackupSettings | null>(null)
const keyConfigured = ref(true)
const loading = ref(false)
const error = ref('')
const success = ref('')
const working = ref<string | null>(null)
const form = reactive({ enabled: true, frequency: 'weekly', weekday: '0', time: '02:00' })
const formErrors = ref<Record<string, string>>({})
const savingSettings = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const pending = computed(() =>
  backups.value.some((backup) => ['queued', 'creating'].includes(backup.status)),
)
const columns = [
  { key: 'date', label: 'Date' },
  { key: 'status', label: 'Statut' },
  { key: 'trigger', label: 'Déclenchement' },
  { key: 'size', label: 'Taille' },
  { key: 'verified', label: 'Vérifiée' },
  { key: 'actions', label: 'Actions' },
]

async function load() {
  loading.value = true
  try {
    const answer = await api<{ data: Backup[]; settings: BackupSettings; key_configured: boolean }>(
      '/admin/backups',
    )
    backups.value = answer.data
    keyConfigured.value = answer.key_configured
    if (!settings.value) {
      Object.assign(form, { ...answer.settings, weekday: String(answer.settings.weekday) })
    }
    settings.value = answer.settings
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    loading.value = false
  }
  clearTimeout(timer)
  if (pending.value) timer = setTimeout(load, 3000)
}

async function run(action: () => Promise<{ message: string }>, id: string) {
  if (working.value) return
  working.value = id
  error.value = ''
  success.value = ''
  try {
    success.value = (await action()).message
    await load()
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    working.value = null
  }
}

const create = () => run(() => api('/admin/backups', { method: 'POST' }), 'create')
const verify = (backup: Backup) =>
  run(() => api(`/admin/backups/${backup.id}/verify`, { method: 'POST' }), backup.id)

async function destroy(backup: Backup) {
  success.value = ''
  const message = await remove(
    `/admin/backups/${backup.id}`,
    `Supprimer définitivement la sauvegarde du ${formatDateTime(backup.created_at)} ?`,
    'Supprimer la sauvegarde',
  )
  if (message) {
    success.value = message
    await load()
  }
}

async function saveSettings() {
  savingSettings.value = true
  formErrors.value = {}
  error.value = ''
  success.value = ''
  try {
    const answer = await api<{ settings: BackupSettings; message: string }>(
      '/admin/backups/settings',
      {
        method: 'PUT',
        body: { ...form, weekday: Number(form.weekday) },
      },
    )
    settings.value = answer.settings
    success.value = answer.message
  } catch (failure) {
    const apiError = failure as ApiError
    formErrors.value = apiError.fields
    error.value = apiError.message
  } finally {
    savingSettings.value = false
  }
}

onMounted(load)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Sauvegardes</h1>
      <UiButton :busy="working === 'create'" :disabled="pending || !keyConfigured" @click="create">
        <AppIcon name="backups" />Créer une sauvegarde
      </UiButton>
    </div>
    <UiNotice v-if="!keyConfigured" kind="warning">
      La clé de chiffrement des sauvegardes (BACKUP_ENCRYPTION_KEY) n’est pas configurée : aucune
      sauvegarde ne peut être créée.
    </UiNotice>
    <UiNotice v-if="success" kind="success">{{ success }}</UiNotice>
    <UiNotice v-if="error || deleteError" kind="error">{{ error || deleteError }}</UiNotice>

    <section class="ui-panel stack">
      <p class="ui-muted">
        Chaque sauvegarde contient la base de données seule, chiffrée. Elle ne contient ni la
        configuration ni les mots de passe du serveur. Sans la clé de chiffrement, conservée hors du
        serveur, elle est illisible.
      </p>
      <UiTable
        caption="Sauvegardes conservées"
        :columns="columns"
        :rows="backups"
        :busy="loading && !backups.length"
        empty="Aucune sauvegarde."
      >
        <template #date="{ row }">
          {{ formatDateTime(row.created_at) }}
          <span v-if="row.user" class="ui-muted backup-user">par {{ row.user }}</span>
        </template>
        <template #status="{ row }">
          <UiBadge :kind="backupKind(row.status)">{{ row.status_label }}</UiBadge>
          <span v-if="row.error" class="ui-muted backup-user">{{ row.error }}</span>
        </template>
        <template #trigger="{ row }">{{ row.trigger_label }}</template>
        <template #size="{ row }">{{ formatBytes(row.bytes) }}</template>
        <template #verified="{ row }">{{
          row.verified_at ? formatDateTime(row.verified_at) : '—'
        }}</template>
        <template #actions="{ row }">
          <div v-if="row.status === 'ready'" class="row-actions">
            <RowAction
              :href="`/api/admin/backups/${row.id}/download`"
              icon="download"
              :label="`Télécharger la sauvegarde du ${formatDateTime(row.created_at)}`"
              download
              :title="`Empreinte SHA-256 : ${row.sha256}`"
            />
            <RowAction
              icon="shield"
              :label="`Vérifier l’intégrité de la sauvegarde du ${formatDateTime(row.created_at)}`"
              :busy="working === row.id"
              :disabled="!!working"
              @click="verify(row)"
            />
            <RowAction
              icon="trash"
              danger
              :label="`Supprimer la sauvegarde du ${formatDateTime(row.created_at)}`"
              :busy="deleting"
              :disabled="!!working"
              @click="destroy(row)"
            />
          </div>
          <RowAction
            v-else-if="row.status === 'failed'"
            icon="trash"
            danger
            :label="`Supprimer la sauvegarde du ${formatDateTime(row.created_at)}`"
            :busy="deleting"
            @click="destroy(row)"
          />
          <span v-else class="ui-muted" role="status">En cours…</span>
        </template>
      </UiTable>
    </section>

    <section class="ui-panel stack">
      <h2>Sauvegarde automatique</h2>
      <p v-if="settings" class="ui-muted">{{ scheduleLabel(settings) }}</p>
      <form class="stack" novalidate @submit.prevent="saveSettings">
        <label class="choice">
          <input v-model="form.enabled" type="checkbox" />
          <span>Activer la sauvegarde automatique</span>
        </label>
        <div class="filters aligned-filters backup-schedule">
          <UiSelect
            v-model="form.frequency"
            label="Fréquence"
            :options="[
              { value: 'daily', label: 'Quotidienne' },
              { value: 'weekly', label: 'Hebdomadaire' },
            ]"
          />
          <UiSelect
            v-if="form.frequency === 'weekly'"
            v-model="form.weekday"
            label="Jour"
            :options="WEEKDAYS.map((label, index) => ({ value: String(index), label }))"
          />
          <div class="field">
            <label class="field-label" for="backup-time">Heure (Porto-Novo)</label>
            <input
              id="backup-time"
              v-model="form.time"
              class="ui-input"
              type="time"
              required
              :aria-invalid="formErrors.time ? 'true' : undefined"
            />
            <p v-if="formErrors.time" class="field-error ui-error">
              <AppIcon name="error" :size="16" />{{ formErrors.time }}
            </p>
          </div>
        </div>
        <div>
          <UiButton type="submit" :busy="savingSettings">Enregistrer la planification</UiButton>
        </div>
      </form>
      <p class="ui-muted">
        Les sauvegardes anciennes sont supprimées automatiquement : toutes sont gardées 7 jours,
        puis une par jour pendant 16 jours, une par semaine pendant 8 semaines, une par mois pendant
        4 mois et une par an pendant 2 ans (5 000 Mo au plus). La plus récente n’est jamais
        supprimée.
      </p>
    </section>

    <section class="ui-panel stack">
      <h2>Restauration</h2>
      <p>
        Pour protéger les données, la restauration ne se fait pas depuis cet écran. Elle est
        réalisée par l’exploitant sur le serveur avec la commande
        <code>php artisan vme:backup-restore &lt;identifiant&gt; --force</code>. La commande vérifie
        la sauvegarde, sauvegarde d’abord la base actuelle, puis remplace la base en une seule
        opération : en cas d’échec, rien n’est modifié.
      </p>
    </section>
  </div>
</template>
