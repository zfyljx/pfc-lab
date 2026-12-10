<script setup>
import { RouterLink } from 'vue-router'

/**
 * 全站统一的按钮。
 *   <AppButton variant="primary" size="sm" @click="...">再来一次</AppButton>
 *   <AppButton to="/">回首页</AppButton>   ← 传了 to 就是路由链接
 */
defineProps({
  /** default | primary | lime | ghost */
  variant: { type: String, default: 'default' },
  /** md | sm */
  size: { type: String, default: 'md' },
  type: { type: String, default: 'button' },
  to: { type: [String, Object], default: null }
})
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'"
    :to="to || undefined"
    :type="to ? undefined : type"
    class="btn"
    :class="[variant !== 'default' && variant, size === 'sm' && 'small']"
  >
    <slot />
  </component>
</template>
