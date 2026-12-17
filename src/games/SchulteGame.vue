<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import { useGameStart } from '@/composables/useGameStart'
import { useTimers } from '@/composables/useTimers'
import { randRange, shuffle } from '@/utils/random'
import { buildDiscCells, pickTones } from '@/utils/voronoi'
import { SCHULTE_LEVELS } from './schulteLevels'

/**
 * 舒尔特训练：数字块随机排布，从 1 开始按顺序一直点到最后一个。
 *
 * 三种排布：
 *   grid   整齐方阵
 *   disc   不规则圆盘：Voronoi 拼块，每块的大小、边数、朝向都不一样，恰好铺满一个圆盘
 *   float  方阵不变，但每个块都在不停飘动
 *
 * 每个块有自己的颜色（相邻两块尽量不同色），颜色本身也是干扰项。
 * 计时从点下第一个数字开始（点错不扣时，只记失误次数）。
 * 每档难度开始前都先停在开始闸门。
 */

/** 数字块的六种底色：白、粉、柠檬绿、天蓝、淡紫、奶黄（都是浅色，深色数字才看得清） */
const TINTS = ['#FFFFFF', '#FFD6E0', '#DDF3A8', '#C6E9FA', '#DDD4FF', '#FFE9A8']

/** 圆盘关在不同棋盘尺寸下允许的块数（块太密手指点不到，见 pickDiscCount） */
const DISC_COUNTS = [49, 36, 25]
/** 相邻两块平均间距低于这个值（px）就减少块数 */
const MIN_SPACING = 47

/** 飘动关：每秒移动的距离占棋盘边长的比例（最慢 / 最快） */
const FLOAT_SPEED = [0.03, 0.075]
/** 飘动关：两块之间至少留这么宽的缝（px） */
const FLOAT_PAD = 6
/** 飘动关：方块离棋盘边至少这么远，硬阴影才不会被棋盘裁掉 */
const FLOAT_EDGE = 6

const props = defineProps({
  level: { type: String, default: 'grid' },
  best: { type: String, default: '' }
})

const emit = defineEmits(['hud', 'finish'])
const timers = useTimers()
const { started, begin: openGate, reset: closeGate } = useGameStart()

const cfg = computed(() => SCHULTE_LEVELS[props.level] || SCHULTE_LEVELS.grid)

const stageEl = ref(null)
const board = ref(0) // 棋盘边长（正方形）
const cells = ref([])
const count = ref(0) // 本局实际数字个数（圆盘关会按棋盘大小取 49 / 36 / 25）
const next = ref(1)
const misses = ref(0)
const secs = ref(0)

let startAt = 0
let running = false
let done = false

const gate = computed(() => {
  const c = cfg.value
  const how =
    c.mode === 'grid'
      ? '数字方块整齐排成方阵'
      : c.mode === 'disc'
        ? '大小、形状都不一样的数字块拼成一个圆盘'
        : '方块在不停飘动'
  return {
    title: c.label,
    hint: `按 1 → ${count.value || c.count} 的顺序依次点击数字。${how}，眼睛尽量别跟着一格一格找。`,
    points: [`1 到 ${count.value || c.count}`, how, '点第一个数字开始计时', '点错不扣时']
  }
})

const hud = computed(() => ({
  round: next.value <= count.value ? `下一个 ${next.value}` : '完成',
  time: running || done ? `${secs.value.toFixed(1)}s` : '—',
  ratio: null
}))

function pushHud() {
  emit('hud', hud.value)
}

/** 按舞台可用宽高算出正方形棋盘的边长 */
function fit() {
  const el = stageEl.value
  if (!el) return
  const cs = getComputedStyle(el)
  const availW = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
  const availH = Math.max(280, window.innerHeight - 250)
  // 棋盘是 content-box：边长就是内容区（圆盘圆心、方阵间距都按内容区算），另外 4px 留给 2px 描边
  board.value = Math.max(260, Math.floor(Math.min(availW, availH, 470)) - 4)
}

/** 圆盘关按棋盘大小挑块数：保证最窄的那块也有 30px 左右宽，手指点得到 */
function pickDiscCount(size, max) {
  const rho = (size / 2) * 0.94
  for (const n of DISC_COUNTS) {
    if (n <= max && rho * Math.sqrt(Math.PI / n) >= MIN_SPACING) return n
  }
  return Math.min(max, DISC_COUNTS[DISC_COUNTS.length - 1])
}

/** 圆盘关：整盘重新拼一次（Voronoi），数字留在原来的块上 */
function placeDisc() {
  const size = board.value
  const list = cells.value
  const R = size / 2
  const gap = Math.max(4, Math.min(8, size * 0.014))
  const radius = Math.max(5, Math.min(11, size * 0.022))
  const shapes = buildDiscCells(list.length, R, { gap, radius })
  const tones = pickTones(shapes, TINTS.length)
  list.forEach((cell, i) => {
    const s = shapes[i]
    cell.path = s.path
    cell.cx = s.cx
    cell.cy = s.cy
    cell.fs = Math.max(12, Math.min(32, s.inradius * 1.05))
    cell.tone = tones[i]
    cell.float = false
  })
}

/** 方阵 / 飘动：整齐排布；飘动关额外给每个块一份初速度，之后由 moveCells 接管 */
function placeGrid() {
  const size = board.value
  const c = cfg.value
  const list = cells.value
  const cols = c.cols
  const rows = Math.ceil(list.length / cols)
  const floating = c.mode === 'float'
  const gapK = floating ? 0.05 : 0.02
  const gap = Math.max(4, Math.round(size * gapK))
  const cellSize = (size - gap * (cols + 1)) / cols
  const rowGap = (size - gap * (rows + 1)) / rows
  list.forEach((cell, i) => {
    cell.w = cellSize
    cell.h = rowGap
    cell.x = gap + (i % cols) * (cellSize + gap)
    cell.y = gap + Math.floor(i / cols) * (rowGap + gap)
    cell.rotate = 0
    cell.radius = Math.min(14, Math.round(cellSize * 0.2))
    cell.path = ''
    cell.float = floating
    if (floating) {
      const ang = randRange(0, Math.PI * 2)
      const sp = randRange(size * FLOAT_SPEED[0], size * FLOAT_SPEED[1])
      cell.vx = Math.cos(ang) * sp
      cell.vy = Math.sin(ang) * sp
      cell.tvx = cell.vx
      cell.tvy = cell.vy
      cell.turnAt = 0
    }
  })
}

/**
 * 飘动关的运动：不是固定轨迹的“飘”，而是随机游走——
 * 每个块隔一小段时间就换一个新的目标方向和速度（速度平滑转向），
 * 撞到棋盘边弹回来，撞到别的块互相推开并交换速度。所以路线弯弯曲曲、每局都不一样。
 * 位置用 requestAnimationFrame 逐帧推进（和「视觉跟踪」同一套做法）。
 */
let raf = 0
let lastFrame = 0

function startMotion() {
  if (raf || cfg.value.mode !== 'float') return
  lastFrame = performance.now()
  raf = requestAnimationFrame(step)
}

function stopMotion() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function step(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
  lastFrame = now
  moveCells(dt, now)
  raf = requestAnimationFrame(step)
}

function moveCells(dt, now) {
  const size = board.value
  const list = cells.value
  const minS = size * FLOAT_SPEED[0]
  const maxS = size * FLOAT_SPEED[1]
  const lo = FLOAT_EDGE
  const turn = Math.min(1, dt * 3)

  for (const c of list) {
    // 到点换一个新方向：这是“不规则”的来源
    if (now >= c.turnAt) {
      const ang = randRange(0, Math.PI * 2)
      const sp = randRange(minS, maxS)
      c.tvx = Math.cos(ang) * sp
      c.tvy = Math.sin(ang) * sp
      c.turnAt = now + randRange(450, 1700)
    }
    // 速度平滑地转向目标速度，走出弧线而不是折线
    c.vx += (c.tvx - c.vx) * turn
    c.vy += (c.tvy - c.vy) * turn
    c.x += c.vx * dt
    c.y += c.vy * dt
    // 撞到棋盘边就弹回来
    if (c.x < lo) {
      c.x = lo
      c.vx = Math.abs(c.vx)
      c.tvx = Math.abs(c.tvx)
    } else if (c.x > size - c.w - lo) {
      c.x = size - c.w - lo
      c.vx = -Math.abs(c.vx)
      c.tvx = -Math.abs(c.tvx)
    }
    if (c.y < lo) {
      c.y = lo
      c.vy = Math.abs(c.vy)
      c.tvy = Math.abs(c.tvy)
    } else if (c.y > size - c.h - lo) {
      c.y = size - c.h - lo
      c.vy = -Math.abs(c.vy)
      c.tvy = -Math.abs(c.tvy)
    }
  }

  // 两两推开：谁也不许叠在谁身上；顺着重叠较浅的那个轴分开，并交换该方向的速度
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]
      const dx = a.x + a.w / 2 - (b.x + b.w / 2)
      const dy = a.y + a.h / 2 - (b.y + b.h / 2)
      const ox = (a.w + b.w) / 2 + FLOAT_PAD - Math.abs(dx)
      const oy = (a.h + b.h) / 2 + FLOAT_PAD - Math.abs(dy)
      if (ox <= 0 || oy <= 0) continue
      if (ox < oy) {
        const s = dx >= 0 ? 1 : -1
        a.x += (s * ox) / 2
        b.x -= (s * ox) / 2
        const v = a.vx
        a.vx = b.vx
        b.vx = v
        const t = a.tvx
        a.tvx = b.tvx
        b.tvx = t
      } else {
        const s = dy >= 0 ? 1 : -1
        a.y += (s * oy) / 2
        b.y -= (s * oy) / 2
        const v = a.vy
        a.vy = b.vy
        b.vy = v
        const t = a.tvy
        a.tvy = b.tvy
        b.tvy = t
      }
    }
  }

  // 推开之后可能有人被挤出边界，再夹回去
  for (const c of list) {
    c.x = Math.min(size - c.w - lo, Math.max(lo, c.x))
    c.y = Math.min(size - c.h - lo, Math.max(lo, c.y))
  }
}

/** 只排位置和尺寸（窗口尺寸变化时重排，不会丢掉已经点过的进度） */
function place() {
  if (!cells.value.length || !board.value) return
  if (cfg.value.mode === 'disc') placeDisc()
  else placeGrid()
}

/** 方阵 / 飘动：相邻两块不同色（左邻、上邻都避开） */
function gridTones(n, cols) {
  const out = new Array(n).fill(-1)
  for (let i = 0; i < n; i++) {
    const taken = new Set()
    if (i % cols > 0) taken.add(out[i - 1])
    if (i >= cols) taken.add(out[i - cols])
    let tone = Math.floor(Math.random() * TINTS.length)
    for (let k = 0; k < TINTS.length && taken.has(tone); k++) {
      tone = (tone + 1) % TINTS.length
    }
    out[i] = tone
  }
  return out
}

/** 洗牌发牌：把 1..count 随机分配到各个位置 */
function build() {
  const c = cfg.value
  count.value = c.mode === 'disc' ? pickDiscCount(board.value, c.count) : c.count
  const nums = shuffle(Array.from({ length: count.value }, (_, i) => i + 1))
  const tones = c.mode === 'disc' ? [] : gridTones(nums.length, c.cols)
  cells.value = nums.map((n, i) => ({
    id: i,
    n,
    done: false,
    wrong: false,
    tone: tones[i] ?? 0,
    // 方阵 / 飘动
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    rotate: 0,
    radius: 12,
    float: false,
    vx: 0,
    vy: 0,
    tvx: 0,
    tvy: 0,
    turnAt: 0,
    // 圆盘
    path: '',
    cx: 0,
    cy: 0,
    fs: 16
  }))
  place()
}

function cellStyle(cell) {
  const base = {
    width: `${cell.w.toFixed(1)}px`,
    height: `${cell.h.toFixed(1)}px`,
    borderRadius: `${cell.radius}px`,
    fontSize: `${Math.max(15, Math.min(cell.w, cell.h) * 0.44).toFixed(1)}px`,
    '--tint': TINTS[cell.tone]
  }
  // 飘动关的位置逐帧在变，用 transform 推（比改 left / top 省合成开销）
  if (cell.float) {
    return { ...base, transform: `translate3d(${cell.x.toFixed(1)}px, ${cell.y.toFixed(1)}px, 0)` }
  }
  return { ...base, left: `${cell.x.toFixed(1)}px`, top: `${cell.y.toFixed(1)}px` }
}

function discStyle(cell) {
  return { '--tint': TINTS[cell.tone] }
}

function finish() {
  if (done) return
  done = true
  running = false
  timers.clear()
  stopMotion()
  const total = Math.max(0.1, (performance.now() - startAt) / 1000)
  secs.value = total
  const c = cfg.value
  // 用时越短星越多；每 3 次失误降一颗，最低 1 星
  let stars = total <= 22 ? 3 : total <= 36 ? 2 : 1
  stars = Math.max(1, stars - Math.floor(misses.value / 3))
  pushHud()
  emit('finish', {
    win: true,
    title: '全部点完',
    stars,
    desc:
      misses.value === 0
        ? `用时 ${total.toFixed(1)} 秒，一次都没点错。`
        : `用时 ${total.toFixed(1)} 秒，点错了 ${misses.value} 次。眼睛放在棋盘中心，用余光扫。`,
    score: `${total.toFixed(1)} 秒 · 点错 ${misses.value} 次 · ${c.label}`,
    save: { value: Math.round(total * 10) / 10, lowerBetter: true }
  })
}

function tap(cell) {
  if (done || !started.value || cell.done) return
  if (!running) {
    running = true
    startAt = performance.now()
    secs.value = 0
    timers.every(() => {
      secs.value = (performance.now() - startAt) / 1000
      pushHud()
    }, 100)
  }
  if (cell.n === next.value) {
    cell.done = true
    next.value += 1
    pushHud()
    if (next.value > count.value) finish()
    return
  }
  misses.value += 1
  cell.wrong = true
  timers.later(() => {
    cell.wrong = false
  }, 320)
}

function prepare() {
  timers.clear()
  stopMotion()
  done = false
  running = false
  next.value = 1
  misses.value = 0
  secs.value = 0
  closeGate()
  fit()
  build()
  emit('hud', { round: `下一个 1`, time: '—', ratio: null })
}

function begin() {
  openGate()
  fit()
  if (!cells.value.length) build()
  else place()
  startMotion()
  pushHud()
}

function onResize() {
  fit()
  place()
  if (started.value) startMotion()
}

watch(() => props.level, prepare)

onMounted(() => {
  window.addEventListener('resize', onResize)
  prepare()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  timers.clear()
  stopMotion()
})
</script>

<template>
  <div ref="stageEl" class="stage schulte-stage">
    <StartGate v-if="!started" :title="gate.title" :hint="gate.hint" :points="gate.points" :best="best" @start="begin" />

    <template v-else>
      <p class="stage-tip">
        按顺序找：<b class="mono next-num">{{ next <= count ? next : '✓' }}</b>
        <span class="schulte-sub">（共 {{ count }} 个，点错 {{ misses }} 次）</span>
      </p>

      <!-- 圆盘关：Voronoi 拼块，用 SVG 画 -->
      <svg
        v-if="cfg.mode === 'disc'"
        class="schulte-board schulte-disc"
        :style="{ width: `${board}px`, height: `${board}px` }"
        :viewBox="`0 0 ${board} ${board}`"
        role="group"
        :aria-label="`数字 ${count} 个，从 1 开始按顺序点击`"
      >
        <circle class="disc-plate" :cx="board / 2" :cy="board / 2" :r="Math.max(0, board / 2 - 1)" />
        <g
          v-for="cell in cells"
          :key="cell.id"
          class="schulte-cell disc-cell"
          :class="{ done: cell.done, wrong: cell.wrong }"
          :style="discStyle(cell)"
          role="button"
          tabindex="0"
          :aria-label="`数字 ${cell.n}`"
          :aria-disabled="cell.done ? 'true' : 'false'"
          @click="tap(cell)"
          @keydown.enter.prevent="tap(cell)"
          @keydown.space.prevent="tap(cell)"
        >
          <path class="cell-shape" :d="cell.path" />
          <text class="cell-num" :x="cell.cx" :y="cell.cy" :font-size="cell.fs">{{ cell.n }}</text>
        </g>
      </svg>

      <!-- 方阵 / 飘动关 -->
      <div
        v-else
        class="schulte-board"
        :style="{ width: `${board}px`, height: `${board}px` }"
        role="group"
        :aria-label="`数字 ${count} 个，从 1 开始按顺序点击`"
      >
        <button
          v-for="cell in cells"
          :key="cell.id"
          type="button"
          class="schulte-cell"
          :class="{ done: cell.done, wrong: cell.wrong, float: cell.float }"
          :style="cellStyle(cell)"
          :disabled="cell.done"
          @click="tap(cell)"
        >
          {{ cell.n }}
        </button>
      </div>
    </template>
  </div>
</template>
