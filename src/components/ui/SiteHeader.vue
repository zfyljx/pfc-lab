<script setup>
import { useRoute } from 'vue-router'
import { useSectionScroll } from '@/composables/useSectionScroll'

const route = useRoute()
const { scrollToSection } = useSectionScroll()
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink class="brand" to="/">
        <span class="brand-mark" aria-hidden="true"></span>脑泡泡实验室
      </RouterLink>

      <nav class="site-nav" aria-label="主导航">
        <RouterLink class="nav-link" to="/" :aria-current="route.name === 'home' ? 'page' : undefined">首页</RouterLink>
        <button type="button" class="nav-link" @click="scrollToSection('trainings')">训练清单</button>
      </nav>

      <span class="header-note">每天 5 分钟，练一点点</span>
    </div>
  </header>
</template>
