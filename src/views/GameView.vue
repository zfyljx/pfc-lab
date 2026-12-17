<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import HudBar from '@/components/game/HudBar.vue'
import LevelPicker from '@/components/ui/LevelPicker.vue'
import ResultDialog from '@/components/ui/ResultDialog.vue'
import { games, levelKey } from '@/games/registry'
import { useProgressStore } from '@/stores/progress'

const route = useRoute()
const router = useRouter()
const store = useProgressStore()

const game = computed(() => games[route.params.id])

/** 每点一次「再来一次」就 +1，作为训练组件的 key，整局重新开始 */
const runId = ref(0)
const hud = ref({ round: '—', time: '—', ratio: null })
const result = ref(null)
const resultOpen = ref(false)

const level = computed(() => {
  if (!game.value?.levels) return ''
  const saved = store.levelOf(game.value.id)
  if (saved && game.value.levels[saved]) return saved
  const compact = typeof window !== 'undefined' && window.innerWidth < 600
  return compact && game.value.compactLevel ? game.value.compactLevel : game.value.defaultLevel
})

/** 当前关卡的纪录键（如 pig-2、reaction-3），每关各记各的 */
const recordKey = computed(() => (game.value ? levelKey(game.value, level.value) : ''))

/** 当前关的最佳纪录文本；没玩过（无纪录）返回空，开始面板据此不显示 */
const bestText = computed(() => {
  if (!game.value) return ''
  const value = store.best[recordKey.value]
  return value === undefined ? '' : game.value.bestLabel(value, level.value)
})

/** 难度按 levels 对象的书写顺序递增；当前难度后面还有就是有下一关 */
const nextLevel = computed(() => {
  if (!game.value?.levels) return null
  const ids = Object.keys(game.value.levels)
  const id = ids[ids.indexOf(level.value) + 1]
  return id ? { id, label: game.value.levels[id].label } : null
})

function setLevel(next) {
  store.setLevel(game.value.id, next)
}

function onHud(next) {
  hud.value = next
}

function onFinish(payload) {
  result.value = payload
  if (payload.save && payload.save.value !== undefined) {
    store.record(recordKey.value, payload.save.value, Boolean(payload.save.lowerBetter))
  }
  resultOpen.value = true
}

function again() {
  resultOpen.value = false
  runId.value += 1
}

/** 跳到下一关：换难度 + 重开一局 */
function goNextLevel() {
  if (!nextLevel.value) return
  resultOpen.value = false
  setLevel(nextLevel.value.id)
  runId.value += 1
}

function backToList() {
  resultOpen.value = false
  router.push({ name: 'home', query: { section: 'trainings' } })
}

// 路由 id 变化（直接在地址栏换训练）时重置一局
watch(
  () => route.params.id,
  () => {
    runId.value += 1
    resultOpen.value = false
    result.value = null
  }
)

// 未知训练 id：回首页
watch(
  game,
  (value) => {
    if (!value) router.replace({ name: 'home' })
  },
  { immediate: true }
)
</script>

<template>
  <section v-if="game" class="view page">
    <HudBar
      :title="game.title"
      :tag="game.tag"
      :round="hud.round"
      :time="hud.time"
      :ratio="hud.ratio"
      @back="backToList"
    />

    <LevelPicker v-if="game.levels" :levels="game.levels" :model-value="level" @update:model-value="setLevel" />

    <component
      :is="game.component"
      :key="`${game.id}-${runId}`"
      v-bind="game.levels ? { level } : {}"
      :best="bestText"
      @hud="onHud"
      @finish="onFinish"
    />

    <ResultDialog
      v-model:open="resultOpen"
      :result="result"
      :next-label="nextLevel?.label || ''"
      @again="again"
      @next="goNextLevel"
      @list="backToList"
    />
  </section>
</template>
