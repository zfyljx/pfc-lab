<script setup>
import { onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'

/**
 * 训练开始前的准备面板：玩法提示 + 几个要点 + 开始按钮。
 * 每一款训练、每一档难度开始前都先展示它，用户点了「开始」才真正计时。
 *
 *   <StartGate
 *     title="进阶"
 *     hint="大家都在跳，只有一只的脚始终踩在垫子上。"
 *     :points="['8 × 8 只', '要找 1 只']"
 *     @start="begin"
 *   />
 */
defineProps({
  /** 这一局的名字：难度名或训练名 */
  title: { type: String, default: '' },
  /** 玩法提示，一两句话 */
  hint: { type: String, required: true },
  /** 要点胶囊，可选 */
  points: { type: Array, default: () => [] },
  button: { type: String, default: '开始' },
  /** 该关最佳纪录文本；为空则不显示（没玩过这一关） */
  best: { type: String, default: '' }
})

defineEmits(['start'])

const root = ref(null)

onMounted(() => {
  // 键盘用户进来直接回车就能开始；focus 不触发页面滚动
  root.value?.querySelector('[data-autofocus]')?.focus({ preventScroll: true })
})
</script>

<template>
  <div ref="root" class="start-gate">
    <p class="gate-kicker">玩法提示</p>
    <h3 v-if="title" class="gate-title">{{ title }}</h3>
    <p class="gate-hint">{{ hint }}</p>
    <p v-if="best" class="gate-best">
      <span class="gate-best-icon" aria-hidden="true">★</span>
      <span>你的最佳纪录 · {{ best }}</span>
    </p>
    <ul v-if="points.length" class="gate-points">
      <template v-for="(point, i) in points" :key="i">
        <li v-if="point">{{ point }}</li>
      </template>
    </ul>
    <AppButton variant="primary" data-autofocus @click="$emit('start')">{{ button }}</AppButton>
  </div>
</template>
