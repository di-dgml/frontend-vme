<script setup lang="ts">
import { menuFor } from '~/utils/navigation'

// Compte (changer de rôle, profil, mot de passe, déconnexion) : menu du profil dans l'en-tête.
const { user, exists } = useAuth()
const route = useRoute()
const open = ref(false)
const items = computed(() => (user.value ? menuFor(user.value, exists) : []))
watch(
  () => route.fullPath,
  () => (open.value = false),
)
</script>

<template>
  <div class="ui-app shell">
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <header class="shell-header">
      <NuxtLink to="/" class="shell-brand">
        <span class="shell-logo" aria-hidden="true">
          <img src="/images/vme-identite.png" width="1774" height="887" alt="" />
        </span>
        VME
      </NuxtLink>
      <button
        type="button"
        class="icon-button shell-menu-button"
        :aria-expanded="open"
        aria-controls="menu-principal"
        aria-label="Menu principal"
        @click="open = !open"
      >
        <AppIcon :name="open ? 'close' : 'menu'" />
      </button>
      <div v-if="user" class="shell-actions">
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
    <div class="shell-body">
      <nav
        id="menu-principal"
        class="shell-nav"
        :class="{ 'is-open': open }"
        aria-label="Menu principal"
      >
        <NuxtLink v-for="item in items" :key="item.to" :to="item.to" class="shell-link">
          <AppIcon :name="item.icon" />{{ item.label }}
        </NuxtLink>
      </nav>
      <main id="contenu" class="shell-main" tabindex="-1"><slot /></main>
    </div>
  </div>
</template>
