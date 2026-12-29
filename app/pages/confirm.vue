<template>
  <div class="mx-auto max-w-3xl">
    <n-card
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <div class="mx-auto max-w-sm space-y-6 py-4 text-center">
        <div class="space-y-2">
          <h1 class="page-title">{{ title }}</h1>
          <n-text
            tag="p"
            role="status"
          >
            {{ description }}
          </n-text>
        </div>

        <n-button
          v-if="isLinkValid"
          type="primary"
          size="large"
          class="w-full"
          :loading="verifying"
          @click="handleConfirm"
        >
          {{
            isRecovery ? t('login.set_new_password') : t('login.confirm_email')
          }}
        </n-button>
        <n-button
          v-else
          type="primary"
          size="large"
          class="w-full"
          @click="navigateTo(localePath('/login'))"
        >
          {{ t('login.sign_in') }}
        </n-button>
      </div>
    </n-card>
  </div>
</template>

<script setup lang="ts">
  // Landing page for auth email links. Mail scanners open every link they see,
  // which used up the one-time token before the person clicked, so the token is
  // only verified on an explicit button press. Never verify it on load.
  const { t } = useI18n()
  const message = useMessage()
  const route = useRoute()
  const localePath = useLocalePath()
  const getSupabase = useSupabaseClient()

  // An inline script in nuxt.config.ts moves the token here from the address.
  const TOKEN_KEY = 'auth-token-hash'
  const readToken = () => {
    if (typeof route.query.token_hash === 'string') {
      return route.query.token_hash
    }
    try {
      return sessionStorage.getItem(TOKEN_KEY) ?? ''
    } catch {
      return ''
    }
  }
  const clearToken = () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY)
    } catch {
      // Storage is blocked, so nothing was stored.
    }
  }

  const tokenHash = ref(import.meta.client ? readToken() : '')
  const isRecovery = computed(() => route.query.type === 'recovery')

  const verifying = ref(false)
  const expired = ref(false)
  // The address no longer holds the token, so opening it in another browser
  // (common from in-app mail browsers) arrives here without one.
  const isIncomplete = computed(
    () =>
      !tokenHash.value || !(isRecovery.value || route.query.type === 'email')
  )
  const isLinkValid = computed(() => !expired.value && !isIncomplete.value)

  const title = computed(() => {
    if (isIncomplete.value) return t('login.link_incomplete')
    if (expired.value) return t('login.link_expired')
    return isRecovery.value
      ? t('login.reset_password')
      : t('login.confirm_email')
  })

  const description = computed(() => {
    if (isIncomplete.value) return t('login.link_incomplete_description')
    if (isRecovery.value) {
      return isLinkValid.value
        ? t('login.reset_link_description')
        : t('login.reset_link_expired_description')
    }
    return isLinkValid.value
      ? t('login.confirm_email_description')
      : t('login.confirm_link_expired_description')
  })

  const handleConfirm = async () => {
    if (verifying.value) return
    verifying.value = true

    try {
      const supabase = await getSupabase()
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash.value,
        type: isRecovery.value ? 'recovery' : 'email',
      })

      if (error) {
        if (error.code === 'otp_expired') {
          clearToken()
          expired.value = true
          return
        }
        throw error
      }

      clearToken()

      if (isRecovery.value) {
        await navigateTo(
          { path: localePath('/login'), query: { type: 'recovery' } },
          { replace: true }
        )
      } else {
        message.success(t('login.confirm_email_success'))
        await navigateTo(localePath('/'), { replace: true })
      }
    } catch (error) {
      message.error(t('login.confirm_link_error'))
      console.error('Email link verification error:', error)
    } finally {
      verifying.value = false
    }
  }

  useHead({
    title: () => `${title.value} - ${t('navigation.title')}`,
    meta: [
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'no-referrer' },
    ],
  })
</script>
