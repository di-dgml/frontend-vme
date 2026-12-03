<script setup lang="ts">
import { formatCount } from '~/utils/charts'

/** Compteur du tableau de bord : un libellé, une valeur, un détail facultatif. */
defineProps<{ label: string; value: number; detail?: string; icon?: string; to?: string }>()
const link = resolveComponent('NuxtLink')
</script>

<template>
  <component :is="to ? link : 'div'" :to="to" class="ui-panel stat-tile" :class="{ 'is-link': to }">
    <span class="stat-label"><AppIcon v-if="icon" :name="icon" :size="18" />{{ label }}</span>
    <strong class="stat-value">{{ formatCount(value) }}</strong>
    <span v-if="detail" class="stat-detail ui-muted">{{ detail }}</span>
  </component>
</template>
