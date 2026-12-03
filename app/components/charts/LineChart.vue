<script setup lang="ts">
import { formatCount, niceScale } from '~/utils/charts'

/**
 * Courbe d’une seule série (ex. articles ajoutés par mois) en SVG, sans bibliothèque : trait 2 px, points ≥ 8 px,
 * grille discrète, info-bulle au survol ou au clavier, vue tableau. Une seule série : pas de légende, le titre la nomme.
 */
const props = defineProps<{
  title: string
  points: { label: string; value: number }[]
  unit: string
}>()
const width = 640
const height = 260
const pad = { top: 16, right: 20, bottom: 36, left: 52 }
const active = ref<number | null>(null)
const showTable = ref(false)
const titleId = useId()

const scale = computed(() => niceScale(Math.max(0, ...props.points.map((point) => point.value))))
const step = computed(() => (width - pad.left - pad.right) / Math.max(1, props.points.length - 1))
const x = (index: number) => pad.left + index * step.value
const y = (value: number) =>
  pad.top + (height - pad.top - pad.bottom) * (1 - value / scale.value.max)
const path = computed(() =>
  props.points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.value)}`).join(' '),
)
const summary = computed(() =>
  props.points.map((point) => `${point.label} : ${formatCount(point.value)}`).join(', '),
)
const tooltip = computed(() => {
  if (active.value === null) return null
  const point = props.points[active.value]
  if (!point) return null
  const left = Math.min(Math.max(x(active.value), pad.left + 60), width - pad.right - 60)
  return { point, left, top: Math.max(y(point.value) - 44, 4) }
})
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
    <div v-if="!showTable" class="chart-canvas">
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        role="img"
        :aria-label="`${title} : ${summary}`"
        @mouseleave="active = null"
      >
        <g class="chart-grid">
          <template v-for="tick in scale.ticks" :key="tick">
            <line :x1="pad.left" :x2="width - pad.right" :y1="y(tick)" :y2="y(tick)" />
            <text :x="pad.left - 8" :y="y(tick) + 4" text-anchor="end">
              {{ formatCount(tick) }}
            </text>
          </template>
        </g>
        <g class="chart-axis">
          <text
            v-for="(point, index) in points"
            :key="point.label"
            :x="x(index)"
            :y="height - 12"
            text-anchor="middle"
          >
            {{ point.label }}
          </text>
        </g>
        <line
          v-if="active !== null"
          class="chart-crosshair"
          :x1="x(active)"
          :x2="x(active)"
          :y1="pad.top"
          :y2="height - pad.bottom"
        />
        <path class="chart-line" :d="path" />
        <circle
          v-for="(point, index) in points"
          :key="`p-${point.label}`"
          class="chart-point"
          :class="{ 'is-active': active === index }"
          :cx="x(index)"
          :cy="y(point.value)"
          r="5"
        />
        <!-- Zones de survol plus larges que les points ; atteignables au clavier. -->
        <rect
          v-for="(point, index) in points"
          :key="`h-${point.label}`"
          class="chart-hit"
          :x="x(index) - step / 2"
          :y="pad.top"
          :width="step"
          :height="height - pad.top - pad.bottom"
          tabindex="0"
          :aria-label="`${point.label} : ${formatCount(point.value)} ${unit}`"
          @mouseenter="active = index"
          @focus="active = index"
          @blur="active = null"
        />
        <g
          v-if="tooltip"
          class="chart-tooltip"
          :transform="`translate(${tooltip.left - 60}, ${tooltip.top})`"
        >
          <rect width="120" height="36" rx="6" />
          <text x="60" y="15" text-anchor="middle" class="chart-tooltip-label">
            {{ tooltip.point.label }}
          </text>
          <text x="60" y="30" text-anchor="middle" class="chart-tooltip-value">
            {{ formatCount(tooltip.point.value) }} {{ unit }}
          </text>
        </g>
      </svg>
    </div>
    <table v-else class="table chart-table">
      <caption class="visually-hidden">
        {{
          title
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Mois</th>
          <th scope="col" class="numeric">{{ unit }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="point in points" :key="point.label">
          <td>{{ point.label }}</td>
          <td class="numeric">{{ formatCount(point.value) }}</td>
        </tr>
      </tbody>
    </table>
  </figure>
</template>
