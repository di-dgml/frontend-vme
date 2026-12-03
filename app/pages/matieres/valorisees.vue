<script setup lang="ts">
definePageMeta({ permission: 'saisir_matiere' })
useHead({ title: 'Listes valorisées — VME' })
const route = useRoute()
const { user } = useAuth()
const isValidator = computed(() => user.value?.permissions.includes('valider_matiere') ?? false)
const scope = computed<'mine' | 'all'>(() =>
  isValidator.value && route.query.vue === 'tous' ? 'all' : 'mine',
)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>{{ scope === 'all' ? 'Tous les projets' : 'Mes projets' }}</h1>
      <NuxtLink to="/matieres/valorisation" class="ui-button">
        <AppIcon name="plus" />Créer
      </NuxtLink>
    </div>
    <nav v-if="isValidator" class="tabs" aria-label="Listes affichées">
      <NuxtLink
        to="/matieres/valorisees"
        class="tab"
        :class="{ 'is-active': scope === 'mine' }"
        :aria-current="scope === 'mine' ? 'page' : undefined"
      >
        Mes projets
      </NuxtLink>
      <NuxtLink
        :to="{ path: '/matieres/valorisees', query: { vue: 'tous' } }"
        class="tab"
        :class="{ 'is-active': scope === 'all' }"
        :aria-current="scope === 'all' ? 'page' : undefined"
      >
        Tous les projets
      </NuxtLink>
    </nav>
    <ValuedListsTable
      endpoint="/material-lists/valued"
      detail-base="/matieres"
      :scope="scope"
      :show-owner="scope === 'all'"
    />
  </div>
</template>
