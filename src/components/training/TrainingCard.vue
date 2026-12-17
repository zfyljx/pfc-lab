<script setup>
import { computed } from 'vue'
import TrainingArt from './TrainingArt.vue'
import { useProgressStore } from '@/stores/progress'
import { games, levelKey } from '@/games/registry'

/**
 * 训练清单里的一张卡片。整张卡是一个路由链接，右键/新窗口打开都正常。
 */
const props = defineProps({
  item: { type: Object, required: true }
})

const store = useProgressStore()

const best = computed(() => {
  const game = games[props.item.id]
  if (!game) return ''
  // 卡片展示默认关（无关卡的游戏就是它自己）的纪录，和进入游戏看到的第一关一致
  const level = game.defaultLevel || ''
  const value = store.best[levelKey(game, level)]
  return value === undefined || !game.bestLabel ? '' : game.bestLabel(value, level)
})
</script>

<template>
  <RouterLink
    class="training-card"
    :class="item.size"
    :to="{ name: 'game', params: { id: item.id } }"
    :style="{ '--tint': item.tint }"
  >
    <div class="card-art">
      <TrainingArt :art="item.art" />
    </div>
    <div class="card-body">
      <div class="card-kind">{{ item.kind }}</div>
      <div class="card-title">{{ item.title }}</div>
      <p class="card-desc">{{ item.desc }}</p>
      <div class="card-meta">
        <span>{{ item.meta }}</span>
        <span class="best">{{ best }}</span>
        <span class="card-go" aria-hidden="true">↗</span>
      </div>
    </div>
  </RouterLink>
</template>
