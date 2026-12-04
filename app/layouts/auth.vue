<template>
  <div class="ui-app auth-page auth-split">
    <header class="auth-hero">
      <img
        class="auth-logo"
        src="/images/vme-logo.png"
        width="1024"
        height="1024"
        alt="VME — Plateforme nationale de valorisation des matières et bâtiments de l’État"
      />
      <span><strong>VME</strong><small>Valorisation des Matières de l’État</small></span>
    </header>
    <main class="auth-card">
      <slot />
    </main>
    <PwaUpdate />
  </div>
</template>
