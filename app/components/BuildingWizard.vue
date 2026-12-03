<script setup lang="ts">
import type {
  Article,
  Building,
  BuildingPreview,
  BuildingProject,
  ReferenceOption,
} from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { formatAmount } from '~/utils/materials'
import {
  OLD_AGE,
  TRADES,
  buildingAge,
  formatArea,
  formatRate,
  parseArea,
  rateFormula,
  stepErrors,
} from '~/utils/buildings'

/**
 * Assistant « bâtiment » en 4 étapes (ancien operateur/buildings/create) : projet, section et UA ; bâtiment ;
 * mode et vétusté ; résumé. Le résumé est calculé par le serveur (aperçu) avec le calcul qui sera enregistré.
 */
const props = defineProps<{ buildingId?: string; presetProject?: string }>()
const api = useApi()
const { flash } = useFlash()
const STEPS = ['Projet', 'Bâtiment', 'Mode et vétusté', 'Résumé']
const step = ref(1)
const projects = ref<BuildingProject[]>([])
const sections = ref<ReferenceOption[]>([])
const units = ref<ReferenceOption[]>([])
const reference = ref<Article | null>(null)
const preview = ref<BuildingPreview | null>(null)
const errors = ref<Record<string, string>>({})
const failure = ref('')
const busy = ref(false)
const loaded = ref(false)
const version = ref<number | null>(null)
const form = ref({
  building_project_id: props.presetProject ?? '',
  section_id: '',
  administrative_unit_id: '',
  title: '',
  area: '',
  construction_year: '',
  evaluation_year: String(new Date().getFullYear()),
  mode: 'trades',
  trades: TRADES.map(() => ''),
  reference_article_id: '',
  numerator: '1',
  denominator: '100',
})
const age = computed(() => buildingAge(form.value.construction_year, form.value.evaluation_year))
const project = computed(() =>
  projects.value.find((item) => String(item.id) === form.value.building_project_id),
)

watch(reference, (value) => (form.value.reference_article_id = value ? String(value.id) : ''))

async function loadUnits(sectionId: string) {
  units.value = sectionId
    ? (await api<{ data: ReferenceOption[] }>(`/sections/${sectionId}/units`)).data
    : []
}

watch(
  () => form.value.section_id,
  async (sectionId, previous) => {
    await loadUnits(sectionId)
    if (
      previous &&
      !units.value.some((unit) => String(unit.id) === form.value.administrative_unit_id)
    ) {
      form.value.administrative_unit_id = ''
    }
  },
)

// Q22 : l’UA du projet est proposée par défaut, une autre UA reste possible.
watch(project, (value) => {
  if (value?.unit && !form.value.administrative_unit_id) {
    form.value.section_id = value.unit.section ? String(value.unit.section.id) : ''
    form.value.administrative_unit_id = String(value.unit.id)
  }
})

function payload() {
  const historical = form.value.mode === 'historical'
  const ratio = age.value !== null && age.value <= OLD_AGE
  return {
    building_project_id: Number(form.value.building_project_id) || null,
    administrative_unit_id: Number(form.value.administrative_unit_id) || null,
    title: form.value.title,
    area: parseArea(form.value.area) ?? form.value.area,
    construction_year: Number(form.value.construction_year) || null,
    evaluation_year: Number(form.value.evaluation_year) || null,
    mode: form.value.mode,
    numerator: ratio ? Number(form.value.numerator) || null : null,
    denominator: ratio ? Number(form.value.denominator) || null : null,
    trades: historical
      ? undefined
      : form.value.trades.map((cost) => Number(cost.replace(/\s/g, '')) || null),
    reference_article_id: historical ? Number(form.value.reference_article_id) || null : null,
    version: version.value,
  }
}

async function next() {
  errors.value = stepErrors(step.value, form.value)
  failure.value = ''
  if (Object.keys(errors.value).length) return
  if (step.value === 3) {
    busy.value = true
    try {
      preview.value = (
        await api<{ data: BuildingPreview }>('/buildings/preview', {
          method: 'POST',
          body: payload(),
        })
      ).data
    } catch (error) {
      const apiError = error as ApiError
      errors.value = apiError.fields
      failure.value = apiError.message
      return
    } finally {
      busy.value = false
    }
  }
  step.value = Math.min(4, step.value + 1)
}

function back() {
  errors.value = {}
  step.value = Math.max(1, step.value - 1)
}

async function save() {
  busy.value = true
  failure.value = ''
  try {
    const path = props.buildingId ? `/buildings/${props.buildingId}` : '/buildings'
    const answer = await api<{ data: Building; message: string }>(path, {
      method: props.buildingId ? 'PUT' : 'POST',
      body: payload(),
    })
    flash.value = answer.message
    await navigateTo(`/batiments/projets/${answer.data.building_project_id}`)
  } catch (error) {
    const apiError = error as ApiError
    errors.value = apiError.fields
    failure.value = apiError.message
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  try {
    const [editable, list] = await Promise.all([
      api<{ data: BuildingProject[] }>('/building-projects/editable'),
      api<{ data: ReferenceOption[] }>('/sections'),
    ])
    projects.value = editable.data
    sections.value = list.data
    if (props.buildingId) {
      const building = (await api<{ data: Building }>(`/buildings/${props.buildingId}`)).data
      form.value = {
        building_project_id: String(building.building_project_id),
        section_id: building.unit?.section ? String(building.unit.section.id) : '',
        administrative_unit_id: building.unit ? String(building.unit.id) : '',
        title: building.title,
        area: building.area,
        construction_year: String(building.construction_year),
        evaluation_year: String(building.evaluation_year),
        mode: building.mode,
        trades: TRADES.map((_, index) => building.trades?.[index]?.cost ?? ''),
        reference_article_id: building.reference?.id ? String(building.reference.id) : '',
        numerator: String(building.numerator ?? 1),
        denominator: String(building.denominator ?? 100),
      }
      if (building.reference?.id) {
        reference.value = {
          id: building.reference.id,
          code: building.reference.code ?? '',
          description: building.reference.description ?? '',
          year: building.reference.year ?? '',
          upper_price: building.reference.unit_price,
        } as Article
      }
      await loadUnits(form.value.section_id)
    }
    loaded.value = true
  } catch (error) {
    failure.value = (error as ApiError).message
  }
})
</script>

<template>
  <div class="stack">
    <ol class="wizard-steps" aria-label="Étapes">
      <li
        v-for="(label, index) in STEPS"
        :key="label"
        :class="{ 'is-active': step === index + 1, 'is-done': step > index + 1 }"
        :aria-current="step === index + 1 ? 'step' : undefined"
      >
        <span class="wizard-number">{{ index + 1 }}</span>{{ label }}
      </li>
    </ol>
    <UiNotice v-if="failure" kind="error">{{ failure }}</UiNotice>
    <section v-if="loaded" class="ui-panel stack">
      <template v-if="step === 1">
        <h2>Nom du projet</h2>
        <UiNotice v-if="!projects.length" kind="warning">
          Aucun projet modifiable :
          <NuxtLink to="/batiments/projets/nouveau">créez d’abord un projet</NuxtLink>.
        </UiNotice>
        <div class="field">
          <UiSelect
            v-model="form.building_project_id"
            label="Projet (obligatoire)"
            :options="[
              { value: '', label: '— Sélectionner un projet —' },
              ...projects.map((item) => ({ value: String(item.id), label: item.name })),
            ]"
          />
          <p v-if="errors.building_project_id" class="field-error ui-error">
            <AppIcon name="error" :size="16" />{{ errors.building_project_id }}
          </p>
        </div>
        <h2>Sélection de la section et de l'unité administrative</h2>
        <div class="form-grid">
          <div class="field">
            <UiSelect
              v-model="form.section_id"
              label="Section (obligatoire)"
              :options="[
                { value: '', label: '— Sélectionner une section —' },
                ...sections.map((s) => ({ value: String(s.id), label: `${s.sigle} — ${s.name}` })),
              ]"
            />
            <p v-if="errors.section_id" class="field-error ui-error">
              <AppIcon name="error" :size="16" />{{ errors.section_id }}
            </p>
          </div>
          <div class="field">
            <UiSelect
              v-model="form.administrative_unit_id"
              label="Unité administrative (obligatoire)"
              :options="[
                {
                  value: '',
                  label: form.section_id
                    ? '— Sélectionner une UA —'
                    : 'Choisissez d’abord une section',
                },
                ...units.map((u) => ({ value: String(u.id), label: `${u.sigle} — ${u.name}` })),
              ]"
            />
            <p v-if="errors.administrative_unit_id" class="field-error ui-error">
              <AppIcon name="error" :size="16" />{{ errors.administrative_unit_id }}
            </p>
          </div>
        </div>
      </template>

      <template v-if="step === 2">
        <h2>Informations relatives au bâtiment</h2>
        <div class="form-grid">
          <UiField
            v-model="form.title"
            label="Intitulé du bâtiment"
            required
            :maxlength="255"
            :error="errors.title"
          />
          <UiField
            v-model="form.area"
            label="Surface totale (m²)"
            required
            :maxlength="12"
            hint="Deux décimales au plus, par exemple 123,45."
            :error="errors.area"
          />
          <UiField
            v-model="form.construction_year"
            label="Année de construction"
            required
            :maxlength="4"
            :error="errors.construction_year"
          />
          <UiField
            v-model="form.evaluation_year"
            label="Année d'évaluation"
            required
            :maxlength="4"
            :error="errors.evaluation_year"
          />
        </div>
        <p class="ui-muted">
          Âge du bâtiment (calculé automatiquement) : {{ age !== null ? `${age} ans` : '—' }}
        </p>
      </template>

      <template v-if="step === 3">
        <h2>Mode de valorisation</h2>
        <fieldset class="choices">
          <legend class="field-label">Choisissez le mode de valorisation :</legend>
          <label class="choice"
            ><input v-model="form.mode" type="radio" value="trades" /><span
              >Mode par corps d'état</span
            ></label
          >
          <label class="choice"
            ><input v-model="form.mode" type="radio" value="historical" /><span
              >Mode par coût historique</span
            ></label
          >
        </fieldset>
        <div v-if="form.mode === 'trades'" class="stack">
          <h3>Informations relatives au corps d'état</h3>
          <div class="trade-grid">
            <UiField
              v-for="(title, index) in TRADES"
              :key="title"
              v-model="form.trades[index]!"
              :label="`${title} — coût (F CFA)`"
              required
              :maxlength="16"
              :error="errors[`trades.${index}`]"
            />
          </div>
        </div>
        <ReferenceArticlePicker v-else v-model="reference" :error="errors.reference_article_id" />

        <h2>Calcul du coefficient de vétusté</h2>
        <p>
          Âge du bâtiment : <strong>{{ age ?? '—' }} ans</strong>
        </p>
        <UiNotice v-if="age !== null && age > OLD_AGE" kind="info">
          Le bâtiment a plus de 30 ans. Le coefficient de vétusté est fixé à 0.40.
        </UiNotice>
        <div v-else class="form-grid">
          <UiField
            v-model="form.numerator"
            label="Numérateur"
            required
            :maxlength="7"
            :error="errors.numerator"
          />
          <UiField
            v-model="form.denominator"
            label="Dénominateur"
            required
            :maxlength="7"
            :error="errors.denominator"
          />
        </div>
        <p class="ui-muted">
          Coefficient : {{ rateFormula(age, form.numerator, form.denominator) }}
        </p>
      </template>

      <template v-if="step === 4 && preview">
        <h2>Résumé du bâtiment</h2>
        <dl class="details">
          <div>
            <dt>Projet</dt>
            <dd>{{ project?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Intitulé</dt>
            <dd>{{ form.title }}</dd>
          </div>
          <div>
            <dt>Surface</dt>
            <dd>{{ formatArea(parseArea(form.area) ?? 0) }}</dd>
          </div>
          <div>
            <dt>Âge</dt>
            <dd>{{ preview.age }} ans</dd>
          </div>
          <div>
            <dt>Mode</dt>
            <dd>{{ form.mode === 'trades' ? "Par corps d'état" : 'Par coût historique' }}</dd>
          </div>
          <div>
            <dt>Coefficient de vétusté</dt>
            <dd>{{ formatRate(preview.depreciation_rate) }}</dd>
          </div>
          <div>
            <dt>Coût surfacique</dt>
            <dd>{{ formatAmount(preview.surface_cost.split('.')[0]) }}/m²</dd>
          </div>
          <div>
            <dt>Valeur à neuf</dt>
            <dd>{{ formatAmount(preview.new_value) }}</dd>
          </div>
          <div>
            <dt>Vétusté</dt>
            <dd>{{ formatAmount(preview.depreciation_value) }}</dd>
          </div>
          <div>
            <dt>Valeur intrinsèque</dt>
            <dd>
              <strong>{{ formatAmount(preview.intrinsic_value) }}</strong>
            </dd>
          </div>
        </dl>
        <UiTable
          v-if="preview.trades.length"
          caption="Corps d'état"
          :columns="[
            { key: 'title', label: 'Corps d’état' },
            { key: 'surface', label: 'Coût surfacique (FCFA/m²)', numeric: true },
            { key: 'cost', label: 'Coût total (FCFA)', numeric: true },
          ]"
          :rows="preview.trades.map((trade, index) => ({ id: index, ...trade }))"
        >
          <template #title="{ row }">{{ row.title }}</template>
          <template #surface="{ row }">{{ formatAmount(row.surface_cost.split('.')[0]) }}</template>
          <template #cost="{ row }">{{ formatAmount(row.cost) }}</template>
        </UiTable>
        <p v-if="preview.reference" class="ui-muted">
          Bâtiment de référence : {{ preview.reference.code }} —
          {{ preview.reference.description }} ({{ preview.reference.year }})
        </p>
      </template>

      <div class="actions">
        <UiButton v-if="step > 1" variant="secondary" :disabled="busy" @click="back"
          >Précédent</UiButton
        >
        <UiButton v-if="step < 4" :busy="busy" @click="next">Suivant</UiButton>
        <UiButton v-else :busy="busy" @click="save">
          <AppIcon name="check" />{{
            buildingId ? 'Enregistrer les modifications' : 'Enregistrer le bâtiment'
          }}
        </UiButton>
      </div>
    </section>
  </div>
</template>
