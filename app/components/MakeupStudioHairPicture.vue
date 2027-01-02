<template>
  <span
    class="relative block overflow-hidden bg-[#dbe6f5]"
    aria-hidden="true"
  >
    <Transition name="recolor">
      <!-- Blended first and rounded as a whole, or the corners get dark edges. -->
      <span
        v-if="shown"
        :key="shown.layers.map(({ src }) => src).join()"
        class="absolute inset-x-0 top-0 isolate aspect-square"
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
  // A picture waits until all of it has loaded: the head is bald without its hair.
  // If a part is missing, what was there before stays.
  const shown = shallowRef<StudioHairPicture>()
  watch(
    () => props.picture,
    async (picture, _, onCleanup) => {
      let stale = false
      onCleanup(() => {
        stale = true
      })
      try {
        await Promise.all(picture.layers.map(({ src }) => loadStudioImage(src)))
        if (!stale) shown.value = picture
      } catch {
        // Nothing to show.
      }
    },
    { immediate: import.meta.client }
  )
  // Shows the portrait from its top, as wide as it is. A taller box shows more of it.
  const placed = computed(() => {
    if (!shown.value) return []
    const { layers, width } = shown.value
    return layers.map(({ src, rect, blend }) => {
      const [left, , w] = rect.map((value) => (value / width) * 100 + '%')
      // Of the width as well: the layers lie in a square.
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
