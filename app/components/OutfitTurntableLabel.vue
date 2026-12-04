<template>
  <span
    class="inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full bg-slate-100/70 px-2 text-xs font-medium text-slate-600 ring-1 ring-slate-300/50 ring-inset dark:bg-slate-400/10 dark:text-slate-300 dark:ring-slate-400/20"
  >
    <svg
      aria-hidden="true"
      class="size-4 shrink-0"
      viewBox="0 -0.8 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        d="M17 14.8c3.3-.9 5.5-2.5 5.5-4.3C22.5 7.7 17.8 5.4 12 5.4S1.5 7.7 1.5 10.5s4.7 5.1 10.5 5.1h1.4m-4-4 4 4-4 4"
      />
    </svg>
    <span class="leading-none">{{ $t('common.turntable_action') }}</span>
  </span>
</template>
