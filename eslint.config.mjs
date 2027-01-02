// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

// Plain elements, and components that pass `title` on to one. An iframe needs
// its title for screen readers.
const nativeTitle = {
  element:
    '/^(?!(iframe|component)$)[a-z][a-z0-9]*$|^n-(button|icon|tag)$|^Nuxt/',
  message:
    'Use n-tooltip instead of a native title (see Tooltips in DESIGN.md).',
}

export default withNuxt({
  rules: {
    'vue/html-self-closing': 'off',
    'vue/multi-word-component-names': 'off',
    'vue/no-restricted-static-attribute': [
      'error',
      { key: 'title', ...nativeTitle },
    ],
    'vue/no-restricted-v-bind': [
      'error',
      { argument: 'title', ...nativeTitle },
    ],
  },
})
