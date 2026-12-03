<template>
  <div class="ui-app auth-page auth-split">
    <span class="auth-circle auth-circle-top" aria-hidden="true" />
    <span class="auth-circle auth-circle-bottom" aria-hidden="true" />
    <header class="auth-hero">
      <img
        class="auth-logo"
        src="/images/vme-identite.png"
        width="1774"
        height="887"
        alt="VME — Plateforme nationale de valorisation des matières et bâtiments de l’État"
      />
    </header>
    <main class="auth-card">
      <slot />
    </main>
  </div>
</template>
