<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useGameStart } from '@/composables/useGameStart'

/**
 * 闪电拍拍 · 三十秒速点（第三关）。
 * 场上两个同色小球，点中一个它就在原地消失、从别处重新冒出来；数 30 秒内一共点了多少个。
 * 开始前先选球的大小（大 / 中 / 小）；点中第一个球才开始倒计时。
 * 两个球用矩形不重叠约束重新落位，永远不会叠在一起。
 */
defineProps({ best: { type: String, default: '' } })
const emit = defineEmits(['hud', 'finish'])
const countdown = useCountdown()
const { started, begin: openGate } = useGameStart()

const SECONDS = 30
const GATE = {
  title: '三十秒速点',
  hint: '场上两个小球，点第一个球开始计时，30 秒内看能点多少个。',
  points: ['30 秒倒计时']
}
const SIZES = [
  { label: '大', value: 52 },
  { label: '中', value: 40 },
  { label: '小', value: 30 }
]
/** 小球的五种配色，每局随机挑一种，两球同色 */
const BALL_COLORS = ['var(--pink)', 'var(--lilac)', 'var(--lime)', 'var(--sky)', 'var(--butter)']

const sizeIndex = ref(1)
const ballColor = ref(BALL_COLORS[0])
const fieldEl = ref(null)
const field = ref({ w: 0, h: 0 })
const balls = ref([])
const hits = ref(0)
const hint = ref('点任意小球开始计时')
let timerStarted = false
let done = false

const diameter = computed(() => SIZES[sizeIndex.value].value)
const left = computed(() => countdown.remaining.value)
let ballUid = 0

function measure() {
  if (!fieldEl.value) return
  field.value = { w: fieldEl.value.clientWidth, h: fieldEl.value.clientHeight }
}

/** 在场地内随机放一个球，尽量不和另一个球重叠 */
function placeBall(other) {
  const d = diameter.value
  const { w, h } = field.value
  const pad = 4
  const maxX = Math.max(pad, w - d - pad)
  const maxY = Math.max(pad, h - d - pad)
  const gap = 10
  let x = 0
  let y = 0
  for (let attempt = 0; attempt < 60; attempt++) {
    x = pad + Math.random() * Math.max(0, maxX - pad)
    y = pad + Math.random() * Math.max(0, maxY - pad)
    if (!other) break
    const overlapX = x < other.x + d + gap && x + d + gap > other.x
    const overlapY = y < other.y + d + gap && y + d + gap > other.y
    if (!(overlapX && overlapY)) break
  }
  // uid 每次落位都不同，作为 DOM key 让点击后旧球消失、新球以出现动画复活
  return { x, y, uid: ++ballUid }
}

function layout() {
  measure()
  if (!field.value.w) return
  const first = placeBall(null)
  const second = placeBall(first)
  balls.value = [first, second]
}

function pushHud() {
  emit('hud', {
    round: `点了 ${hits.value} 次`,
    time: timerStarted || done ? `${left.value}s` : '—',
    ratio: timerStarted && !done ? left.value / SECONDS : null
  })
}

function tap(i) {
  if (done || !started.value) return
  if (!timerStarted) {
    timerStarted = true
    countdown.start(SECONDS, { onTick: pushHud, onEnd: finish })
  }
  hits.value += 1
  // 点中的球原地消失，在另一个随机位置重新出现；uid 变化让 Vue 重建节点、触发出现动画
  const other = balls.value[1 - i]
  balls.value[i] = placeBall(other)
  hint.value = `已经点了 ${hits.value} 次！`
  pushHud()
}

function finish() {
  if (done) return
  done = true
  countdown.stop()
  const count = hits.value
  const used = timerStarted ? SECONDS : 0
  emit('finish', {
    win: true,
    title: '时间到！',
    stars: count >= 23 ? 3 : count >= 15 ? 2 : 1,
    desc: `用时 ${used} 秒，一共点了 ${count} 次。${SIZES[sizeIndex.value].label}球档位，手速很稳。`,
    score: `点了 ${count} 次 · 用时 ${used} 秒 · ${SIZES[sizeIndex.value].label}球`,
    save: { value: count, lowerBetter: false }
  })
}

function begin() {
  openGate()
  hits.value = 0
  timerStarted = false
  done = false
  // 每局随机一种球色，两球同色
  ballColor.value = BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)]
  hint.value = '点任意小球开始计时'
  // 等模板从闸门切到场地、fieldEl 挂载后再测量布局，否则读到宽度 0 会放不出球
  nextTick(layout)
  emit('hud', { round: '点了 0 次', time: '—', ratio: null })
}

function onResize() {
  if (started.value && !done) layout()
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  emit('hud', { round: '—', time: '—', ratio: null })
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  countdown.stop()
})
</script>

<template>
  <div class="stage rapid-stage">
    <template v-if="!started">
      <div class="size-picker" role="group" aria-label="选择小球大小">
        <span class="size-picker-label">球的大小</span>
        <button
          v-for="(s, i) in SIZES"
          :key="s.label"
          type="button"
          class="size-btn"
          :class="{ active: sizeIndex === i }"
          :aria-pressed="String(sizeIndex === i)"
          @click="sizeIndex = i"
        >{{ s.label }}</button>
      </div>
      <StartGate :title="GATE.title" :hint="GATE.hint" :points="GATE.points" :best="best" @start="begin" />
    </template>

    <template v-else>
      <p class="stage-hint">{{ hint }}</p>
      <div ref="fieldEl" class="rapid-field">
        <button
          v-for="(ball, i) in balls"
          :key="ball.uid"
          type="button"
          class="rapid-ball pop-in"
          :style="{
            left: `${ball.x}px`,
            top: `${ball.y}px`,
            width: `${diameter}px`,
            height: `${diameter}px`,
            '--ball-color': ballColor
          }"
          :aria-label="`第 ${i + 1} 个小球，点它`"
          @click="tap(i)"
        ></button>
      </div>
      <p class="reaction-readout">已点 {{ hits }} 次 · 剩余 {{ timerStarted || done ? left : SECONDS }}s</p>
    </template>
  </div>
</template>
