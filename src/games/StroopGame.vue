<script setup>
import { computed, onMounted, ref } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useGameStart } from '@/composables/useGameStart'
import { pick } from '@/utils/random'

/**
 * 颜色急转弯：Stroop 干扰。
 * 字义和字的颜色故意不一致，要压住“读字”的冲动，点字本身的颜色。
 * 共 12 题，限时 45 秒。进页面先停在开始闸门，点「开始」才开始计时。
 */
defineProps({ best: { type: String, default: '' } })
const emit = defineEmits(['hud', 'finish'])
const countdown = useCountdown()
const { started, begin: openGate } = useGameStart()

const TOTAL = 12
const SECONDS = 45
const GATE = {
  title: '颜色急转弯',
  hint: '别读字，看字是什么颜色，然后点对应的颜色按钮。',
  points: [`共 ${TOTAL} 题`, `限时 ${SECONDS} 秒`, '答对 7 题算过关']
}

const WORDS = [
  { name: '粉色', ink: 'pink-deep', swatch: '#FF91A7' },
  { name: '紫色', ink: 'purple', swatch: '#9C8CFF' },
  { name: '绿色', ink: 'green', swatch: '#D5F36E' },
  { name: '黄色', ink: 'yellow', swatch: '#FFDE85' }
]

const index = ref(0)
const correct = ref(0)
const question = ref(null)
let locked = false
let done = false

const hud = computed(() => ({
  round: `${Math.min(index.value + 1, TOTAL)} / ${TOTAL}`,
  time: `${countdown.remaining.value}s`,
  ratio: null
}))

function pushHud() {
  emit('hud', hud.value)
}

function next() {
  if (done) return
  if (index.value >= TOTAL) {
    finish()
    return
  }
  locked = false
  const word = pick(WORDS)
  // 颜色一定和字义不同，否则就失去干扰了
  const ink = pick(WORDS.filter((w) => w.ink !== word.ink))
  // 题目字色和选项按钮用同一套色值，保证「字的颜色」和「要点哪个按钮」一眼对得上
  question.value = { name: word.name, color: ink.swatch, answer: ink.ink }
  pushHud()
}

function choose(ink) {
  if (locked || done) return
  locked = true
  if (ink === question.value.answer) correct.value += 1
  index.value += 1
  countdown.timers.later(next, 130)
}

function finish() {
  if (done) return
  done = true
  countdown.stop()
  const right = correct.value
  // 倒计时关：结算显示“用时”（总时长 − 剩余），不是剩余秒数
  const used = SECONDS - countdown.remaining.value
  emit('finish', {
    win: right >= 7,
    title: right >= 10 ? '反应干净利落！' : '做完啦',
    stars: right >= 10 ? 3 : right >= 7 ? 2 : right >= 4 ? 1 : 0,
    desc: `${TOTAL} 题里答对 ${right} 题，用时 ${used} 秒。字和颜色打架的时候，眼睛需要一点时间。`,
    score: `${right} / ${TOTAL} 题 · 用时 ${used} 秒`,
    // 最佳纪录按用时（秒）记，越少越好；只有过关才记，避免乱点刷出很低的假秒数
    save: right >= 7 ? { value: used, lowerBetter: true } : undefined
  })
}

/** 用户点了「开始」才开始计时、出第一题 */
function begin() {
  openGate()
  countdown.start(SECONDS, {
    onTick: pushHud,
    onEnd: finish
  })
  next()
}

onMounted(() => {
  emit('hud', { round: '—', time: '—', ratio: null })
})
</script>

<template>
  <div class="stage">
    <StartGate v-if="!started" :title="GATE.title" :hint="GATE.hint" :points="GATE.points" :best="best" @start="begin" />

    <template v-else-if="question">
      <p class="stroop-prompt">这个字是什么颜色？</p>
      <p class="stroop-word" :style="{ color: question.color }">{{ question.name }}</p>
      <div class="color-options" role="group" aria-label="选择字的颜色">
        <button
          v-for="word in WORDS"
          :key="word.ink"
          type="button"
          class="color-btn"
          :style="{ '--swatch': word.swatch }"
          @click="choose(word.ink)"
        >
          {{ word.name }}
        </button>
      </div>
    </template>
  </div>
</template>
