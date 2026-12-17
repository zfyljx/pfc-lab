<script setup>
import { computed, onMounted, ref } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import { useGameStart } from '@/composables/useGameStart'
import { useTimers } from '@/composables/useTimers'
import { randInt } from '@/utils/random'

/**
 * 数字泡泡：工作记忆。
 * 三轮，数字长度 4 → 5 → 6 → 8。先看 3 秒，再按顺序点出来。
 * 进页面先停在开始闸门，点「开始」才出第一轮数字。
 */
defineProps({ best: { type: String, default: '' } })
const emit = defineEmits(['hud', 'finish'])
const timers = useTimers()
const { started, begin: openGate } = useGameStart()

const LENGTHS = [4, 5, 6, 8]
const MEMORIZE_MS = 3000
const GATE = {
  title: '数字泡泡',
  hint: '先看 3 秒记住一串数字，再按顺序点出来。',
  points: ['共 4 轮', '4 → 5 → 6 → 8 位', '每轮先看 3 秒']
}

const round = ref(0)
const phase = ref('memorize') // memorize | answer | wait
const digits = ref('')
const value = ref('')

const slots = computed(() =>
  digits.value.split('').map((_, i) => ({
    key: i,
    filled: i < value.value.length,
    text: value.value[i] || ''
  }))
)

const keys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

function memorize() {
  round.value += 1
  digits.value = Array.from({ length: LENGTHS[round.value - 1] }, () => randInt(10)).join('')
  value.value = ''
  phase.value = 'memorize'
  emit('hud', { round: `${round.value} / 4`, time: '—', ratio: null })
  timers.later(() => {
    phase.value = 'answer'
  }, MEMORIZE_MS)
}

function submit() {
  if (value.value === digits.value) {
    if (round.value < LENGTHS.length) {
      phase.value = 'wait'
      timers.later(memorize, 500)
    } else {
      emit('finish', {
        win: true,
        title: '全记住了！',
        stars: 3,
        desc: '四、五、六、八位，一轮都没漏。',
        score: '4 / 4 轮 · 12 个数字',
        save: { value: 3 }
      })
    }
  } else {
    emit('finish', {
      win: false,
      title: '顺序记混了',
      stars: Math.max(1, round.value - 1),
      desc: `正确顺序是 ${digits.value}。看清楚再点，下一轮更稳。`,
      score: `完成 ${round.value - 1} / 4 轮`
    })
  }
}

function press(key) {
  if (phase.value !== 'answer') return
  if (key === 'del') {
    value.value = value.value.slice(0, -1)
    return
  }
  if (key === 'ok') {
    submit()
    return
  }
  if (value.value.length < digits.value.length) value.value += key
}

/** 用户点了「开始」才出第一轮数字 */
function begin() {
  openGate()
  memorize()
}

onMounted(() => {
  emit('hud', { round: '—', time: '—', ratio: null })
})
</script>

<template>
  <div class="stage">
    <StartGate v-if="!started" :title="GATE.title" :hint="GATE.hint" :points="GATE.points" :best="best" @start="begin" />

    <template v-else-if="phase === 'memorize'">
      <p class="stage-hint">记住这几个数字</p>
      <div class="memory-digits">
        <div v-for="(digit, i) in digits" :key="i" class="digit-bubble">{{ digit }}</div>
      </div>
    </template>

    <template v-else>
      <p class="stage-hint">按顺序点出刚才的数字</p>
      <div class="answer-slots">
        <div v-for="slot in slots" :key="slot.key" class="slot" :class="{ filled: slot.filled }">
          {{ slot.text }}
        </div>
      </div>
      <div class="keypad">
        <button v-for="key in keys" :key="key" type="button" class="key" :disabled="phase !== 'answer'" @click="press(key)">
          {{ key }}
        </button>
        <button type="button" class="key wide-key" :disabled="phase !== 'answer'" @click="press('del')">删除</button>
        <button type="button" class="key ok-key" :disabled="phase !== 'answer'" @click="press('ok')">确定</button>
      </div>
    </template>
  </div>
</template>
