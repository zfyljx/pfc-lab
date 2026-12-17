<script setup>
import { computed } from 'vue'
import ReactionSingle from './ReactionSingle.vue'
import ReactionNine from './ReactionNine.vue'
import ReactionRapid from './ReactionRapid.vue'
import { REACTION_LEVELS } from './reactionLevels'

/**
 * 闪电拍拍：反应速度。三档玩法由关卡配置分派：
 *   single  单圈反应 —— 一个圆圈，亮了拍一次，测一次反应时间
 *   nine    九宫连拍 —— 九个泡泡十轮，看平均反应时间（原来的玩法）
 *   rapid   三十秒速点 —— 两个小球，点中换位置，30 秒内点多少个
 *
 * 每档都先停在开始闸门，点「开始」才算数；子玩法只向容器发 hud / finish。
 */
const props = defineProps({
  level: { type: String, default: 'single' },
  best: { type: String, default: '' }
})
const emit = defineEmits(['hud', 'finish'])

const cfg = computed(() => REACTION_LEVELS[props.level] || REACTION_LEVELS.single)
const component = computed(() => {
  if (cfg.value.mode === 'nine') return ReactionNine
  if (cfg.value.mode === 'rapid') return ReactionRapid
  return ReactionSingle
})

function onHud(payload) {
  emit('hud', payload)
}
function onFinish(payload) {
  emit('finish', payload)
}
</script>

<template>
  <component :is="component" :best="best" @hud="onHud" @finish="onFinish" />
</template>
