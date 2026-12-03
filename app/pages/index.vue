<script setup lang="ts">
import { menuFor } from '~/utils/navigation'

useHead({ title: 'Accueil — VME' })
const { user, exists } = useAuth()
const items = computed(() =>
  user.value ? menuFor(user.value, exists).filter((item) => item.to !== '/') : [],
)
</script>

<template>
  <div v-if="user" class="stack">
    <div>
      <h1>Bienvenue {{ user.last_name }} {{ user.first_name }}</h1>
      <p class="ui-muted">{{ user.roles.map((role) => role.label).join(', ') }}</p>
    </div>
    <UiNotice v-if="!items.length" kind="info">
      Aucun module n’est encore disponible pour ce rôle.
    </UiNotice>
    <div class="cards">
      <NuxtLink v-for="item in items" :key="item.to" :to="item.to" class="ui-panel card-link">
        <AppIcon :name="item.icon" :size="24" /><span>{{ item.label }}</span>
      </NuxtLink>
    </div>
  </div>
</template>
