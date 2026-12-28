import * as naive from 'naive-ui'
import { addComponent, addImports, defineNuxtModule } from 'nuxt/kit'

// Teleported overlays have no server markup to hydrate.
const CLIENT_ONLY_COMPONENTS = new Set(['NDrawer', 'NDrawerContent', 'NModal'])

const COMPOSABLES = [
  'useDialog',
  'useDialogReactiveList',
  'useLoadingBar',
  'useMessage',
  'useModal',
  'useNotification',
  'useThemeVars',
]

/**
 * Auto-imports Naive UI components and composables. Server-rendered styles are
 * collected in app/plugins/naive.server.ts.
 */
export default defineNuxtModule({
  meta: { name: 'naive-ui' },
  setup(_options, nuxt) {
    for (const name of Object.keys(naive)) {
      if (!/^N[A-Z]/.test(name)) continue

      addComponent({
        name,
        export: name,
        filePath: 'naive-ui',
        mode: CLIENT_ONLY_COMPONENTS.has(name) ? 'client' : 'all',
      })
    }

    addImports(COMPOSABLES.map((name) => ({ name, from: 'naive-ui' })))

    nuxt.options.build.transpile.push('naive-ui')
    if (!nuxt.options.dev) {
      nuxt.options.build.transpile.push('vueuc', '@css-render/vue3-ssr')
    }
  },
})
