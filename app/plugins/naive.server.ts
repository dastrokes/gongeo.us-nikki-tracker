import { setup } from '@css-render/vue3-ssr'

/** Sends the Naive UI styles used by the rendered page in its <head>. */
export default defineNuxtPlugin((nuxtApp) => {
  const { collect } = setup(nuxtApp.vueApp)

  // Resolved after rendering, once every component has registered its styles.
  useHead({
    style: () =>
      [
        ...collect().matchAll(/<style cssr-id="([^"]+)">([\s\S]*?)<\/style>/g),
      ].map(([, id, css]) => ({
        'cssr-id': id,
        innerHTML: css?.trim(),
      })),
  })
})
