<script setup lang="ts">
import type { AdministrativeUnit, Paginated, Section } from '~/types/api'
import type { ApiError } from '~/utils/errors'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Sections et unités administratives — VME' })
const api = useApi()
const { take } = useFlash()
const deletion = useConfirmedDelete()
const q = ref('')
const perPage = ref('12')
const rows = ref<Section[]>([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 12, total: 0 })
const totals = ref({ sections: 0, units: 0 })
const busy = ref(false)
const error = ref('')
const notice = ref('')

async function load(page = meta.value.current_page) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const answer = await api<Paginated<Section> & { totals: typeof totals.value }>(
      '/admin/sections',
      { query: { q: q.value.trim() || undefined, per_page: perPage.value, page } },
    )
    rows.value = answer.data
    meta.value = answer.meta
    totals.value = answer.totals
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    busy.value = false
  }
  // Après une suppression, la dernière page peut être vide.
  if (!error.value && !rows.value.length && page > meta.value.last_page) {
    await load(meta.value.last_page)
  }
}

async function removeSection(section: Section) {
  notice.value = ''
  const message = await deletion.remove(
    `/admin/sections/${section.id}`,
    `Êtes-vous sûr de vouloir supprimer cette section ? (${section.sigle})`,
    'Supprimer la section',
  )
  if (message) {
    notice.value = message
    await load()
  }
}

async function removeUnit(unit: AdministrativeUnit) {
  notice.value = ''
  const message = await deletion.remove(
    `/admin/units/${unit.id}`,
    `Êtes-vous sûr de vouloir supprimer cette UA ? (${unit.sigle})`,
    'Supprimer l’unité administrative',
  )
  if (message) {
    notice.value = message
    await load()
  }
}

onMounted(async () => {
  notice.value = take()
  await load(1)
})
watch(perPage, () => load(1))
useLiveSearch(q, () => load(1), busy)
</script>

<template>
  <div class="stack">
    <div class="page-head">
      <h1>Gestion des sections et unités administratives</h1>
      <NuxtLink to="/admin/sections/nouvelle" class="ui-button">
        <AppIcon name="plus" />Nouvelle section
      </NuxtLink>
    </div>
    <p class="ui-muted">
      {{ totals.sections }} section(s) · {{ totals.units }} unité(s) administrative(s)
    </p>
    <UiNotice v-if="notice" kind="success">{{ notice }}</UiNotice>
    <UiNotice v-if="deletion.error.value" kind="error">{{ deletion.error.value }}</UiNotice>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <section class="ui-panel stack">
      <form class="filters" role="search" @submit.prevent="load(1)">
        <UiField
          v-model="q"
          label="Rechercher une section"
          type="search"
          :maxlength="150"
          hint="Sigle ou nom d’une section ou de l’une de ses unités"
        />
        <UiSelect
          v-model="perPage"
          label="Par page"
          :options="['6', '12', '24'].map((value) => ({ value, label: value }))"
        />
        <UiButton type="submit" :busy="busy">Rechercher</UiButton>
      </form>
      <p v-if="!rows.length" class="ui-muted" role="status">
        {{ busy ? 'Chargement…' : 'Aucune section trouvée!' }}
      </p>
      <div class="section-grid" :aria-busy="busy">
        <article v-for="section in rows" :key="section.id" class="section-card">
          <header class="section-card-head">
            <span class="sigle-badge">{{ section.sigle }}</span>
            <h2 class="section-card-title">
              <NuxtLink :to="`/admin/sections/${section.id}`">{{ section.name }}</NuxtLink>
            </h2>
          </header>
          <details class="section-units">
            <summary>{{ section.units_count ?? 0 }} unité(s)</summary>
            <ul v-if="section.units?.length" class="unit-list">
              <li v-for="unit in section.units" :key="unit.id">
                <div>
                  <span class="sigle-badge is-small">{{ unit.sigle }}</span>
                  <span>{{ unit.name }}</span>
                </div>
                <div class="row-actions">
                  <NuxtLink
                    :to="`/admin/unites/${unit.id}`"
                    class="icon-button"
                    :aria-label="`Voir l’unité ${unit.sigle}`"
                    :title="`Voir l’unité ${unit.sigle}`"
                  >
                    <AppIcon name="eye" />
                  </NuxtLink>
                  <NuxtLink
                    :to="`/admin/unites/${unit.id}/modifier`"
                    class="icon-button"
                    :aria-label="`Modifier l’unité ${unit.sigle}`"
                    :title="`Modifier l’unité ${unit.sigle}`"
                  >
                    <AppIcon name="edit" />
                  </NuxtLink>
                  <button
                    type="button"
                    class="icon-button is-danger"
                    :disabled="deletion.busy.value"
                    :aria-label="`Supprimer l’unité ${unit.sigle}`"
                    :title="`Supprimer l’unité ${unit.sigle}`"
                    @click="removeUnit(unit)"
                  >
                    <AppIcon name="trash" />
                  </button>
                </div>
              </li>
            </ul>
            <p v-else class="ui-muted">Aucune unité administrative associée !</p>
          </details>
          <footer class="row-actions">
            <NuxtLink
              :to="`/admin/unites/nouvelle?section=${section.id}`"
              class="icon-button"
              :aria-label="`Ajouter une unité à ${section.sigle}`"
              :title="`Ajouter une unité à ${section.sigle}`"
            >
              <AppIcon name="plus" />
            </NuxtLink>
            <NuxtLink
              :to="`/admin/sections/${section.id}/modifier`"
              class="icon-button"
              :aria-label="`Modifier la section ${section.sigle}`"
              :title="`Modifier la section ${section.sigle}`"
            >
              <AppIcon name="edit" />
            </NuxtLink>
            <button
              type="button"
              class="icon-button is-danger"
              :disabled="deletion.busy.value"
              :aria-label="`Supprimer la section ${section.sigle}`"
              :title="`Supprimer la section ${section.sigle}`"
              @click="removeSection(section)"
            >
              <AppIcon name="trash" />
            </button>
          </footer>
        </article>
      </div>
      <UiPagination
        :page="meta.current_page"
        :last-page="meta.last_page"
        :total="meta.total"
        :busy="busy"
        @change="load"
      />
    </section>
  </div>
</template>
