<template>
  <div class="flex min-h-screen items-center justify-center">
    <n-result
      size="small"
      class="w-full max-w-xs"
      status="info"
    >
      <template #icon>
        <NuxtImg
          :src="getImageSrc('emote', 'think')"
          alt=""
          class="h-2/3 w-2/3 object-cover"
          preset="iconLg"
          fit="cover"
          sizes="120px"
        />
      </template>
      <template #default>
        <h1 class="-mt-2 text-center text-xl font-medium">gongeo.us</h1>
      </template>
      <template #footer>
        <n-button
          round
          @click="handleError"
        >
          <template #icon>
            <n-icon>
              <Home />
            </n-icon>
          </template>
          {{ $t('error.returnHome') }}
        </n-button>
      </template>
    </n-result>
  </div>
</template>

<script setup lang="ts">
  import { Home } from '@vicons/fa'

  const localePath = useLocalePath()
  const { getImageSrc } = imageProvider()

  const handleError = () => clearError({ redirect: localePath('/') })
</script>
