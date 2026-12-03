<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Activation du compte — VME' })
</script>

<template>
  <div>
    <h1>Activer mon compte</h1>
    <p class="ui-muted">Choisissez le mot de passe de votre compte VME.</p>
    <PasswordLinkForm
      endpoint="/password/activate"
      submit-label="Activer mon compte"
      invalid-message="Ce lien d’activation est invalide ou a expiré. Demandez-en un nouveau à l’administrateur."
    />
  </div>
</template>
