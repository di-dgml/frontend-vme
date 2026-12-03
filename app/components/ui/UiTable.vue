<script setup lang="ts" generic="Row extends { id: number | string }">
defineProps<{
  caption: string
  columns: { key: string; label: string; numeric?: boolean }[]
  rows: Row[]
  busy?: boolean
  empty?: string
}>()
defineSlots<Record<string, (props: { row: Row }) => unknown>>()
</script>

<template>
  <div class="table-scroll" tabindex="0" role="region" :aria-label="caption" :aria-busy="busy">
    <table class="table">
      <caption class="visually-hidden">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            :class="{ numeric: column.numeric }"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td v-for="column in columns" :key="column.key" :class="{ numeric: column.numeric }">
            <slot :name="column.key" :row="row" />
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="columns.length" class="table-empty ui-muted">
            {{ busy ? 'Chargement…' : (empty ?? 'Aucun résultat.') }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
