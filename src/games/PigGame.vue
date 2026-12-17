<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PetCell from '@/components/pet/PetCell.vue'
import StartGate from '@/components/game/StartGate.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useGameStart } from '@/composables/useGameStart'
import { useTimers } from '@/composables/useTimers'
import { shuffle } from '@/utils/random'
import { randomPet } from '@/utils/petFactory'
import { ANIMAL_IDS } from '@/data/animals'
import { PIG_LEVELS } from './pigLevels'

/**
 * 谁没跳起来
 * - 起跳时机、快慢、位置全部随机
 * - “没跳起来”的那只：身体使劲往上够，但脚始终踩在垫子上
 * - variety = 1 时全场同一种动物（随机挑一种），4 时四种混搭
 * - targets 决定要找几只；找齐才算过关
 * - virtual = true 的关卡（终极关）走虚拟滚动：一万只动物只渲染视口里的那些
 * - 每一档难度开始前都先停在开始闸门，用户点了「开始」才计时
 */
const props = defineProps({
  level: { type: String, default: 'normal' },
  best: { type: String, default: '' }
})

const emit = defineEmits(['hud', 'finish'])

const countdown = useCountdown()
const timers = useTimers()
const { started, begin: openGate, reset: closeGate } = useGameStart()
const cfg = computed(() => PIG_LEVELS[props.level] || PIG_LEVELS.normal)
const isVirtual = computed(() => Boolean(cfg.value.virtual))
const isTimed = computed(() => Number.isFinite(cfg.value.seconds))

const stageEl = ref(null)
const scrollEl = ref(null)
const round = ref(0)
const cells = ref([])
const cellSize = ref(0)
const scrollHeight = ref(420)
const foundCount = ref(0)
const elapsed = ref(0)
const view = ref({ top: 0, left: 0, width: 0, height: 0 })
let done = false

/** 开始闸门上的提示：把这一档难度的关键信息摊开 */
const gate = computed(() => {
  const c = cfg.value
  return {
    title: c.label,
    hint:
      c.targets > 1
        ? '大家都在跳，只有少数几只没跳。点击它们把它们都找出来吧。'
        : '大家都在跳，只有一只没跳。点击它把它找出来吧。',
    points: [
      `${c.cols} × ${c.rows} = ${c.cols * c.rows} 只`,
      (c.variety ?? ANIMAL_IDS.length) === 1 ? '一种动物' : '动物随机',
      `要找 ${c.targets} 只`,
      isTimed.value ? `限时 ${c.seconds} 秒` : '不限时',
      c.virtual ? '左右滑动' : ''
    ]
  }
})

function build() {
  const c = cfg.value
  const total = c.cols * c.rows
  const oddSet = new Set(shuffle(Array.from({ length: total }, (_, i) => i)).slice(0, c.targets))
  // 这一局允许出现哪几种动物：variety = 1 时全场同一种
  const kinds = shuffle(ANIMAL_IDS).slice(0, Math.max(1, Math.min(c.variety ?? ANIMAL_IDS.length, ANIMAL_IDS.length)))
  cells.value = Array.from({ length: total }, (_, index) => ({
    id: `${round.value}-${index}`,
    index,
    ...randomPet({ kinds, period: c.period, jitter: c.jitter }),
    odd: oddSet.has(index),
    found: false,
    wrong: false
  }))
  foundCount.value = 0
  elapsed.value = 0
}

/**
 * 按 stage 的真实可用宽高算出每格的边长。
 * 高度上要额外留出跳跃的余量：最高点时角色会越过格子顶部约 0.3 格，
 * 所以行数按 rows + 0.3 计算，方格才不会顶出 stage。
 * 虚拟滚动的关卡不做这个计算：格子边长固定，方格本身就可以滚动。
 */
function fit() {
  const el = stageEl.value
  const c = cfg.value
  if (!el) return
  const style = getComputedStyle(el)
  const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
  const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
  const top = el.getBoundingClientRect().top + window.scrollY

  if (isVirtual.value) {
    cellSize.value = c.cell || 64
    scrollHeight.value = Math.max(220, window.innerHeight - top - padY - 24)
    return
  }

  const availW = el.clientWidth - padX
  const availH = Math.max(220, window.innerHeight - top - padY - 24)
  const gap = 2
  const byW = (availW - gap * (c.cols - 1)) / c.cols
  const byH = (availH - gap * (c.rows - 1)) / (c.rows + 0.3)
  cellSize.value = Math.max(14, Math.floor(Math.min(byW, byH, 96)))
}

function syncView() {
  const el = scrollEl.value
  if (!el) return
  view.value = { top: el.scrollTop, left: el.scrollLeft, width: el.clientWidth, height: el.clientHeight }
}

/** 虚拟滚动：只把视口（外加一圈缓冲）里的格子交给模板 */
const visibleCells = computed(() => {
  if (!isVirtual.value) return cells.value
  const c = cfg.value
  const size = cellSize.value || 64
  const { top, left, width, height } = view.value
  if (!width || !height) return []
  const c0 = Math.max(0, Math.floor(left / size) - 1)
  const c1 = Math.min(c.cols - 1, Math.ceil((left + width) / size) + 1)
  const r0 = Math.max(0, Math.floor(top / size) - 1)
  const r1 = Math.min(c.rows - 1, Math.ceil((top + height) / size) + 1)
  const out = []
  for (let r = r0; r <= r1; r++) {
    for (let col = c0; col <= c1; col++) out.push(cells.value[r * c.cols + col])
  }
  return out
})

function slotStyle(cell) {
  const c = cfg.value
  const size = cellSize.value || 64
  return {
    left: `${(cell.index % c.cols) * size}px`,
    top: `${Math.floor(cell.index / c.cols) * size}px`,
    width: `${size}px`,
    height: `${size}px`
  }
}

function formatElapsed(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

const hud = computed(() => ({
  round: isVirtual.value ? `已找到 ${foundCount.value} / ${cfg.value.targets}` : '1 / 1',
  time: isTimed.value ? `${countdown.remaining.value}s` : formatElapsed(elapsed.value),
  ratio: isTimed.value ? countdown.remaining.value / cfg.value.seconds : null
}))

// 闸门期间不往 HUD 推数据，顶栏保持占位
watch(hud, (value) => {
  if (started.value) emit('hud', value)
})

/** 摆好新一局（方格、动物、目标），但先不计时：等用户点「开始」 */
function prepare() {
  done = false
  round.value += 1
  timers.clear()
  countdown.stop()
  closeGate()
  build()
  fit()
  emit('hud', { round: '—', time: '—', ratio: null })
}

/** 用户点了「开始」：正式计时 */
function begin() {
  openGate()
  fit()
  if (isTimed.value) {
    countdown.start(cfg.value.seconds, { onEnd: () => finish(false) })
  } else {
    timers.every(() => {
      elapsed.value += 1
    }, 1000)
  }
  emit('hud', hud.value)
  if (isVirtual.value) {
    nextTick(() => {
      if (scrollEl.value) scrollEl.value.scrollTop = 0
      syncView()
    })
  }
}

function finish(win) {
  if (done) return
  done = true
  countdown.stop()
  timers.clear()
  const c = cfg.value

  if (win) {
    const ratio = isTimed.value ? countdown.remaining.value / c.seconds : 1
    const score = isTimed.value ? Math.max(10, countdown.remaining.value * 10 - 2) : Math.max(10, 1000 - elapsed.value)
    emit('finish', {
      win: true,
      title: c.targets > 1 ? '两只都找到了！' : '找到啦！',
      stars: ratio > 0.6 ? 3 : ratio > 0.3 ? 2 : 1,
      desc: isTimed.value
        ? `仅用 ${c.seconds - countdown.remaining.value} 秒就找齐了，眼神很稳。`
        : `一万只里找齐两只，用时 ${formatElapsed(elapsed.value)}。`,
      // 两类关卡都显示“用时”：限时关用 总时长−剩余，不限时关用正计时累计
      score: isTimed.value
        ? `${score} 分 · 用时 ${c.seconds - countdown.remaining.value} 秒 · ${c.label}`
        : `用时 ${formatElapsed(elapsed.value)} · ${c.label}`,
      // 最佳纪录按用时（秒）记，越少越好：限时关用总时长减剩余，不限时关用正计时累计
      save: { value: isTimed.value ? c.seconds - countdown.remaining.value : elapsed.value, lowerBetter: true }
    })
  } else {
    emit('finish', {
      win: false,
      title: '时间到',
      stars: 0,
      desc:
        c.targets > 1
          ? `还有 ${c.targets - foundCount.value} 只扎啤没找到。`
          : '还没找到这只扎啤？再试一次就能锁定它。',
      score: `本次找到 ${foundCount.value} / ${c.targets}`
    })
  }
}

function onPick(cell) {
  if (done || !started.value) return
  if (isTimed.value && !countdown.active.value) return
  if (cell.odd) {
    if (cell.found) return
    cell.found = true
    foundCount.value += 1
    if (foundCount.value >= cfg.value.targets) finish(true)
    return
  }
  if (cell.wrong) return
  cell.wrong = true
  if (isTimed.value) countdown.adjust(-2) // 点错扣 2 秒
}

function labelOf(cell) {
  const c = cfg.value
  return `第${Math.floor(cell.index / c.cols) + 1}行第${(cell.index % c.cols) + 1}列`
}

watch(() => props.level, prepare)

onMounted(() => {
  window.addEventListener('resize', fit)
  prepare()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', fit)
  timers.clear()
})
</script>

<template>
  <div ref="stageEl" class="stage pig-stage" :class="{ 'is-virtual': isVirtual }">
    <StartGate v-if="!started" :title="gate.title" :hint="gate.hint" :points="gate.points" :best="best" @start="begin" />

    <template v-else>
      <!-- 虚拟滚动：整块方格可滚动，只渲染视口里的格子 -->
      <div
        v-if="isVirtual"
        ref="scrollEl"
        class="pig-scroll"
        :style="{ height: `${scrollHeight}px` }"
        @scroll.passive="syncView"
      >
        <div
          class="pig-virtual"
          :style="{ width: `${cfg.cols * cellSize}px`, height: `${cfg.rows * cellSize}px` }"
          role="group"
          aria-label="方格，找出没有跳起来的动物"
        >
          <div v-for="cell in visibleCells" :key="cell.id" class="pig-slot" :style="slotStyle(cell)">
            <PetCell
              tag="button"
              :kind="cell.kind"
              :tone="cell.tone"
              :delay="cell.delay"
              :period="cell.period"
              :blink="cell.blink"
              :blink-period="cell.blinkPeriod"
              :odd="cell.odd"
              :found="cell.found"
              :wrong="cell.wrong"
              :aria-label="labelOf(cell)"
              @pick="onPick(cell)"
            />
          </div>
        </div>
      </div>

      <!-- 普通关卡：整块方格直接铺开 -->
      <div
        v-else
        class="pig-grid"
        :style="{ '--cols': cfg.cols, '--cell': `${cellSize}px` }"
        role="group"
        aria-label="方格，找出没有跳起来的动物"
      >
        <PetCell
          v-for="cell in cells"
          :key="cell.id"
          tag="button"
          :kind="cell.kind"
          :tone="cell.tone"
          :delay="cell.delay"
          :period="cell.period"
          :blink="cell.blink"
          :blink-period="cell.blinkPeriod"
          :odd="cell.odd"
          :found="cell.found"
          :wrong="cell.wrong"
          :aria-label="labelOf(cell)"
          @pick="onPick(cell)"
        />
      </div>
    </template>
  </div>
</template>
