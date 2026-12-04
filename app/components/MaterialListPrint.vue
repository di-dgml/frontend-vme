<script setup lang="ts">
import type { MaterialList, MaterialListItem, Paginated } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatAmount } from '~/utils/materials'

/**
 * Page d’impression « Liste des Articles Valorisés » (ancien print_list) : prix unitaires figés (AN-13),
 * n° VME figé à la validation (AN-12), commission avec emplacements de signature.
 */
const props = defineProps<{ id: string; apiBase: string; backTo: string }>()
const api = useApi()
const list = ref<MaterialList | null>(null)
const items = ref<MaterialListItem[]>([])
const loading = ref(true)
const error = ref('')
const today = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Porto-Novo' }).format(new Date())
const shortDate = (value: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    timeZone: 'Africa/Porto-Novo',
  }).format(new Date(value))
const plain = (value: string | number) => formatAmount(value).replace(' F CFA', '')
const printPage = () => window.print()

onMounted(async () => {
  try {
    list.value = (await api<{ data: MaterialList }>(`${props.apiBase}/${props.id}`)).data
    // Toutes les lignes, par pages de 500, pour l’impression complète.
    for (let page = 1; ; page++) {
      const answer = await api<Paginated<MaterialListItem>>(`${props.apiBase}/${props.id}/items`, {
        query: { page, per_page: 500 },
      })
      items.value.push(...answer.data)
      if (page >= answer.meta.last_page) break
    }
  } catch (failure) {
    error.value = (failure as ApiError).message
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="print-page">
    <div class="no-print actions print-toolbar">
      <UiButton :disabled="loading || !list" @click="printPage">
        <AppIcon name="printer" />Imprimer
      </UiButton>
      <NuxtLink :to="backTo" class="ui-button ui-button-secondary">Retour</NuxtLink>
    </div>
    <UiNotice v-if="error" kind="error">{{ error }}</UiNotice>
    <p v-if="loading" class="ui-muted" role="status">Préparation de l’impression…</p>
    <article v-if="list && !loading">
      <img
        class="print-logo"
        src="/images/vme-logo.png"
        width="1024"
        height="1024"
        alt="VME — Plateforme nationale de valorisation des matières et bâtiments de l’État"
      />
      <h1 class="print-title">Liste des Articles Valorisés</h1>
      <div class="print-info">
        <div>
          <div><strong>Dossier :</strong> {{ list.name }}</div>
          <div><strong>Date de création :</strong> {{ shortDate(list.created_at) }}</div>
          <div><strong>Nombre d'articles :</strong> {{ list.items_count }}</div>
          <div v-if="list.unit?.section">
            <strong>Section :</strong> {{ list.unit.section.name }} ({{ list.unit.section.sigle }})
          </div>
          <div v-if="list.unit">
            <strong>Unité administrative :</strong> {{ list.unit.name }} ({{ list.unit.sigle }})
          </div>
        </div>
        <div class="print-number">
          <strong>VME N°</strong>
          {{
            list.status === 'validated' && list.reference_number
              ? list.reference_number
              : '-------------------------------------------'
          }}
        </div>
      </div>
      <div
        class="print-table-scroll"
        tabindex="0"
        role="region"
        aria-label="Liste valorisée, défilement horizontal"
      >
        <table class="print-table">
          <thead>
            <tr>
              <th>ANNEE</th>
              <th>CODE</th>
              <th>FAMILLE</th>
              <th>DÉSIGNATION</th>
              <th>VALEUR UNITAIRE</th>
              <th>QTÉ</th>
              <th>VALEUR TOTALE</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.id">
              <td class="center">{{ item.year }}</td>
              <td class="center">{{ item.code }}</td>
              <td>{{ item.family }}</td>
              <td>{{ item.description }}</td>
              <td class="numeric">{{ plain(item.unit_price) }}</td>
              <td class="center">{{ item.quantity }}</td>
              <td class="numeric">{{ plain(item.total) }}</td>
            </tr>
            <tr v-if="!items.length">
              <td colspan="7" class="center">Aucun article valorisé trouvé.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="print-total">
        <strong>TOTAL GÉNÉRAL :</strong> {{ plain(list.total_amount) }} FCFA
      </p>
      <p>
        Editer le <strong>{{ today }}</strong>
      </p>
      <section class="print-signatures">
        <h2>La commission d'évaluation</h2>
        <div class="print-members">
          <div v-for="(member, index) in list.committee ?? []" :key="index" class="print-member">
            <div>{{ member.last_name }} {{ member.first_names }} ({{ member.title }})</div>
            <div class="print-signature-line" />
          </div>
        </div>
      </section>
    </article>
  </div>
</template>
