<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Nouveau mot de passe — VME' })
</script>

<template>
  <div>
    <h1>Nouveau mot de passe</h1>
    <PasswordLinkForm
      endpoint="/password/reset"
      submit-label="Enregistrer le mot de passe"
      invalid-message="Ce lien est invalide ou a expiré. Faites une nouvelle demande."
    />
  </div>
</template>
