<template>
  <div class="space-y-2">
    <div class="flex flex-wrap items-center gap-2">
      <n-button
        size="small"
        class="shrink-0"
        :type="value ? 'primary' : 'default'"
        :aria-pressed="value"
        :disabled="!ready && !value"
        @click="value = !value"
      >
        <template #icon>
          <n-icon>
            <Heart v-if="value" />
            <HeartRegular v-else />
          </n-icon>
        </template>
        {{ t('wishlist.title') }}
      </n-button>
      <div
        class="order-2 ml-auto flex flex-wrap items-center justify-end gap-2 lg:order-3"
      >
        <slot />
      </div>
      <div
        v-if="$slots.filters"
        class="order-3 w-full min-w-0 lg:order-2 lg:w-auto"
      >
        <slot name="filters" />
      </div>
    </div>
    <n-alert
      v-if="error"
      type="error"
      :title="t('wishlist.error')"
    >
      <n-button
        size="small"
        @click="init({ force: true })"
        >{{ t('common.retry') }}</n-button
      >
    </n-alert>
  </div>
</template>

<script setup lang="ts">
  import { Heart, HeartRegular } from '@vicons/fa'

  const value = defineModel<boolean>('value', { required: true })
  const { t } = useI18n()
  const { ready, error, init } = useBannerWishlist()
</script>
