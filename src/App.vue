<script setup>
import SiteHeader from '@/components/ui/SiteHeader.vue'
</script>

<template>
  <SiteHeader />
  <main>
    <RouterView v-slot="{ Component }">
      <Transition name="view" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>
</template>
