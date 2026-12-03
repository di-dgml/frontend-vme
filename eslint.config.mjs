import withNuxt from './.nuxt/eslint.config.mjs'

// La mise en forme relève de Prettier ; ESLint contrôle la qualité et la sécurité.
export default withNuxt({
  rules: {
    'vue/no-v-html': 'error',
    'vue/html-self-closing': 'off',
    'no-eval': 'error',
    'no-implied-eval': 'error',
    'no-restricted-globals': [
      'error',
      { name: 'localStorage', message: 'Aucune donnée de session dans le navigateur.' },
      { name: 'sessionStorage', message: 'Aucune donnée de session dans le navigateur.' },
    ],
    'no-restricted-properties': [
      'error',
      { property: 'innerHTML', message: 'Utiliser l’interpolation Vue.' },
      { property: 'outerHTML', message: 'Utiliser l’interpolation Vue.' },
    ],
  },
})
