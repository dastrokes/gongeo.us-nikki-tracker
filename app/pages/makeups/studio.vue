<script setup lang="ts">
  const route = useRoute()
  await navigateTo(
    { path: useLocalePath()('/vanity'), query: route.query },
    { replace: true }
  )
</script>
<template><div /></template>
