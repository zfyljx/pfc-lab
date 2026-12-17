<script setup>
import { computed, onMounted, ref } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import { useGameStart } from '@/composables/useGameStart'
import { useTimers } from '@/composables/useTimers'
import { randInt } from '@/utils/random'

/**
 * 闪电拍拍 · 九宫连拍（第二关，原来的玩法）。
 * 九个泡泡，每轮随机亮一个，亮了就拍；抢跑会被记成一次很慢的反应。
 * 十轮结束后看平均反应时间（毫秒，越小越好）。
 * 进页面先停在开始闸门，点「开始」才亮第一个泡泡。
 */
defineProps({ best: { type: String, default: '' } })
const emit = defineEmits(['hud', 'finish'])
const timers = useTimers()
const { started, begin: openGate } = useGameStart()

const ROUNDS = 10
const BUBBLES = 9
const TIMEOUT_MS = 2000
const EARLY_MS = 2400
const GATE = {
  title: '九宫连拍',
  hint: '九个泡泡里会随机亮起一个，亮了就拍它。',
  points: [`共 ${ROUNDS} 轮`, '抢跑算一次慢反应', '看平均反应时间']
}

const round = ref(0)
const lit = ref(-1)
const early = ref(-1)
const hint = ref('等泡泡亮起来，亮了就拍')
const results = ref([])
const average = ref(0)

let waiting = false
let locked = false
let earlyDone = false
let lastLit = -1
let litAt = 0
let done = false
let roundTimers = []

const bubbles = Array.from({ length: BUBBLES }, (_, i) => i)

const readout = computed(() => `平均反应 ${results.value.length ? average.value : '—'} ms`)
const hud = computed(() => ({ round: `${Math.min(round.value + 1, ROUNDS)} / ${ROUNDS}`, time: '—', ratio: null }))

function pushHud() {
  emit('hud', hud.value)
}

function mean() {
  const list = results.value
  return list.length ? Math.round(list.reduce((sum, ms) => sum + ms, 0) / list.length) : 0
}

function clearRoundTimers() {
  roundTimers.forEach((id) => timers.cancel(id))
  roundTimers = []
}

function finish() {
  if (done) return
  done = true
  clearRoundTimers()
  timers.clear()
  const avg = results.value.length ? mean() : TIMEOUT_MS
  const used = Math.round(results.value.length ? (results.value.reduce((s, ms) => s + ms, 0) / 1000) : 0)
  emit('finish', {
    win: true,
    title: '十轮完成',
    stars: avg < 350 ? 3 : avg < 550 ? 2 : 1,
    desc: `平均 ${avg} 毫秒，用时 ${used} 秒。想再快一点，就盯着方格中间看。`,
    score: `平均 ${avg} ms · 用时 ${used} 秒`,
    save: { value: avg, lowerBetter: true }
  })
}

function nextRound() {
  clearRoundTimers()
  round.value += 1
  if (results.value.length) average.value = mean()
  pushHud()
  timers.later(lightNext, 420)
}

function lightNext() {
  if (done) return
  if (round.value >= ROUNDS) {
    finish()
    return
  }
  locked = false
  waiting = true
  earlyDone = false
  lit.value = -1
  early.value = -1
  hint.value = '等泡泡亮起来…'

  roundTimers = [
    timers.later(() => {
      if (done) return
      let n = randInt(BUBBLES)
      if (n === lastLit) n = (n + 1) % BUBBLES
      lastLit = n
      lit.value = n
      litAt = performance.now()
      waiting = false
      hint.value = '亮了！快拍'
    }, 600 + Math.random() * 1200),

    timers.later(() => {
      if (done || locked) return
      locked = true
      results.value.push(TIMEOUT_MS)
      lit.value = -1
      nextRound()
    }, TIMEOUT_MS + 1200)
  ]
}

function tap(i) {
  if (done || locked) return
  if (waiting) {
    if (earlyDone) return
    earlyDone = true
    early.value = i
    results.value.push(EARLY_MS)
    hint.value = '还没亮呢，等下一次'
    return
  }
  if (i !== lit.value) return
  locked = true
  const ms = Math.min(TIMEOUT_MS, Math.round(performance.now() - litAt))
  results.value.push(ms)
  lit.value = -1
  hint.value = `${ms} ms，下一轮准备`
  nextRound()
}

function begin() {
  openGate()
  pushHud()
  lightNext()
}

onMounted(() => {
  emit('hud', { round: '—', time: '—', ratio: null })
})
</script>

<template>
  <div class="stage">
    <StartGate v-if="!started" :title="GATE.title" :hint="GATE.hint" :points="GATE.points" :best="best" @start="begin" />

    <template v-else>
      <p class="stage-hint">{{ hint }}</p>
      <div class="bubble-grid" role="group" aria-label="九个泡泡，拍亮起的那个">
        <button
          v-for="i in bubbles"
          :key="i"
          type="button"
          class="bubble"
          :class="{ lit: lit === i, early: early === i }"
          :aria-label="`第 ${i + 1} 个泡泡`"
          @click="tap(i)"
        ></button>
      </div>
      <p class="reaction-readout">{{ readout }}</p>
    </template>
  </div>
</template>
