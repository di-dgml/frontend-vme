<script setup lang="ts">
import type { Article, ArticleInput } from '~/types/api'
import { parsePrice } from '~/utils/articles'

definePageMeta({ permission: 'administrer' })
useHead({ title: 'Création d’un article — VME' })
const api = useApi()
const { flash } = useFlash()
const { busy, message, failed, errors, submit } = useForm()
const form = ref<ArticleInput>({
  code: '',
  family: '',
  unit: '',
  description: '',
  lower_price: '',
  upper_price: '',
  year: String(new Date().getFullYear()),
})

async function send() {
  const done = await submit(async () => {
    const body = {
      ...form.value,
      lower_price: parsePrice(form.value.lower_price) ?? form.value.lower_price,
      upper_price: parsePrice(form.value.upper_price) ?? form.value.upper_price,
      year: Number(form.value.year) || form.value.year,
    }
    const answer = await api<{ data: Article; message: string }>('/admin/articles', {
      method: 'POST',
      body,
    })
    return `${answer.message} Code attribué : ${answer.data.code}.`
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
    <h1>Création d’un article</h1>
    <UiNotice v-if="failed" kind="error">{{ message }}</UiNotice>
    <section class="ui-panel stack">
      <UiNotice kind="info"
        >Le code de l’article (AA-NNN-DGML) est attribué automatiquement.</UiNotice
      >
      <ArticleForm
        v-model="form"
        :errors="errors"
        :busy="busy"
        submit-label="Créer l’article"
        @submit="send"
      >
        <template #secondary>
          <NuxtLink to="/admin/articles" class="ui-button ui-button-secondary">Annuler</NuxtLink>
        </template>
      </ArticleForm>
    </section>
  </div>
</template>
