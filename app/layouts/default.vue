<script setup lang="ts">
import { menuFor } from '~/utils/navigation'

// Compte (changer de rôle, profil, mot de passe, déconnexion) : menu du profil dans l'en-tête.
const { user, exists, home } = useAuth()
const route = useRoute()
const open = ref(false)
const items = computed(() => (user.value ? menuFor(user.value, exists) : []))
const collapsed = ref(false)
const groups = computed(() =>
  [
    {
      label: 'Tableau de bord',
      items: items.value.filter((i) => ['/', '/admin', '/tableau-de-bord'].includes(i.to)),
    },
    {
      label: 'Valorisation & référentiels',
      items: items.value.filter(
        (i) =>
          !['/', '/admin', '/tableau-de-bord'].includes(i.to) &&
          !/utilisateurs|roles|statistiques|journal|sauvegardes/.test(i.to),
      ),
    },
    { label: 'Analyse & pilotage', items: items.value.filter((i) => /statistiques/.test(i.to)) },
    {
      label: 'Administration',
      items: items.value.filter((i) => /utilisateurs|roles|journal|sauvegardes/.test(i.to)),
    },
  ].filter((group) => group.items.length),
)
const currentLabel = computed(
  () =>
    [...items.value]
      .sort((a, b) => b.to.length - a.to.length)
      .find((i) =>
        i.to === '/'
          ? route.path === '/'
          : route.path === i.to || route.path.startsWith(i.to + '/'),
      )?.label ?? 'Mon espace',
)
watch(
  () => route.fullPath,
  () => (open.value = false),
)
</script>

<template>
  <div class="ui-app shell" :class="{ 'nav-collapsed': collapsed }" @keydown.esc="open = false">
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <header class="shell-header">
      <NuxtLink :to="home()" class="shell-brand">
        <span class="shell-logo" aria-hidden="true">
          <img src="/images/vme-logo.png" width="1024" height="1024" alt="" />
        </span>
        <span class="brand-copy"
          ><strong>VME</strong><small>Valorisation des Matières de l’État</small></span
        >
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
        <PwaInstall />
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
    <div class="shell-body">
      <button v-if="open" class="nav-overlay" aria-label="Fermer le menu" @click="open = false" />
      <nav
        id="menu-principal"
        class="shell-nav"
        :class="{ 'is-open': open }"
        aria-label="Menu principal"
      >
        <button
          class="nav-collapse icon-button"
          :aria-label="collapsed ? 'Déplier le menu' : 'Replier le menu'"
          :aria-expanded="!collapsed"
          @click="collapsed = !collapsed"
        >
          <AppIcon :name="collapsed ? 'next' : 'previous'" :size="16" />
        </button>
        <section v-for="group in groups" :key="group.label" class="nav-group">
          <p class="nav-group-title">{{ group.label }}</p>
          <NuxtLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="shell-link"
            :title="item.label"
            ><AppIcon :name="item.icon" /><span>{{ item.label }}</span></NuxtLink
          >
        </section>
        <div class="nav-decoration" aria-hidden="true" />
      </nav>
      <main id="contenu" class="shell-main" tabindex="-1">
        <nav class="breadcrumb" aria-label="Fil d’Ariane">
          <NuxtLink to="/">VME</NuxtLink><AppIcon name="next" :size="12" /><span>{{
            currentLabel
          }}</span>
        </nav>
        <slot />
        <footer class="shell-footer">
          VME · Direction Générale du Matériel et de la Logistique
        </footer>
      </main>
    </div>
    <PwaUpdate />
  </div>
</template>
