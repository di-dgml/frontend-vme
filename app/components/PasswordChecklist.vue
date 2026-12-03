<script setup lang="ts">
import { passwordRules } from '~/utils/password'

const props = defineProps<{ value: string }>()
const rules = computed(() => passwordRules(props.value))
</script>

<template>
  <ul class="checklist" aria-label="Règles du mot de passe">
    <li v-for="rule in rules" :key="rule.label" :class="{ 'is-valid': rule.valid }">
      <AppIcon :name="rule.valid ? 'success' : 'info'" :size="16" />{{ rule.label
      }}<span class="visually-hidden">{{ rule.valid ? ' : respectée' : ' : à respecter' }}</span>
    </li>
  </ul>
</template>
