<script setup lang="ts">
import type { Article, ArticleInput } from '~/types/api'
import type { ApiError } from '~/utils/errors'
import { parsePrice } from '~/utils/articles'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Modification d’un article — VME' })
const route = useRoute()
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const article = ref<Article | null>(null)
const loadError = ref('')
const form = ref<ArticleInput>({
  code: '',
  family: '',
  unit: '',
  description: '',
  lower_price: '',
  upper_price: '',
  year: '',
})
const id = computed(() => String(route.params.id))

onMounted(async () => {
  try {
    const data = (await api<{ data: Article }>(`/admin/articles/${id.value}`)).data
    article.value = data
    form.value = {
      code: data.code,
      family: data.family,
      unit: data.unit,
      description: data.description,
      lower_price: data.lower_price === null ? '' : String(data.lower_price),
      upper_price: String(data.upper_price),
      year: data.year,
    }
  } catch (failure) {
    loadError.value = (failure as ApiError).message
  }
})

async function send() {
  const offCatalogue = article.value?.off_catalogue ?? false
  const done = await submit(async () => {
    const common = {
      family: form.value.family,
      unit: form.value.unit,
      description: form.value.description,
      upper_price: parsePrice(form.value.upper_price) ?? form.value.upper_price,
    }
    const body = offCatalogue
      ? common
      : {
          ...common,
          code: form.value.code,
          lower_price: parsePrice(form.value.lower_price) ?? form.value.lower_price,
          year: Number(form.value.year) || form.value.year,
        }
    const path = `/admin/articles/${id.value}`
    return (await api<{ message: string }>(path, { method: 'PUT', body })).message
  })
  if (done) {
    flash.value = message.value
    await navigateTo('/admin/articles')
  }
}
</script>

<template>
  <div class="stack">
    <p><NuxtLink to="/admin/articles">← Retour à la liste</NuxtLink></p>
    <h1>Modification d’un article</h1>
    <UiNotice v-if="loadError" kind="error">{{ loadError }}</UiNotice>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section v-if="article" class="ui-panel stack">
      <h2>Article {{ article.code }} — {{ article.year }}</h2>
      <UiNotice v-if="article.off_catalogue" kind="info">
        Article hors répertoire : son code (SR) et son année ({{ article.year }}) sont fixes et il
        n’a pas de borne inférieure.
      </UiNotice>
      <ArticleForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        :with-code="true"
        :off-catalogue="article.off_catalogue"
        submit-label="Enregistrer les modifications"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/articles" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </ArticleForm>
    </section>
  </div>
</template>
