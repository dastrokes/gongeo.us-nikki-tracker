<template>
  <n-dropdown
    trigger="click"
    :options="dropdownOptions"
    @select="handleSelect"
  >
    <n-button
      text
      size="tiny"
      class="flex h-7 w-7 items-center justify-center rounded-full bg-black/3 text-slate-600 transition-colors duration-200 hover:bg-black/5 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:outline-hidden motion-reduce:transition-none max-lg:size-11! max-lg:bg-transparent dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-slate-100 dark:max-lg:bg-transparent"
      :aria-label="$t('default.accessibility.user_profile_menu')"
    >
      <template #icon>
        <n-icon :size="16">
          <User />
        </n-icon>
      </template>
    </n-button>
  </n-dropdown>
</template>

<script setup lang="ts">
  import {
    CloudDownloadAlt,
    CloudUploadAlt,
    ExchangeAlt,
    SignInAlt,
    SignOutAlt,
    User,
    UserCog,
  } from '@vicons/fa'
  import { NIcon } from 'naive-ui'
  import type {
    DropdownDividerOption,
    DropdownGroupOption,
    DropdownOption,
    DropdownRenderOption,
  } from 'naive-ui'

  type DropdownMixedOption =
    | DropdownOption
    | DropdownGroupOption
    | DropdownDividerOption
    | DropdownRenderOption

  const { t } = useI18n()
  const message = useMessage()
  const localePath = useLocalePath()
  const { user, signOut } = useAuth()
  const { slots, activeSlot } = useProfileSlots()
  const {
    getSlotLabel,
    activeProfileLabel,
    accountLabel,
    existingSlotNumbers,
    busy,
    switchProfile,
    syncProfiles,
    uploadProfiles,
  } = useProfileActions()

  function renderIcon(icon: Component) {
    return () => h(NIcon, null, { default: () => h(icon) })
  }

  const profileMenuChildren = computed((): DropdownOption[] =>
    slots.value
      .map((slot, index): DropdownOption | null => {
        if (!slot.exists) return null
        const slotNumber = index + 1
        return {
          label: getSlotLabel(slotNumber),
          key: `profile-switch-${slotNumber}`,
          disabled: busy.value || activeSlot.value === slotNumber,
        }
      })
      .filter((option): option is DropdownOption => option !== null)
  )

  const dropdownOptions = computed((): DropdownMixedOption[] => {
    const options: DropdownMixedOption[] = [
      {
        key: 'account-header',
        type: 'render',
        render: () =>
          h('div', { class: 'max-w-56 px-3 pt-2 pb-1' }, [
            h(
              'div',
              {
                class:
                  'truncate text-sm font-semibold text-slate-900 dark:text-slate-100',
              },
              accountLabel.value
            ),
            user.value
              ? h(
                  'div',
                  { class: 'text-xs text-slate-500 dark:text-slate-400' },
                  t('default.user_profile.signed_in')
                )
              : null,
          ]),
      },
      {
        label: activeProfileLabel.value,
        key: 'profile-menu',
        icon: renderIcon(ExchangeAlt),
        children: profileMenuChildren.value,
        show: existingSlotNumbers.value.length > 1,
      },
    ]

    // Same order and icons as the profile page: profiles, cloud backup, account.
    if (user.value) {
      options.push(
        { type: 'divider', key: 'cloud-divider' },
        {
          label: t('common.profile.sync_data'),
          key: 'sync',
          icon: renderIcon(CloudDownloadAlt),
          disabled: busy.value,
        },
        {
          label: t('common.profile.upload_data'),
          key: 'upload',
          icon: renderIcon(CloudUploadAlt),
          disabled: busy.value,
        }
      )
    }

    options.push(
      { type: 'divider', key: 'account-divider' },
      {
        label: t('profile.manage_profiles'),
        key: 'manage',
        icon: renderIcon(UserCog),
      },
      user.value
        ? {
            label: t('default.user_profile.sign_out'),
            key: 'signout',
            icon: renderIcon(SignOutAlt),
          }
        : {
            label: t('login.sign_in'),
            key: 'signin',
            icon: renderIcon(SignInAlt),
          }
    )

    return options
  })

  const handleSelect = async (key: string) => {
    if (key === 'manage') {
      await navigateTo(localePath('/profile'))
      return
    }

    if (key.startsWith('profile-switch-')) {
      const slot = Number(key.replace('profile-switch-', ''))
      if (Number.isFinite(slot)) await switchProfile(slot)
      return
    }

    if (key === 'sync') {
      await syncProfiles('active')
      return
    }

    if (key === 'upload') {
      await uploadProfiles('active')
      return
    }

    if (key === 'signin') {
      await navigateTo(localePath('/login'))
      return
    }

    if (key === 'signout') {
      try {
        await signOut()
        message.success(t('default.user_profile.sign_out_success'))
      } catch (error) {
        message.error(t('default.user_profile.sign_out_error'))
        console.error('Sign out error:', error)
      }
    }
  }
</script>
