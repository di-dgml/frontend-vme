<script setup lang="ts">
import type { ArticleInput } from '~/types/api'
import type { ApiError } from '~/utils/errors'

/**
 * Saisie d’un article. Hors répertoire : seuls famille, désignation, unité et BS sont modifiables (AN-09).
 * La famille propose les familles existantes, la saisie libre reste possible.
 */
const props = withDefaults(
  defineProps<{
    errors: Record<string, string>
    busy: boolean
    submitLabel: string
    withCode?: boolean
    offCatalogue?: boolean
  }>(),
  { withCode: false, offCatalogue: false },
)
const emit = defineEmits<{ submit: [] }>()
const model = defineModel<ArticleInput>({ required: true })
const api = useApi()
const families = ref<string[]>([])
const listId = useId()
const currentYear = new Date().getFullYear()
const years = Array.from({ length: currentYear - 2004 }, (_, index) => String(currentYear - index))
let timer: ReturnType<typeof setTimeout> | undefined

async function suggest(q: string) {
  try {
    const query = { q: q.trim() || undefined }
    families.value = (await api<{ data: string[] }>('/admin/articles/families', { query })).data
  } catch (failure) {
    // Les suggestions sont un confort : la saisie libre reste possible.
    families.value = []
    if ((failure as ApiError).status === 401) throw failure
  }
}

watch(
  () => model.value.family,
  (value) => {
    clearTimeout(timer)
    timer = setTimeout(() => suggest(value), 300)
  },
)
onMounted(() => suggest(''))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <form class="stack" novalidate @submit.prevent="emit('submit')">
    <div class="form-grid">
      <UiField
        v-if="props.withCode && !props.offCatalogue"
        v-model="model.code"
        label="Code"
        required
        :maxlength="50"
        hint="Lettres, chiffres, espaces et tirets."
        :error="errors.code"
      />
      <div class="field">
        <label class="field-label" :for="`${listId}-famille`">
          Famille<span class="ui-muted"> (obligatoire)</span>
        </label>
        <input
          :id="`${listId}-famille`"
          v-model="model.family"
          class="ui-input"
          :list="listId"
          maxlength="255"
          autocomplete="off"
          required
          :aria-invalid="errors.family ? 'true' : undefined"
          :aria-describedby="errors.family ? `${listId}-famille-erreur` : `${listId}-famille-aide`"
        />
        <datalist :id="listId">
          <option v-for="family in families" :key="family" :value="family" />
        </datalist>
        <p :id="`${listId}-famille-aide`" class="field-hint ui-muted">
          Choisissez une famille existante ou saisissez-en une nouvelle.
        </p>
        <p v-if="errors.family" :id="`${listId}-famille-erreur`" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.family }}
        </p>
      </div>
      <UiField
        v-model="model.unit"
        label="Unité de mesure"
        required
        :maxlength="100"
        :error="errors.unit"
      />
      <div v-if="!props.offCatalogue" class="field">
        <UiSelect
          v-model="model.year"
          label="Année (obligatoire)"
          :options="[
            { value: '', label: '— Sélectionner —' },
            ...years.map((value) => ({ value, label: value })),
          ]"
        />
        <p v-if="errors.year" class="field-error ui-error">
          <AppIcon name="error" :size="16" />{{ errors.year }}
        </p>
      </div>
    </div>
    <div class="field">
      <label class="field-label" :for="`${listId}-designation`">
        Désignation<span class="ui-muted"> (obligatoire)</span>
      </label>
      <textarea
        :id="`${listId}-designation`"
        v-model="model.description"
        class="ui-input"
        rows="3"
        maxlength="1000"
        required
        :aria-invalid="errors.description ? 'true' : undefined"
        :aria-describedby="errors.description ? `${listId}-designation-erreur` : undefined"
      />
      <p
        v-if="errors.description"
        :id="`${listId}-designation-erreur`"
        class="field-error ui-error"
      >
        <AppIcon name="error" :size="16" />{{ errors.description }}
      </p>
    </div>
    <div class="form-grid">
      <UiField
        v-if="!props.offCatalogue"
        v-model="model.lower_price"
        label="Borne inférieure (BI, F CFA)"
        required
        :maxlength="16"
        :error="errors.lower_price"
      />
      <UiField
        v-model="model.upper_price"
        label="Borne supérieure (BS, F CFA)"
        required
        :maxlength="16"
        :hint="
          props.offCatalogue
            ? 'Prix unitaire hors répertoire.'
            : 'Prix unitaire retenu pour la valorisation.'
        "
        :error="errors.upper_price"
      />
    </div>
    <div class="actions">
      <UiButton type="submit" :busy="busy">{{ submitLabel }}</UiButton>
      <slot name="secondary" />
    </div>
  </form>
</template>
