<script setup lang="ts">
import type { AdminUser } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import type { UserAction } from '~/composables/useUserActions'
import { formatDateTime } from '~/utils/audit'
import { displayName, statusKind } from '~/utils/users'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Détails de l’utilisateur — VME' })
const route = useRoute()
const api = useApi()
const { flash, take } = useFlash()
const { busy: acting, message: actionMessage, failed: actionFailed, run } = useUserActions()
const user = ref<AdminUser | null>(null)
const error = ref('')
const notice = ref('')
const id = computed(() => String(route.params.id))

async function load() {
  error.value = ''
  try {
    user.value = (await api<{ data: AdminUser }>(`/admin/users/${id.value}`)).data
  } catch (failure) {
    error.value = (failure as ApiError).message
  }
}

async function act(action: UserAction) {
  if (!user.value) return
  notice.value = ''
  if (!(await run(action, user.value))) return
  notice.value = actionMessage.value
  if (action === 'delete') {
    flash.value = actionMessage.value
    await navigateTo('/admin/utilisateurs')
    return
  }
  await load()
}

onMounted(async () => {
  notice.value = take()
  await load()
})
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/utilisateurs">← Retour à la liste</NuxtLink></p>
    <h1>Détails de l’utilisateur</h1>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="actionFailed" kind="error">{{ actionMessage }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section v-if="user" class="ui-panel stack">
      <div class="page-head">
        <h2>{{ displayName(user) }}</h2>
        <UiBadge :kind="statusKind(user.status)">{{ user.status_label }}</UiBadge>
      </div>
      <dl class="details">
        <div>
          <dt>Adresse e-mail</dt>
          <dd>{{ user.email }}</dd>
        </div>
        <div>
          <dt>Sexe</dt>
          <dd>{{ user.gender }}</dd>
        </div>
        <div>
          <dt>Rôle(s)</dt>
          <dd>{{ user.roles.map((role) => role.label).join(', ') || '—' }}</dd>
        </div>
        <div>
          <dt>Statut</dt>
          <dd>{{ user.status_label }}</dd>
        </div>
        <div>
          <dt>Créé le</dt>
          <dd>{{ formatDateTime(user.created_at) }}</dd>
        </div>
        <div>
          <dt>Créé par</dt>
          <dd>{{ user.created_by?.name ?? '—' }}</dd>
        </div>
        <div>
          <dt>Dernière mise à jour</dt>
          <dd>{{ formatDateTime(user.updated_at) }}</dd>
        </div>
        <div>
          <dt>Dernière connexion</dt>
          <dd>{{ user.last_login_at ? formatDateTime(user.last_login_at) : 'Jamais' }}</dd>
        </div>
      </dl>
      <UiNotice v-if="user.is_self" kind="info">
        C’est votre propre compte : modifiez-le depuis
        <NuxtLink to="/profil">votre profil</NuxtLink>.
      </UiNotice>
      <div class="actions">
        <NuxtLink
          v-if="user.can.update"
          :to="`/admin/utilisateurs/${user.id}/modifier`"
          class="ui-button"
        >
          <AppIcon name="edit" />Modifier
        </NuxtLink>
        <UiButton
          v-if="user.status === 'inactive' && user.can.send_activation"
          variant="secondary"
          :busy="acting"
          @click="act('activation')"
        >
          <AppIcon name="mail" />Renvoyer le lien d’activation
        </UiButton>
        <UiButton
          v-if="user.status !== 'suspended' && user.can.suspend"
          variant="secondary"
          :busy="acting"
          @click="act('suspend')"
        >
          <AppIcon name="ban" />Suspendre
        </UiButton>
        <UiButton
          v-if="user.status === 'suspended' && user.can.reactivate"
          variant="secondary"
          :busy="acting"
          @click="act('reactivate')"
        >
          <AppIcon name="reactivate" />Réactiver
        </UiButton>
        <UiButton v-if="user.can.delete" variant="danger" :busy="acting" @click="act('delete')">
          <AppIcon name="trash" />Supprimer
        </UiButton>
      </div>
    </section>
  </div>
</template>
