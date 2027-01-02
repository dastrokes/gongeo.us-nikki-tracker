<template>
  <span
    class="relative block overflow-hidden"
    aria-hidden="true"
  >
    <Transition name="recolor">
      <!-- Blended first and rounded as a whole, or the corners get dark edges. -->
      <span
        :key="shown.layers.map(({ src }) => src).join()"
        class="absolute inset-0 isolate overflow-hidden"
      >
        <img
          v-for="{ src, style } in placed"
          :key="src"
          :src="src"
          :style="style"
          alt=""
          draggable="false"
          class="absolute max-w-none"
        />
      </span>
    </Transition>
  </span>
</template>
<script setup lang="ts">
  const props = defineProps<{ picture: StudioHairPicture }>()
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
        picture.layers.map(({ src }) => loadStudioImage(src))
      )
      if (!stale) shown.value = picture
    }
  )
  // The square shows the portrait from its top, as wide as it is.
  const placed = computed(() => {
    const { layers, width } = shown.value
    return layers.map(({ src, rect, blend }) => {
      const [left, , w] = rect.map((value) => (value / width) * 100 + '%')
      // Of the width as well: the square is as tall as it is wide.
      const top = (rect[1] / width) * 100 + '%'
      return { src, style: { left, top, width: w, mixBlendMode: blend } }
    })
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
