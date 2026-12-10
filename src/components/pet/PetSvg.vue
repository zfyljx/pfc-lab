<script setup>
import { computed } from 'vue'
import { petParts } from './petParts'

/**
 * 一个角色的 SVG：脚单独一层，身体一层。
 * 动画全部写在 pet.css 里，这里只负责“长什么样”。
 */
const props = defineProps({
  kind: { type: String, default: 'pig' },
  tone: { type: Number, default: 0 }
})

const parts = computed(() => petParts(props.kind, props.tone))
</script>

<template>
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <g class="pet-feet" v-html="parts.feet"></g>
    <g class="pet">
      <g v-html="parts.ears"></g>
      <g v-html="parts.body"></g>
      <g v-html="parts.behind"></g>
      <g v-html="parts.arms"></g>
      <g v-html="parts.face"></g>
    </g>
  </svg>
</template>
