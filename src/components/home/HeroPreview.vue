<script setup>
import { ref } from 'vue'
import PetCell from '@/components/pet/PetCell.vue'
import { randomPet } from '@/utils/petFactory'

/**
 * 首页首屏右侧的“设备预览”：16 只小猪都在跳（4 × 4）。
 * 生成一次即可，动画节奏由每只自己的 --delay / --period 决定。
 */
const pets = ref(Array.from({ length: 16 }, () => randomPet({ kinds: ['pig'], period: 1.6, jitter: 0.2 })))
</script>

<template>
  <div class="hero-visual" aria-label="训练界面预览：16 只小猪一起跳">
    <div class="preview-card">
      <div class="preview-head">
        <div class="preview-title">谁没跳起来 <span>· 注意力</span></div>
        <div class="preview-status"><i aria-hidden="true"></i> ONLINE</div>
      </div>
      <div class="preview-grid" aria-hidden="true">
        <PetCell
          v-for="(pet, i) in pets"
          :key="i"
          :kind="pet.kind"
          :tone="pet.tone"
          :delay="pet.delay"
          :period="pet.period"
          :blink="pet.blink"
          :blink-period="pet.blinkPeriod"
        />
      </div>
    </div>
    <div class="float-chip chip-a">专注 <b>92%</b></div>
    <div class="float-chip chip-b">反应 <b>0.42s</b></div>
    <div class="float-chip chip-c">今日训练 <b>4 分钟</b></div>
  </div>
</template>
