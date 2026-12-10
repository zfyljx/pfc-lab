<script setup>
import { ref } from 'vue'
import PetCell from '@/components/pet/PetCell.vue'
import { ANIMAL_IDS } from '@/data/animals'
import { randomPet } from '@/utils/petFactory'

/**
 * 训练卡片里的插画。按 trainings.js 里的 art 字段切换。
 * 加新插画：在这里加一个分支，再在 trainings.js 里引用它的名字。
 */
defineProps({
  art: { type: String, required: true }
})

// 四只小动物各一只，生成一次即可（不要放在 computed 里，否则每次渲染都在变）
const pets = ref(ANIMAL_IDS.map((kind) => ({ kind, ...randomPet({ kinds: [kind], jitter: 0.1 }) })))

// 舒尔特插画：3 × 3 的数字块，位置固定，数字顺序故意打乱
const SCHULTE_ART = [7, 2, 9, 4, 1, 6, 8, 3, 5]
const schulteCells = SCHULTE_ART.map((n, i) => {
  const x = 30 + (i % 3) * 34
  const y = 5 + Math.floor(i / 3) * 34
  return { n, x, y, cx: x + 15, cy: y + 21 }
})
</script>

<template>
  <div v-if="art === 'pets'" class="art-row">
    <PetCell
      v-for="pet in pets"
      :key="pet.kind"
      class="art-pet"
      :kind="pet.kind"
      :tone="pet.tone"
      :delay="pet.delay"
      :period="pet.period"
      :blink="pet.blink"
      :blink-period="pet.blinkPeriod"
    />
  </div>

  <svg v-else-if="art === 'digits'" width="140" height="100" viewBox="0 0 140 100" fill="none" aria-hidden="true">
    <circle cx="45" cy="55" r="28" fill="#9BDCF5" stroke="#1D3438" stroke-width="2" />
    <text x="45" y="66" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="28" font-weight="700" fill="#1D3438">7</text>
    <circle cx="95" cy="38" r="22" fill="#D5F36E" stroke="#1D3438" stroke-width="2" />
    <text x="95" y="47" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="22" font-weight="700" fill="#1D3438">3</text>
  </svg>

  <svg v-else-if="art === 'stroop'" width="160" height="100" viewBox="0 0 160 100" fill="none" aria-hidden="true">
    <rect x="20" y="18" width="120" height="64" rx="16" fill="#fff" stroke="#1D3438" stroke-width="2" />
    <text x="80" y="66" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="40" font-weight="800" fill="#6A55D6">粉色</text>
  </svg>

  <svg v-else-if="art === 'bolt'" width="140" height="100" viewBox="0 0 140 100" fill="none" aria-hidden="true">
    <circle cx="70" cy="50" r="34" fill="#FFDE85" stroke="#1D3438" stroke-width="2" />
    <path d="M76 24 L54 55 H70 L64 77 L88 44 H72 Z" fill="#fff" stroke="#1D3438" stroke-width="2" stroke-linejoin="round" />
  </svg>

  <!-- 视觉跟踪：虚线乱飞的轨迹 + 一个被圈出来的目标球 -->
  <svg v-else-if="art === 'tracking'" width="190" height="110" viewBox="0 0 190 110" fill="none" aria-hidden="true">
    <path
      d="M26 80 C54 22 92 98 122 46 S166 40 172 78"
      stroke="#1D3438"
      stroke-width="2"
      stroke-dasharray="5 6"
      stroke-linecap="round"
      opacity=".45"
    />
    <circle cx="26" cy="80" r="13" fill="#9C8CFF" stroke="#1D3438" stroke-width="2" />
    <circle cx="74" cy="28" r="13" fill="#9BDCF5" stroke="#1D3438" stroke-width="2" />
    <circle cx="170" cy="78" r="13" fill="#FFDE85" stroke="#1D3438" stroke-width="2" />
    <circle cx="122" cy="48" r="21" stroke="#1D3438" stroke-width="2" stroke-dasharray="4 5" />
    <circle cx="122" cy="48" r="14" fill="#D5F36E" stroke="#1D3438" stroke-width="2" />
  </svg>

  <!-- 舒尔特：3 × 3 打乱顺序的数字块 -->
  <svg v-else-if="art === 'schulte'" width="150" height="110" viewBox="0 0 150 110" fill="none" aria-hidden="true">
    <g v-for="cell in schulteCells" :key="cell.n">
      <rect :x="cell.x" :y="cell.y" width="30" height="30" rx="8" fill="#fff" stroke="#1D3438" stroke-width="2" />
      <text
        :x="cell.cx"
        :y="cell.cy"
        text-anchor="middle"
        font-family="Fredoka, sans-serif"
        font-size="17"
        font-weight="700"
        fill="#1D3438"
      >
        {{ cell.n }}
      </text>
    </g>
  </svg>
</template>
