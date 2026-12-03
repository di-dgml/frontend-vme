<script setup lang="ts">
import { formatCount } from '~/utils/charts'

/**
 * Barres horizontales classées, une seule teinte (part d’un tout comparée entre catégories) : remplace l’anneau de
 * l’ancien écran, plus lisible pour comparer des valeurs proches. Nom et valeur écrits en clair, info-bulle, vue tableau.
 */
const props = defineProps<{
  title: string
  items: { label: string; value: number }[]
  unit: string
  note?: string
}>()
const showTable = ref(false)
const active = ref<number | null>(null)
const titleId = useId()
const max = computed(() => Math.max(1, ...props.items.map((item) => item.value)))
</script>

<template>
  <figure class="chart" :aria-labelledby="titleId">
    <div class="chart-head">
      <h2 :id="titleId">{{ title }}</h2>
      <button
        type="button"
        class="link-button"
        :aria-pressed="showTable"
        @click="showTable = !showTable"
      >
        {{ showTable ? 'Voir le graphique' : 'Voir le tableau' }}
      </button>
    </div>
    <ul v-if="!showTable" class="bar-list">
      <li
        v-for="(item, index) in items"
        :key="item.label"
        tabindex="0"
        :aria-label="`${item.label} : ${formatCount(item.value)} ${unit}`"
        :class="{ 'is-active': active === index }"
        @mouseenter="active = index"
        @mouseleave="active = null"
        @focus="active = index"
        @blur="active = null"
      >
        <span class="bar-name">{{ item.label }}</span>
        <span class="bar-track" aria-hidden="true">
          <span class="bar-fill" :style="{ width: `${(item.value / max) * 100}%` }" />
        </span>
        <span class="bar-value">{{ formatCount(item.value) }}</span>
        <span v-if="active === index" class="bar-tooltip" role="tooltip">
          {{ item.label }} : {{ formatCount(item.value) }} {{ unit }}
        </span>
      </li>
    </ul>
    <table v-else class="table chart-table">
      <caption class="visually-hidden">
        {{
          title
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Rôle</th>
          <th scope="col" class="numeric">{{ unit }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.label">
          <td>{{ item.label }}</td>
          <td class="numeric">{{ formatCount(item.value) }}</td>
        </tr>
      </tbody>
    </table>
    <figcaption v-if="note" class="ui-muted chart-note">{{ note }}</figcaption>
  </figure>
</template>
