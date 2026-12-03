<script setup lang="ts">
definePageMeta({ permission: 'saisir_batiment' })
useHead({ title: 'Projets de bâtiments valorisés — VME' })
const route = useRoute()
const { user } = useAuth()
const isValidator = computed(() => user.value?.permissions.includes('valider_batiment') ?? false)
const scope = computed<'mine' | 'all'>(() =>
  isValidator.value && route.query.vue === 'toutes' ? 'all' : 'mine',
)
</script>

<template>
  <div class="stack">
    <h1>Projets de bâtiments valorisés</h1>
    <nav v-if="isValidator" class="tabs" aria-label="Projets affichés">
      <NuxtLink
        to="/batiments/valorises"
        class="tab"
        :class="{ 'is-active': scope === 'mine' }"
        :aria-current="scope === 'mine' ? 'page' : undefined"
      >
        Mes valorisations
      </NuxtLink>
      <NuxtLink
        :to="{ path: '/batiments/valorises', query: { vue: 'toutes' } }"
        class="tab"
        :class="{ 'is-active': scope === 'all' }"
        :aria-current="scope === 'all' ? 'page' : undefined"
      >
        Toutes les valorisations
      </NuxtLink>
    </nav>
    <BuildingProjectsTable
      endpoint="/building-projects/valued"
      detail-base="/batiments/projets"
      :scope="scope"
      :show-owner="scope === 'all'"
    />
  </div>
</template>
