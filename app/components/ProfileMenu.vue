<script setup lang="ts">
/**
 * Menu du profil dans l'en-tête : bouton (initiales, nom, rôle actif) qui déplie
 * changement de rôle, mot de passe, profil et déconnexion.
 */
const { user, logout } = useAuth()
const route = useRoute()
const open = ref(false)
const busy = ref(false)
const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)

const fullName = computed(() =>
  user.value ? `${user.value.last_name} ${user.value.first_name}` : '',
)
const initials = computed(() =>
  user.value
    ? `${user.value.last_name.trim().charAt(0)}${user.value.first_name.trim().charAt(0)}`.toLocaleUpperCase(
        'fr-FR',
      )
    : '',
)
const roleLabel = computed(
  () => user.value?.roles.find((role) => role.name === user.value?.active_role)?.label ?? '',
)
const canSwitch = computed(() => (user.value?.roles.length ?? 0) > 1)

function close(focusButton = false) {
  if (!open.value) return
  open.value = false
  if (focusButton) button.value?.focus()
}
function onOutside(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) close()
}
async function leave() {
  if (busy.value) return
  busy.value = true
  try {
    await logout()
  } finally {
    busy.value = false
  }
}

watch(
  () => route.fullPath,
  () => close(),
)
onMounted(() => document.addEventListener('click', onOutside))
onBeforeUnmount(() => document.removeEventListener('click', onOutside))
</script>

<template>
  <div v-if="user" ref="root" class="profile-menu" @keydown.esc="close(true)">
    <button
      ref="button"
      type="button"
      class="profile-button"
      :aria-expanded="open"
      aria-controls="menu-profil"
      @click="open = !open"
    >
      <span class="profile-avatar" aria-hidden="true">{{ initials }}</span>
      <span class="profile-identity">
        <span class="profile-name">{{ fullName }}</span>
        <span v-if="roleLabel" class="profile-role">{{ roleLabel }}</span>
      </span>
      <AppIcon name="chevron-down" :size="18" class="profile-chevron" />
      <span class="visually-hidden">: menu du compte</span>
    </button>
    <div v-if="open" id="menu-profil" class="profile-panel">
      <div class="profile-card">
        <span class="profile-card-name">{{ fullName }}</span>
        <span v-if="roleLabel" class="profile-card-role">{{ roleLabel }}</span>
      </div>
      <nav aria-label="Menu du compte">
        <ul class="profile-links">
          <li v-if="canSwitch">
            <NuxtLink to="/choix-role" class="profile-link">
              <AppIcon name="switch" />Changer de rôle
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/mot-de-passe" class="profile-link is-action">
              <AppIcon name="key" />Mot de passe
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/profil" class="profile-link">
              <AppIcon name="profile" />Mon profil
            </NuxtLink>
          </li>
          <li>
            <button type="button" class="profile-link is-danger" :disabled="busy" @click="leave">
              <AppIcon name="power" />Déconnexion
            </button>
          </li>
        </ul>
      </nav>
    </div>
  </div>
</template>
