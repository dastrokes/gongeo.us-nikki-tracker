<template>
  <span
    class="relative block overflow-hidden"
    aria-hidden="true"
  >
    <Transition name="recolor">
      <!-- Blended first and rounded as a whole, or the corners get dark edges. -->
      <span
        :key="shown.src + shown.color?.src"
        class="absolute inset-0 isolate overflow-hidden bg-cover bg-top"
        :style="{ backgroundImage: cssUrl(shown.src) }"
      >
        <template v-if="shown.color">
          <!-- As on the portrait: take light away, then add. -->
          <span
            v-for="{ mode, half } in steps"
            :key="mode"
            class="absolute"
            :style="{
              ...area,
              mixBlendMode: mode,
              backgroundImage: cssUrl(shown.color.src),
              backgroundPosition: half,
            }"
          />
        </template>
      </span>
    </Transition>
  </span>
</template>
<script setup lang="ts">
  const props = defineProps<{ picture: StudioHairPicture }>()
  const steps = [
    { mode: 'difference', half: 'bottom' },
    { mode: 'plus-lighter', half: 'top' },
  ] as const
  const cssUrl = (src: string) => `url(${JSON.stringify(src)})`
  // A new picture waits until it has loaded, so that it fades in complete.
  const shown = shallowRef(props.picture)
  watch(
    () => props.picture,
    async (picture, _, onCleanup) => {
      let stale = false
      onCleanup(() => {
        stale = true
      })
      await Promise.allSettled(
        [picture.src, picture.color?.src].map((src) => {
          if (!src) return
          const image = new Image()
          image.src = src
          return image.decode()
        })
      )
      if (!stale) shown.value = picture
    }
  )
  // The square shows the portrait from its top, as wide as it is.
  const area = computed(() => {
    const { color, width } = shown.value
    if (!color) return
    const [left, top, w, h] = color.rect.map(
      (value) => (value / width) * 100 + '%'
    )
    return { left, top, width: w, height: h, backgroundSize: '100% 200%' }
  })
</script>
<style scoped>
  @media (prefers-reduced-motion: no-preference) {
    .recolor-enter-active {
      transition: opacity 350ms ease;
      z-index: 1;
    }
    /* The old picture stays underneath until the new one covers it. */
    .recolor-leave-active {
      transition: opacity 350ms step-end;
    }
    .recolor-enter-from,
    .recolor-leave-to {
      opacity: 0;
    }
  }
</style>
